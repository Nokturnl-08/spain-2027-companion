import { STOPS } from './data.js';

let leafletMap = null;
let routeLayers = [];
let activeLegLayer = null;
let markerMap = new Map();
let detourMarkers = [];
let selectedStopId = STOPS[0].id;
let activeFilter = 'all';
let showDetours = true;
let roadRouteCache = null;

const ROUTE_CACHE_KEY = 'spain2027_osrm_road_v1';
const MADRID_ATOCHA_COORDS = [40.4065, -3.6895];

// Build ordered road legs: each leg connects previous stop -> its planned detours -> current stop
function getRoadLegs() {
  const roadStops = STOPS.filter((s) => s.order >= 1 && s.order <= 9);
  const legs = [];
  for (let i = 1; i < roadStops.length; i++) {
    const fromStop = roadStops[i - 1];
    const toStop = roadStops[i];
    const waypoints = [
      { name: fromStop.shortName, coords: fromStop.coords },
      ...toStop.detours.map((d) => ({ name: d.name, coords: d.coords })),
      { name: toStop.shortName, coords: toStop.coords }
    ];
    legs.push({
      id: `${fromStop.id}__${toStop.id}`,
      fromStopId: fromStop.id,
      toStopId: toStop.id,
      label: `${fromStop.shortName} → ${toStop.shortName}`,
      waypoints
    });
  }
  return legs;
}

// Build ordered rail polyline including Madrid Atocha transfer for Toledo & Zaragoza
function getRailPathCoords() {
  const byId = Object.fromEntries(STOPS.map((s) => [s.id, s]));
  return [
    byId['seville'].coords,
    byId['cordoba'].coords,
    MADRID_ATOCHA_COORDS,
    byId['toledo'].coords,
    MADRID_ATOCHA_COORDS,
    byId['zaragoza'].coords,
    [byId['bcn-2'].coords[0] + 0.08, byId['bcn-2'].coords[1] + 0.12]
  ];
}

function loadCachedRoadRoutes() {
  if (roadRouteCache) return roadRouteCache;
  try {
    const raw = localStorage.getItem(ROUTE_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.legs) {
        roadRouteCache = parsed;
        return roadRouteCache;
      }
    }
  } catch {
    // Ignore cache read error
  }
  return null;
}

async function fetchOsrmRoadRoutes() {
  const existing = loadCachedRoadRoutes();
  if (existing) return existing;

  const legs = getRoadLegs();
  const resolvedLegs = {};

  // Build one combined waypoint chain so we only make 1 clean OSRM request
  const allWaypoints = [];
  const legRanges = [];

  legs.forEach((leg, idx) => {
    const startIdx = idx === 0 ? 0 : allWaypoints.length - 1;
    leg.waypoints.forEach((wp, wpIdx) => {
      if (idx > 0 && wpIdx === 0) return; // avoid duplicating shared city junction
      allWaypoints.push(wp);
    });
    const endIdx = allWaypoints.length - 1;
    legRanges.push({ leg, startIdx, endIdx });
  });

  const coordStr = allWaypoints.map((w) => `${w.coords[1]},${w.coords[0]}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=true`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route || !Array.isArray(route.legs)) throw new Error('Invalid OSRM response');

    // OSRM returns one sub-leg between each consecutive pair of waypoints
    legRanges.forEach(({ leg, startIdx, endIdx }) => {
      const latlngs = [];
      let distanceMeters = 0;
      let durationSeconds = 0;

      for (let subIdx = startIdx; subIdx < endIdx; subIdx++) {
        const subLeg = route.legs[subIdx];
        if (!subLeg) continue;
        distanceMeters += subLeg.distance || 0;
        durationSeconds += subLeg.duration || 0;
        for (const step of subLeg.steps || []) {
          const coords = step.geometry?.coordinates || [];
          for (const [lng, lat] of coords) {
            latlngs.push([lat, lng]);
          }
        }
      }

      resolvedLegs[leg.toStopId] = {
        latlngs: latlngs.length > 1 ? latlngs : leg.waypoints.map((w) => w.coords),
        distanceKm: Math.round(distanceMeters / 1000),
        durationMin: Math.round(durationSeconds / 60)
      };
    });

    const fullLine = (route.geometry?.coordinates || []).map(([lng, lat]) => [lat, lng]);
    const cacheObj = {
      source: 'osrm',
      totalDistanceKm: Math.round((route.distance || 0) / 1000),
      totalDurationMin: Math.round((route.duration || 0) / 60),
      fullLine,
      legs: resolvedLegs
    };
    roadRouteCache = cacheObj;
    try {
      localStorage.setItem(ROUTE_CACHE_KEY, JSON.stringify(cacheObj));
    } catch {
      // Ignore storage quota errors
    }
    return cacheObj;
  } catch (err) {
    console.warn('OSRM road fetch fell back to waypoint paths:', err);
    return null;
  }
}

