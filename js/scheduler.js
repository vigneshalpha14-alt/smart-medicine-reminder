/**
 * scheduler.js - Manages the 4 configurable medicine reminder slots (Morning, Afternoon, Evening, Night).
 */
window.SchedulerManager = (() => {
  let schedules = [];
  let onChangeCallback = null;

  const container = () => document.getElementById("scheduleSlotsContainer");

  function escapeAttr(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function render() {
    container().innerHTML = schedules
      .map(
        (s) => `
      <form class="slot-card" data-slot="${s.slot}">
        <div class="slot-card-header">
          <div>
            <h3>Slot ${s.slot}: ${s.label}</h3>
            <span class="muted-text">Controls LED ${s.slot}</span>
          </div>
          <label class="switch" title="Enable or disable ${s.label} reminder">
            <input type="checkbox" name="enabled" ${s.enabled ? "checked" : ""} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="form-stack">
          <div class="form-group">
            <label for="slot-med-${s.slot}">Medicine Name</label>
            <input
              id="slot-med-${s.slot}"
              name="medicine"
              type="text"
              list="savedMedicinesDatalist"
              value="${escapeAttr(s.medicine)}"
              placeholder="Enter or pick medicine"
              maxlength="40"
              required
            />
          </div>
          <div class="form-group">
            <label for="slot-time-${s.slot}">Reminder Time (24h)</label>
            <input id="slot-time-${s.slot}" name="time" type="time" value="${escapeAttr(s.time)}" required />
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit">Save Slot ${s.slot}</button>
          </div>
        </div>
      </form>`
      )
      .join("");
  }

  async function syncSlotToEsp32(slotObj) {
    if (!SerialManager.isConnected()) return false;
    return SerialManager.sendCommand({
      type: "setSchedule",
      slot: slotObj.slot,
      medicine: slotObj.medicine,
      time: slotObj.time,
      enabled: slotObj.enabled,
    });
  }

  async function syncAllToEsp32() {
    if (!SerialManager.isConnected()) {
      DashboardUI.showToast("Connect ESP32 first to sync schedules to hardware.", "error");
      return;
    }
    for (const s of schedules) {
      await syncSlotToEsp32(s);
    }
    DashboardUI.showToast("All 4 schedules sent to ESP32 NVS memory.", "success");
  }

  function init(onChange) {
    onChangeCallback = onChange;
    schedules = StorageService.getSchedules();
    render();

    container().addEventListener("submit", async (e) => {
      const form = e.target.closest("form.slot-card");
      if (!form) return;
      e.preventDefault();

      const slotNum = Number(form.dataset.slot);
      const medicine = form.elements.medicine.value.trim();
      const time = form.elements.time.value;
      const enabled = form.elements.enabled.checked;

      if (!medicine || !time) return;

      const idx = schedules.findIndex((s) => s.slot === slotNum);
      if (idx !== -1) {
        schedules[idx] = { ...schedules[idx], medicine, time, enabled };
        StorageService.saveSchedules(schedules);
        if (typeof onChangeCallback === "function") onChangeCallback(schedules);

        const sent = await syncSlotToEsp32(schedules[idx]);
        if (sent) {
          DashboardUI.showToast(`Slot ${slotNum} (${schedules[idx].label}) saved & synced to ESP32.`, "success");
        } else {
          DashboardUI.showToast(`Slot ${slotNum} saved locally. Connect ESP32 to sync.`, "success");
        }
      }
    });
  }

  return {
    init,
    syncAllToEsp32,
    getAll: () => schedules.map((s) => ({ ...s })),
    reload() {
      schedules = StorageService.getSchedules();
      render();
    },
  };
})();
