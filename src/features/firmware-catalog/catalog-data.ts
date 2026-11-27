import { BoardTarget, FirmwareCategoryInfo, FirmwareItem } from "./types";

export const BOARDS: BoardTarget[] = [
  {
    id: "denky32",
    name: "Denky32 / ESP32 WROOM-32",
    badge: "Dual-Core 240MHz",
    chip: "ESP32-D0WDQ6-V3",
    flash: "4MB Flash",
    description: "Placa estándar de desarrollo de 38 pines y módulos CYD con Wi-Fi/BT.",
  },
  {
    id: "esp32s3_touch_lcd_147",
    name: "ESP32-S3-Touch-LCD-1.47",
    badge: "S3 + ST7789 + Touch",
    chip: "ESP32-S3FN8",
    flash: "8MB Flash / 512KB SRAM",
    description: "Waveshare con display ST7789 172x320 SPI y touch capacitivo CST816S I2C.",
  },
  {
    id: "esp32dev",
    name: "ESP32 Dev Module (NodeMCU-32)",
    badge: "30 / 38 Pines",
    chip: "ESP32 Genérico",
    flash: "4MB Flash",
    description: "Módulo clásico ESP-WROOM-32 compatible con micro-ROS y FreeRTOS.",
  },
  {
    id: "esp32c3",
    name: "ESP32-C3 SuperMini",
    badge: "RISC-V 160MHz",
    chip: "ESP32-C3FN4",
    flash: "4MB Flash",
    description: "Factor de forma miniatura con arquitectura RISC-V y Wi-Fi 4 + BLE 5.",
  },
  {
    id: "esp32cam",
    name: "ESP32-CAM AI-Thinker",
    badge: "Cámara OV2640 + PSRAM",
    chip: "ESP32-D0WD",
    flash: "4MB Flash + 2MB PSRAM",
    description: "Módulo con sensor de cámara de 2MP y slot MicroSD para robótica visual.",
  },
];

export const CATEGORIES: FirmwareCategoryInfo[] = [
  {
    id: "microros",
    label: "Ecosistema micro-ROS",
    iconName: "Bot",
    description: "Nodos ROS 2 Humble con transporte Wi-Fi, portal flasherLab-Setup y OTA nativo.",
  },
  {
    id: "standalone_iot",
    label: "IoT & Control Autónomo",
    iconName: "Zap",
    description: "Proyectos ligeros sin ROS: servidor web interactivo local, control de GPIOs y OTA.",
  },
  {
    id: "hardware_demo",
    label: "Demos",
    iconName: "Monitor",
    description: "Demos de hardware, escáner de buses I2C/SPI y visualizador ST7789.",
  },
];

