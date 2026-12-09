#ifndef TIME_MANAGER_H
#define TIME_MANAGER_H

#include <time.h>
#include <Preferences.h>
#include "config.h"

class TimeManager {
private:
  Preferences prefs;
  long tzOffsetSec = DEFAULT_TZ_OFFSET_SEC;
  bool ntpConfigured = false;
  bool synchronized = false;

public:
  void begin() {
    prefs.begin("med_time", true);
    tzOffsetSec = prefs.getLong("tzOffset", DEFAULT_TZ_OFFSET_SEC);
    prefs.end();
  }

  void setTimezoneOffset(long newOffsetSec) {
    tzOffsetSec = newOffsetSec;
    prefs.begin("med_time", false);
    prefs.putLong("tzOffset", tzOffsetSec);
    prefs.end();
    ntpConfigured = false;
  }

  void syncNow(bool wifiConnected) {
    if (!wifiConnected) return;
    configTime(tzOffsetSec, 0, NTP_SERVER_1, NTP_SERVER_2);
    ntpConfigured = true;
  }

  void update(bool wifiConnected) {
    if (!wifiConnected) return;
    if (!ntpConfigured) {
      syncNow(true);
    }

    struct tm timeinfo;
    if (getLocalTime(&timeinfo, 10)) {
      if (timeinfo.tm_year >= (2024 - 1900)) {
        synchronized = true;
      }
    }
  }

  bool isSynchronized() const {
    return synchronized;
  }

  // Returns HH:MM in 24-hour format, or "--:--" if not synchronized
  String getFormattedTime() const {
    if (!synchronized) return "--:--";
    struct tm timeinfo;
    if (!getLocalTime(&timeinfo, 10)) return "--:--";
    char buf[6];
    snprintf(buf, sizeof(buf), "%02d:%02d", timeinfo.tm_hour, timeinfo.tm_min);
    return String(buf);
  }

  // Returns YYYY-MM-DD HH:MM key to prevent duplicate triggers in the same minute/day
  String getOccurrenceKey() const {
    if (!synchronized) return "";
    struct tm timeinfo;
    if (!getLocalTime(&timeinfo, 10)) return "";
    char buf[20];
    snprintf(buf, sizeof(buf), "%04d-%02d-%02d_%02d:%02d",
             timeinfo.tm_year + 1900, timeinfo.tm_mon + 1, timeinfo.tm_mday,
             timeinfo.tm_hour, timeinfo.tm_min);
    return String(buf);
  }
};

#endif // TIME_MANAGER_H