function formatDuration(mins) {
  if (!mins || mins <= 0) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

function getFilteredStops() {
  if (activeFilter === 'road') return STOPS.filter((s) => s.leg === 'road');
  if (activeFilter === 'rail') return STOPS.filter((s) => s.leg === 'rail');
  if (activeFilter === 'family') return STOPS.filter((s) => s.isFamily);
  return STOPS;
}

function makeStopIcon(stop, isSelected) {
  const classes = ['stop-pin', stop.leg];
  if (stop.isFamily) classes.push('family');
  if (isSelected) classes.push('selected');
  return window.L.divIcon({
    className: '',
    html: `<div class="${classes.join(' ')}">${stop.order}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
}

function makeDetourIcon() {
  return window.L.divIcon({
    className: '',
    html: `<div class="detour-pin"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
}

function makeTransferIcon() {
  return window.L.divIcon({
    className: '',
    html: `<div class="transfer-pin" title="Madrid Atocha Rail Transfer">M</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
}

export function renderMapView(container, state, onStateChange) {
  const cachedRoad = loadCachedRoadRoutes();
  const fallbackRoadKm = STOPS.filter((s) => s.leg === 'road').reduce((sum, s) => sum + s.distanceKm, 0);
  const totalRoadKm = cachedRoad?.totalDistanceKm || fallbackRoadKm;
  const totalRailKm = STOPS.filter((s) => s.leg === 'rail').reduce((sum, s) => sum + s.distanceKm, 0);

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Spain Route Map</h2>
        <p class="section-sub">13 stays · 28 nights · Actual coastal &amp; Andalusian driving route through all 15 planned detours + AVE rail return</p>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card accent-navy">
        <div class="stat-label">Trip Window</div>
        <div class="stat-value">Sept 1–30</div>
        <div class="stat-sub">28 nights · 12 cities</div>
      </div>
      <div class="stat-card accent-terra">
        <div class="stat-label">Road Trip Leg</div>
        <div class="stat-value" id="stat-road-km">~${totalRoadKm.toLocaleString()} km</div>
        <div class="stat-sub" id="stat-road-sub">${cachedRoad ? `${formatDuration(cachedRoad.totalDurationMin)} driving · via all detours` : '15 days · BCN → Seville'}</div>
      </div>
      <div class="stat-card accent-teal">
        <div class="stat-label">Rail Return</div>
        <div class="stat-value">~${totalRailKm.toLocaleString()} km</div>
        <div class="stat-sub">4 AVE/iryo legs via Atocha</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Family vs Paid</div>
        <div class="stat-value">9n / 19n</div>
        <div class="stat-sub">3 family stays · 10 hotels</div>
      </div>
    </div>

    <div class="chip-row" id="map-filters">
      <button class="chip ${activeFilter === 'all' ? 'is-active' : ''}" data-filter="all">All 13 Stays</button>
      <button class="chip ${activeFilter === 'road' ? 'is-active-terra' : ''}" data-filter="road">Road Trip (Sept 4–19)</button>
      <button class="chip ${activeFilter === 'rail' ? 'is-active-teal' : ''}" data-filter="rail">High-Speed Rail</button>
      <button class="chip ${activeFilter === 'family' ? 'is-active' : ''}" data-filter="family">Family Stays</button>
      <button class="chip ${showDetours ? 'is-active' : ''}" id="toggle-detours-btn">
        ${showDetours ? 'Hide' : 'Show'} Scenic Detours
      </button>
    </div>

    <div class="map-layout">
      <div>
        <div class="map-frame">
          <div id="spain-map"></div>
          <div class="map-legend">
            <span class="legend-item"><span class="legend-line road"></span> Actual Road Route</span>
            <span class="legend-item"><span class="legend-line active-leg"></span> Selected Drive Leg</span>
            <span class="legend-item"><span class="legend-line rail"></span> AVE Train</span>
            <span class="legend-item"><span class="legend-dot"></span> Planned Stop / Detour</span>
          </div>
        </div>
        <div class="stop-strip" id="stop-strip"></div>
      </div>

      <div class="card" id="stop-detail-card"></div>
    </div>
  `;

  container.querySelectorAll('#map-filters [data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      const filtered = getFilteredStops();
      if (filtered.length && !filtered.some((s) => s.id === selectedStopId)) {
        selectedStopId = filtered[0].id;
      }
      renderMapView(container, state, onStateChange);
    });
  });

  container.querySelector('#toggle-detours-btn').addEventListener('click', () => {
    showDetours = !showDetours;
    renderMapView(container, state, onStateChange);
  });

  renderStopStrip(container, state, onStateChange);
  renderStopDetail(container, state, onStateChange);
  initOrUpdateLeaflet(container, state, onStateChange);
}

function renderStopStrip(container, state, onStateChange) {
  const strip = container.querySelector('#stop-strip');
  const stops = getFilteredStops();
  strip.innerHTML = stops
    .map(
      (stop) => `
      <button class="stop-pill ${stop.id === selectedStopId ? 'is-selected' : ''}" data-stop-id="${stop.id}">
        <div class="stop-pill-top">
          <span>#${stop.order} · ${stop.dates}</span>
          <span>${stop.nights}n</span>
        </div>
        <div class="stop-pill-name">${stop.shortName}</div>
        <div class="stop-pill-meta">${stop.isFamily ? 'Family · A$0' : `Est. A$${stop.estCostAud}`}</div>
      </button>
    `
    )
    .join('');

  strip.querySelectorAll('.stop-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      selectStop(pill.dataset.stopId, container, state, onStateChange, true);
    });
  });
}

