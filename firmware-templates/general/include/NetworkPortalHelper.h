#pragma once

#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>

#if !defined(PORTAL_DISABLE_OLED) && __has_include(<Adafruit_SH110X.h>) && __has_include(<Adafruit_GFX.h>)
#define NETWORK_PORTAL_HAS_OLED 1
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SH110X.h>
#else
#define NETWORK_PORTAL_HAS_OLED 0
#endif

/*
 * ============================================================
 * NetworkPortalHelper.h
 * ============================================================
 *
 * Helper generalista para gestión dinámica de Wi-Fi en ESP32:
 *
 *   1. Almacena credenciales Wi-Fi en memoria no volátil (NVS - Preferences).
 *   2. Detección automática de pantalla OLED (SH110X en 0x3C/0x3D) con fallback
 *      transparente a Serial si la pantalla no está conectada.
 *   3. Si no hay red guardada o falla la conexión: Levanta Access Point +
 *      Portal Cautivo web en http://192.168.4.1.
 *   4. Botón BOOT (GPIO 0) para borrar credenciales y forzar apertura del portal.
 *   5. Compatible con actualizaciones inalámbricas OTA (OTAHelper.h).
 *
 * ============================================================
 */

struct NetworkConfig
{
    String ssid = "";
    String password = "";
};

class NetworkPortalHelper
{
public:
    explicit NetworkPortalHelper(uint16_t web_port = 80)
        : server_(web_port),
#if NETWORK_PORTAL_HAS_OLED
          display_(128, 64, &Wire, -1),
#endif
          oled_present_(false),
          wifi_timeout_ms_(10000),
          boot_button_pin_(0),
          status_led_pin_(2),
          ap_ssid_("ESP32_CONFIG_AP"),
          ap_pass_("12345678")
    {
    }

    // ========================================================
    // DETECCIÓN E INICIALIZACIÓN DE PANTALLA OLED
    // ========================================================
    bool initOLED(uint8_t i2c_addr = 0x3C, int sda_pin = -1, int scl_pin = -1)
    {
#if NETWORK_PORTAL_HAS_OLED
        if (sda_pin >= 0 && scl_pin >= 0)
        {
            Wire.begin(sda_pin, scl_pin);
        }
        else
        {
            Wire.begin();
        }

        // Probar dirección I2C antes de inicializar
        Wire.beginTransmission(i2c_addr);
        if (Wire.endTransmission() != 0)
        {
            // Intentar dirección secundaria común (0x3D) si falló 0x3C
            if (i2c_addr == 0x3C)
            {
                Wire.beginTransmission(0x3D);
                if (Wire.endTransmission() == 0)
                {
                    i2c_addr = 0x3D;
                }
                else
                {
                    oled_present_ = false;
                    Serial.println("[NetworkPortal] Pantalla OLED no detectada en I2C. Salida redirigida a Serial.");
                    return false;
                }
            }
            else
            {
                oled_present_ = false;
                Serial.println("[NetworkPortal] Pantalla OLED no detectada en I2C. Salida redirigida a Serial.");
                return false;
            }
        }

        oled_present_ = display_.begin(i2c_addr, true);
        if (oled_present_)
        {
            display_.clearDisplay();
            display_.setTextColor(SH110X_WHITE);
            display_.setTextSize(1);
            display_.setCursor(0, 0);
            display_.println("NetworkPortal");
            display_.println("OLED Listo");
            display_.display();
            delay(300);
            Serial.printf("[NetworkPortal] Pantalla OLED detectada e inicializada en 0x%02X.\n", i2c_addr);
        }
        else
        {
            Serial.println("[NetworkPortal] Fallo al iniciar display OLED. Usando Serial.");
        }

        return oled_present_;
#else
        (void) i2c_addr;
        (void) sda_pin;
        (void) scl_pin;
        oled_present_ = false;
        return false;
#endif
    }

