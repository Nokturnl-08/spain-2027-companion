import { DEFAULT_BOOKINGS, TRIP_META } from './data.js';

function monthsUntilDeparture() {
  const now = new Date();
  const dep = new Date(`${TRIP_META.departureDate}T00:00:00`);
  const diffMonths = (dep.getFullYear() - now.getFullYear()) * 12 + (dep.getMonth() - now.getMonth());
  return Math.max(1, Math.min(18, diffMonths));
}

function fmtAud(val) {
  return `A$${Math.round(val).toLocaleString()}`;
}

function fmtEur(val) {
  return `€${Math.round(val).toLocaleString()}`;
}

function computeFixedTotals(state) {
  const categories = {
    Accommodations: { est: 0, actualOrEst: 0, paidDone: 0 },
    'Flights & Insurance': { est: 0, actualOrEst: 0, paidDone: 0 },
    'Car Rental': { est: 0, actualOrEst: 0, paidDone: 0 },
    'Tickets & Trains': { est: 0, actualOrEst: 0, paidDone: 0 }
  };

  for (const item of DEFAULT_BOOKINGS) {
    const saved = state.bookings[item.id] || {};
    const effective = saved.actualAud !== null && saved.actualAud !== undefined && saved.actualAud !== ''
      ? Number(saved.actualAud)
      : item.estAud;
    const cat = categories[item.category];
    if (cat) {
      cat.est += item.estAud;
      cat.actualOrEst += effective;
      if (saved.done) cat.paidDone += effective;
    }
  }

  const totalFixed = Object.values(categories).reduce((s, c) => s + c.actualOrEst, 0);
  const totalBooked = Object.values(categories).reduce((s, c) => s + c.paidDone, 0);
  return { categories, totalFixed, totalBooked };
}

