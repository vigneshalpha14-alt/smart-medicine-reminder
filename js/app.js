/**
 * app.js - Main application entry point, navigation, clock, and module wiring.
 */
document.addEventListener("DOMContentLoaded", () => {
  const navItems = document.querySelectorAll(".nav-item[data-section]");
  const sections = document.querySelectorAll(".view-section");
  const sidebar = document.getElementById("sidebar");

  function switchSection(sectionId) {
    navItems.forEach((btn) => btn.classList.toggle("active", btn.dataset.section === sectionId));
    sections.forEach((sec) => sec.classList.toggle("active", sec.id === `section-${sectionId}`));
    sidebar.classList.remove("open");
  }

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => switchSection(btn.dataset.section));
  });

  const initialHash = window.location.hash.replace("#", "");
  if (["home", "medicines", "schedules", "device", "history", "settings"].includes(initialHash)) {
    switchSection(initialHash);
  }

  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  function refreshHome() {
    DashboardUI.renderHomeStats(
      MedicineManager.getAll(),
      SchedulerManager.getAll(),
      SerialManager.isConnected()
    );
  }

  function updateClocks() {
    const now = new Date();
    const dateStr = now.toLocaleDateString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    const timeStr = now.toLocaleTimeString();
    document.getElementById("topbarClock").textContent = `${dateStr} • ${timeStr}`;
    document.getElementById("homeBigTime").textContent = timeStr;
    document.getElementById("homeBigDate").textContent = dateStr;
    document.getElementById("settingsBrowserTime").textContent = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  function updateConnectionUI(connected) {
    const badge = document.getElementById("connectionBadge");
    const statusText = document.getElementById("connectionStatusText");
    const connectBtn = document.getElementById("connectBtn");
    const disconnectBtn = document.getElementById("disconnectBtn");
    const settingsConnectBtn = document.getElementById("settingsConnectBtn");
    const settingsDisconnectBtn = document.getElementById("settingsDisconnectBtn");
    const deviceConnBadge = document.getElementById("deviceConnBadge");

    badge.className = `connection-pill ${connected ? "connected" : "disconnected"}`;
    statusText.textContent = connected ? "Connected" : "Disconnected";

    connectBtn.classList.toggle("hidden", connected);
    disconnectBtn.classList.toggle("hidden", !connected);
    settingsConnectBtn.classList.toggle("hidden", connected);
    settingsDisconnectBtn.classList.toggle("hidden", !connected);

    deviceConnBadge.textContent = connected ? "Connected" : "Disconnected";
    deviceConnBadge.className = `badge ${connected ? "badge-green" : "badge-red"}`;

    document.getElementById("deviceCurrentState").textContent = connected
      ? "Serial link active (115200 baud)"
      : "Not connected";
    document.getElementById("sendWifiBtn").disabled = !connected;
    document.getElementById("requestTimeSyncBtn").disabled = !connected;

    if (!connected) {
      DashboardUI.updateLedStates([false, false, false, false], false);
    } else {
      DashboardUI.renderLedControls(true);
    }
    refreshHome();
  }

  function handleIncomingJson(msg) {
    document.getElementById("lastSerialMessage").textContent = JSON.stringify(msg);

    switch (msg.type) {
      case "status":
        if (Array.isArray(msg.leds)) {
          DashboardUI.updateLedStates(msg.leds, SerialManager.isConnected());
        }
        if (typeof msg.wifiConnected === "boolean") {
          document.getElementById("deviceNtpStatus").textContent = msg.wifiConnected
            ? `Wi-Fi Connected${msg.timeSynced ? " • NTP Synced" : " • Syncing NTP..."}`
            : "Wi-Fi Disconnected";
        }
        break;

      case "reminder":
        DashboardUI.recordReminderEvent(msg.slot, msg.medicine, msg.time);
        refreshHome();
        DashboardUI.showToast(`Medicine Reminder: ${msg.medicine} (Slot ${msg.slot})`, "info");
        break;

      case "time": {
        const synced = Boolean(msg.synchronized);
        const ntpBadge = document.getElementById("ntpSyncBadge");
        const settingsBadge = document.getElementById("settingsNtpBadge");
        ntpBadge.textContent = synced ? "ESP32 NTP: Synced" : "ESP32 NTP: Not Synced";
        ntpBadge.className = `badge ${synced ? "badge-green" : "badge-amber"}`;
        settingsBadge.textContent = synced ? "Synced" : "Not Synced";
        settingsBadge.className = `badge ${synced ? "badge-green" : "badge-amber"}`;

        const reported = msg.currentTime || "--:--";
        document.getElementById("settingsEspTime").textContent = reported;
        document.getElementById("espTimeComparison").textContent = synced
          ? `ESP32 NTP Time: ${reported}`
          : "ESP32 waiting for Wi-Fi NTP synchronization...";
        break;
      }

      case "error":
        DashboardUI.showToast(`ESP32 Error: ${msg.message || "Invalid command"}`, "error");
        break;

      case "info":
        if (msg.message) DashboardUI.showToast(msg.message, "success");
        break;
    }
  }

  // Initialize modules
  MedicineManager.init(refreshHome);
  SchedulerManager.init(refreshHome);
  DashboardUI.init(refreshHome);
  SerialManager.init({
    onConnectionChange: updateConnectionUI,
    onJsonMessage: handleIncomingJson,
    onLog: (dir, text) => DashboardUI.appendSerialLog(dir, text),
    onError: (errMsg) => {
      const banner = document.getElementById("serialAlertBanner");
      document.getElementById("serialAlertText").textContent = errMsg;
      banner.classList.remove("hidden");
    },
  });

  // Load settings into form
  const settings = StorageService.getSettings();
  document.getElementById("ledDurationInput").value = settings.ledDurationSec;
  document.getElementById("timezoneOffsetInput").value = settings.timezoneOffsetHours;

  // Bind global buttons
  document.getElementById("connectBtn").addEventListener("click", () => SerialManager.connect());
  document.getElementById("settingsConnectBtn").addEventListener("click", () => SerialManager.connect());
  document.getElementById("disconnectBtn").addEventListener("click", () => SerialManager.disconnect());
  document.getElementById("settingsDisconnectBtn").addEventListener("click", () => SerialManager.disconnect());

  document.getElementById("closeSerialAlert").addEventListener("click", () => {
    document.getElementById("serialAlertBanner").classList.add("hidden");
  });

  document.getElementById("syncAllSchedulesBtn").addEventListener("click", () => SchedulerManager.syncAllToEsp32());
  document.getElementById("homeSyncSchedulesBtn").addEventListener("click", () => SchedulerManager.syncAllToEsp32());

  document.getElementById("requestTimeSyncBtn").addEventListener("click", async () => {
    await SerialManager.sendCommand({ type: "syncTime" });
    DashboardUI.showToast("Requested NTP time status from ESP32.", "info");
  });

  document.getElementById("wifiConfigForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ssid = document.getElementById("wifiSsid").value.trim();
    const password = document.getElementById("wifiPassword").value;
    if (!ssid) return;
    const sent = await SerialManager.sendCommand({ type: "setWifi", ssid, password });
    if (sent) {
      DashboardUI.showToast("Wi-Fi credentials sent to ESP32 NVS.", "success");
      document.getElementById("wifiPassword").value = "";
    }
  });

  document.getElementById("dashboardSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ledDurationSec = Number(document.getElementById("ledDurationInput").value) || 60;
    const timezoneOffsetHours = Number(document.getElementById("timezoneOffsetInput").value);
    StorageService.saveSettings({ ledDurationSec, timezoneOffsetHours });
    if (SerialManager.isConnected()) {
      await SerialManager.sendCommand({
        type: "setConfig",
        ledDurationSec,
        tzOffsetSec: Math.round(timezoneOffsetHours * 3600),
      });
    }
    DashboardUI.showToast("Preferences saved.", "success");
  });

  document.getElementById("resetLocalDataBtn").addEventListener("click", () => {
    if (confirm("Reset all locally saved medicines, schedules, and history?")) {
      StorageService.resetAll();
      MedicineManager.reload();
      SchedulerManager.reload();
      DashboardUI.reloadHistory();
      refreshHome();
      DashboardUI.showToast("Local dashboard data reset.", "success");
    }
  });

  updateClocks();
  setInterval(updateClocks, 1000);
  updateConnectionUI(false);
});