    // ========================================================
    // MOSTRAR MENSAJE (SERIAL + OLED SI EXISTE)
    // ========================================================
    void showMessage(
        const char * title,
        const char * line1,
        const char * line2 = "",
        const char * line3 = "",
        const char * line4 = "")
    {
        // 1. Siempre mostrar por Serial
        Serial.println("----------------------------------------");
        Serial.printf("[PORTAL] %s\n", title);
        if (line1 && strlen(line1)) Serial.println(line1);
        if (line2 && strlen(line2)) Serial.println(line2);
        if (line3 && strlen(line3)) Serial.println(line3);
        if (line4 && strlen(line4)) Serial.println(line4);
        Serial.println("----------------------------------------");

        // 2. Si hay pantalla OLED física, renderizar
#if NETWORK_PORTAL_HAS_OLED
        if (oled_present_)
        {
            display_.clearDisplay();
            display_.setTextColor(SH110X_WHITE);
            display_.setTextSize(1);
            display_.setCursor(0, 0);

            display_.println(title);
            display_.println("----------------");

            if (line1 && strlen(line1)) display_.println(line1);
            if (line2 && strlen(line2)) display_.println(line2);
            if (line3 && strlen(line3)) display_.println(line3);
            if (line4 && strlen(line4)) display_.println(line4);

            display_.display();
        }
#endif
    }

    // ========================================================
    // GESTIÓN DE CONFIGURACIÓN NVS
    // ========================================================
    bool loadConfig(NetworkConfig & config)
    {
        prefs_.begin("netcfg", true);
        String ssid = prefs_.getString("ssid", "");
        String pass = prefs_.getString("pass", "");
        prefs_.end();

        if (ssid.length() == 0)
        {
            return false;
        }

        config.ssid = ssid;
        config.password = pass;
        return true;
    }

    void saveConfig(const String & ssid, const String & pass)
    {
        prefs_.begin("netcfg", false);
        prefs_.putString("ssid", ssid);
        prefs_.putString("pass", pass);
        prefs_.end();
        Serial.println("[NetworkPortal] Configuracion Wi-Fi guardada en NVS.");
    }

    void clearConfig()
    {
        prefs_.begin("netcfg", false);
        prefs_.clear();
        prefs_.end();
        Serial.println("[NetworkPortal] Configuracion borrada de NVS.");
    }

    // ========================================================
    // CONEXIÓN WI-FI CON TIMEOUT SEGURO
    // ========================================================
    bool connectWiFi(const NetworkConfig & config, uint32_t timeout_ms = 10000)
    {
        WiFi.mode(WIFI_STA);
        WiFi.begin(config.ssid.c_str(), config.password.c_str());

        showMessage("CONECTANDO WIFI", config.ssid.c_str(), "Espere por favor...");

        unsigned long start = millis();
        while (WiFi.status() != WL_CONNECTED && (millis() - start) < timeout_ms)
        {
            delay(500);
            Serial.print(".");
        }
        Serial.println();

        if (WiFi.status() == WL_CONNECTED)
        {
            Serial.print("[NetworkPortal] WiFi Conectado. IP local: ");
            Serial.println(WiFi.localIP());
            return true;
        }

        return false;
    }

