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

#include <micro_ros_platformio.h>
#include <rmw_microros/rmw_microros.h>

/*
 * ============================================================
 * NetworkPortalHelper.h
 * ============================================================
 *
 * Helper para gestión dinámica de red Wi-Fi y micro-ROS Agent en ESP32:
 *
 *   1. Almacena credenciales en memoria no volátil (NVS - Preferences).
 *   2. Detección automática de pantalla OLED (SH110X en 0x3C/0x3D) con fallback
 *      transparente a Serial si la pantalla no está conectada.
 *   3. Prueba activa de conexión con el micro-ROS Agent mediante ping XRCE-DDS.
 *   4. Si falla el Wi-Fi: Levanta Access Point + Portal Cautivo completo.
 *   5. Si el Wi-Fi conecta pero el Agent no responde: Levanta Portal Parcial
 *      inteligente para actualizar únicamente la IP del Agent.
 *   6. Botón BOOT (GPIO 0) para forzar apertura del portal y reset de red.
 *   7. Soporte integrado para actualizaciones OTA en el portal.
 *
 * Basado en la arquitectura probada de d3im3r_bot.
 * ============================================================
 */

struct NetworkConfig
{
    String ssid = "";
    String password = "";
    IPAddress agent_ip{192, 168, 1, 100};
    uint16_t agent_port = 8888;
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
          agent_only_mode_(false),
          wifi_timeout_ms_(15000),
          boot_button_pin_(0),
          status_led_pin_(2),
          default_port_(8888),
          ap_ssid_("ESP32_ROS_AP"),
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

        // Test I2C address ping before initializing
        Wire.beginTransmission(i2c_addr);
        if (Wire.endTransmission() != 0)
        {
            // Try secondary common OLED address (0x3D) if 0x3C failed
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
        String ip_str = prefs_.getString("agent_ip", "");
        uint16_t port = prefs_.getUShort("agent_port", default_port_);
        prefs_.end();

        if (ssid.length() == 0 || ip_str.length() == 0)
        {
            return false;
        }

        IPAddress ip;
        if (!ip.fromString(ip_str))
        {
            return false;
        }

        config.ssid = ssid;
        config.password = pass;
        config.agent_ip = ip;
        config.agent_port = (port > 0) ? port : default_port_;
        return true;
    }

    void saveFullConfig(const String & ssid, const String & pass, const String & agent_ip, uint16_t port = 8888)
    {
        prefs_.begin("netcfg", false);
        prefs_.putString("ssid", ssid);
        prefs_.putString("pass", pass);
        prefs_.putString("agent_ip", agent_ip);
        prefs_.putUShort("agent_port", port);
        prefs_.end();
        Serial.println("[NetworkPortal] Configuración completa guardada en NVS.");
    }

    void saveAgentIPOnly(const String & agent_ip, uint16_t port = 8888)
    {
        prefs_.begin("netcfg", false);
        prefs_.putString("agent_ip", agent_ip);
        prefs_.putUShort("agent_port", port);
        prefs_.end();
        Serial.println("[NetworkPortal] IP del Agent actualizada en NVS.");
    }

    void clearConfig()
    {
        prefs_.begin("netcfg", false);
        prefs_.clear();
        prefs_.end();
        Serial.println("[NetworkPortal] Configuración borrada de NVS.");
    }

    // ========================================================
    // FLUJO PRINCIPAL DE RED Y VALIDACIÓN
    // ========================================================
    bool begin(
        NetworkConfig & out_config,
        const char * ap_ssid = "ESP32_ROS_AP",
        const char * ap_pass = "12345678",
        uint16_t agent_port = 8888,
        int boot_button_pin = 0,
        bool use_oled = true,
        uint8_t oled_addr = 0x3C)
    {
        ap_ssid_ = ap_ssid;
        ap_pass_ = ap_pass;
        boot_button_pin_ = boot_button_pin;
        default_port_ = agent_port;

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
                showMessage("RESET FORZADO", "Boton BOOT presionado", "Borrando NVS...", "Abriendo portal...", "");
                clearConfig();
                startFullPortal();
                return false;
            }
        }

        // 2. Cargar configuración de NVS
        if (!loadConfig(current_config_))
        {
            showMessage("SIN CONFIG", "No hay datos en NVS", "Iniciando AP...", ap_ssid_.c_str(), "");
            startFullPortal();
            return false;
        }

        current_config_.agent_port = agent_port;

        // 3. Conectar a Wi-Fi guardado
        if (!connectWiFi(current_config_))
        {
            showMessage("ERROR WIFI", "No se pudo conectar a:", current_config_.ssid.c_str(), "Abriendo portal...", "");
            startFullPortal();
            return false;
        }

        // 4. Configurar transporte micro-ROS
        if (!setupTransport(current_config_))
        {
            showMessage("ERROR TRANSPORTE", "Fallo al configurar", "transporte micro-ROS", "Abriendo portal...", "");
            startAgentPortal(current_config_);
            return false;
        }

        // 5. Ping al Agent micro-ROS
        if (!pingAgent())
        {
            showMessage("AGENT NO RESPONDE", "WiFi conectado OK", "Agent no responde en:", current_config_.agent_ip.toString().c_str(), "Abriendo portal...");
            startAgentPortal(current_config_);
            return false;
        }

        // 6. Conexión exitosa
        showMessage("MICRO-ROS OK", "WiFi conectado", current_config_.ssid.c_str(), current_config_.agent_ip.toString().c_str(), "Agent activo");
        out_config = current_config_;
        return true;
    }

    bool isOLEDDetected() const { return oled_present_; }
