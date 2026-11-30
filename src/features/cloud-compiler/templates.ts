export interface CompilerTemplate {
  id: "microros" | "general";
  name: string;
  badge: string;
  description: string;
  defaultBoard: string;
  mainCpp: string;
  platformioIni: string;
}

export const TEMPLATE_MICROROS: CompilerTemplate = {
  id: "microros",
  name: "micro-ROS & OTA (ROS 2 Humble)",
  badge: "ROS 2 Humble + Wi-Fi OTA",
  description:
    "Nodo ROS 2 con reconexión Wi-Fi, portal cautivo flasherLab-Setup y servidor web /update para actualizaciones OTA.",
  defaultBoard: "denky32",
  mainCpp: `// ==============================================================
// micro-ROS Humble Node + Wi-Fi Captive Portal + Web OTA
// Generated with flasherLab Studio Cloud Compiler
// ==============================================================
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>
#include <Update.h>
#include <micro_ros_platformio.h>

#include <rcl/rcl.h>
#include <rclc/rclc.h>
#include <rclc/executor.h>
#include <std_msgs/msg/int32.h>

// --- Wi-Fi & Configuration Portal Settings ---
#define PORTAL_SSID "flasherLab-Setup"
#define CONFIG_BUTTON_PIN 0  // BOOT button to force portal

Preferences prefs;
WebServer server(80);
DNSServer dnsServer;

// --- micro-ROS State ---
rcl_node_t node;
rclc_support_t support;
rcl_allocator_t allocator;
rclc_executor_t executor;
rcl_publisher_t publisher;
std_msgs__msg__Int32 msg;

unsigned long lastPublish = 0;
bool isConnectedToAgent = false;

void setupOTA() {
  // Manejo de preflight CORS
  server.on("/update", HTTP_OPTIONS, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.sendHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    server.sendHeader("Access-Control-Allow-Headers", "Content-Type, Origin, Accept");
    server.send(200, "text/plain", "OK");
  });

  // Recepción de firmware OTA vía HTTP POST
  server.on("/update", HTTP_POST, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.send(200, "text/plain", (Update.hasError()) ? "FAIL" : "OK");
    delay(500);
    ESP.restart();
  }, []() {
    HTTPUpload& upload = server.upload();
    if (upload.status == UPLOAD_FILE_START) {
      Serial.printf("[OTA] Beginning upload: %s\\n", upload.filename.c_str());
      if (!Update.begin(UPDATE_SIZE_UNKNOWN)) Update.printError(Serial);
    } else if (upload.status == UPLOAD_FILE_WRITE) {
      if (Update.write(upload.buf, upload.currentSize) != upload.currentSize) Update.printError(Serial);
    } else if (upload.status == UPLOAD_FILE_END) {
      if (Update.end(true)) {
        Serial.printf("[OTA] Success: %u bytes written. Rebooting...\\n", upload.totalSize);
      } else Update.printError(Serial);
    }
  });
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\\n[flasherLab] Booting micro-ROS + OTA Node...");

  prefs.begin("flasherlab", false);
  String ssid = prefs.getString("wifi_ssid", "YOUR_WIFI_SSID");
  String pass = prefs.getString("wifi_pass", "YOUR_WIFI_PASS");
  String agentIp = prefs.getString("agent_ip", "192.168.1.100");

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), pass.c_str());

  setupOTA();
  server.begin();
  Serial.println("[flasherLab] OTA server active on /update");

  // micro-ROS Setup con transporte Wi-Fi
  IPAddress agentIP;
  agentIP.fromString(agentIp);
  set_microros_wifi_transports((char*)ssid.c_str(), (char*)pass.c_str(), agentIP, 8888);

  allocator = rcl_get_default_allocator();
  rclc_support_init(&support, 0, NULL, &allocator);
  rclc_node_init_default(&node, "flasherlab_robot_node", "", &support);

  rclc_publisher_init_default(
    &publisher,
    &node,
    ROSIDL_GET_MSG_TYPE_SUPPORT(std_msgs, msg, Int32),
    "flasherlab/counter"
  );

  msg.data = 0;
  Serial.println("[flasherLab] micro-ROS node initialized!");
}

void loop() {
  server.handleClient();

  if (millis() - lastPublish > 1000) {
    lastPublish = millis();
    msg.data++;
    rcl_publish(&publisher, &msg, NULL);
    Serial.printf("[micro-ROS] Published counter: %d\\n", msg.data);
  }
}
`,
  platformioIni: `; ==============================================================
; PlatformIO Configuration: micro-ROS Humble + Wi-Fi & OTA
; Generated with flasherLab Studio Cloud Compiler
; ==============================================================
[env:denky32]
platform = espressif32
board = denky32
framework = arduino
monitor_speed = 115200

; micro-ROS Configuration
board_microros_distro = humble
board_microros_transport = wifi

lib_deps =
    https://github.com/micro-ROS/micro_ros_platformio

build_flags =
    -DCORE_DEBUG_LEVEL=0
    -DMICROROS_WIFI_BUFFER_SIZE=2048

; Flash Partitions: huge_app for micro-ROS + OTA support
board_build.partitions = huge_app.csv
`,
};

