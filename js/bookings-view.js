import { DEFAULT_BOOKINGS, MILESTONES, STOPS, TRIP_META } from './data.js';

let activeCategory = 'All';

function daysUntil(isoDate) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(`${isoDate}T00:00:00`);
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

function fmtAud(val) {
  return `A$${Math.round(val).toLocaleString()}`;
}

function compactIsoDate(iso) {
  return (iso || '2027-09-01').replace(/-/g, '');
}

function buildGoogleCalendarUrl(item, saved) {
  const title = `Spain 2027: ${item.title}${saved?.confirmation ? ` (${saved.confirmation})` : ''}`;
  const start = compactIsoDate(item.startDate);
  const end = compactIsoDate(item.endDate || item.startDate);
  const detailsParts = [
    `Dates: ${item.dates}`,
    saved?.confirmation ? `Booking Ref / Details: ${saved.confirmation}` : null,
    saved?.actualAud !== null && saved?.actualAud !== undefined && saved?.actualAud !== ''
      ? `Paid: A$${saved.actualAud}`
      : `Est. Cost: A$${item.estAud}`,
    `Notes: ${item.note}`
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    details: detailsParts.join('\n'),
    location: item.location || 'Spain'
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcs(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function exportTripIcs(state) {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Spain 2027 Road Trip Companion//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Spain 2027 Road Trip'
  ];

  // Export all 13 stays + key booked items
  STOPS.forEach((stop) => {
    const start = compactIsoDate(stop.checkIn);
    const end = compactIsoDate(stop.checkOut);
    const desc = [
      `${stop.transportLabel} · ${stop.travelTime}`,
      `Parking: ${stop.parkingNote}`,
      stop.festival ? `Festival: ${stop.festival.name} (${stop.festival.dates})` : null,
      stop.detours.length ? `Planned stops: ${stop.detours.map((d) => d.name).join(', ')}` : null
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:stay-${stop.id}@spain2027.local`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeIcs(`Spain 2027: #${stop.order} ${stop.shortName} (${stop.nights}n)`)}`,
      `LOCATION:${escapeIcs(`${stop.name}, ${stop.region}, Spain`)}`,
      `DESCRIPTION:${escapeIcs(desc)}`,
      'END:VEVENT'
    );
  });

  // Add non-accommodation bookings (flights, car, Alhambra, trains) with confirmation refs
  DEFAULT_BOOKINGS.filter((b) => b.category !== 'Accommodations').forEach((item) => {
    const saved = state.bookings[item.id] || {};
    const start = compactIsoDate(item.startDate);
    const end = compactIsoDate(item.endDate || item.startDate);
    const desc = [
      saved.confirmation ? `Ref: ${saved.confirmation}` : 'Status: Pending booking',
      item.note
    ].join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:booking-${item.id}@spain2027.local`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeIcs(`Spain 2027: ${item.title}${saved.confirmation ? ` (${saved.confirmation})` : ''}`)}`,
      `LOCATION:${escapeIcs(item.location || 'Spain')}`,
      `DESCRIPTION:${escapeIcs(desc)}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'spain-2027-itinerary.ics';
  a.click();
  URL.revokeObjectURL(url);
}

function parseConfirmationEmail(rawText, eurPerAud, manualTargetId) {
  const text = rawText.trim();
  if (!text) return null;
  const lower = text.toLowerCase();

  // 1. Identify which booking item this confirmation belongs to
  let matched = manualTargetId
    ? DEFAULT_BOOKINGS.find((b) => b.id === manualTargetId)
    : null;

  if (!matched) {
    // Check trains specifically if rail keywords appear alongside two city names
    const isRail = /\b(renfe|iryo|ouigo|ave|avant|train|rail|sants|atocha|santa justa|delicias)\b/i.test(text);
    const isAlhambra = /\b(alhambra|patronato|nasrid|generalife)\b/i.test(text);

    if (isAlhambra) {
      matched = DEFAULT_BOOKINGS.find((b) => b.id === 'bk-alhambra');
    } else if (isRail) {
      if (lower.includes('sevill') && (lower.includes('córdoba') || lower.includes('cordoba'))) {
        matched = DEFAULT_BOOKINGS.find((b) => b.id === 'bk-train-1');
      } else if ((lower.includes('córdoba') || lower.includes('cordoba')) && lower.includes('toledo')) {
        matched = DEFAULT_BOOKINGS.find((b) => b.id === 'bk-train-2');
      } else if (lower.includes('toledo') && lower.includes('zaragoza')) {
        matched = DEFAULT_BOOKINGS.find((b) => b.id === 'bk-train-3');
      } else if (lower.includes('zaragoza') && lower.includes('barcelona')) {
        matched = DEFAULT_BOOKINGS.find((b) => b.id === 'bk-train-4');
      }
    }

    if (!matched) {
      let bestScore = 0;
      for (const item of DEFAULT_BOOKINGS) {
        let score = 0;
        for (const kw of item.keywords || []) {
          if (lower.includes(kw.toLowerCase())) {
            score += kw.length > 5 ? 3 : 2;
          }
        }
        if (score > bestScore) {
          bestScore = score;
          matched = item;
        }
      }
    }
  }

  if (!matched) return null;

  // 2. Extract confirmation / booking reference number
  let ref = '';
  const refPatterns = [
    /(?:booking\s*(?:ref|reference|number|no\.?|id|#)|confirmation\s*(?:number|code|no\.?|#)|reservation\s*(?:number|code|id|#)|pnr|record\s*locator|reference\s*(?:code|number|#)?)\s*[:#-]?\s*([A-Z0-9][A-Z0-9.\-]{3,20})/i,
    /\b([A-Z]{2,3}-[0-9]{4,8}|[0-9]{4}\.[0-9]{3}\.[0-9]{3})\b/
  ];
  for (const rx of refPatterns) {
    const m = text.match(rx);
    if (m && m[1]) {
      ref = m[1].trim();
      break;
    }
  }

  // Extract hotel / provider name if present (e.g. "Hotel ...", "Property: ...")
  let providerName = '';
  const hotelMatch = text.match(/(?:hotel|property|stay|airline|carrier)\s*[:|-]\s*([^\n\r,]{3,42})/i);
  if (hotelMatch && hotelMatch[1]) {
    providerName = hotelMatch[1].trim();
  }

  const combinedRef = [providerName, ref ? `Ref: ${ref}` : ''].filter(Boolean).join(' · ') || ref;

  // 3. Extract price (AUD directly or convert EUR -> AUD)
  let priceAud = null;
  let currencyNote = '';
  const audMatch = text.match(/(?:A\$|AUD\s*\$?)\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i);
  const eurMatch = text.match(/(?:€|EUR\s*)\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i);
  const dollarMatch = text.match(/(?:total|paid|amount|price)[^0-9\n]{0,18}\$\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i);

  if (audMatch) {
    priceAud = Math.round(Number(audMatch[1].replace(/,/g, '')));
    currencyNote = 'AUD';
  } else if (eurMatch) {
    const eurVal = Number(eurMatch[1].replace(/,/g, ''));
    const rate = eurPerAud || TRIP_META.eurPerAud;
    priceAud = Math.round(eurVal / rate);
    currencyNote = `converted from €${eurVal}`;
  } else if (dollarMatch) {
    priceAud = Math.round(Number(dollarMatch[1].replace(/,/g, '')));
    currencyNote = 'AUD';
  }

  return { item: matched, ref: combinedRef, priceAud, currencyNote };
}

export function renderBookingsView(container, state, onStateChange, showToast) {
  const categories = ['All', 'Flights & Insurance', 'Car Rental', 'Accommodations', 'Tickets & Trains'];
  const totalCount = DEFAULT_BOOKINGS.length;
  const doneCount = DEFAULT_BOOKINGS.filter((b) => state.bookings[b.id]?.done).length;
  const pct = Math.round((doneCount / totalCount) * 100);

  const visibleItems =
    activeCategory === 'All'
      ? DEFAULT_BOOKINGS
      : DEFAULT_BOOKINGS.filter((b) => b.category === activeCategory);

  const totalEst = DEFAULT_BOOKINGS.reduce((sum, item) => {
    const s = state.bookings[item.id];
    const amt = s && s.actualAud !== null && s.actualAud !== '' ? Number(s.actualAud) : item.estAud;
    return sum + amt;
  }, 0);

  const totalDoneAud = DEFAULT_BOOKINGS.reduce((sum, item) => {
    const s = state.bookings[item.id];
    if (!s?.done) return sum;
    const amt = s.actualAud !== null && s.actualAud !== '' ? Number(s.actualAud) : item.estAud;
    return sum + amt;
  }, 0);

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Booking Countdown &amp; Checklist</h2>
        <p class="section-sub">Track key booking windows, paste confirmation emails to auto-fill, and add stays straight to Google Calendar</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-gold btn-sm" id="export-ics-btn">Export Trip (.ics)</button>
        <a href="${TRIP_META.alhambraUrl}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Alhambra Official ↗</a>
        <a href="${TRIP_META.googleSheetUrl}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Google Sheet ↗</a>
      </div>
    </div>

    <!-- Key Booking Window Countdowns -->
    <div class="milestone-grid">
      ${MILESTONES.map((m) => {
        const d = daysUntil(m.date);
        const dayText = d > 0 ? `${d}` : d === 0 ? 'TODAY' : 'OPEN';
        const subText = d > 0 ? 'days to go' : d === 0 ? 'window starts' : 'window open';
        return `
          <div class="milestone-card">
            <div>
              <span class="badge ${m.id === 'departure' ? 'badge-road' : 'badge-gold'}">${m.badge} · ${m.date}</span>
              <h3 style="margin:6px 0 3px;font-size:0.98rem;color:var(--ink);">${m.title}</h3>
              <p class="muted" style="margin:0;font-size:0.8rem;">${m.detail}</p>
            </div>
            <div class="milestone-days">
              <strong>${dayText}</strong>
              <span>${subText}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Paste Confirmation Email Auto-Fill -->
    <div class="card" style="margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <div>
          <h3 style="margin:0;font-family:var(--font-display);color:var(--gold);">Quick-Paste Email Confirmation</h3>
          <p class="muted" style="margin:2px 0 0;font-size:0.82rem;">Copy any hotel, flight, car, Alhambra, or train confirmation email and paste below to auto-tick, fill ref &amp; update your budget.</p>
        </div>
        <button class="btn btn-outline btn-sm" id="fill-sample-email-btn">Try Sample Email</button>
      </div>

      <textarea id="paste-confirm-input" class="note-box" placeholder="Example: Booking confirmed! Property: Hotel Alhambra Palace, Granada · Check-in Sept 11 · Confirmation Number: 4829.110.523 · Total paid: €375"></textarea>

      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;">
        <select id="paste-target-select" class="field-input" style="max-width:270px;">
          <option value="">Auto-detect booking from email</option>
          ${DEFAULT_BOOKINGS.map((b) => `<option value="${b.id}">${b.title}</option>`).join('')}
        </select>
        <button class="btn btn-teal btn-sm" id="parse-confirm-btn">Auto-Fill &amp; Tick Off</button>
      </div>
    </div>

    <!-- Overall Progress Card -->
    <div class="card" style="margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px;">
        <div>
          <strong style="font-size:1rem;color:var(--ink);">${doneCount} of ${totalCount} bookings completed</strong>
          <div class="muted" style="font-size:0.8rem;">Locked in ${fmtAud(totalDoneAud)} of ${fmtAud(totalEst)} fixed budget</div>
        </div>
        <strong style="font-family:var(--font-display);font-size:1.35rem;color:var(--teal);">${pct}%</strong>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
    </div>

    <!-- Category Filter -->
    <div class="chip-row" id="booking-filters">
      ${categories
        .map((cat) => {
          const count =
            cat === 'All'
              ? DEFAULT_BOOKINGS.length
              : DEFAULT_BOOKINGS.filter((b) => b.category === cat).length;
          return `<button class="chip ${activeCategory === cat ? 'is-active' : ''}" data-cat="${cat}">${cat} (${count})</button>`;
        })
        .join('')}
    </div>

    <!-- Booking Items -->
    <div id="booking-list">
      ${visibleItems
        .map((item) => {
          const saved = state.bookings[item.id] || { done: false, actualAud: null, confirmation: '' };
          const actualVal = saved.actualAud !== null && saved.actualAud !== undefined ? saved.actualAud : '';
          const gcalUrl = buildGoogleCalendarUrl(item, saved);
          return `
            <div class="booking-item ${saved.done ? 'is-done' : ''}" data-booking-id="${item.id}">
              <div class="booking-top">
                <input type="checkbox" class="booking-check" ${saved.done ? 'checked' : ''} aria-label="Mark ${item.title} as booked" />
                <div class="booking-body">
                  <div class="booking-title-row">
                    <span class="booking-title">${item.title}</span>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span style="font-weight:700;color:var(--gold);font-size:0.9rem;">
                        ${actualVal !== '' ? `${fmtAud(actualVal)} paid` : `Est. ${fmtAud(item.estAud)}`}
                      </span>
                      <a href="${gcalUrl}" target="_blank" rel="noopener" class="btn btn-outline btn-xs gcal-link" title="Add to Google Calendar with dates & booking ref">
                        + Google Cal ↗
                      </a>
                    </div>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin:5px 0;">
                    <span class="badge badge-navy">${item.dates}</span>
                    <span class="badge badge-rail">${item.priority}</span>
                    ${item.parkingRequired ? '<span class="badge badge-danger">Parking Needed</span>' : ''}
                  </div>
                  <p class="muted" style="margin:4px 0 0;font-size:0.82rem;">${item.note}</p>

                  <div class="booking-fields">
                    <input
                      type="number"
                      class="field-input booking-actual"
                      placeholder="Actual A$ (est. ${item.estAud})"
                      value="${actualVal}"
                      min="0"
                      step="1"
                    />
                    <input
                      type="text"
                      class="field-input booking-ref"
                      placeholder="Booking ref / Hotel name"
                      value="${(saved.confirmation || '').replace(/"/g, '&quot;')}"
                    />
                  </div>
                </div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  container.querySelector('#export-ics-btn').addEventListener('click', () => {
    exportTripIcs(state);
    showToast('Downloaded spain-2027-itinerary.ics for your calendar');
  });

  container.querySelector('#fill-sample-email-btn').addEventListener('click', () => {
    container.querySelector('#paste-confirm-input').value =
      'Booking Confirmed!\nProperty: Hotel Palacio de Santa Paula, Granada\nCheck-in: Sept 11, 2027 (3 nights)\nConfirmation Number: 4829.110.523\nTotal Paid: €365 (includes garage parking)';
  });

  container.querySelector('#parse-confirm-btn').addEventListener('click', () => {
    const raw = container.querySelector('#paste-confirm-input').value;
    const manualId = container.querySelector('#paste-target-select').value;
    const parsed = parseConfirmationEmail(raw, state.budget.eurPerAud, manualId);
    if (!parsed) {
      showToast('Could not detect which booking — pick one in the dropdown and try again.');
      return;
    }

    const prev = state.bookings[parsed.item.id] || {};
    state.bookings[parsed.item.id] = {
      ...prev,
      done: true,
      actualAud: parsed.priceAud !== null ? parsed.priceAud : prev.actualAud,
      confirmation: parsed.ref || prev.confirmation
    };
    onStateChange(false);
    renderBookingsView(container, state, onStateChange, showToast);

    const bits = [parsed.item.title];
    if (parsed.priceAud !== null) bits.push(`${fmtAud(parsed.priceAud)} (${parsed.currencyNote})`);
    if (parsed.ref) bits.push(parsed.ref);
    showToast(`Auto-filled: ${bits.join(' · ')}`);
  });

  container.querySelectorAll('#booking-filters [data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      renderBookingsView(container, state, onStateChange, showToast);
    });
  });

  container.querySelectorAll('.booking-item').forEach((row) => {
    const id = row.dataset.bookingId;
    const itemMeta = DEFAULT_BOOKINGS.find((b) => b.id === id);

    row.querySelector('.booking-check').addEventListener('change', (e) => {
      state.bookings[id] = {
        ...(state.bookings[id] || {}),
        done: e.target.checked
      };
      onStateChange(false);
      renderBookingsView(container, state, onStateChange, showToast);
      showToast(e.target.checked ? `Ticked off: ${itemMeta.title}` : `Unchecked: ${itemMeta.title}`);
    });

    row.querySelector('.booking-actual').addEventListener('change', (e) => {
      const val = e.target.value.trim();
      state.bookings[id] = {
        ...(state.bookings[id] || {}),
        actualAud: val === '' ? null : Number(val)
      };
      onStateChange(false);
      renderBookingsView(container, state, onStateChange, showToast);
    });

    row.querySelector('.booking-ref').addEventListener('input', (e) => {
      state.bookings[id] = {
        ...(state.bookings[id] || {}),
        confirmation: e.target.value
      };
      const gcal = row.querySelector('.gcal-link');
      if (gcal) gcal.href = buildGoogleCalendarUrl(itemMeta, state.bookings[id]);
      onStateChange(false);
    });
  });
}