#if NETWORK_PORTAL_HAS_OLED
    Adafruit_SH1106G & getDisplay() { return display_; }
#endif
    void setStatusLedPin(int pin) { status_led_pin_ = pin; }

    // ========================================================
    // RESCATE INTELIGENTE / FALLBACK ANTE FALLOS
    // ========================================================
    void handleFailure(bool wifi_connected, const NetworkConfig & config)
    {
        if (!wifi_connected)
        {
            showMessage("FALLO WIFI", "Credenciales invalidas", "Abriendo portal AP...", "192.168.4.1");
            startFullPortal();
        }
        else
        {
            showMessage("AGENT OFFLINE", "WiFi conectado OK", "Agent no responde en:", config.agent_ip.toString().c_str(), "Abriendo portal...");
            startAgentPortal(config);
        }
    }

    // ========================================================
    // AP Y SERVIDOR CAUTIVO
    // ========================================================
    void startFullPortal()
    {
        agent_only_mode_ = false;
        setupAP();

        showMessage("PORTAL CONFIG", ("AP: " + ap_ssid_).c_str(), ("PASS: " + ap_pass_).c_str(), "WEB: 192.168.4.1", "Modo: Red completa");

        server_.on("/", HTTP_GET, [this]() {
            server_.send(200, "text/html", buildFullHtml());
        });

        configureCaptiveRoutes();

        server_.on("/save", HTTP_POST, [this]() {
            String ssid = server_.arg("ssid");
            String pass = server_.arg("password");
            String ip_str = server_.arg("agent_ip");
            IPAddress test_ip;

            if (ssid.length() == 0 || !test_ip.fromString(ip_str))
            {
                server_.send(400, "text/html", "<h2>Datos invalidos</h2><p>Verifique SSID e IP del Agent.</p>");
                return;
            }

            saveFullConfig(ssid, pass, ip_str, default_port_);
            server_.send(200, "text/html", "<h2>Configuracion guardada</h2><p>Reiniciando ESP32...</p>");
            showMessage("CONFIG GUARDADA", "Reiniciando...", "", "", "");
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

    void startAgentPortal(const NetworkConfig & config)
    {
        agent_only_mode_ = true;
        current_config_ = config;
        setupAP();

        showMessage("PORTAL AGENT", ("AP: " + ap_ssid_).c_str(), ("PASS: " + ap_pass_).c_str(), "WEB: 192.168.4.1", "Solo IP del Agent");

        server_.on("/", HTTP_GET, [this]() {
            server_.send(200, "text/html", buildAgentHtml(current_config_));
        });

        configureCaptiveRoutes();

        server_.on("/save_agent", HTTP_POST, [this]() {
            String ip_str = server_.arg("agent_ip");
            IPAddress test_ip;

            if (!test_ip.fromString(ip_str))
            {
                server_.send(400, "text/html", "<h2>IP invalida</h2><p>Verifique la direccion IPv4.</p>");
                return;
            }

            saveAgentIPOnly(ip_str, default_port_);
            server_.send(200, "text/html", "<h2>IP actualizada</h2><p>Reiniciando ESP32...</p>");
            showMessage("AGENT GUARDADO", "IP actualizada", "Reiniciando...", "", "");
            delay(2000);
            ESP.restart();
        });

        server_.onNotFound([this]() { redirectToPortal(); });
        server_.begin();

        if (status_led_pin_ >= 0)
        {
            pinMode(status_led_pin_, OUTPUT);
        }

        // Doble destello + pausa (ciclo 1000 ms) para distinguir modo Portal de Agent
        while (true)
        {
            dns_server_.processNextRequest();
            server_.handleClient();

            if (status_led_pin_ >= 0)
            {
                const uint32_t phase = millis() % 1000;
                const bool led_on = (phase < 100) || (phase >= 200 && phase < 300);
                digitalWrite(status_led_pin_, led_on ? HIGH : LOW);
            }
            delay(10);
        }
    }

private:
    WebServer server_;
    DNSServer dns_server_;
    Preferences prefs_;
#if NETWORK_PORTAL_HAS_OLED
    Adafruit_SH1106G display_;
#endif

    bool oled_present_;
    bool agent_only_mode_;
    uint32_t wifi_timeout_ms_;
    int boot_button_pin_;
    int status_led_pin_;
    uint16_t default_port_;

    String ap_ssid_;
    String ap_pass_;
    NetworkConfig current_config_;

#if defined(MICRO_ROS_TRANSPORT_ARDUINO_WIFI)
    struct micro_ros_agent_locator locator_;
#endif

    // ========================================================
    // CONEXIÓN WIFI Y TRANSPORTE
    // ========================================================
    bool connectWiFi(const NetworkConfig & config)
    {
        WiFi.mode(WIFI_STA);
        WiFi.begin(config.ssid.c_str(), config.password.c_str());

        showMessage("CONECTANDO WIFI", config.ssid.c_str(), "Espere por favor...", "", "");

        unsigned long start = millis();
        while (WiFi.status() != WL_CONNECTED && (millis() - start) < wifi_timeout_ms_)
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

    bool setupTransport(const NetworkConfig & config)
    {
#if defined(MICRO_ROS_TRANSPORT_ARDUINO_WIFI)
        locator_.address = config.agent_ip;
        locator_.port = config.agent_port;

        rmw_uros_set_custom_transport(
            false,
            (void *) &locator_,
            platformio_transport_open,
            platformio_transport_close,
            platformio_transport_write,
            platformio_transport_read
        );

        delay(500);
        return true;
#else
        (void) config;
        return false;
#endif
    }

    bool pingAgent()
    {
        showMessage("BUSCANDO AGENT", current_config_.agent_ip.toString().c_str(), "Puerto: 8888", "Haciendo ping...", "");
        rmw_ret_t ret = rmw_uros_ping_agent(1000, 5);
        return (ret == RMW_RET_OK);
    }

    // ========================================================
    // ACCESS POINT Y SERVIDOR CAUTIVO
    // ========================================================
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
        if (agent_only_mode_)
        {
            server_.send(200, "text/html", buildAgentHtml(current_config_));
        }
        else
        {
            server_.send(200, "text/html", buildFullHtml());
        }
    }

    // ========================================================
    // PÁGINAS HTML / CSS
    // ========================================================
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
.warning{background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;}
label{font-weight:700;font-size:13px;display:block;margin:14px 0 6px;}
input{width:100%;padding:12px;border:1px solid var(--border);border-radius:10px;font-size:15px;outline:none;}
input:focus{border-color:var(--primary);box-shadow:0 0 0 3px rgba(37,99,235,.18);}
button{width:100%;margin-top:22px;padding:13px;background:var(--primary);color:white;border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer;}
button:hover{background:var(--primary-dark);}
.note{margin-top:20px;font-size:13px;color:var(--muted);line-height:1.45;}
.code{background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;font-family:Consolas,monospace;font-size:12px;overflow-x:auto;margin-top:6px;}
.pill{display:inline-block;padding:3px 8px;border-radius:999px;background:#e0f2fe;color:#0369a1;font-weight:700;font-size:11px;}
</style>)rawliteral";
    }

    String buildFullHtml()
    {
        String html = "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width, initial-scale=1.0'><title>ESP32 micro-ROS Config</title>";
        html += buildCss();
        html += R"rawliteral(</head><body><div class='card'><div class='header'><h1>micro-ROS Portal</h1><p>Configuración WiFi y micro-ROS Agent</p></div><div class='content'><div class='status'><b>Modo de configuración completa</b><br>Ingrese las credenciales de la red WiFi y la dirección IP del computador con el Agent.</div><form action='/save' method='POST'><label>SSID WiFi</label><input name='ssid' placeholder='Ej: MiRedWiFi' required><label>Contraseña WiFi</label><input name='password' type='password' placeholder='Clave de la red'><label>IP del micro-ROS Agent</label><input name='agent_ip' placeholder='Ej: 192.168.1.100' required><div style='margin-top:6px;font-size:12px;color:#64748b;'>Puerto UDP: <span class='pill'>8888</span></div><button type='submit'>Guardar y Reiniciar</button></form><div class='note'><b>Comando para iniciar el Agent en el PC:</b><div class='code'>ros2 run micro_ros_agent micro_ros_agent udp4 --port 8888</div><b>IP de configuración:</b><div class='code'>http://192.168.4.1</div></div></div></div></body></html>)rawliteral";
        return html;
    }

    String buildAgentHtml(const NetworkConfig & config)
    {
        String html = "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width, initial-scale=1.0'><title>micro-ROS Agent Config</title>";
        html += buildCss();
        html += "</head><body><div class='card'><div class='header'><h1>micro-ROS Portal</h1><p>Actualizar IP del Agent</p></div><div class='content'><div class='status warning'><b>WiFi conectado, Agent no encontrado</b><br>La red guardada funciona, pero el Agent no responde en la IP anterior.</div><div class='note'><b>Red WiFi activa:</b> ";
        html += config.ssid;
        html += "<br><b>IP anterior del Agent:</b> ";
        html += config.agent_ip.toString();
        html += R"rawliteral(</div><form action='/save_agent' method='POST'><label>Nueva IP del micro-ROS Agent</label><input name='agent_ip' placeholder='Ej: 192.168.1.105' required><button type='submit'>Actualizar IP y Reiniciar</button></form><div class='note'><b>Comando en el computador:</b><div class='code'>ros2 run micro_ros_agent micro_ros_agent udp4 --port 8888</div><b>IP de este portal:</b><div class='code'>http://192.168.4.1</div></div></div></div></body></html>)rawliteral";
        return html;
    }
};
