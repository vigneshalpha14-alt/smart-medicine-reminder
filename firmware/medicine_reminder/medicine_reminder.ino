/**
 * medicine_reminder.ino
 *
 * IoT-Based Smart Medicine Reminder and Storage System Using ESP32-CAM
 * (Microcontroller Mode Only - Camera is NOT initialized or used).
 *
 * Board Selection in Arduino IDE:
 *   Tools -> Board -> ESP32 Arduino -> AI Thinker ESP32-CAM
 *   Upload Speed: 115200
 *   Serial Monitor / Web Serial Baud Rate: 115200
 */

#include "config.h"
#include "led_control.h"
#include "wifi_manager.h"
#include "time_manager.h"
#include "schedule_manager.h"
#include "serial_manager.h"

LedControl ledControl;
WifiManager wifiManager;
TimeManager timeManager;
ScheduleManager scheduleManager;
SerialManager serialManager;

unsigned long lastHeartbeatMs = 0;

void setup() {
  // Camera is intentionally NOT initialized.
  ledControl.begin();
  serialManager.begin();
  scheduleManager.begin();
  timeManager.begin();
  wifiManager.begin();

  serialManager.sendInfo("ESP32-CAM Smart Medicine Reminder booted");
  serialManager.sendStatus(ledControl, wifiManager, timeManager);
}

void loop() {
  // 1. Handle incoming Web Serial JSON commands
  serialManager.processIncoming(ledControl, wifiManager, timeManager, scheduleManager);

  // 2. Maintain Wi-Fi & NTP synchronization (non-blocking)
  wifiManager.update();
  timeManager.update(wifiManager.isConnected());

  // 3. Check if any LED auto-off timer expired (non-blocking millis())
  if (ledControl.update()) {
    serialManager.sendStatus(ledControl, wifiManager, timeManager);
  }

  // 4. Check the 4 medicine schedules against NTP time
  if (timeManager.isSynchronized()) {
    String nowHHMM = timeManager.getFormattedTime();
    String occKey = timeManager.getOccurrenceKey();
    uint8_t dueSlot = scheduleManager.checkDueSlot(nowHHMM, occKey);
    if (dueSlot >= 1 && dueSlot <= 4) {
      ledControl.setLed(dueSlot - 1, true, true);
      serialManager.sendReminder(dueSlot, scheduleManager.getSlot(dueSlot));
      serialManager.sendStatus(ledControl, wifiManager, timeManager);
    }
  }

  // 5. Periodic non-blocking status & time heartbeat to dashboard
  unsigned long now = millis();
  if (now - lastHeartbeatMs >= STATUS_HEARTBEAT_INTERVAL_MS) {
    lastHeartbeatMs = now;
    serialManager.sendStatus(ledControl, wifiManager, timeManager);
    serialManager.sendTime(timeManager);
  }
}
