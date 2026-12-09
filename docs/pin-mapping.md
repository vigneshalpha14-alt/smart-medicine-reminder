# ESP32-CAM Pin Mapping & Boot Restrictions

> **Important:** The camera module and SD card slot are **NOT used** in this project. The ESP32-CAM is used strictly as an ESP32 microcontroller mounted on the **ESP32-CAM-MB** USB programmer.

## Firmware Pin Mapping Table

These pin assignments match `firmware/config.h` (`LED_PINS[4]`):

| Compartment Slot | LED Label | ESP32-CAM GPIO | Resistor | Wiring Polarity | Boot-Strapping / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Slot 1** | LED 1 – Morning | **GPIO 13** | 2200 Ω | Active-HIGH to Common GND | Safe output when SD card is unused. |
| **Slot 2** | LED 2 – Afternoon | **GPIO 14** | 2200 Ω | Active-HIGH to Common GND | Safe output when SD card is unused (brief boot pulse is harmless). |
| **Slot 3** | LED 3 – Evening | **GPIO 15** | 2200 Ω | Active-HIGH to Common GND | **Provisional (Boot-strapping MTDO):** Wire active-HIGH to GND so it is not pulled HIGH/shorted. |
| **Slot 4** | LED 4 – Night | **GPIO 2** | 2200 Ω | Active-HIGH to Common GND | **Provisional (Boot-strapping):** Must NOT be pulled HIGH during serial upload. Wiring active-HIGH to GND keeps it safe during flashing. |
| **Alert** | Active Buzzer (Optional) | **GPIO 4** | — | `GPIO 4 -> (+)` / `(-) -> GND` | Safe output (avoids GPIO 16 PSRAM conflict). Pulses at 500 ms with active reminder LEDs. |
| **Power / Ground** | Common Ground | **GND** | — | Breadboard `(-)` Rail | All 4 LED cathodes `(-)` connect to this common GND rail. |
| **Power Input** | USB 5V | **ESP32-CAM-MB Micro-USB** | — | 5V USB Cable | Powers the ESP32-CAM regulator (onboard 3.3V). **Never connect 5V to any GPIO!** |

## Critical Safety & Boot Rules

1. **Never connect 5V to any GPIO pin.** ESP32 GPIOs operate at **3.3V logic**.
2. **Do NOT use GPIO 12.** Pulling GPIO 12 HIGH at boot changes the internal flash voltage and prevents the ESP32-CAM from booting.
3. **Do NOT use GPIO 0** for LEDs — it is used by the ESP32-CAM-MB programmer to enter flashing mode.
4. **Always wire LEDs Active-HIGH** (`GPIO -> 2200 Ω Resistor -> LED Anode (+) -> LED Cathode (-) -> Common GND`). Never wire an LED from `3.3V` or `5V` into a GPIO, as that can pull boot-strapping pins (`GPIO 2`, `GPIO 15`) HIGH during boot or upload.
5. **GPIO Expansion Recommendation:** If you later add more compartments, a buzzer, or buttons, add a **PCF8574 I2C GPIO Expander** (2 wires on SDA/SCL) instead of overloading boot-strapping pins.
