// ==============================================================================
// ESP32 General Template: Wi-Fi + Portal Cautivo + OTA + OLED/Serial + Blink
// ==============================================================================
// Flujo:
//   1. Detecta pantalla OLED SH110X (0x3C/0x3D) o usa Serial automáticamente.
//   2. Verifica botón BOOT (GPIO 0) para resetear credenciales si se mantiene pulsado.
//   3. Carga credenciales Wi-Fi desde NVS; si no existen, usa las definidas abajo.
//   4. Si el Wi-Fi no está configurado o falla al conectar, abre el Portal Cautivo
//      (AP: "ESP32_CONFIG_AP" / 192.168.4.1).
//   5. Con Wi-Fi activo, inicia el servidor OTA (puerto 80, /update) y ejecuta
//      la lógica principal (Blink no bloqueante en GPIO 2).
// ==============================================================================

#include <Arduino.h>
#include <WiFi.h>
#include "OTAHelper.h"
#include "NetworkPortalHelper.h"

// ------------------------------------------------------------------------------
// Configuración de red por defecto (se usa si no hay datos en NVS)
// ------------------------------------------------------------------------------
const char DEFAULT_WIFI_SSID[] = "TU_WIFI_SSID";
const char DEFAULT_WIFI_PASS[] = "TU_WIFI_PASSWORD";

const char AP_SSID[] = "ESP32_CONFIG_AP";
const char AP_PASS[] = "12345678";

// ------------------------------------------------------------------------------
// Hardware y temporización no bloqueante
// ------------------------------------------------------------------------------
const uint8_t LED_PIN = 2;
const int BOOT_PIN = 0; // Pin BOOT para forzar portal web (-1 para desactivar)

const uint32_t BLINK_INTERVAL_MS = 1000;
const uint32_t WIFI_WARNING_PERIOD_MS = 5000;

// ------------------------------------------------------------------------------
// Instancias y estado
// ------------------------------------------------------------------------------
NetworkPortalHelper portal;
OTAHelper ota;
NetworkConfig net_cfg;

bool led_state = false;
uint32_t last_blink_ms = 0;

bool wifi_was_connected = true;
uint32_t wifi_last_warning_ms = 0;

void setup()
{
    Serial.begin(115200);
    delay(300);

    pinMode(LED_PIN, OUTPUT);
    digitalWrite(LED_PIN, LOW);

    Serial.println();
    Serial.println("========================================");
    Serial.println("      ESP32 General Template Ready      ");
    Serial.println("========================================");

    // 1. Configurar LED de estado y detectar pantalla OLED (fallback automático a Serial)
    portal.setStatusLedPin(LED_PIN);
    portal.initOLED(0x3C);

    // 2. Verificar botón BOOT (si BOOT_PIN >= 0) al arrancar para forzar el portal
    if (BOOT_PIN >= 0)
    {
        pinMode(BOOT_PIN, INPUT_PULLUP);
        delay(50);
        if (digitalRead(BOOT_PIN) == LOW)
        {
            portal.showMessage("RESET FORZADO", "Boton BOOT presionado", "Borrando NVS...", "Abriendo portal...");
            portal.clearConfig();
            portal.startPortal(AP_SSID, AP_PASS);
            return;
        }
    }

    // 3. Cargar configuración desde NVS; si no existe, usar credenciales del código
    if (portal.loadConfig(net_cfg))
    {
        Serial.println("[APP] Credenciales Wi-Fi cargadas desde NVS.");
    }
    else
    {
        net_cfg.ssid = DEFAULT_WIFI_SSID;
        net_cfg.password = DEFAULT_WIFI_PASS;
    }

    // 4. Si el SSID sigue siendo el placeholder inicial o está vacío, abrir portal
    if (net_cfg.ssid == "TU_WIFI_SSID" || net_cfg.ssid == "YOUR_WIFI_SSID" || net_cfg.ssid.length() == 0)
    {
        portal.showMessage("SIN CONFIG", "Wi-Fi no configurado", "Iniciando AP...", "192.168.4.1");
        portal.startPortal(AP_SSID, AP_PASS);
        return;
    }

    // 5. Intentar conectar a Wi-Fi con timeout de 10 segundos
    if (!portal.connectWiFi(net_cfg, 10000))
    {
        portal.showMessage("ERROR WIFI", "No se pudo conectar a:", net_cfg.ssid.c_str(), "Abriendo portal...");
        portal.startPortal(AP_SSID, AP_PASS);
        return;
    }

    // 6. Wi-Fi conectado: iniciar servidor OTA (puerto 80, /update)
    ota.begin();
    portal.showMessage(
        "ESP32 LISTO",
        net_cfg.ssid.c_str(),
        ("IP: " + WiFi.localIP().toString()).c_str(),
        "OTA: /update"
    );

    Serial.println("[APP] Sistema inicializado. Entrando en loop principal...");
}

void loop()
{
    // 1. Atender peticiones de actualización OTA inalámbrica
    ota.handle();

    // 2. Supervisar conexión Wi-Fi sin bloquear la aplicación
    const uint32_t now = millis();
    if (WiFi.status() != WL_CONNECTED)
    {
        if (wifi_was_connected || (now - wifi_last_warning_ms) >= WIFI_WARNING_PERIOD_MS)
        {
            Serial.println("[WIFI] Conexion perdida. Esperando reconexion...");
            wifi_last_warning_ms = now;
        }
        wifi_was_connected = false;
    }
    else if (!wifi_was_connected)
    {
        Serial.print("[WIFI] Conexion restaurada. IP: ");
        Serial.println(WiFi.localIP());
        wifi_was_connected = true;
    }

    // 3. Lógica de aplicación: Blink no bloqueante en GPIO 2
    if ((now - last_blink_ms) >= BLINK_INTERVAL_MS)
    {
        last_blink_ms = now;
        led_state = !led_state;
        digitalWrite(LED_PIN, led_state ? HIGH : LOW);
    }
}
