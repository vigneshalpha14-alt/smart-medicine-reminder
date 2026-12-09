# Hardware Assembly & Wiring Guide

## 1. Bill of Materials (Available Components)

| Qty | Component | Purpose |
| :---: | :--- | :--- |
| 1 | **ESP32-CAM Module** | Main Wi-Fi + NVS microcontroller (camera disabled/unused) |
| 1 | **ESP32-CAM-MB USB Programmer** | USB-to-Serial bridge (CH340) + auto-reset/flash circuitry + 5V power |
| 4 | **White LEDs (5mm)** | Visual compartment indicators (Morning, Afternoon, Evening, Night) |
| 4 | **2200 Ω (2.2 kΩ) Resistors** | Individual current-limiting resistors (one per LED) |
| 1 | **Breadboard** | Solderless prototyping base for LEDs, resistors, and common GND rail |
| 1 set | **Jumper Wires** | Male-to-Male / Female-to-Male connections |
| 1 | **Micro-USB Cable** | Connects ESP32-CAM-MB to PC (COM3 / Web Serial + power) |
| 1 | **5V Power Supply** | Optional standalone USB 5V adapter when running offline after scheduling |
| 1 | **Cardboard Medicine Storage Box** | 4-compartment physical enclosure with 1 LED mounted per compartment |

> **Note on Resistors:** With a 3.3V GPIO and a white LED ($V_f \approx 2.8\text{–}3.0\text{ V}$), a `2200 Ω` resistor limits current safely to $\sim 0.14\text{–}0.23\text{ mA}$ (dimly visible indoors, completely safe for the ESP32-CAM pins). If you need higher brightness later, you can swap for `220 Ω – 330 Ω` resistors.

---

## 2. Individual LED Connection (Repeat 4 Times)

```
ESP32-CAM GPIO (13, 14, 15, or 2)
       │
       ▼
[ 2200 Ω Resistor ]
       │
       ▼
  LED Anode (+)  [Longer leg]
  LED Cathode (-) [Shorter leg / flat edge]
       │
       ▼
Breadboard Common GND Rail (──) ──► ESP32-CAM GND Pin
```

---

## 3. Two-Step Setup: Flashing vs. Breadboard + Web Serial

Because the **ESP32-CAM-MB** has female headers that cover the ESP32-CAM's male pins when stacked together, use this two-step workflow:

### Step A — Flash the Firmware (Stacked on ESP32-CAM-MB)
1. **Seat the ESP32-CAM** directly into the **ESP32-CAM-MB** female headers (align the USB port and pins carefully).
2. Connect the Micro-USB cable to your PC (`COM3`).
3. Flash `firmware/medicine_reminder/medicine_reminder.ino` in Arduino IDE (`AI Thinker ESP32-CAM`, `115200` baud).
4. **Close Arduino Serial Monitor** and unplug the USB cable.

### Step B — Breadboard Wiring + Live COM3 Web Serial
1. **Remove the ESP32-CAM** from the ESP32-CAM-MB and place the ESP32-CAM onto the **breadboard** (straddling the center gap so each side's pins have accessible breadboard rows).
2. **Bridge USB Serial (`COM3`) & 5V Power** from the **ESP32-CAM-MB** female headers to the **ESP32-CAM** on the breadboard using **4 jumper wires**:
   - `ESP32-CAM-MB 5V` → `ESP32-CAM 5V`
   - `ESP32-CAM-MB GND` → `ESP32-CAM GND` → `Breadboard Common GND Rail (-)`
   - `ESP32-CAM-MB U0T (TX)` → `ESP32-CAM U0R (RX)` *(or pin-to-pin matching the MB silkscreen: `U0T` to `U0T` / `U0R` to `U0R` — match the exact labels that align when stacked!)*
   - `ESP32-CAM-MB U0R (RX)` → `ESP32-CAM U0T (TX)`
   > **Pin-matching tip:** When stacked, each ESP32-CAM pin goes straight into the MB socket directly below it. Simply wire `5V ↔ 5V`, `GND ↔ GND`, `U0R ↔ U0R`, and `U0T ↔ U0T` using the exact matching socket positions from the MB!
3. **Wire the 4 White LEDs** on the breadboard:
   - **LED 1 (Morning):** `GPIO 13` → `2200 Ω Resistor` → `LED 1 (+)` → `LED 1 (-)` → `Common GND Rail`
   - **LED 2 (Afternoon):** `GPIO 14` → `2200 Ω Resistor` → `LED 2 (+)` → `LED 2 (-)` → `Common GND Rail`
   - **LED 3 (Evening):** `GPIO 15` → `2200 Ω Resistor` → `LED 3 (+)` → `LED 3 (-)` → `Common GND Rail`
   - **LED 4 (Night):** `GPIO 2` → `2200 Ω Resistor` → `LED 4 (+)` → `LED 4 (-)` → `Common GND Rail`
   - **Buzzer (Optional Alert):** `GPIO 4` → `Buzzer (+)` | `Buzzer (-)` → `Common GND Rail` *(pulses at 500 ms in sync with blinking reminder LEDs; avoids GPIO 16 PSRAM)*
4. **Verify before powering:** Double-check that **no wire connects 5V or 3.3V directly to any LED or GPIO**, and that every LED has its own 2200 Ω resistor.
5. Plug the USB cable back into the ESP32-CAM-MB and click **Connect ESP32** in Chrome/Edge to select `COM3`.

---

## 4. Flashing the Firmware (Arduino IDE)

1. Install **ESP32 Arduino Core** via *Boards Manager* (`esp32 by Espressif Systems`).
2. Open `firmware/medicine_reminder.ino` in Arduino IDE.
3. Select **Tools → Board → ESP32 Arduino → AI Thinker ESP32-CAM**.
4. Select **Tools → Port → COM3** (or the port shown for your ESP32-CAM-MB CH340 driver).
5. Set **Upload Speed: 115200**.
6. Click **Upload**. (If upload stalls at `Connecting...`, hold the `IO0` button on the ESP32-CAM-MB while tapping `RST`, then release `IO0`.)
7. **Close Arduino Serial Monitor** before connecting from the web dashboard (only one app can open `COM3` at a time).
