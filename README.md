# IoT-Based Smart Medicine Reminder and Storage System Using ESP32-CAM

A complete, static-hosted IoT college mini-project combining an **ESP32-CAM** (used strictly as a Wi-Fi microcontroller with the camera disabled) and a modern **Web Serial API** medical dashboard hosted on **GitHub Pages**.

---

## Key Features

- **No Backend Required:** Pure HTML5, CSS3, and vanilla JavaScript static dashboard hosted on GitHub Pages (HTTPS).
- **Direct Browser-to-ESP32 USB Link:** Uses the **Web Serial API** (`navigator.serial.requestPort()`) at `115200` baud with newline-delimited JSON — select `COM3` (or your assigned port) directly in Chrome or Microsoft Edge.
- **4-Slot Medicine Storage Box:** Configurable **Morning, Afternoon, Evening, and Night** compartments, each linked to an independent white LED (`LED 1`–`LED 4`).
- **Wi-Fi NTP Time Sync (No RTC Module Required):** ESP32-CAM connects independently to Wi-Fi and synchronizes time via NTP (`pool.ntp.org`), with safe NVS credential provisioning over USB Serial.
- **Persistent Schedules:** Schedules survive ESP32 reboots via ESP32 `Preferences` (NVS) and dashboard data persists in `localStorage`.
- **Distinct Intake Tracking:** Separates **Triggered**, **Acknowledged (Alert Silenced)**, and **Confirmed Intake (Taken)** in Reminder History.
- **Camera-Free Operation:** Camera hardware is intentionally unused and never initialized.

---

## Hardware Requirements

1. **ESP32-CAM module** × 1 *(camera unused)*
2. **ESP32-CAM-MB USB programmer** × 1
3. **White LEDs** × 4
4. **2200 Ω (2.2 kΩ) resistors** × 4
5. **Breadboard** × 1
6. **Jumper wires** × 1 set
7. **Micro-USB cable** × 1
8. **5V USB power supply**
9. **Cardboard medicine storage box** (4 compartments)

---

## Wiring Diagram & Pin Mapping

![Hardware Wiring Diagram](docs/wiring-diagram.png)

| Slot | LED | ESP32-CAM GPIO | Resistor | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Slot 1 | LED 1 – Morning | `GPIO 13` | 2200 Ω | Safe output (SD card unused) |
| Slot 2 | LED 2 – Afternoon | `GPIO 14` | 2200 Ω | Safe output (SD card unused) |
| Slot 3 | LED 3 – Evening | `GPIO 15` | 2200 Ω | Boot-strapping pin (wire active-HIGH to GND) |
| Slot 4 | LED 4 – Night | `GPIO 2` | 2200 Ω | Boot-strapping pin (wire active-HIGH to GND) |

See [docs/pin-mapping.md](docs/pin-mapping.md) and [docs/hardware-guide.md](docs/hardware-guide.md) for full wiring instructions and boot-strapping safety rules.

---

## Installation & Setup

### 1. Flash the ESP32-CAM Firmware
1. Open `firmware/medicine_reminder/medicine_reminder.ino` in **Arduino IDE**.
2. Install **esp32 by Espressif Systems** in *Boards Manager*.
3. Select **Tools → Board → ESP32 Arduino → AI Thinker ESP32-CAM**.
4. Select your port (e.g., `COM3`) and set **Upload Speed: 115200**.
5. Click **Upload**.
6. **Close Arduino Serial Monitor** before connecting from the web browser.

### 2. Connect from the Web Dashboard
1. Open the dashboard in **desktop Google Chrome or Microsoft Edge** over **HTTPS** (GitHub Pages) or `http://localhost`.
2. Click **Connect ESP32** and select `COM3` (your ESP32-CAM-MB port) from the browser dialog.
3. Go to **Settings → Wi-Fi Configuration** and send your 2.4 GHz Wi-Fi SSID and password over USB Serial to store them safely in ESP32 NVS.
4. Configure your medicines in **Medicines** and your 4 time slots in **Reminder Slots**.

---

## Serial JSON Protocol (`115200` baud, newline-delimited)

**Dashboard → ESP32:**
```json
{"type":"setSchedule","slot":1,"medicine":"Medicine A","time":"08:00","enabled":true}
{"type":"ledTest","led":1,"state":true}
{"type":"acknowledge","slot":1}
{"type":"getStatus"}
{"type":"syncTime"}
{"type":"setWifi","ssid":"YourSSID","password":"YourPassword"}
```

**ESP32 → Dashboard:**
```json
{"type":"status","connected":true,"leds":[false,false,false,false],"wifiConnected":true,"timeSynced":true}
{"type":"reminder","slot":1,"medicine":"Medicine A","time":"08:00"}
{"type":"time","synchronized":true,"currentTime":"08:00"}
{"type":"error","message":"..."}
```

---

## Project Structure

```text
smart-medicine-reminder/
├── index.html
├── README.md
├── .gitignore
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── serial.js
│   ├── medicines.js
│   ├── scheduler.js
│   ├── dashboard.js
│   └── storage.js
├── firmware/
│   └── medicine_reminder/
│       ├── medicine_reminder.ino
│       ├── config.h
│       ├── led_control.h
│       ├── wifi_manager.h
│       ├── time_manager.h
│       ├── serial_manager.h
│       └── schedule_manager.h
├── docs/
│   ├── wiring-diagram.svg
│   ├── wiring-diagram.png
│   ├── pin-mapping.md
│   ├── hardware-guide.md
│   ├── development-checklist.md
│   └── testing-checklist.md
└── .github/
    └── workflows/
        └── deploy.yml
```
