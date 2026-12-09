# Development Checklist — Smart Medicine Reminder & Storage System

## Stage 1 – Project Setup
- [x] Inspect workspace (`C:\Users\ASUS\.gemini\antigravity\scratch`)
- [x] Create `smart-medicine-reminder/` folder structure (`css/`, `js/`, `firmware/`, `docs/`, `.github/workflows/`)
- [x] Initialize Git repository (`main` branch)
- [x] Create `.gitignore` protecting credentials and build artifacts
- [x] Create development checklist

## Stage 2 – Dashboard Frontend
- [ ] Build responsive medical-tech `index.html` and `css/style.css`
- [ ] Implement `js/storage.js` (localStorage persistence for medicines, schedules, history, settings)
- [ ] Implement `js/medicines.js` (CRUD for medicines)
- [ ] Implement `js/scheduler.js` (4 configurable slots: Morning, Afternoon, Evening, Night)
- [ ] Implement `js/dashboard.js` (metrics, next reminder, history, settings)
- [ ] Implement `js/app.js` (navigation, UI bindings, live clock, integration)

## Stage 3 – ESP32 Firmware
- [ ] `firmware/config.h` (verified ESP32-CAM GPIO pins, boot-strapping notes, baud rate, NTP settings)
- [ ] `firmware/led_control.h` (4 independent LEDs + optional buzzer support, non-blocking `millis()` timer)
- [ ] `firmware/wifi_manager.h` (non-blocking Wi-Fi connect/reconnect, safe NVS credential storage via Serial or `secrets.h`)
- [ ] `firmware/time_manager.h` (NTP sync, timezone support, `HH:MM` formatting)
- [ ] `firmware/schedule_manager.h` (4 slots persisted in ESP32 Preferences/NVS, duplicate-trigger prevention)
- [ ] `firmware/serial_manager.h` (newline-delimited JSON parser/emitter, validation, error responses)
- [ ] `firmware/medicine_reminder.ino` (main non-blocking loop, no camera initialization)

## Stage 4 – Browser Web Serial Connection
- [ ] Implement `js/serial.js` using `navigator.serial.requestPort()`
- [ ] Support port selection (e.g. COM3) at 115200 baud, no hardcoded port
- [ ] Real Connected/Disconnected status, error & USB disconnect handling
- [ ] Unsupported browser warning (non-Chrome/Edge or insecure context)
- [ ] Bidirectional newline-delimited JSON command/response handling

## Stage 5 – Hardware Documentation & Wiring Diagrams
- [ ] Verify ESP32-CAM pinout & boot-strapping constraints (GPIO 2, GPIO 15, etc.)
- [ ] Generate `docs/wiring-diagram.svg` and `docs/wiring-diagram.png`
- [ ] Create `docs/pin-mapping.md` and `docs/hardware-guide.md`

## Stage 6 & 7 – Integration & Testing
- [ ] Verify frontend syntax and local HTTP server rendering
- [ ] Create `docs/testing-checklist.md` (leave hardware/browser tests unchecked until physically run)

## Stage 8 & 9 – GitHub Repository & GitHub Pages Deployment
- [ ] Write comprehensive `README.md`
- [ ] Create `.github/workflows/deploy.yml`
- [ ] Request user GitHub authorization before pushing
- [ ] Push repository and verify GitHub Pages HTTPS deployment
