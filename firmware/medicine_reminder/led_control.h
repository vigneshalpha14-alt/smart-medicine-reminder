#ifndef LED_CONTROL_H
#define LED_CONTROL_H

#include "config.h"

class LedControl {
private:
  bool states[4] = {false, false, false, false};
  bool blinking[4] = {false, false, false, false};
  unsigned long autoOffAtMs[4] = {0, 0, 0, 0};
  unsigned long reminderDurationMs = DEFAULT_LED_DURATION_MS;
  unsigned long lastBlinkToggleMs = 0;
  bool blinkPhase = false;

  void applyOutputs() {
    bool anyBlinking = false;
    for (uint8_t i = 0; i < 4; i++) {
      if (states[i] && blinking[i]) {
        anyBlinking = true;
        digitalWrite(LED_PINS[i], blinkPhase ? HIGH : LOW);
      } else {
        digitalWrite(LED_PINS[i], states[i] ? HIGH : LOW);
      }
    }
    if (ENABLE_OPTIONAL_BUZZER) {
      digitalWrite(BUZZER_PIN, (anyBlinking && blinkPhase) ? HIGH : LOW);
    }
  }

public:
  void begin() {
    for (int i = 0; i < 4; i++) {
      pinMode(LED_PINS[i], OUTPUT);
      digitalWrite(LED_PINS[i], LOW);
      states[i] = false;
      blinking[i] = false;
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
  // When withAutoOff is true (reminder alert), the LED blinks and buzzer pulses.
  // When withAutoOff is false (manual ledTest), the LED stays solid ON/OFF.
  void setLed(uint8_t slotIndex, bool on, bool withAutoOff = false) {
    if (slotIndex >= 4) return;
    states[slotIndex] = on;
    blinking[slotIndex] = (on && withAutoOff);
    autoOffAtMs[slotIndex] = (on && withAutoOff) ? (millis() + reminderDurationMs) : 0;

    if (on && withAutoOff) {
      blinkPhase = true;
      lastBlinkToggleMs = millis();
    }
    applyOutputs();
  }

  void turnOffAll() {
    for (uint8_t i = 0; i < 4; i++) {
      states[i] = false;
      blinking[i] = false;
      autoOffAtMs[i] = 0;
    }
    applyOutputs();
  }

  bool getState(uint8_t slotIndex) const {
    if (slotIndex >= 4) return false;
    return states[slotIndex];
  }

  // Non-blocking check using millis() for both blinking and auto-off
  // Returns true if any LED was automatically turned off
  bool update() {
    bool changed = false;
    bool anyBlinking = false;
    unsigned long now = millis();

    for (uint8_t i = 0; i < 4; i++) {
      if (states[i] && autoOffAtMs[i] > 0 && (long)(now - autoOffAtMs[i]) >= 0) {
        states[i] = false;
        blinking[i] = false;
        autoOffAtMs[i] = 0;
        changed = true;
      }
      if (states[i] && blinking[i]) {
        anyBlinking = true;
      }
    }

    if (anyBlinking && (now - lastBlinkToggleMs >= REMINDER_BLINK_INTERVAL_MS)) {
      lastBlinkToggleMs = now;
      blinkPhase = !blinkPhase;
      applyOutputs();
    } else if (changed) {
      applyOutputs();
    }

    return changed;
  }
};

#endif // LED_CONTROL_H
