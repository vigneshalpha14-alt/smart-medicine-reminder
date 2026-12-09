/**
 * dashboard.js - Renders Home metrics, Device Control LEDs, Reminder History, and Toasts.
 */
window.DashboardUI = (() => {
  const SLOT_LABELS = ["Morning", "Afternoon", "Evening", "Night"];
  let ledStates = [false, false, false, false];
  let history = [];
  let activeReminder = null;

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = String(str);
    return div.innerHTML;
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  function renderHomeStats(medicines, schedules, isConnected) {
    const enabledSlots = schedules.filter((s) => s.enabled);
    const completedCount = history.filter((h) => h.status === "confirmed").length;

    document.getElementById("statTotalMedicines").textContent = medicines.length;
    document.getElementById("statUpcomingReminders").textContent = enabledSlots.length;
    document.getElementById("statCompletedReminders").textContent = completedCount;

    const espStatEl = document.getElementById("statEspStatus");
    espStatEl.textContent = isConnected ? "Connected" : "Disconnected";
    espStatEl.className = `stat-value ${isConnected ? "status-text-connected" : "status-text-disconnected"}`;

    renderNextReminder(enabledSlots);
    renderHomeSlotsOverview(schedules);
  }

  function renderNextReminder(enabledSlots) {
    const badge = document.getElementById("nextReminderSlotBadge");
    const content = document.getElementById("nextReminderContent");

    if (enabledSlots.length === 0) {
      badge.textContent = "No active slot";
      content.innerHTML = `<p class="muted-text">Enable a reminder slot in Reminder Slots to see your next scheduled dose.</p>`;
      return;
    }

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const sorted = enabledSlots
      .map((s) => {
        const [hh, mm] = s.time.split(":").map(Number);
        const mins = hh * 60 + mm;
        const delta = mins >= nowMinutes ? mins - nowMinutes : mins + 1440 - nowMinutes;
        return { ...s, delta };
      })
      .sort((a, b) => a.delta - b.delta);

    const next = sorted[0];
    const hrsLeft = Math.floor(next.delta / 60);
    const minsLeft = next.delta % 60;
    const isTomorrow = next.delta + nowMinutes >= 1440;

    badge.textContent = `Slot ${next.slot} • ${next.label}`;
    content.innerHTML = `
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <h4 style="font-size:1.25rem;margin-bottom:4px;">${escapeHtml(next.medicine)}</h4>
          <p class="muted-text">Scheduled for <strong>${escapeHtml(next.time)}</strong> ${isTomorrow ? "(Tomorrow)" : "(Today)"}</p>
        </div>
        <span class="badge badge-blue">In ${hrsLeft}h ${minsLeft}m</span>
      </div>`;
  }

  function renderHomeSlotsOverview(schedules) {
    const grid = document.getElementById("homeSlotsOverview");
    grid.innerHTML = schedules
      .map(
        (s) => `
      <div class="slot-mini-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <h4>${escapeHtml(s.label)}</h4>
          <span class="badge ${s.enabled ? "badge-green" : ""}">${s.enabled ? "Enabled" : "Off"}</span>
        </div>
        <div class="slot-mini-time">${escapeHtml(s.time)}</div>
        <div class="muted-text" style="margin-top:4px;">${escapeHtml(s.medicine || "Unassigned")}</div>
      </div>`
      )
      .join("");
  }

  function renderLedControls(isConnected) {
    const grid = document.getElementById("ledControlGrid");
    const allOffBtn = document.getElementById("allLedsOffBtn");
    const hint = document.getElementById("ledControlHint");

    allOffBtn.disabled = !isConnected;
    hint.textContent = isConnected
      ? "ESP32 connected. Click ON/OFF to test each compartment LED on real hardware."
      : "Connect ESP32 via USB Serial (115200 baud) to enable manual LED controls.";

    grid.innerHTML = SLOT_LABELS.map((label, idx) => {
      const ledNum = idx + 1;
      const isOn = Boolean(ledStates[idx]);
      return `
      <div class="led-box">
        <div class="led-box-top">
          <div>
            <strong>LED ${ledNum} &ndash; ${label}</strong>
            <div class="muted-text">Status: <strong>${isOn ? "ON" : "OFF"}</strong></div>
          </div>
          <span class="led-indicator ${isOn ? "on" : ""}" aria-label="LED ${ledNum} is ${isOn ? "ON" : "OFF"}"></span>
        </div>
        <div class="led-actions">
          <button class="btn btn-sm btn-primary" data-led="${ledNum}" data-state="true" type="button" ${isConnected ? "" : "disabled"}>Turn ON</button>
          <button class="btn btn-sm btn-secondary" data-led="${ledNum}" data-state="false" type="button" ${isConnected ? "" : "disabled"}>Turn OFF</button>
          <button class="btn btn-sm btn-success" data-test-reminder="${ledNum}" type="button" ${isConnected ? "" : "disabled"}>Test Alert</button>
        </div>
      </div>`;
    }).join("");
  }

  function updateLedStates(newStates, isConnected) {
    if (Array.isArray(newStates) && newStates.length === 4) {
      ledStates = newStates.map(Boolean);
      renderLedControls(isConnected);
    }
  }

  function appendSerialLog(direction, text) {
    const log = document.getElementById("serialLogOutput");
    const line = document.createElement("div");
    line.className = `serial-log-line ${direction}`;
    const time = new Date().toLocaleTimeString();
    line.textContent = `[${time}] ${direction.toUpperCase()}: ${text}`;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  function renderHistory() {
    const tbody = document.getElementById("historyTableBody");
    if (history.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="muted-text">No reminder events recorded yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = history
      .map((entry) => {
        let badgeHtml = `<span class="badge badge-red">Triggered (Pending)</span>`;
        let actionHtml = `
          <button class="btn btn-sm btn-secondary" data-hist-action="ack" data-id="${entry.id}" type="button">Acknowledge</button>
          <button class="btn btn-sm btn-success" data-hist-action="confirm" data-id="${entry.id}" type="button">Confirm Intake</button>`;

        if (entry.status === "acknowledged") {
          badgeHtml = `<span class="badge badge-amber">Acknowledged (Alert Silenced)</span>`;
          actionHtml = `<button class="btn btn-sm btn-success" data-hist-action="confirm" data-id="${entry.id}" type="button">Confirm Intake</button>`;
        } else if (entry.status === "confirmed") {
          badgeHtml = `<span class="badge badge-green">Confirmed Intake (Taken)</span>`;
          actionHtml = `<span class="muted-text">Completed</span>`;
        }

        return `
        <tr>
          <td><strong>${escapeHtml(entry.medicine)}</strong></td>
          <td>Slot ${entry.slot} (${escapeHtml(SLOT_LABELS[entry.slot - 1] || "")})</td>
          <td>${escapeHtml(entry.scheduledTime)}</td>
          <td>${escapeHtml(entry.activatedAt)}</td>
          <td>${badgeHtml}</td>
          <td><div class="form-actions">${actionHtml}</div></td>
        </tr>`;
      })
      .join("");
  }

  function recordReminderEvent(slot, medicine, scheduledTime) {
    const entry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      slot,
      medicine,
      scheduledTime,
      activatedAt: new Date().toLocaleString(),
      status: "triggered",
    };
    history.unshift(entry);
    StorageService.saveHistory(history);
    renderHistory();

    activeReminder = entry;
    const banner = document.getElementById("activeReminderBanner");
    document.getElementById("activeReminderTitle").textContent = `Reminder: ${medicine} (Slot ${slot} - ${SLOT_LABELS[slot - 1] || ""})`;
    document.getElementById("activeReminderDetails").textContent = `Scheduled for ${scheduledTime}. LED ${slot} is active on ESP32.`;
    banner.classList.remove("hidden");
  }

  async function updateHistoryStatus(id, newStatus) {
    const idx = history.findIndex((h) => h.id === id);
    if (idx === -1) return;
    history[idx].status = newStatus;
    StorageService.saveHistory(history);
    renderHistory();

    if (SerialManager.isConnected()) {
      await SerialManager.sendCommand({ type: "acknowledge", slot: history[idx].slot });
    }
    if (activeReminder && activeReminder.id === id) {
      document.getElementById("activeReminderBanner").classList.add("hidden");
      activeReminder = null;
    }
  }

  function init(onHistoryUpdate) {
    history = StorageService.getHistory();
    renderHistory();
    renderLedControls(false);

    document.getElementById("ledControlGrid").addEventListener("click", async (e) => {
      const testBtn = e.target.closest("button[data-test-reminder]");
      if (testBtn) {
        const slot = Number(testBtn.dataset.testReminder);
        await SerialManager.sendCommand({ type: "testReminder", slot });
        return;
      }
      const btn = e.target.closest("button[data-led]");
      if (!btn) return;
      const led = Number(btn.dataset.led);
      const state = btn.dataset.state === "true";
      await SerialManager.sendCommand({ type: "ledTest", led, state });
    });

    document.getElementById("allLedsOffBtn").addEventListener("click", async () => {
      for (let i = 1; i <= 4; i++) {
        await SerialManager.sendCommand({ type: "ledTest", led: i, state: false });
      }
    });

    document.getElementById("clearSerialLogBtn").addEventListener("click", () => {
      document.getElementById("serialLogOutput").innerHTML = "";
    });

    document.getElementById("clearHistoryBtn").addEventListener("click", () => {
      history = [];
      StorageService.saveHistory(history);
      renderHistory();
      if (typeof onHistoryUpdate === "function") onHistoryUpdate();
      showToast("Reminder history cleared.", "success");
    });

    document.getElementById("historyTableBody").addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-hist-action]");
      if (!btn) return;
      const { histAction, id } = btn.dataset;
      await updateHistoryStatus(id, histAction === "ack" ? "acknowledged" : "confirmed");
      if (typeof onHistoryUpdate === "function") onHistoryUpdate();
    });

    document.getElementById("ackReminderBtn").addEventListener("click", async () => {
      if (!activeReminder) return;
      await updateHistoryStatus(activeReminder.id, "acknowledged");
      if (typeof onHistoryUpdate === "function") onHistoryUpdate();
      showToast("Reminder acknowledged. ESP32 LED turned off.", "success");
    });

    document.getElementById("confirmIntakeBtn").addEventListener("click", async () => {
      if (!activeReminder) return;
      await updateHistoryStatus(activeReminder.id, "confirmed");
      if (typeof onHistoryUpdate === "function") onHistoryUpdate();
      showToast("Medicine intake confirmed!", "success");
    });
  }

  return {
    init,
    showToast,
    renderHomeStats,
    renderLedControls,
    updateLedStates,
    appendSerialLog,
    recordReminderEvent,
    reloadHistory() {
      history = StorageService.getHistory();
      renderHistory();
    },
  };
})();