function renderStopDetail(container, state, onStateChange) {
  const card = container.querySelector('#stop-detail-card');
  const stop = STOPS.find((s) => s.id === selectedStopId) || STOPS[0];
  const idx = STOPS.findIndex((s) => s.id === stop.id);
  const prevStop = idx > 0 ? STOPS[idx - 1] : null;
  const nextStop = idx < STOPS.length - 1 ? STOPS[idx + 1] : null;
  const savedNote = state.stopNotes[stop.id] || '';
  const cachedRoad = loadCachedRoadRoutes();
  const osrmLeg = cachedRoad?.legs?.[stop.id];

  const legBadge =
    stop.leg === 'road'
      ? '<span class="badge badge-road">Road Trip</span>'
      : stop.leg === 'rail'
      ? '<span class="badge badge-rail">High-Speed Rail</span>'
      : '<span class="badge badge-navy">Arrival</span>';

  const familyBadge = stop.isFamily ? '<span class="badge badge-family">Family Stay · A$0</span>' : '';
  const parkingBadge =
    stop.parking === 'essential'
      ? '<span class="badge badge-danger">Parking Essential (LEZ)</span>'
      : stop.parking === 'needed' || stop.parking === 'recommended'
      ? '<span class="badge badge-navy">Parking Flagged</span>'
      : '';

  const driveSummary =
    osrmLeg && stop.leg === 'road'
      ? `${formatDuration(osrmLeg.durationMin)} road drive (${osrmLeg.distanceKm} km incl. stops)`
      : `${stop.travelTime}${stop.distanceKm ? ` (~${stop.distanceKm} km)` : ''}`;

  const driveSequence =
    stop.leg === 'road' && prevStop
      ? [prevStop.shortName, ...stop.detours.map((d) => d.name), stop.shortName].join(' → ')
      : null;

  card.innerHTML = `
    <div class="detail-head">
      <div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${legBadge}
          ${familyBadge}
          ${parkingBadge}
        </div>
        <h3 class="detail-title">#${stop.order} ${stop.name}</h3>
        <div class="muted">${stop.region} · <strong>${stop.dates}</strong> (${stop.nights} ${stop.nights === 1 ? 'night' : 'nights'})</div>
      </div>
      <div class="detail-nav-btns">
        <button class="btn btn-outline btn-sm" id="prev-stop-btn" ${prevStop ? '' : 'disabled'}>← Prev</button>
        <button class="btn btn-outline btn-sm" id="next-stop-btn" ${nextStop ? '' : 'disabled'}>Next →</button>
      </div>
    </div>

    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;padding:10px 12px;background:var(--surface-soft);border-radius:12px;font-size:0.84rem;">
      <div><strong>Leg:</strong> ${stop.transportLabel}</div>
      <div><strong>Travel:</strong> ${driveSummary}</div>
      <div><strong>Est. Stay:</strong> ${stop.isFamily ? 'A$0 (Family)' : `A$${stop.estCostAud}`}</div>
      ${driveSequence ? `<div style="width:100%;color:var(--navy);"><strong>Drive path:</strong> ${driveSequence}</div>` : ''}
    </div>

    ${
      stop.festival
        ? `<div class="callout callout-festival">
            <strong>Festival Match — ${stop.festival.name} (${stop.festival.dates}):</strong><br/>
            ${stop.festival.note}
          </div>`
        : ''
    }

    <div class="callout ${stop.parking === 'essential' ? 'callout-parking' : 'callout-parking-mild'}">
      <strong>Parking &amp; Access:</strong> ${stop.parkingNote}
    </div>

    <h4 style="margin:14px 0 4px;font-size:0.9rem;color:var(--navy);">Highlights</h4>
    <ul class="detail-list">
      ${stop.highlights.map((h) => `<li>${h}</li>`).join('')}
    </ul>

    ${
      stop.detours.length
        ? `<h4 style="margin:14px 0 4px;font-size:0.9rem;color:var(--navy);">Planned Stops Along This Drive</h4>
           <div class="detour-list">
             ${stop.detours
               .map(
                 (d) => `<div class="detour-card"><strong>${d.name}</strong> — ${d.note}</div>`
               )
               .join('')}
           </div>`
        : ''
    }

    <div style="margin-top:14px;">
      <label for="stop-note-input" style="font-size:0.84rem;font-weight:700;color:var(--navy);">Personal Notes for ${stop.shortName}</label>
      <textarea id="stop-note-input" class="note-box" placeholder="Hotel shortlists, restaurant ideas, parking garage names...">${savedNote}</textarea>
    </div>
  `;

  if (prevStop) {
    card.querySelector('#prev-stop-btn').addEventListener('click', () => {
      selectStop(prevStop.id, container, state, onStateChange, true);
    });
  }
  if (nextStop) {
    card.querySelector('#next-stop-btn').addEventListener('click', () => {
      selectStop(nextStop.id, container, state, onStateChange, true);
    });
  }

  const noteInput = card.querySelector('#stop-note-input');
  noteInput.addEventListener('input', () => {
    state.stopNotes[stop.id] = noteInput.value;
    onStateChange(false);
  });
}

