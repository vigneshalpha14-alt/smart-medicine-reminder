/**
 * storage.js - LocalStorage persistence for medicines, 4 reminder slots, history, and settings.
 * Note: Wi-Fi credentials are NEVER stored in localStorage.
 */
window.StorageService = (() => {
  const KEYS = {
    MEDICINES: "smr_medicines_v1",
    SCHEDULES: "smr_schedules_v1",
    HISTORY: "smr_history_v1",
    SETTINGS: "smr_settings_v1",
  };

  const DEFAULT_SCHEDULES = [
    { slot: 1, label: "Morning", medicine: "Vitamin D3", time: "08:00", enabled: false },
    { slot: 2, label: "Afternoon", medicine: "Paracetamol 500mg", time: "13:00", enabled: false },
    { slot: 3, label: "Evening", medicine: "Metformin", time: "18:30", enabled: false },
    { slot: 4, label: "Night", medicine: "Atorvastatin", time: "21:30", enabled: false },
  ];

  const DEFAULT_SETTINGS = {
    ledDurationSec: 60,
    timezoneOffsetHours: 5.5,
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  return {
    getMedicines() {
      return readJson(KEYS.MEDICINES, []);
    },
    saveMedicines(list) {
      writeJson(KEYS.MEDICINES, list);
    },

    getSchedules() {
      const saved = readJson(KEYS.SCHEDULES, DEFAULT_SCHEDULES);
      return DEFAULT_SCHEDULES.map((def) => {
        const found = saved.find((s) => Number(s.slot) === def.slot);
        return found ? { ...def, ...found, slot: def.slot, label: def.label } : { ...def };
      });
    },
    saveSchedules(slots) {
      writeJson(KEYS.SCHEDULES, slots);
    },

    getHistory() {
      return readJson(KEYS.HISTORY, []);
    },
    saveHistory(entries) {
      writeJson(KEYS.HISTORY, entries.slice(0, 100));
    },

    getSettings() {
      return { ...DEFAULT_SETTINGS, ...readJson(KEYS.SETTINGS, DEFAULT_SETTINGS) };
    },
    saveSettings(settings) {
      writeJson(KEYS.SETTINGS, settings);
    },

    resetAll() {
      Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    },
  };
})();
