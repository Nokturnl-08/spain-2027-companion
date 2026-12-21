import { DEFAULT_BOOKINGS, DEFAULT_BUDGET_CONFIG } from './data.js';

const STORAGE_KEY = 'spain2027_companion_state_v1';

export function getDefaultState() {
  const bookings = {};
  for (const item of DEFAULT_BOOKINGS) {
    bookings[item.id] = {
      done: false,
      actualAud: null,
      confirmation: '',
      notes: ''
    };
  }
  return {
    version: 1,
    budget: { ...DEFAULT_BUDGET_CONFIG },
    wiseDeposits: [],
    bookings,
    flightBudgetCapAud: 2000,
    stopNotes: {}
  };
}

export function loadState() {
  const defaults = getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      budget: { ...defaults.budget, ...(parsed.budget || {}) },
      bookings: { ...defaults.bookings, ...(parsed.bookings || {}) },
      wiseDeposits: Array.isArray(parsed.wiseDeposits) ? parsed.wiseDeposits : [],
      stopNotes: parsed.stopNotes && typeof parsed.stopNotes === 'object' ? parsed.stopNotes : {}
    };
  } catch {
    return defaults;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist state to localStorage:', err);
  }
}

export function exportStateJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `spain-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importStateJson(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid backup format');
        }
        const merged = {
          ...getDefaultState(),
          ...parsed,
          budget: { ...getDefaultState().budget, ...(parsed.budget || {}) },
          bookings: { ...getDefaultState().bookings, ...(parsed.bookings || {}) }
        };
        saveState(merged);
        resolve(merged);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}
