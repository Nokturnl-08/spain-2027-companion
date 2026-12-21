import { TRIP_META } from './data.js';

let cachedFlightsPayload = null;

function fmtAud(val) {
  return `A$${Math.round(val).toLocaleString()}`;
}

function buildQuickSearchUrls() {
  // Exact Sept 1 – Sept 30, 2027 SYD <-> BCN quick links
  const googleFlights = `https://www.google.com/travel/flights?q=Flights%20to%20BCN%20from%20SYD%20on%202027-09-01%20through%202027-09-30&curr=AUD`;
  const webjet = `https://services.webjet.com.au/web/flights/search/?Adults=1&Children=0&Infants=0&TravelClass=Economy&GeoCategory=International&TripType=Return&Return=SYDALL-SYDALL-BCN-BCN-20270901-20270930&CityFrom=Sydney&CityTo=Barcelona&CityCodeFrom=SYD&CityCodeTo=BCN`;
  return { googleFlights, webjet };
}

export async function renderFlightsView(container, state, onStateChange, showToast) {
  if (!cachedFlightsPayload) {
    try {
      const res = await fetch(`data/flights.json?t=${Date.now()}`);
      if (res.ok) cachedFlightsPayload = await res.json();
    } catch {
      cachedFlightsPayload = null;
    }
  }

  const data = cachedFlightsPayload || {
    checkedAt: null,
    provider: 'not_configured',
    mode: 'demo',
    route: { origin: 'SYD', destination: 'BCN', outboundDate: '2027-09-01', returnDate: '2027-09-30' },
    maxBudgetAud: state.flightBudgetCapAud || 2000,
    flights: []
  };

  const budgetCap = state.flightBudgetCapAud || TRIP_META.flightMaxBudgetAud;
  const flights = Array.isArray(data.flights) ? data.flights : [];
  const underCap = flights.filter((f) => Number(f.priceAud) <= budgetCap);
  const lowest = flights.length ? Math.min(...flights.map((f) => Number(f.priceAud))) : null;
  const links = buildQuickSearchUrls();

  const lastCheckedStr = data.checkedAt
    ? new Date(data.checkedAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Awaiting first automated scan';

  const modeBadge =
    data.mode === 'live'
      ? '<span class="badge badge-ok">Live API Active</span>'
      : '<span class="badge badge-family">Sample Preview · Add API Key</span>';

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Flight Scout · SYD ⇄ BCN</h2>
        <p class="section-sub">Strict dates: <strong>Sept 1 – Sept 30, 2027</strong> · Automated daily scan + Discord push alerts to your Pixel</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-outline btn-sm" id="refresh-flights-btn">Refresh Scan</button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card accent-navy">
        <div class="stat-label">Alert Ceiling</div>
        <div class="stat-value">${fmtAud(budgetCap)}</div>
        <div class="stat-sub">Strict Sept 1–30, 2027</div>
      </div>
      <div class="stat-card ${lowest && lowest <= budgetCap ? 'accent-teal' : ''}">
        <div class="stat-label">Lowest Seen</div>
        <div class="stat-value">${lowest ? fmtAud(lowest) : '—'}</div>
        <div class="stat-sub">${lowest && lowest <= budgetCap ? 'Under your budget!' : 'Watching for Feb–Mar drop'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Under ${fmtAud(budgetCap)}</div>
        <div class="stat-value">${underCap.length}</div>
        <div class="stat-sub">Matching fares in latest scan</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Scout Engine</div>
        <div class="stat-value" style="font-size:1.05rem;">${data.provider === 'serpapi' ? 'SerpApi' : data.provider === 'amadeus' ? 'Amadeus' : 'Demo Mode'}</div>
        <div class="stat-sub">${lastCheckedStr}</div>
      </div>
    </div>

    <!-- Quick Manual Cross-Check Links -->
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Quick Cross-Check</h3>
          <p class="muted" style="margin:3px 0 0;">Jump straight to Sept 1–30, 2027 searches anytime from your phone or PC.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${links.googleFlights}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Google Flights ↗</a>
          <a href="${links.webjet}" target="_blank" rel="noopener" class="btn btn-terra btn-sm">Webjet ↗</a>
        </div>
      </div>
    </div>

    <!-- Latest Scouted Flights -->
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Latest Scanned Options</h3>
        ${modeBadge}
      </div>

      ${
        data.mode !== 'live'
          ? `<div class="callout callout-festival" style="margin:0 0 14px;">
              <strong>Demo Mode (Placeholder Prices):</strong> The fares below are dummy sample numbers just to preview the layout—they won't match live Google Flights prices until you add your free <code>SERPAPI_API_KEY</code> (or Amadeus keys) + <code>DISCORD_WEBHOOK_URL</code> in GitHub Secrets. Once connected, live Google Flights AUD prices will populate here automatically!
            </div>`
          : ''
      }

      ${
        flights.length === 0
          ? '<p class="muted">No flights found in the latest scan yet. Check back once Sept 2027 saver schedules open (Jan–Mar 2027).</p>'
          : flights
              .slice()
              .sort((a, b) => Number(a.priceAud) - Number(b.priceAud))
              .map((f) => {
                const isDeal = Number(f.priceAud) <= budgetCap;
                return `
                  <div class="flight-card ${isDeal ? 'is-deal' : ''}">
                    <div>
                      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                        <strong style="font-size:1rem;color:var(--navy);">${f.airline}</strong>
                        ${isDeal ? '<span class="badge badge-ok">Under A$2,000 Alert!</span>' : '<span class="badge badge-navy">Above cap</span>'}
                        <span class="badge badge-rail">${f.stops === 0 ? 'Direct' : `${f.stops} stop${f.stops > 1 ? 's' : ''}`}</span>
                      </div>
                      <div class="muted" style="margin-top:4px;font-size:0.84rem;">
                        ${f.outboundSummary || 'SYD → BCN (Sept 1)'} · ${f.returnSummary || 'BCN → SYD (Sept 30)'}
                      </div>
                      <div class="muted" style="margin-top:2px;font-size:0.78rem;">
                        ${f.durationText ? `Duration: ${f.durationText}` : ''} ${f.layovers ? `· Via ${f.layovers}` : ''} ${f.baggageNote ? `· ${f.baggageNote}` : ''}
                      </div>
                    </div>
                    <div style="text-align:right;">
                      <div class="flight-price">${fmtAud(f.priceAud)}</div>
                      <div style="display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;margin-top:6px;">
                        <a href="${f.bookingUrl || links.googleFlights}" target="_blank" rel="noopener" class="btn ${isDeal ? 'btn-teal' : 'btn-primary'} btn-sm">
                          Filter on Google Flights ↗
                        </a>
                        ${
                          f.airlineDirectUrl
                            ? `<a href="${f.airlineDirectUrl}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Airline Site ↗</a>`
                            : ''
                        }
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')
      }
    </div>

    <!-- Automation Info -->
    <div class="card">
      <h3 style="margin:0 0 6px;font-family:var(--font-display);color:var(--navy);">How Your Automated Discord Scout Works</h3>
      <ul class="detail-list" style="margin-top:6px;">
        <li><strong>Schedule:</strong> Runs automatically every day at 9:00 AM Sydney time via GitHub Actions (free, even when your PC is off).</li>
        <li><strong>Strict Dates:</strong> Watches <code>SYD ⇄ BCN</code> departing <strong>2027-09-01</strong> and returning <strong>2027-09-30</strong>.</li>
        <li><strong>Smart Deduplication:</strong> Tracks every alerted fare in <code>flight_scout/seen_flights.json</code> so Discord only pings your Pixel when a <em>new</em> flight ≤ A$2,000 appears or an existing fare drops further.</li>
        <li><strong>App Sync:</strong> Writes each daily scan straight to <code>data/flights.json</code> so this Flights tab always shows the latest numbers.</li>
      </ul>
      <p class="muted" style="margin:10px 0 0;">
        See <code>SETUP.md</code> in your project folder for the 5-minute walkthrough to paste your Discord webhook &amp; free API key into GitHub Secrets.
      </p>
    </div>
  `;

  container.querySelector('#refresh-flights-btn').addEventListener('click', async () => {
    cachedFlightsPayload = null;
    await renderFlightsView(container, state, onStateChange, showToast);
    showToast('Refreshed latest flight scan data');
  });
}
