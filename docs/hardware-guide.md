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

## 3. Step-by-Step Breadboard Wiring

1. **Seat the ESP32-CAM** firmly onto the **ESP32-CAM-MB** programmer board (align the USB port and pins carefully; do not force).
2. **Establish Common Ground:** Connect a jumper wire from a **GND** pin on the ESP32-CAM to the blue **`(-)` ground rail** on the breadboard.
3. **Place the 4 White LEDs** on the breadboard in 4 separate rows (or route them with jumper wires to the 4 cardboard box compartments):
   - **LED 1 (Morning):** `GPIO 13` → `2200 Ω Resistor` → `LED 1 (+)` → `LED 1 (-)` → `Common GND Rail`
   - **LED 2 (Afternoon):** `GPIO 14` → `2200 Ω Resistor` → `LED 2 (+)` → `LED 2 (-)` → `Common GND Rail`
   - **LED 3 (Evening):** `GPIO 15` → `2200 Ω Resistor` → `LED 3 (+)` → `LED 3 (-)` → `Common GND Rail`
   - **LED 4 (Night):** `GPIO 2` → `2200 Ω Resistor` → `LED 4 (+)` → `LED 4 (-)` → `Common GND Rail`
4. **Verify before powering:** Double-check that **no wire connects 5V or 3.3V directly to any LED or GPIO**, and that every LED has its own 2200 Ω resistor.

---

## 4. Flashing the Firmware (Arduino IDE)

1. Install **ESP32 Arduino Core** via *Boards Manager* (`esp32 by Espressif Systems`).
2. Open `firmware/medicine_reminder.ino` in Arduino IDE.
3. Select **Tools → Board → ESP32 Arduino → AI Thinker ESP32-CAM**.
4. Select **Tools → Port → COM3** (or the port shown for your ESP32-CAM-MB CH340 driver).
5. Set **Upload Speed: 115200**.
6. Click **Upload**. (If upload stalls at `Connecting...`, hold the `IO0` button on the ESP32-CAM-MB while tapping `RST`, then release `IO0`.)
7. **Close Arduino Serial Monitor** before connecting from the web dashboard (only one app can open `COM3` at a time).
