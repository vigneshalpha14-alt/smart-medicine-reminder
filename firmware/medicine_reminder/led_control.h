#ifndef LED_CONTROL_H
#define LED_CONTROL_H

#include "config.h"

class LedControl {
private:
  bool states[4] = {false, false, false, false};
  unsigned long autoOffAtMs[4] = {0, 0, 0, 0};
  unsigned long reminderDurationMs = DEFAULT_LED_DURATION_MS;

public:
  void begin() {
    for (int i = 0; i < 4; i++) {
      pinMode(LED_PINS[i], OUTPUT);
      digitalWrite(LED_PINS[i], LOW);
      states[i] = false;
      autoOffAtMs[i] = 0;
    }
    if (ENABLE_OPTIONAL_BUZZER) {
      pinMode(BUZZER_PIN, OUTPUT);
      digitalWrite(BUZZER_PIN, LOW);
    }
  }

  void setDurationMs(unsigned long ms) {
    if (ms >= 5000UL && ms <= 600000UL) {
      reminderDurationMs = ms;
    }
  }

  // slotIndex: 0..3
  void setLed(uint8_t slotIndex, bool on, bool withAutoOff = false) {
    if (slotIndex >= 4) return;
    states[slotIndex] = on;
    digitalWrite(LED_PINS[slotIndex], on ? HIGH : LOW);
    autoOffAtMs[slotIndex] = (on && withAutoOff) ? (millis() + reminderDurationMs) : 0;

    if (ENABLE_OPTIONAL_BUZZER) {
      bool anyOn = states[0] || states[1] || states[2] || states[3];
      digitalWrite(BUZZER_PIN, (anyOn && withAutoOff) ? HIGH : LOW);
    }
  }

  void turnOffAll() {
    for (uint8_t i = 0; i < 4; i++) {
      setLed(i, false, false);
    }
  }

  bool getState(uint8_t slotIndex) const {
    if (slotIndex >= 4) return false;
    return states[slotIndex];
  }

  // Non-blocking check using millis()
  // Returns true if any LED was automatically turned off
  bool update() {
    bool changed = false;
    unsigned long now = millis();
    for (uint8_t i = 0; i < 4; i++) {
      if (states[i] && autoOffAtMs[i] > 0 && (long)(now - autoOffAtMs[i]) >= 0) {
        setLed(i, false, false);
        changed = true;
      }
    }
    return changed;
  }
};

#endif // LED_CONTROL_H
