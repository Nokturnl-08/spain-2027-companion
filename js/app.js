import { TRIP_META } from './data.js';
import {
  exportStateJson,
  getDefaultState,
  importStateJson,
  loadState,
  saveState
} from './storage.js';
import { invalidateMapSize, renderMapView } from './map-view.js';
import { renderBudgetView } from './budget-view.js';
import { renderBookingsView } from './bookings-view.js';
import { renderFlightsView } from './flights-view.js';

let state = loadState();
let activeTab = 'map';
let deferredInstallPrompt = null;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

function updateHeaderCountdown() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dep = new Date(`${TRIP_META.departureDate}T00:00:00`);
  const days = Math.max(0, Math.ceil((dep - today) / (1000 * 60 * 60 * 24)));
  const numEl = document.querySelector('#header-countdown .countdown-num');
  if (numEl) numEl.textContent = String(days);
}

function handleStateChange(rerenderAll = false) {
  saveState(state);
  if (rerenderAll) renderActiveTab(true);
}

function renderActiveTab(force = false) {
  const mapEl = document.getElementById('view-map');
  const budgetEl = document.getElementById('view-budget');
  const bookingsEl = document.getElementById('view-bookings');
  const flightsEl = document.getElementById('view-flights');

  if (activeTab === 'map') {
    if (force || !mapEl.dataset.rendered) {
      renderMapView(mapEl, state, handleStateChange);
      mapEl.dataset.rendered = '1';
    }
    invalidateMapSize();
  } else if (activeTab === 'budget') {
    renderBudgetView(budgetEl, state, handleStateChange, showToast);
  } else if (activeTab === 'bookings') {
    renderBookingsView(bookingsEl, state, handleStateChange, showToast);
  } else if (activeTab === 'flights') {
    renderFlightsView(flightsEl, state, handleStateChange, showToast);
  }
}

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('is-active', v.id === `view-${tab}`);
  });
  renderActiveTab(false);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function initBackupModal() {
  const modal = document.getElementById('backup-modal');
  const openBtn = document.getElementById('backup-btn');
  const closeBtn = document.getElementById('close-backup-modal');
  const exportBtn = document.getElementById('export-json-btn');
  const importInput = document.getElementById('import-json-input');
  const resetBtn = document.getElementById('reset-state-btn');
  const sheetLink = document.getElementById('sheet-link');

  sheetLink.href = TRIP_META.googleSheetUrl;

  openBtn.addEventListener('click', () => modal.showModal());
  closeBtn.addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
  });

  exportBtn.addEventListener('click', () => {
    exportStateJson(state);
    showToast('Downloaded Spain 2027 JSON backup');
  });

  importInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      state = await importStateJson(file);
      modal.close();
      renderActiveTab(true);
      showToast('Backup restored successfully');
    } catch {
      showToast('Invalid JSON backup file');
    } finally {
      importInput.value = '';
    }
  });

  resetBtn.addEventListener('click', () => {
    if (!confirm('Reset all ticked bookings, Wise deposits, and notes back to defaults?')) return;
    state = getDefaultState();
    saveState(state);
    modal.close();
    renderActiveTab(true);
    showToast('Reset to default Spain 2027 plan');
  });
}

function initPwaSupport() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const installBtn = document.getElementById('install-pwa-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtn.hidden = false;
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      installBtn.hidden = true;
      showToast('Installing Spain 2027 to your home screen!');
    }
    deferredInstallPrompt = null;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateHeaderCountdown();
  initBackupModal();
  initPwaSupport();

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  renderActiveTab(true);
});
