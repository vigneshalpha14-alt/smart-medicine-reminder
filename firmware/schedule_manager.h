#ifndef SCHEDULE_MANAGER_H
#define SCHEDULE_MANAGER_H

#include <Preferences.h>
#include "config.h"

struct MedicineSchedule {
  bool enabled;
  String medicine;
  String timeStr;          // "HH:MM"
  String lastTriggeredKey; // "YYYY-MM-DD_HH:MM" to prevent duplicate trigger
};

class ScheduleManager {
private:
  Preferences prefs;
  MedicineSchedule slots[4];

  String slotKey(uint8_t idx, const char* field) const {
    return String("s") + String(idx) + "_" + field;
  }

public:
  void begin() {
    const char* defaults[4] = {"08:00", "13:00", "18:30", "21:30"};
    const char* defaultMeds[4] = {"Morning Dose", "Afternoon Dose", "Evening Dose", "Night Dose"};

    prefs.begin("med_sched", true);
    for (uint8_t i = 0; i < 4; i++) {
      slots[i].enabled = prefs.getBool(slotKey(i, "en").c_str(), false);
      slots[i].medicine = prefs.getString(slotKey(i, "med").c_str(), defaultMeds[i]);
      slots[i].timeStr = prefs.getString(slotKey(i, "tm").c_str(), defaults[i]);
      slots[i].lastTriggeredKey = "";
    }
    prefs.end();
  }

  static bool isValidTimeFormat(const String& t) {
    if (t.length() != 5 || t.charAt(2) != ':') return false;
    if (!isDigit(t.charAt(0)) || !isDigit(t.charAt(1)) ||
        !isDigit(t.charAt(3)) || !isDigit(t.charAt(4))) {
      return false;
    }
    int hh = t.substring(0, 2).toInt();
    int mm = t.substring(3, 5).toInt();
    return (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59);
  }

  bool setSchedule(uint8_t slotNum, const String& medicine, const String& timeStr, bool enabled) {
    if (slotNum < 1 || slotNum > 4) return false;
    if (!isValidTimeFormat(timeStr)) return false;

    uint8_t idx = slotNum - 1;
    slots[idx].medicine = medicine.length() > 0 ? medicine : "Medicine";
    slots[idx].timeStr = timeStr;
    slots[idx].enabled = enabled;
    slots[idx].lastTriggeredKey = ""; // Allow new schedule to trigger if changed

    prefs.begin("med_sched", false);
    prefs.putBool(slotKey(idx, "en").c_str(), slots[idx].enabled);
    prefs.putString(slotKey(idx, "med").c_str(), slots[idx].medicine);
    prefs.putString(slotKey(idx, "tm").c_str(), slots[idx].timeStr);
    prefs.end();

    return true;
  }

  // Checks all 4 slots against current HH:MM and occurrenceKey.
  // Returns 1..4 if a slot just triggered, or 0 if none.
  uint8_t checkDueSlot(const String& currentHHMM, const String& occurrenceKey) {
    if (currentHHMM == "--:--" || occurrenceKey.length() == 0) return 0;

    for (uint8_t i = 0; i < 4; i++) {
      if (!slots[i].enabled) continue;
      if (slots[i].timeStr == currentHHMM && slots[i].lastTriggeredKey != occurrenceKey) {
        slots[i].lastTriggeredKey = occurrenceKey;
        return i + 1;
      }
    }
    return 0;
  }

  const MedicineSchedule& getSlot(uint8_t slotNum) const {
    return slots[(slotNum >= 1 && slotNum <= 4) ? (slotNum - 1) : 0];
  }
};

#endif // SCHEDULE_MANAGER_H