function drawActiveLegHighlight(stopId) {
  if (!leafletMap || !window.L) return;
  if (activeLegLayer) {
    leafletMap.removeLayer(activeLegLayer);
    activeLegLayer = null;
  }

  const stop = STOPS.find((s) => s.id === stopId);
  if (!stop || stop.leg !== 'road') return;
  if (activeFilter === 'rail' || activeFilter === 'family') return;

  const cachedRoad = loadCachedRoadRoutes();
  const legs = getRoadLegs();
  const legMeta = legs.find((l) => l.toStopId === stopId);
  if (!legMeta) return;

  const coords = cachedRoad?.legs?.[stopId]?.latlngs || legMeta.waypoints.map((w) => w.coords);
  activeLegLayer = window.L.polyline(coords, {
    color: '#F3C669',
    weight: 5.5,
    opacity: 0.96
  }).addTo(leafletMap);
  activeLegLayer.bringToFront();
}

function selectStop(stopId, container, state, onStateChange, shouldFly) {
  selectedStopId = stopId;
  renderStopStrip(container, state, onStateChange);
  renderStopDetail(container, state, onStateChange);
  drawActiveLegHighlight(stopId);

  const stop = STOPS.find((s) => s.id === stopId);
  if (leafletMap && stop) {
    markerMap.forEach((marker, id) => {
      const s = STOPS.find((x) => x.id === id);
      if (s) marker.setIcon(makeStopIcon(s, id === selectedStopId));
    });
    if (shouldFly) {
      const cachedRoad = loadCachedRoadRoutes();
      const legPoints = cachedRoad?.legs?.[stopId]?.latlngs;
      if (stop.leg === 'road' && legPoints && legPoints.length > 2) {
        leafletMap.flyToBounds(legPoints, { padding: [45, 45], maxZoom: 9, duration: 0.65 });
      } else {
        leafletMap.flyTo(stop.coords, 8, { duration: 0.6 });
      }
    }
  }
}

