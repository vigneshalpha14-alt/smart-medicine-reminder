# Integration & Testing Checklist

> **Policy:** Only tests that have actually been executed are marked `[x]`. Hardware, COM3 Web Serial, and GitHub Pages tests remain `[ ]` until run on physical hardware and authorized GitHub.

## Automated Local Checks (Completed)
- [x] JavaScript syntax check (`node --check`) passed on all 6 files (`app.js`, `dashboard.js`, `medicines.js`, `scheduler.js`, `serial.js`, `storage.js`)
- [x] Wiring diagram generated as both `docs/wiring-diagram.svg` and `docs/wiring-diagram.png`
- [x] Pin definitions in `firmware/config.h` verified against `docs/pin-mapping.md` and `docs/wiring-diagram.svg`

## Hardware & Browser Integration Tests (Requires Physical ESP32-CAM + Chrome/Edge)
- [ ] Dashboard loads cleanly over `http://localhost` or `https://` in desktop Chrome / Microsoft Edge
- [ ] **Connect ESP32** opens browser port picker and connects to `COM3` at `115200` baud
- [ ] Connection badge stays `Disconnected` until actual port opens, and updates to `Disconnected` if USB is unplugged
- [ ] Serial JSON data is received from ESP32 and logged in Device Control
- [ ] Serial JSON commands are transmitted from dashboard to ESP32
- [ ] Manual LED controls turn on/off **LED 1 (GPIO 13)**, **LED 2 (GPIO 14)**, **LED 3 (GPIO 15)**, and **LED 4 (GPIO 2)** independently on the breadboard
- [ ] Wi-Fi credentials provisioned via Settings connect ESP32 to 2.4 GHz Wi-Fi and synchronize NTP time
- [ ] All 4 medicine reminder slots trigger at their scheduled `HH:MM` time
- [ ] No duplicate reminder triggering occurs within the same scheduled minute
- [ ] Acknowledge Alert turns off the active LED and updates history as **Acknowledged**; Confirm Intake marks it **Confirmed Intake**
- [ ] Wi-Fi automatically reconnects after temporary router disconnection
- [ ] Saved schedules survive ESP32 reboot/power-cycle (NVS `Preferences`)
- [ ] Dashboard handles browser refresh (localStorage) and USB disconnection gracefully
