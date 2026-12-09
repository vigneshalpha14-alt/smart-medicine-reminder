#ifndef SERIAL_MANAGER_H
#define SERIAL_MANAGER_H

#include "config.h"
#include "led_control.h"
#include "wifi_manager.h"
#include "time_manager.h"
#include "schedule_manager.h"

class SerialManager {
private:
  String rxBuffer;

  static String escapeJson(const String& input) {
    String out;
    out.reserve(input.length() + 8);
    for (size_t i = 0; i < input.length(); i++) {
      char c = input.charAt(i);
      if (c == '"' || c == '\\') out += '\\';
      out += c;
    }
    return out;
  }

  // Extracts a JSON string value for a given key (e.g. "type":"ledTest")
  static bool extractString(const String& json, const String& key, String& outVal) {
    String pattern = "\"" + key + "\"";
    int keyIdx = json.indexOf(pattern);
    if (keyIdx < 0) return false;

    int colonIdx = json.indexOf(':', keyIdx + pattern.length());
    if (colonIdx < 0) return false;

    int q1 = json.indexOf('"', colonIdx + 1);
    if (q1 < 0) return false;

    int q2 = q1 + 1;
    while (q2 < (int)json.length()) {
      if (json.charAt(q2) == '"' && json.charAt(q2 - 1) != '\\') break;
      q2++;
    }
    if (q2 >= (int)json.length()) return false;

    outVal = json.substring(q1 + 1, q2);
    return true;
  }

  // Extracts a JSON integer value for a given key
  static bool extractInt(const String& json, const String& key, long& outVal) {
    String pattern = "\"" + key + "\"";
    int keyIdx = json.indexOf(pattern);
    if (keyIdx < 0) return false;

    int colonIdx = json.indexOf(':', keyIdx + pattern.length());
    if (colonIdx < 0) return false;

    int start = colonIdx + 1;
    while (start < (int)json.length() && isspace(json.charAt(start))) start++;
    if (start >= (int)json.length()) return false;

    int end = start;
    if (json.charAt(end) == '-') end++;
    while (end < (int)json.length() && isDigit(json.charAt(end))) end++;
    if (end == start || (end == start + 1 && json.charAt(start) == '-')) return false;

    outVal = json.substring(start, end).toInt();
    return true;
  }

  // Extracts a JSON boolean value for a given key
  static bool extractBool(const String& json, const String& key, bool& outVal) {
    String pattern = "\"" + key + "\"";
    int keyIdx = json.indexOf(pattern);
    if (keyIdx < 0) return false;

    int colonIdx = json.indexOf(':', keyIdx + pattern.length());
    if (colonIdx < 0) return false;

    int start = colonIdx + 1;
    while (start < (int)json.length() && isspace(json.charAt(start))) start++;

    if (json.startsWith("true", start)) {
      outVal = true;
      return true;
    }
    if (json.startsWith("false", start)) {
      outVal = false;
      return true;
    }
    return false;
  }

public:
  void begin() {
    Serial.begin(SERIAL_BAUD_RATE);
    rxBuffer.reserve(256);
  }

  void sendError(const String& msg) {
    Serial.print("{\"type\":\"error\",\"message\":\"");
    Serial.print(escapeJson(msg));
    Serial.println("\"}");
  }

  void sendInfo(const String& msg) {
    Serial.print("{\"type\":\"info\",\"message\":\"");
    Serial.print(escapeJson(msg));
    Serial.println("\"}");
  }

  void sendStatus(const LedControl& leds, const WifiManager& wifi, const TimeManager& tm) {
    Serial.print("{\"type\":\"status\",\"connected\":true,\"leds\":[");
    for (uint8_t i = 0; i < 4; i++) {
      Serial.print(leds.getState(i) ? "true" : "false");
      if (i < 3) Serial.print(",");
    }
    Serial.print("],\"wifiConnected\":");
    Serial.print(wifi.isConnected() ? "true" : "false");
    Serial.print(",\"timeSynced\":");
    Serial.print(tm.isSynchronized() ? "true" : "false");
    Serial.println("}");
  }

  void sendTime(const TimeManager& tm) {
    Serial.print("{\"type\":\"time\",\"synchronized\":");
    Serial.print(tm.isSynchronized() ? "true" : "false");
    Serial.print(",\"currentTime\":\"");
    Serial.print(tm.getFormattedTime());
    Serial.println("\"}");
  }

