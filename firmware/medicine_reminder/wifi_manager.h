#ifndef WIFI_MANAGER_H
#define WIFI_MANAGER_H

#include <WiFi.h>
#include <Preferences.h>
#include "config.h"

class WifiManager {
private:
  Preferences prefs;
  String ssid;
  String password;
  unsigned long lastAttemptMs = 0;
  bool connecting = false;

public:
  void begin() {
    WiFi.mode(WIFI_STA);
    WiFi.setAutoReconnect(true);

    prefs.begin("med_wifi", true);
    ssid = prefs.getString("ssid", DEFAULT_WIFI_SSID);
    password = prefs.getString("pass", DEFAULT_WIFI_PASS);
    prefs.end();

    if (ssid.length() > 0) {
      connectNow();
    }
  }

  void setCredentials(const String& newSsid, const String& newPass) {
    ssid = newSsid;
    password = newPass;

    prefs.begin("med_wifi", false);
    prefs.putString("ssid", ssid);
    prefs.putString("pass", password);
    prefs.end();

    WiFi.disconnect(true);
    delay(50);
    connectNow();
  }

  void connectNow() {
    if (ssid.length() == 0) return;
    WiFi.begin(ssid.c_str(), password.c_str());
    lastAttemptMs = millis();
    connecting = true;
  }

  void update() {
    if (ssid.length() == 0) return;
    if (WiFi.status() == WL_CONNECTED) {
      connecting = false;
      return;
    }
    unsigned long now = millis();
    if (now - lastAttemptMs >= WIFI_RECONNECT_INTERVAL_MS) {
      connectNow();
    }
  }

  bool isConnected() const {
    return WiFi.status() == WL_CONNECTED;
  }

  bool hasCredentials() const {
    return ssid.length() > 0;
  }
};

#endif // WIFI_MANAGER_H