export function renderBudgetView(container, state, onStateChange, showToast) {
  const b = state.budget;
  const loggedAud = state.wiseDeposits.reduce((sum, d) => sum + Number(d.aud || 0), 0);
  const projectedAddedAud = b.monthlyWiseAud * b.monthsToSave;
  const totalWiseAud = loggedAud + projectedAddedAud;
  const totalWiseEur = totalWiseAud * b.eurPerAud;
  const netSpendEur = Math.max(0, totalWiseEur - b.roadFuelTollsEur);
  const dailySpendEur = netSpendEur / TRIP_META.groundNights;
  const wiseProgressPct = totalWiseAud > 0 ? Math.min(100, (loggedAud / totalWiseAud) * 100) : 0;

  const { categories, totalFixed, totalBooked } = computeFixedTotals(state);
  const fixedProgressPct = totalFixed > 0 ? Math.min(100, (totalBooked / totalFixed) * 100) : 0;
  const grandTotalAud = totalFixed + totalWiseAud;

  let comfortLabel = 'Comfortable';
  let comfortClass = 'badge-ok';
  if (dailySpendEur < 75) {
    comfortLabel = 'Shoestring';
    comfortClass = 'badge-danger';
  } else if (dailySpendEur < 110) {
    comfortLabel = 'Balanced';
    comfortClass = 'badge-navy';
  } else if (dailySpendEur >= 150) {
    comfortLabel = 'Very Generous';
    comfortClass = 'badge-rail';
  }

  const defaultMonths = monthsUntilDeparture();

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Budget &amp; Wise Savings</h2>
        <p class="section-sub">Slide your monthly savings &amp; timeframe to model your Sept 2027 Wise EUR spending pot</p>
      </div>
      <button class="btn btn-outline btn-sm" id="reset-sept-months-btn">
        Set duration to Sept 2027 (${defaultMonths} mo)
      </button>
    </div>

    <div class="stat-grid">
      <div class="stat-card accent-teal">
        <div class="stat-label">Projected Wise Fund</div>
        <div class="stat-value" id="stat-wise-aud">${fmtAud(totalWiseAud)}</div>
        <div class="stat-sub" id="stat-wise-eur">≈ ${fmtEur(totalWiseEur)} at €${b.eurPerAud.toFixed(3)}/AUD</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Daily Spend Cash</div>
        <div class="stat-value" id="stat-daily-eur">${fmtEur(dailySpendEur)}<span style="font-size:0.85rem;font-weight:500;">/day</span></div>
        <div class="stat-sub">After ${fmtEur(b.roadFuelTollsEur)} fuel/tolls · <span class="badge ${comfortClass}" id="stat-comfort">${comfortLabel}</span></div>
      </div>
      <div class="stat-card accent-navy">
        <div class="stat-label">Fixed Trip Costs</div>
        <div class="stat-value">${fmtAud(totalFixed)}</div>
        <div class="stat-sub">${fmtAud(totalBooked)} booked · ${fmtAud(Math.max(0, totalFixed - totalBooked))} left</div>
      </div>
      <div class="stat-card accent-terra">
        <div class="stat-label">All-In Trip Total</div>
        <div class="stat-value" id="stat-grand-total">${fmtAud(grandTotalAud)}</div>
        <div class="stat-sub">Fixed bookings + Wise spending</div>
      </div>
    </div>

    <div class="two-col">
      <!-- Wise Savings Simulator -->
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Wise Savings Simulator</h3>
          <span class="badge badge-rail">AUD → EUR DCA</span>
        </div>

        <div class="slider-group">
          <div class="slider-label-row">
            <span class="slider-label">Monthly Wise transfer</span>
            <span class="slider-val" id="lbl-monthly">${fmtAud(b.monthlyWiseAud)} / mo</span>
          </div>
          <input type="range" id="slider-monthly" min="200" max="2000" step="25" value="${b.monthlyWiseAud}" />
          <div class="slider-ticks"><span>A$200</span><span>A$750 (plan)</span><span>A$1,400</span><span>A$2,000</span></div>
        </div>

        <div class="slider-group">
          <div class="slider-label-row">
            <span class="slider-label">Savings duration</span>
            <span class="slider-val" id="lbl-months">${b.monthsToSave} ${b.monthsToSave === 1 ? 'month' : 'months'}</span>
          </div>
          <input type="range" id="slider-months" min="1" max="18" step="1" value="${b.monthsToSave}" />
          <div class="slider-ticks"><span>1 mo</span><span>${defaultMonths} mo (Sept 2027)</span><span>12 mo</span><span>18 mo</span></div>
        </div>

        <div class="slider-group">
          <div class="slider-label-row">
            <span class="slider-label">AUD → EUR exchange rate</span>
            <span class="slider-val" id="lbl-rate">€${b.eurPerAud.toFixed(3)} / A$1</span>
          </div>
          <input type="range" id="slider-rate" min="0.54" max="0.68" step="0.005" value="${b.eurPerAud}" />
          <div class="slider-ticks"><span>€0.54</span><span>€0.601 (est)</span><span>€0.62 (target)</span><span>€0.68</span></div>
        </div>

        <div class="slider-group" style="margin-bottom:6px;">
          <div class="slider-label-row">
            <span class="slider-label">Fuel, tolls &amp; parking reserve (15d car)</span>
            <span class="slider-val" id="lbl-fuel">${fmtEur(b.roadFuelTollsEur)}</span>
          </div>
          <input type="range" id="slider-fuel" min="200" max="800" step="10" value="${b.roadFuelTollsEur}" />
          <div class="slider-ticks"><span>€200</span><span>€430 (est)</span><span>€600</span><span>€800</span></div>
        </div>

        <div style="margin-top:16px;padding:12px;background:var(--surface-soft);border-radius:12px;font-size:0.84rem;line-height:1.5;" id="wise-projection-summary">
          <strong>Projection:</strong> Saving <strong>${fmtAud(b.monthlyWiseAud)}/mo</strong> for <strong>${b.monthsToSave} months</strong> adds <strong>${fmtAud(projectedAddedAud)}</strong> on top of your <strong>${fmtAud(loggedAud)}</strong> already logged — giving you <strong>${fmtEur(totalWiseEur)}</strong> total in Wise (<strong>${fmtEur(dailySpendEur)}/day</strong> across 28 days for food, tapas &amp; activities after road costs).
        </div>
      </div>

      <!-- Fixed Budget + Wise Deposit Log -->
      <div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Fixed Trip Breakdown</h3>
            <span class="muted">${Math.round(fixedProgressPct)}% booked</span>
          </div>
          <div class="progress-bar" style="margin-bottom:12px;">
            <div class="progress-fill terra" style="width:${fixedProgressPct}%"></div>
          </div>

          ${Object.entries(categories)
            .map(
              ([name, cat]) => `
            <div class="breakdown-row">
              <div>
                <strong>${name}</strong>
                <div class="muted" style="font-size:0.76rem;">Booked: ${fmtAud(cat.paidDone)} of ${fmtAud(cat.actualOrEst)}</div>
              </div>
              <div style="font-weight:700;color:var(--navy);">${fmtAud(cat.actualOrEst)}</div>
            </div>`
            )
            .join('')}

          <div class="breakdown-row" style="border-top:2px solid var(--border);margin-top:4px;padding-top:12px;">
            <strong>Fixed Costs Total (synced with Bookings)</strong>
            <strong style="font-size:1.05rem;color:var(--terracotta);">${fmtAud(totalFixed)}</strong>
          </div>
          <p class="muted" style="margin:8px 0 0;font-size:0.78rem;">
            Tip: Keep your ~A$1,800 flight fund in AUD savings so you can pay Qatar directly in AUD without FX double-conversion.
          </p>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Wise Deposit Log</h3>
            <span class="badge badge-ok">${fmtAud(loggedAud)} saved (${Math.round(wiseProgressPct)}%)</span>
          </div>
          <div class="progress-bar" style="margin-bottom:10px;">
            <div class="progress-fill" style="width:${wiseProgressPct}%"></div>
          </div>

          <form class="deposit-form" id="deposit-form">
            <input type="number" id="dep-aud" class="field-input" placeholder="Amount (A$)" min="1" step="1" required />
            <input type="text" id="dep-note" class="field-input" placeholder="Note (e.g. Jan DCA)" />
            <button type="submit" class="btn btn-teal btn-sm">+ Log</button>
          </form>

          <div style="margin-top:10px;">
            ${
              state.wiseDeposits.length === 0
                ? '<p class="muted" style="margin:6px 0 0;">No Wise transfers logged yet. Log your first transfer above to track progress toward your Sept 2027 pot.</p>'
                : state.wiseDeposits
                    .slice()
                    .reverse()
                    .map(
                      (d) => `
                <div class="deposit-row">
                  <div>
                    <strong>${fmtAud(d.aud)}</strong> <span class="muted">(≈ ${fmtEur(d.aud * b.eurPerAud)})</span>
                    <div class="muted" style="font-size:0.74rem;">${d.date}${d.note ? ` · ${d.note}` : ''}</div>
                  </div>
                  <button class="text-link danger" data-del-dep="${d.id}" style="font-size:0.76rem;">Remove</button>
                </div>`
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    </div>
  `;

  const updateLiveNumbers = () => {
    const addedAud = b.monthlyWiseAud * b.monthsToSave;
    const totalAud = loggedAud + addedAud;
    const totalEur = totalAud * b.eurPerAud;
    const netEur = Math.max(0, totalEur - b.roadFuelTollsEur);
    const dailyEur = netEur / TRIP_META.groundNights;
    const pct = totalAud > 0 ? Math.min(100, (loggedAud / totalAud) * 100) : 0;

    let label = 'Comfortable';
    let cls = 'badge-ok';
    if (dailyEur < 75) {
      label = 'Shoestring';
      cls = 'badge-danger';
    } else if (dailyEur < 110) {
      label = 'Balanced';
      cls = 'badge-navy';
    } else if (dailyEur >= 150) {
      label = 'Very Generous';
      cls = 'badge-rail';
    }

    container.querySelector('#lbl-monthly').textContent = `${fmtAud(b.monthlyWiseAud)} / mo`;
    container.querySelector('#lbl-months').textContent = `${b.monthsToSave} ${b.monthsToSave === 1 ? 'month' : 'months'}`;
    container.querySelector('#lbl-rate').textContent = `€${b.eurPerAud.toFixed(3)} / A$1`;
    container.querySelector('#lbl-fuel').textContent = fmtEur(b.roadFuelTollsEur);

    container.querySelector('#stat-wise-aud').textContent = fmtAud(totalAud);
    container.querySelector('#stat-wise-eur').textContent = `≈ ${fmtEur(totalEur)} at €${b.eurPerAud.toFixed(3)}/AUD`;
    container.querySelector('#stat-daily-eur').innerHTML = `${fmtEur(dailyEur)}<span style="font-size:0.85rem;font-weight:500;">/day</span>`;
    const comfortEl = container.querySelector('#stat-comfort');
    comfortEl.textContent = label;
    comfortEl.className = `badge ${cls}`;
    container.querySelector('#stat-grand-total').textContent = fmtAud(totalFixed + totalAud);
    container.querySelector('#wise-projection-summary').innerHTML = `
      <strong>Projection:</strong> Saving <strong>${fmtAud(b.monthlyWiseAud)}/mo</strong> for <strong>${b.monthsToSave} ${b.monthsToSave === 1 ? 'month' : 'months'}</strong> adds <strong>${fmtAud(addedAud)}</strong> on top of your <strong>${fmtAud(loggedAud)}</strong> already logged — giving you <strong>${fmtEur(totalEur)}</strong> total in Wise (<strong>${fmtEur(dailyEur)}/day</strong> across 28 days for food, tapas &amp; activities after ${fmtEur(b.roadFuelTollsEur)} road costs).
    `;
    const wiseBar = container.querySelector('.progress-fill:not(.terra)');
    if (wiseBar) wiseBar.style.width = `${pct}%`;
  };

  const bindSlider = (id, key, parseFn) => {
    const el = container.querySelector(id);
    el.addEventListener('input', () => {
      state.budget[key] = parseFn(el.value);
      updateLiveNumbers();
      onStateChange(false);
    });
  };

  bindSlider('#slider-monthly', 'monthlyWiseAud', Number);
  bindSlider('#slider-months', 'monthsToSave', Number);
  bindSlider('#slider-rate', 'eurPerAud', Number);
  bindSlider('#slider-fuel', 'roadFuelTollsEur', Number);

  container.querySelector('#reset-sept-months-btn').addEventListener('click', () => {
    state.budget.monthsToSave = defaultMonths;
    onStateChange(false);
    renderBudgetView(container, state, onStateChange, showToast);
    showToast(`Duration synced to ${defaultMonths} months until Sept 2027`);
  });

  container.querySelector('#deposit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const aud = Number(container.querySelector('#dep-aud').value);
    const note = container.querySelector('#dep-note').value.trim();
    if (!aud || aud <= 0) return;
    state.wiseDeposits.push({
      id: `dep-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      aud,
      note
    });
    onStateChange(false);
    renderBudgetView(container, state, onStateChange, showToast);
    showToast(`Logged ${fmtAud(aud)} to Wise pot`);
  });

  container.querySelectorAll('[data-del-dep]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.wiseDeposits = state.wiseDeposits.filter((d) => d.id !== btn.dataset.delDep);
      onStateChange(false);
      renderBudgetView(container, state, onStateChange, showToast);
    });
  });
}