function drawRoutesOnMap(osrmData) {
  if (!leafletMap || !window.L) return;
  routeLayers.forEach((l) => leafletMap.removeLayer(l));
  routeLayers = [];

  // Road trip route passing through every planned stop & scenic detour
  if (activeFilter === 'all' || activeFilter === 'road') {
    if (osrmData?.fullLine?.length) {
      const roadLine = window.L.polyline(osrmData.fullLine, {
        color: '#EB6142',
        weight: 4,
        opacity: 0.92
      }).addTo(leafletMap);
      routeLayers.push(roadLine);
    } else {
      // Immediate fallback through every planned stop & detour (not straight skipping detours)
      const legs = getRoadLegs();
      const allPts = [];
      legs.forEach((leg, i) => {
        leg.waypoints.forEach((wp, wi) => {
          if (i > 0 && wi === 0) return;
          allPts.push(wp.coords);
        });
      });
      const fallbackLine = window.L.polyline(allPts, {
        color: '#EB6142',
        weight: 4,
        opacity: 0.9
      }).addTo(leafletMap);
      routeLayers.push(fallbackLine);
    }
  }

  // Rail polyline: Seville -> Córdoba -> Madrid Atocha -> Toledo -> Madrid Atocha -> Zaragoza -> Barcelona
  if (activeFilter === 'all' || activeFilter === 'rail') {
    const railLine = window.L.polyline(getRailPathCoords(), {
      color: '#2EC4B6',
      weight: 3.5,
      opacity: 0.92,
      dashArray: '8 8'
    }).addTo(leafletMap);
    routeLayers.push(railLine);

    const transferMarker = window.L.marker(MADRID_ATOCHA_COORDS, {
      icon: makeTransferIcon()
    })
      .addTo(leafletMap)
      .bindTooltip('Madrid Puerta de Atocha (Rail transfer for Toledo & Zaragoza)', {
        direction: 'top',
        offset: [0, -10]
      });
    routeLayers.push(transferMarker);
  }

  drawActiveLegHighlight(selectedStopId);
}

function initOrUpdateLeaflet(container, state, onStateChange) {
  const mapEl = container.querySelector('#spain-map');
  if (!window.L) {
    mapEl.innerHTML = `<div style="padding:28px;text-align:center;color:var(--muted);">
      Map tiles load when online. Your full stop list and notes below still work offline!
    </div>`;
    return;
  }

  if (leafletMap) {
    leafletMap.remove();
    leafletMap = null;
  }

  leafletMap = window.L.map(mapEl, {
    zoomControl: true,
    scrollWheelZoom: true
  }).setView([39.2, -2.5], 6);

  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(leafletMap);

  routeLayers = [];
  activeLegLayer = null;
  markerMap.clear();
  detourMarkers = [];

  const cachedRoad = loadCachedRoadRoutes();
  drawRoutesOnMap(cachedRoad);

  const visibleStops = getFilteredStops();
  const boundsPoints = [];

  visibleStops.forEach((stop) => {
    const coords = stop.id === 'bcn-2' ? [stop.coords[0] + 0.08, stop.coords[1] + 0.12] : stop.coords;
    boundsPoints.push(coords);

    const marker = window.L.marker(coords, {
      icon: makeStopIcon(stop, stop.id === selectedStopId)
    })
      .addTo(leafletMap)
      .bindTooltip(`#${stop.order} ${stop.shortName} (${stop.dates})`, {
        direction: 'top',
        offset: [0, -14]
      });

    marker.on('click', () => {
      selectStop(stop.id, container, state, onStateChange, false);
    });

    markerMap.set(stop.id, marker);

    if (showDetours && stop.detours.length) {
      stop.detours.forEach((detour) => {
        const dm = window.L.marker(detour.coords, { icon: makeDetourIcon() })
          .addTo(leafletMap)
          .bindTooltip(`${detour.name} (en route to ${stop.shortName})`, {
            direction: 'top',
            offset: [0, -8]
          })
          .bindPopup(`<strong>${detour.name}</strong><br/><span style="font-size:12px;">${detour.note}</span>`);
        detourMarkers.push(dm);
      });
    }
  });

  if (boundsPoints.length > 1) {
    leafletMap.fitBounds(boundsPoints, { padding: [36, 36] });
  }

  // Upgrade to real highway/coastal road geometry from OSRM & cache locally for offline use
  if (!cachedRoad) {
    fetchOsrmRoadRoutes().then((osrmData) => {
      if (!osrmData || !leafletMap) return;
      drawRoutesOnMap(osrmData);
      const kmEl = container.querySelector('#stat-road-km');
      const subEl = container.querySelector('#stat-road-sub');
      if (kmEl) kmEl.textContent = `~${osrmData.totalDistanceKm.toLocaleString()} km`;
      if (subEl) subEl.textContent = `${formatDuration(osrmData.totalDurationMin)} driving · via all detours`;
      renderStopDetail(container, state, onStateChange);
    });
  }
}

export function invalidateMapSize() {
  if (leafletMap) {
    setTimeout(() => leafletMap.invalidateSize(), 80);
  }
}