    // ========================================================
    // FLUJO TODO-EN-UNO (OPCIONAL)
    // ========================================================
    bool begin(
        NetworkConfig & out_config,
        const char * default_ssid = nullptr,
        const char * default_pass = nullptr,
        const char * ap_ssid = "ESP32_CONFIG_AP",
        const char * ap_pass = "12345678",
        int boot_button_pin = 0,
        bool use_oled = true,
        uint8_t oled_addr = 0x3C)
    {
        ap_ssid_ = ap_ssid;
        ap_pass_ = ap_pass;
        boot_button_pin_ = boot_button_pin;

        if (use_oled)
        {
            initOLED(oled_addr);
        }

        // 1. Verificación de botón físico BOOT (si boot_button_pin_ >= 0)
        if (boot_button_pin_ >= 0)
        {
            pinMode(boot_button_pin_, INPUT_PULLUP);
            delay(50);

            if (digitalRead(boot_button_pin_) == LOW)
            {
                showMessage("RESET FORZADO", "Boton BOOT presionado", "Borrando NVS...", "Abriendo portal...");
                clearConfig();
                startPortal();
                return false;
            }
        }

        // 2. Cargar configuración de NVS o fallback a credenciales por defecto
        if (!loadConfig(current_config_))
        {
            if (default_ssid && strlen(default_ssid) > 0 && strcmp(default_ssid, "TU_WIFI_SSID") != 0)
            {
                current_config_.ssid = default_ssid;
                current_config_.password = default_pass ? default_pass : "";
            }
            else
            {
                showMessage("SIN CONFIG", "No hay red guardada", "Iniciando AP...", ap_ssid_.c_str());
                startPortal();
                return false;
            }
        }

        // 3. Conectar a Wi-Fi
        if (!connectWiFi(current_config_, wifi_timeout_ms_))
        {
            showMessage("ERROR WIFI", "No se pudo conectar a:", current_config_.ssid.c_str(), "Abriendo portal...");
            startPortal();
            return false;
        }

        // 4. Conexión exitosa
        showMessage("WIFI CONECTADO", current_config_.ssid.c_str(), ("IP: " + WiFi.localIP().toString()).c_str(), "OTA: /update");
        out_config = current_config_;
        return true;
    }

    // ========================================================
    // PORTAL CAUTIVO WEB (ACCESS POINT + DNS)
    // ========================================================
    void startPortal(const char * ap_ssid = nullptr, const char * ap_pass = nullptr)
    {
        if (ap_ssid && strlen(ap_ssid) > 0) ap_ssid_ = ap_ssid;
        if (ap_pass && strlen(ap_pass) > 0) ap_pass_ = ap_pass;

        setupAP();

        showMessage(
            "PORTAL CONFIG",
            ("AP: " + ap_ssid_).c_str(),
            ("PASS: " + ap_pass_).c_str(),
            "WEB: 192.168.4.1"
        );

        server_.on("/", HTTP_GET, [this]() {
            server_.send(200, "text/html", buildHtml());
        });

        configureCaptiveRoutes();

        server_.on("/save", HTTP_POST, [this]() {
            String ssid = server_.arg("ssid");
            String pass = server_.arg("password");

            if (ssid.length() == 0)
            {
                server_.send(400, "text/html", "<h2>Datos invalidos</h2><p>Ingrese un nombre de red Wi-Fi (SSID).</p>");
                return;
            }

            saveConfig(ssid, pass);
            server_.send(200, "text/html", "<h2>Configuracion guardada</h2><p>Reiniciando ESP32...</p>");
            showMessage("CONFIG GUARDADA", "SSID: " + ssid, "Reiniciando...");
            delay(2000);
            ESP.restart();
        });

        server_.onNotFound([this]() { redirectToPortal(); });
        server_.begin();

        if (status_led_pin_ >= 0)
        {
            pinMode(status_led_pin_, OUTPUT);
        }

        // Parpadeo rápido continuo (150 ms) para indicar visualmente modo Portal AP
        uint32_t last_blink = 0;
        bool led_on = false;
        while (true)
        {
            dns_server_.processNextRequest();
            server_.handleClient();

            if (status_led_pin_ >= 0 && (millis() - last_blink) >= 150)
            {
                last_blink = millis();
                led_on = !led_on;
                digitalWrite(status_led_pin_, led_on ? HIGH : LOW);
            }
            delay(10);
        }
    }

    // Sobrecarga conveniente para mostrar Strings
    void showMessage(const char * title, const String & line1, const String & line2 = "", const String & line3 = "", const String & line4 = "")
    {
        showMessage(title, line1.c_str(), line2.c_str(), line3.c_str(), line4.c_str());
    }

    bool isOLEDDetected() const { return oled_present_; }
#if NETWORK_PORTAL_HAS_OLED
    Adafruit_SH1106G & getDisplay() { return display_; }
#endif
    void setStatusLedPin(int pin) { status_led_pin_ = pin; }

private:
    WebServer server_;
    DNSServer dns_server_;
    Preferences prefs_;
#if NETWORK_PORTAL_HAS_OLED
    Adafruit_SH1106G display_;
#endif

