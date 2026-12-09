#ifndef CONFIG_H
#define CONFIG_H

#include <Arduino.h>

// ============================================================================
// HARDWARE CONFIGURATION - AI-Thinker ESP32-CAM (Microcontroller Mode Only)
// ============================================================================
// IMPORTANT:
// - Camera is NOT used and NOT initialized.
// - SD card is NOT used.
// - Never connect 5V to any ESP32 GPIO (3.3V logic only).
// - Wire all LEDs ACTIVE-HIGH: GPIO -> 2200 ohm resistor -> LED (+) -> LED (-) -> GND.
//
// Boot-strapping notes for ESP32-CAM:
// - GPIO 13: Safe output when SD card is unused.
// - GPIO 14: Safe output when SD card is unused.
// - GPIO 15: Boot-strapping pin (MTDO). Active-HIGH LED to GND is safe at boot.
// - GPIO 2 : Boot-strapping pin. Must NOT be pulled HIGH during serial upload.
//            Active-HIGH LED to GND keeps it LOW/floating during upload.
// - GPIO 12: DO NOT USE (must remain LOW at boot or flash voltage breaks).
// ============================================================================

#define SERIAL_BAUD_RATE 115200

// 4 Medicine Compartment LED Pins (Morning, Afternoon, Evening, Night)
#define LED_PIN_MORNING   13  // LED 1 - Slot 1
#define LED_PIN_AFTERNOON 14  // LED 2 - Slot 2
#define LED_PIN_EVENING   15  // LED 3 - Slot 3 (Boot-strapping pin: wire active-HIGH to GND)
#define LED_PIN_NIGHT      2  // LED 4 - Slot 4 (Boot-strapping pin: wire active-HIGH to GND)

const uint8_t LED_PINS[4] = {
  LED_PIN_MORNING,
  LED_PIN_AFTERNOON,
  LED_PIN_EVENING,
  LED_PIN_NIGHT
};

// Optional Buzzer Support (GPIO 4 - safe when camera/SD are unused; avoids GPIO 16 PSRAM)
// Wire: GPIO 4 -> Buzzer (+) | Buzzer (-) -> Common GND Rail
#define ENABLE_OPTIONAL_BUZZER true
#define BUZZER_PIN 4
#define REMINDER_BLINK_INTERVAL_MS 500UL

// Default Reminder Auto-Off Duration (milliseconds)
#define DEFAULT_LED_DURATION_MS 60000UL

// Wi-Fi & NTP Configuration
// Leave empty to provision safely via the Dashboard Settings (stored in ESP32 NVS)
// Or create a gitignored firmware/secrets.h if you prefer compile-time credentials.
#define DEFAULT_WIFI_SSID ""
#define DEFAULT_WIFI_PASS ""

#define NTP_SERVER_1 "pool.ntp.org"
#define NTP_SERVER_2 "time.nist.gov"
#define DEFAULT_TZ_OFFSET_SEC 19800L  // +5:30 IST (19800 seconds)

#define WIFI_RECONNECT_INTERVAL_MS 15000UL
#define STATUS_HEARTBEAT_INTERVAL_MS 10000UL

#endif // CONFIG_H