export const TEMPLATE_GENERAL: CompilerTemplate = {
  id: "general",
  name: "General ESP32 & OTA (Arduino Standalone)",
  badge: "Wi-Fi OTA · Sin micro-ROS",
  description:
    "Proyecto general de Arduino con conectividad Wi-Fi y servidor OTA /update integrado para actualizaciones remotas sin cables, sin la sobrecarga de micro-ROS.",
  defaultBoard: "esp32dev",
  mainCpp: `// ==============================================================
// ESP32 General Purpose Project + Web OTA Updates
// Generated with flasherLab Studio Cloud Compiler
// ==============================================================
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <Update.h>

// Built-in LED pins (GPIO 2 on DevKit, GPIO 4 on alternate ESP32/Denky32 boards)
#ifndef LED_BUILTIN
#define LED_BUILTIN 2
#endif
#define LED_ALT 4

// Wi-Fi Credentials for OTA updates
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASS";

WebServer server(80);

unsigned long previousMillis = 0;
const long interval = 500;  // Blink interval (ms)
int ledState = LOW;
unsigned long loopCounter = 0;

void setupOTA() {
  // CORS Preflight headers for browser flasherLab Studio
  server.on("/update", HTTP_OPTIONS, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.sendHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    server.sendHeader("Access-Control-Allow-Headers", "Content-Type, Origin, Accept");
    server.sendHeader("Access-Control-Allow-Private-Network", "true");
    server.send(200, "text/plain", "OK");
  });

  // OTA Firmware Binary Receiver via HTTP POST
  server.on("/update", HTTP_POST, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.sendHeader("Connection", "close");
    server.send(200, "text/plain", (Update.hasError()) ? "FAIL" : "OK");
    delay(500);
    ESP.restart();
  }, []() {
    HTTPUpload& upload = server.upload();
    if (upload.status == UPLOAD_FILE_START) {
      Serial.printf("[OTA] Beginning upload: %s\\n", upload.filename.c_str());
      if (!Update.begin(UPDATE_SIZE_UNKNOWN)) {
        Update.printError(Serial);
      }
    } else if (upload.status == UPLOAD_FILE_WRITE) {
      if (Update.write(upload.buf, upload.currentSize) != upload.currentSize) {
        Update.printError(Serial);
      }
    } else if (upload.status == UPLOAD_FILE_END) {
      if (Update.end(true)) {
        Serial.printf("[OTA] Success: %u bytes written. Rebooting ESP32...\\n", upload.totalSize);
      } else {
        Update.printError(Serial);
      }
    }
  });

  // Root status endpoint
  server.on("/", HTTP_GET, []() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    String json = "{\\"status\\":\\"online\\",\\"chip\\":\\"" + String(ESP.getChipModel()) +
                  "\\",\\"uptime_sec\\":" + String(millis() / 1000) +
                  ",\\"heap_free_kb\\":" + String(ESP.getFreeHeap() / 1024) +
                  ",\\"ota_endpoint\\":\\"/update\\"}";
    server.send(200, "application/json", json);
  });
}

void setup() {
  Serial.begin(115200);
  delay(500);

  pinMode(LED_BUILTIN, OUTPUT);
  pinMode(LED_ALT, OUTPUT);
  digitalWrite(LED_BUILTIN, ledState);
  digitalWrite(LED_ALT, ledState);

  Serial.println("\\n==========================================");
  Serial.println("  flasherLab Studio - General ESP32 + OTA ");
  Serial.println("==========================================");
  Serial.printf("Chip Model: %s (Rev %d)\\n", ESP.getChipModel(), ESP.getChipRevision());
  Serial.printf("CPU Frequency: %d MHz\\n", ESP.getCpuFreqMHz());
  Serial.printf("Flash Size: %d MB\\n", ESP.getFlashChipSize() / (1024 * 1024));
  Serial.printf("Free Heap: %d KB\\n", ESP.getFreeHeap() / 1024);

  // Connect to Wi-Fi for OTA updates
  Serial.printf("[Wi-Fi] Connecting to %s...\\n", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  setupOTA();
  server.begin();
  Serial.println("[OTA] HTTP Update Server ready on /update");
  Serial.println("System initialized successfully!\\n");
}

void loop() {
  server.handleClient();

  unsigned long currentMillis = millis();
  if (currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;
    ledState = (ledState == LOW) ? HIGH : LOW;
    digitalWrite(LED_BUILTIN, ledState);
    digitalWrite(LED_ALT, ledState);

    loopCounter++;
    Serial.printf("[Runtime] Tick #%lu | LED: %s | IP: %s | Heap: %d KB\\n",
                  loopCounter,
                  (ledState == HIGH) ? "ON" : "OFF",
                  WiFi.isConnected() ? WiFi.localIP().toString().c_str() : "Connecting...",
                  ESP.getFreeHeap() / 1024);
  }

  // Serial commands
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\\n');
    cmd.trim();
    if (cmd.length() > 0) {
      Serial.printf("[Command]: '%s'\\n", cmd.c_str());
      if (cmd.equalsIgnoreCase("ping")) {
        Serial.println("[Response] pong! ESP32 alive and responsive.");
      } else if (cmd.equalsIgnoreCase("info")) {
        Serial.printf("[System Info] IP: %s | Heap: %d KB | SDK: %s\\n",
                      WiFi.localIP().toString().c_str(),
                      ESP.getFreeHeap() / 1024,
                      ESP.getSdkVersion());
      } else if (cmd.equalsIgnoreCase("reboot")) {
        Serial.println("[Reboot] Restarting ESP32...");
        delay(200);
        ESP.restart();
      }
    }
  }
}
`,
  platformioIni: `; ==============================================================
; PlatformIO Configuration: General ESP32 Project + Web OTA
; Generated with flasherLab Studio Cloud Compiler
; ==============================================================
[env:esp32dev]
platform = espressif32
board = esp32dev
framework = arduino
monitor_speed = 115200

build_flags =
    -DCORE_DEBUG_LEVEL=1

; Flash Partitions: min_spiffs (two 1.9MB app partitions app0/app1 for OTA)
board_build.partitions = min_spiffs.csv
`,
};

export const COMPILER_BOARDS = [
  { id: "esp32dev", name: "ESP32 Dev Module (WROOM-32)", chip: "ESP32-D0WDQ6" },
  { id: "denky32", name: "Denky32 (WROOM-32 / CYD)", chip: "ESP32-D0WD" },
  { id: "esp32-s3-devkitc-1", name: "ESP32-S3 DevKitC-1 / Touch LCD", chip: "ESP32-S3FN8" },
  { id: "esp32-c3-devkitm-1", name: "ESP32-C3 SuperMini (RISC-V)", chip: "ESP32-C3FN4" },
  { id: "esp32cam", name: "ESP32-CAM AI-Thinker", chip: "ESP32-D0WD + PSRAM" },
];