    bool oled_present_;
    uint32_t wifi_timeout_ms_;
    int boot_button_pin_;
    int status_led_pin_;

    String ap_ssid_;
    String ap_pass_;
    NetworkConfig current_config_;

    void setupAP()
    {
        WiFi.disconnect(true);
        delay(300);
        WiFi.mode(WIFI_AP);

        IPAddress ap_ip(192, 168, 4, 1);
        IPAddress subnet(255, 255, 255, 0);
        WiFi.softAPConfig(ap_ip, ap_ip, subnet);
        WiFi.softAP(ap_ssid_.c_str(), ap_pass_.c_str());
        delay(500);

        dns_server_.start(53, "*", WiFi.softAPIP());
    }

    void configureCaptiveRoutes()
    {
        static const char * routes[] = {
            "/generate_204", "/gen_204", "/fwlink", "/connecttest.txt",
            "/hotspot-detect.html", "/library/test/success.html", "/canonical.html"
        };
        for (const char * r : routes)
        {
            server_.on(r, HTTP_GET, [this]() { redirectToPortal(); });
        }
    }

    void redirectToPortal()
    {
        server_.send(200, "text/html", buildHtml());
    }

    String buildCss()
    {
        return R"rawliteral(<style>
:root{--card:#ffffff;--primary:#2563eb;--primary-dark:#1d4ed8;--text:#1e293b;--muted:#64748b;--border:#dbe3ef;}
*{box-sizing:border-box;}
body{margin:0;min-height:100vh;font-family:system-ui,-apple-system,sans-serif;background:linear-gradient(135deg,#0f172a,#1e3a8a);display:flex;align-items:center;justify-content:center;padding:20px;color:var(--text);}
.card{width:100%;max-width:440px;background:var(--card);border-radius:18px;box-shadow:0 20px 40px rgba(0,0,0,.35);overflow:hidden;}
.header{padding:24px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:white;text-align:center;}
.header h1{margin:0;font-size:24px;}.header p{margin:6px 0 0;font-size:14px;opacity:.9;}
.content{padding:24px;}
.status{background:#eff6ff;border:1px solid #bfdbfe;color:#1e40af;padding:12px;border-radius:12px;font-size:13px;line-height:1.4;margin-bottom:18px;}
label{font-weight:700;font-size:13px;display:block;margin:14px 0 6px;}
input{width:100%;padding:12px;border:1px solid var(--border);border-radius:10px;font-size:15px;outline:none;}
input:focus{border-color:var(--primary);box-shadow:0 0 0 3px rgba(37,99,235,.18);}
button{width:100%;margin-top:22px;padding:13px;background:var(--primary);color:white;border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer;}
button:hover{background:var(--primary-dark);}
.note{margin-top:20px;font-size:13px;color:var(--muted);line-height:1.45;}
.code{background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;font-family:Consolas,monospace;font-size:12px;overflow-x:auto;margin-top:6px;}
</style>)rawliteral";
    }

    String buildHtml()
    {
        String html = "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width, initial-scale=1.0'><title>ESP32 Wi-Fi Config</title>";
        html += buildCss();
        html += R"rawliteral(</head><body><div class='card'><div class='header'><h1>ESP32 Portal</h1><p>Configuración de Red Wi-Fi</p></div><div class='content'><div class='status'><b>Configuración Wi-Fi</b><br>Ingrese el nombre (SSID) y contraseña de su red Wi-Fi 2.4 GHz. El ESP32 los guardará en memoria flash y se reiniciará.</div><form action='/save' method='POST'><label>SSID Wi-Fi</label><input name='ssid' placeholder='Ej: MiRedWiFi' required><label>Contraseña Wi-Fi</label><input name='password' type='password' placeholder='Clave de la red'><button type='submit'>Guardar y Reiniciar</button></form><div class='note'><b>Dirección del portal:</b><div class='code'>http://192.168.4.1</div></div></div></div></body></html>)rawliteral";
        return html;
    }
};