  void sendReminder(uint8_t slotNum, const MedicineSchedule& sched) {
    Serial.print("{\"type\":\"reminder\",\"slot\":");
    Serial.print(slotNum);
    Serial.print(",\"medicine\":\"");
    Serial.print(escapeJson(sched.medicine));
    Serial.print("\",\"time\":\"");
    Serial.print(sched.timeStr);
    Serial.println("\"}");
  }

  void processIncoming(
    LedControl& leds,
    WifiManager& wifi,
    TimeManager& tm,
    ScheduleManager& scheds
  ) {
    while (Serial.available() > 0) {
      char c = (char)Serial.read();
      if (c == '\r') continue;
      if (c == '\n') {
        rxBuffer.trim();
        if (rxBuffer.length() > 0) {
          handleCommand(rxBuffer, leds, wifi, tm, scheds);
        }
        rxBuffer = "";
      } else {
        if (rxBuffer.length() < 512) {
          rxBuffer += c;
        }
      }
    }
  }

  void handleCommand(
    const String& line,
    LedControl& leds,
    WifiManager& wifi,
    TimeManager& tm,
    ScheduleManager& scheds
  ) {
    if (!line.startsWith("{") || !line.endsWith("}")) {
      sendError("Invalid JSON format");
      return;
    }

    String type;
    if (!extractString(line, "type", type)) {
      sendError("Missing command type");
      return;
    }

    if (type == "getStatus") {
      sendStatus(leds, wifi, tm);
      sendTime(tm);
    } else if (type == "ledTest") {
      long ledNum = 0;
      bool state = false;
      if (!extractInt(line, "led", ledNum) || ledNum < 1 || ledNum > 4 || !extractBool(line, "state", state)) {
        sendError("Invalid ledTest parameters (led 1-4, state bool)");
        return;
      }
      leds.setLed((uint8_t)(ledNum - 1), state, false);
      sendStatus(leds, wifi, tm);
    } else if (type == "setSchedule") {
      long slotNum = 0;
      String medicine;
      String timeStr;
      bool enabled = false;
      if (!extractInt(line, "slot", slotNum) ||
          !extractString(line, "medicine", medicine) ||
          !extractString(line, "time", timeStr) ||
          !extractBool(line, "enabled", enabled)) {
        sendError("Invalid setSchedule parameters");
        return;
      }
      if (!scheds.setSchedule((uint8_t)slotNum, medicine, timeStr, enabled)) {
        sendError("Invalid slot (1-4) or time format (HH:MM)");
        return;
      }
      sendInfo("Schedule saved to NVS");
    } else if (type == "acknowledge") {
      long slotNum = 0;
      if (!extractInt(line, "slot", slotNum) || slotNum < 1 || slotNum > 4) {
        sendError("Invalid acknowledge slot (1-4)");
        return;
      }
      leds.setLed((uint8_t)(slotNum - 1), false, false);
      sendStatus(leds, wifi, tm);
      sendInfo("Reminder acknowledged");
    } else if (type == "testReminder") {
      long slotNum = 1;
      if (!extractInt(line, "slot", slotNum) || slotNum < 1 || slotNum > 4) {
        sendError("Invalid testReminder slot (1-4)");
        return;
      }
      leds.setLed((uint8_t)(slotNum - 1), true, true);
      sendReminder((uint8_t)slotNum, scheds.getSlot((uint8_t)slotNum));
      sendStatus(leds, wifi, tm);
    } else if (type == "syncTime") {
      tm.syncNow(wifi.isConnected());
      sendTime(tm);
    } else if (type == "setWifi") {
      String ssid;
      String pass;
      if (!extractString(line, "ssid", ssid) || ssid.length() == 0) {
        sendError("Missing Wi-Fi SSID");
        return;
      }
      extractString(line, "password", pass);
      wifi.setCredentials(ssid, pass);
      sendInfo("Wi-Fi credentials saved; connecting...");
    } else if (type == "setConfig") {
      long ledDurSec = 60;
      long tzOffsetSec = DEFAULT_TZ_OFFSET_SEC;
      if (extractInt(line, "ledDurationSec", ledDurSec)) {
        leds.setDurationMs((unsigned long)ledDurSec * 1000UL);
      }
      if (extractInt(line, "tzOffsetSec", tzOffsetSec)) {
        tm.setTimezoneOffset(tzOffsetSec);
        tm.syncNow(wifi.isConnected());
      }
      sendInfo("Device configuration updated");
    } else {
      sendError("Unknown command type: " + type);
    }
  }
};

#endif // SERIAL_MANAGER_H