export const FIRMWARE_CATALOG: FirmwareItem[] = [
  // -------------------------------------------------------------
  // MICRO-ROS: DENKY32 / ESP32 DEV
  // -------------------------------------------------------------
  {
    id: "denky32-microros-full",
    title: "micro-ROS Humble Node + Portal flasherLab-Setup + OTA",
    category: "microros",
    board: "denky32",
    badge: "Probado en Hardware",
    tagline: "Template oficial listo para producción en ROS 2 Humble",
    description:
      "Publicador y suscriptor ROS 2 con reconexión continua al Agent. Incluye portal cautivo 'flasherLab-Setup' para configurar Wi-Fi e IP del Agent en memoria NVS permanente, más servidor de actualizaciones OTA inalámbricas.",
    features: [
      "Access Point 'flasherLab-Setup' (192.168.4.1) con redirección DNS automática",
      "Almacenamiento persistente en Preferences NVS (SSID, Contraseña, IP de Agente)",
      "Publicador std_msgs/Int32 en topic /chatter y Ping al Agente con delay no bloqueante",
      "Actualizador OTA integrado en endpoint /update con CORS habilitado",
      "Pulsar botón BOOT al encender fuerza el portal de configuración",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "denky32-microros-ota-merged.bin",
    binarySizeEstimate: "904 KB (Merged)",
    binaryPath: "/firmwares/denky32-microros-ota-merged.bin",
    otaBinaryPath: "/firmwares/denky32-microros-ota.bin",
    otaFilename: "denky32-microros-ota.bin",
    cppSourcePreview: `// ==============================================================
// micro-ROS Humble + Portal Cautivo 'flasherLab-Setup' + OTA
// Compatible con Denky32 / ESP32 WROOM-32
// ==============================================================
#include <Arduino.h>
#include <WiFi.h>
#include <Preferences.h>
#include <DNSServer.h>
#include <WebServer.h>
#include <micro_ros_platformio.h>
#include <rcl/rcl.h>
#include <rclc/rclc.h>
#include <std_msgs/msg/int32.h>
#include "OTAHelper.h"

#define CONFIG_AP_SSID "flasherLab-Setup"
#define CONFIG_AP_PASS "12345678"
#define CONFIG_BUTTON_PIN 0

OTAHelper ota;
Preferences prefs;
DNSServer dnsServer;
WebServer server(80);

rcl_publisher_t publisher;
std_msgs__msg__Int32 msg;
rclc_executor_t executor;
rcl_node_t node;

void setup() {
  Serial.begin(115200);
  pinMode(CONFIG_BUTTON_PIN, INPUT_PULLUP);

  // Portal flasherLab-Setup en caso de botón BOOT presionado
  if (digitalRead(CONFIG_BUTTON_PIN) == LOW) {
    startPortal("flasherLab-Setup");
  }

  // Carga credenciales NVS y conecta Wi-Fi
  connectNetworkFromNVS();

  // Inicia servicio OTA en http://<ESP32_IP>/update
  ota.begin("esp32-microros-node");

  // Inicia transporte micro-ROS UDP
  set_microros_wifi_transports(ssid, pass, agent_ip, 8888);
  initMicroROS();
}

void loop() {
  ota.handle();
  rclc_executor_spin_some(&executor, RCL_MS_TO_NS(10));
}`,
  },

  // -------------------------------------------------------------
  // MICRO-ROS: ESP32-S3-TOUCH-LCD-1.47
  // -------------------------------------------------------------
  {
    id: "s3-touch-microros-display",
    title: "micro-ROS Telemetría en Pantalla ST7789 + Touch + OTA",
    category: "microros",
    board: "esp32s3_touch_lcd_147",
    badge: "ESP32-S3 + Display",
    tagline: "Monitorea tópicos ROS 2 y estado del Agente directamente en el LCD 1.47\"",
    description:
      "Aprovecha el display ST7789 (172x320) para mostrar la IP local, el estado del Agent micro-ROS (Online/Offline) y el contador de mensajes recibidos. Permite cambiar de pantalla tocando el sensor CST816S.",
    features: [
      "Driver ST7789V optimizado vía SPI a 40MHz con colores RGB 16-bit",
      "Control de gestos y tap con el controlador capacitivo CST816S (I2C)",
      "Portal 'flasherLab-Setup' con interfaz visual de bienvenida en pantalla",
      "Suscripción a /cmd_vel y publicación de telemetría táctil en /touch_events",
      "OTA por Wi-Fi con barra de progreso renderizada en el display en tiempo real",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "esp32s3-touch-microros-merged.bin",
    binarySizeEstimate: "1.18 MB (Merged)",
    otaFilename: "esp32s3-touch-microros-app.bin",
    cppSourcePreview: `// ==============================================================
// ESP32-S3-Touch-LCD-1.47: micro-ROS + ST7789 + CST816S + OTA
// ==============================================================
#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <TFT_eSPI.h> // ST7789 172x320
#include "OTAHelper.h"

// Pines Waveshare ESP32-S3-Touch-LCD-1.47
#define LCD_MOSI 11
#define LCD_SCLK 12
#define LCD_CS    9
#define LCD_DC    8
#define LCD_RST  14
#define LCD_BL   15 // Retroiluminación PWM
#define TOUCH_SDA 4
#define TOUCH_SCL 5
#define TOUCH_INT 6

TFT_eSPI tft = TFT_eSPI();
OTAHelper ota;

void setup() {
  Serial.begin(115200);
  tft.init();
  tft.setRotation(1);
  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.drawString("flasherLab-Setup", 10, 20, 4);

  // Inicia portal 'flasherLab-Setup' si falta WiFi
  initFlasherLabPortal();
  ota.begin("s3-touch-microros");
}

void loop() {
  ota.handle();
  // Refresco de telemetría ROS 2 en pantalla
}`,
  },

  // -------------------------------------------------------------
  // MICRO-ROS: ESP32-C3 SUPERMINI
  // -------------------------------------------------------------
  {
    id: "c3-supermini-microros",
    title: "micro-ROS SuperMini RISC-V Node + flasherLab-Setup",
    category: "microros",
    board: "esp32c3",
    badge: "Ultra Compacto",
    tagline: "Micro nodo ROS 2 de bajo consumo para robótica distribuida",
    description:
      "Firmware optimizado para el chip monocore ESP32-C3 RISC-V. Ocupa memoria mínima, publica lecturas de ADC o GPIOs y se reconfigura por portal cautivo 'flasherLab-Setup' en cualquier momento.",
    features: [
      "Optimización -Os con footprint mínimo para chip monocore RISC-V",
      "Portal 'flasherLab-Setup' en memoria NVS flash",
      "Heartbeat periódico al Agente micro-ROS",
      "Actualizaciones remotas OTA sin necesidad de conectar el puerto USB-C nativo",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "esp32c3-microros-merged.bin",
    binarySizeEstimate: "820 KB (Merged)",
    otaFilename: "esp32c3-microros-app.bin",
    cppSourcePreview: `// micro-ROS para ESP32-C3 SuperMini (RISC-V)
#include <Arduino.h>
#include <micro_ros_platformio.h>
#include "OTAHelper.h"

OTAHelper ota;
void setup() {
  Serial.begin(115200);
  setupFlasherLabPortal("flasherLab-Setup");
  ota.begin("esp32c3-supermini-node");
}
void loop() {
  ota.handle();
}`,
  },

  // -------------------------------------------------------------
  // MICRO-ROS: ESP32-CAM
  // -------------------------------------------------------------
  {
    id: "esp32cam-microros-trigger",
    title: "micro-ROS Vision Trigger & Heartbeat + flasherLab-Setup",
    category: "microros",
    board: "esp32cam",
    badge: "Visión & PSRAM",
    tagline: "Nodo sincronizador para visión robótica con cámara OV2640",
    description:
      "Integra la inicialización de la cámara con PSRAM externa y publica topics de presencia y captura sincronizada hacia ROS 2.",
    features: [
      "Driver OV2640 inicializado con buffers en PSRAM",
      "Portal 'flasherLab-Setup' para evitar hardcodear credenciales en la tarjeta SD",
      "Soporte OTA por Wi-Fi",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "esp32cam-microros-merged.bin",
    binarySizeEstimate: "980 KB (Merged)",
    otaFilename: "esp32cam-microros-app.bin",
    cppSourcePreview: `// ESP32-CAM micro-ROS Vision Trigger
#include "esp_camera.h"
#include "OTAHelper.h"
// Configuración de pines cámara AI-Thinker...`,
  },

  // -------------------------------------------------------------
  // IOT & CONTROL AUTÓNOMO (SIN ROS): DENKY32 / ESP32 DEV
  // -------------------------------------------------------------
  {
    id: "denky32-iot-webserver",
    title: "Servidor Web Dashboard Autónomo + Portal flasherLab-Setup + OTA",
    category: "standalone_iot",
    board: "denky32",
    badge: "100% Sin micro-ROS",
    tagline: "Control de GPIOs, telemetría y consola web desde cualquier navegador",
    description:
      "Diseñado para proyectos que NO requieren ROS ni Docker. Levanta un servidor web interactivo con botones para conmutar relés/LEDs, lectura analógica de sensores en vivo, portal cautivo de rescate 'flasherLab-Setup' y OTA web.",
    features: [
      "No necesita PC externa, ni Docker, ni micro-ROS Agent (funciona 100% autónomo)",
      "Interfaz Web UI moderna responsiva servida directamente desde la memoria Flash",
      "Control de salidas digitales (GPIOs) con feedback de estado instantáneo por AJAX",
      "Monitoreo de voltaje, memoria RAM libre y tiempo de encendido (Uptime)",
      "Portal cautivo 'flasherLab-Setup' en 192.168.4.1 si cambia la red Wi-Fi",
      "Soporte de actualización inalámbrica OTA en /update con contraseña de seguridad",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "denky32-iot-dashboard-merged.bin",
    binarySizeEstimate: "640 KB (Merged)",
    otaFilename: "denky32-iot-dashboard-app.bin",
    cppSourcePreview: `// ==============================================================
// Tablero Web Autónomo IoT (Sin micro-ROS) + flasherLab-Setup + OTA
// ==============================================================
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <Preferences.h>
#include "OTAHelper.h"

WebServer server(80);
OTAHelper ota;
bool ledState = false;

const char INDEX_HTML[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>flasherLab - Tablero IoT</title>
  <style>
    body{font-family:sans-serif;background:#0B1727;color:#fff;text-align:center;padding:20px}
    .card{background:#101E30;border:1px solid #35516B;border-radius:12px;padding:24px;max-width:380px;margin:auto}
    .btn{background:#22D3EE;color:#0B1727;font-weight:bold;padding:12px 24px;border:none;border-radius:8px;cursor:pointer;font-size:16px}
  </style>
</head>
<body>
  <div class="card">
    <h2>flasherLab IoT Node</h2>
    <p>Estado Relé / LED: <b id="st">APAGADO</b></p>
    <button class="btn" onclick="toggle()">Alternar Salida</button>
  </div>
  <script>
    function toggle(){ fetch('/toggle').then(r=>r.text()).then(t=>{document.getElementById('st').innerText=t;}); }
  </script>
</body>
</html>
)rawliteral";

void setup() {
  Serial.begin(115200);
  pinMode(2, OUTPUT);
  // Conectar con portal de rescate 'flasherLab-Setup'
  setupNetworkPortal();

  server.on("/", HTTP_GET, [](){ server.send_P(200, "text/html", INDEX_HTML); });
  server.on("/toggle", HTTP_GET, [](){
    ledState = !ledState;
    digitalWrite(2, ledState ? HIGH : LOW);
    server.send(200, "text/plain", ledState ? "ENCENDIDO" : "APAGADO");
  });
  server.begin();
  ota.begin("iot-standalone-node");
}

void loop() {
  server.handleClient();
  ota.handle();
}`,
  },

  // -------------------------------------------------------------
  // IOT & CONTROL AUTÓNOMO: ESP32-S3-TOUCH-LCD-1.47
  // -------------------------------------------------------------
  {
    id: "s3-touch-iot-controller",
    title: "Servidor Web IoT + Panel Táctil Local en LCD 1.47\"",
    category: "standalone_iot",
    board: "esp32s3_touch_lcd_147",
    badge: "Control Dual Táctil/Web",
    tagline: "Controla actuadores desde la pantalla táctil o desde la web",
    description:
      "Control bidireccional: toca los botones en la pantalla de 1.47\" o entra desde tu celular a la página web del ESP32-S3. Ambos estados se mantienen sincronizados al instante.",
    features: [
      "Sin dependencias de ROS ni brokers MQTT externos",
      "Interfaz gráfica en ST7789 táctil con feedback háptico/visual",
      "Servidor HTTP embebido con endpoints REST /api/state y /api/toggle",
      "Portal 'flasherLab-Setup' con código QR o texto en pantalla para fácil conexión",
      "OTA por Wi-Fi accesible en /update",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "esp32s3-touch-iot-merged.bin",
    binarySizeEstimate: "780 KB (Merged)",
    otaFilename: "esp32s3-touch-iot-app.bin",
    cppSourcePreview: `// ESP32-S3-Touch-LCD-1.47 Servidor IoT + Touch Local
#include <Arduino.h>
#include <TFT_eSPI.h>
#include <WebServer.h>
#include "OTAHelper.h"

TFT_eSPI tft = TFT_eSPI();
WebServer server(80);
OTAHelper ota;

void setup() {
  Serial.begin(115200);
  tft.init();
  tft.fillScreen(TFT_BLACK);
  // Inicialización de servidor Web y OTA...
}`,
  },

  // -------------------------------------------------------------
  // HARDWARE DEMO: ESP32-S3-TOUCH-LCD-1.47
  // -------------------------------------------------------------
  {
    id: "s3-touch-hardware-demo",
    title: "Demo Hardware ST7789 (172x320) + CST816S Touch & Gestos",
    category: "hardware_demo",
    board: "esp32s3_touch_lcd_147",
    badge: "Demo de Fábrica LCD",
    tagline: "Test completo de display, tasa de refresco (FPS) y eventos táctiles",
    description:
      "Firmware interactivo para probar al 100% el hardware de la placa Waveshare ESP32-S3-Touch-LCD-1.47. Dibuja formas animadas, mide FPS por SPI, detecta coordenadas (X, Y) y gestos (Swipe Up/Down/Left/Right).",
    features: [
      "Test del panel ST7789V a resolución nativa 172x320 con control de brillo PWM",
      "Lectura por interrupción del chip táctil CST816S con detección de gestos",
      "Menú interactivo con paletas de color neón (Cyan, Orange, Magenta, Green)",
      "Monitor de temperatura interna del chip ESP32-S3 y frecuencia de reloj (240MHz)",
      "Incluye portal 'flasherLab-Setup' para actualizar el firmware por OTA sin cables",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "esp32s3-touch-demo-merged.bin",
    binarySizeEstimate: "690 KB (Merged)",
    otaFilename: "esp32s3-touch-demo-app.bin",
    cppSourcePreview: `// ==============================================================
// ESP32-S3-Touch-LCD-1.47 Demo de Fábrica ST7789 + CST816S
// ==============================================================
#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <TFT_eSPI.h>

#define TOUCH_SDA 4
#define TOUCH_SCL 5
#define LCD_BL 15

TFT_eSPI tft = TFT_eSPI();

void setup() {
  Serial.begin(115200);
  pinMode(LCD_BL, OUTPUT);
  analogWrite(LCD_BL, 220); // 85% brillo

  tft.init();
  tft.setRotation(0); // 172 x 320 vertical
  tft.fillScreen(TFT_NAVY);
  tft.setTextColor(TFT_WHITE);
  tft.drawCentreString("flasherLab Touch 1.47", 86, 30, 2);

  Wire.begin(TOUCH_SDA, TOUCH_SCL);
  Serial.println("[Touch-LCD-1.47] Hardware listo.");
}

void loop() {
  // Test táctil y animación de pantalla
}`,
  },

  // -------------------------------------------------------------
  // HARDWARE DEMO: I2C/SPI SCANNER (UNIVERSAL)
  // -------------------------------------------------------------
  {
    id: "universal-i2c-scanner",
    title: "Escáner Diagnóstico I2C / SPI & Blink de Hardware",
    category: "hardware_demo",
    board: "denky32",
    badge: "Diagnóstico Universal",
    tagline: "Verifica qué sensores y dispositivos están conectados a tu ESP32",
    description:
      "Explora todas las direcciones I2C (0x01 a 0x7F) e informa por la consola serial en tiempo real qué dispositivos responden (OLED SSD1306, IMU MPU6050, CST816S, BME280, etc.). Hace parpadear el LED de estado.",
    features: [
      "Escaneo ultrarrápido de 127 direcciones I2C con reporte de dirección HEX",
      "Identificación automática de sensores comunes de robótica",
      "Prueba de oscilación de reloj de pines GPIO y reporte de chip ID / MAC",
      "Compatible con todas las placas ESP32, S3 y C3",
      "Actualizable de forma inalámbrica vía OTA en /update",
    ],
    portalSsid: "flasherLab-Setup",
    portalIp: "192.168.4.1",
    otaSupported: true,
    defaultAddress: 0x0000,
    firmwareFilename: "esp32-i2c-scanner-merged.bin",
    binarySizeEstimate: "290 KB (Merged)",
    otaFilename: "esp32-i2c-scanner-app.bin",
    cppSourcePreview: `// Escáner Universal I2C para ESP32
#include <Arduino.h>
#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin();
  Serial.println("\\n--- [flasherLab] Escáner I2C Iniciado ---");
}

void loop() {
  byte count = 0;
  for (byte address = 1; address < 127; ++address) {
    Wire.beginTransmission(address);
    if (Wire.endTransmission() == 0) {
      Serial.printf("[I2C] Dispositivo encontrado en: 0x%02X\\n", address);
      count++;
    }
  }
  delay(3000);
}`,
  },
];
