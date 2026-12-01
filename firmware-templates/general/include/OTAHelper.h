#pragma once

#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <Update.h>

/*
 * ============================================================
 * OTAHelper.h
 * ============================================================
 *
 * Helper para actualizaciones inalámbricas OTA (Over-The-Air)
 * en ESP32 para su integración con flasherLab Studio y proyectos generales.
 *
 * Características:
 *   - Servidor HTTP ligero nativo de Arduino-ESP32 (puerto 80).
 *   - Soporte completo de preflight CORS (OPTIONS).
 *   - Soporte de Private Network Access (PNA) para Google Chrome.
 *   - Compatible con binarios generados por PlatformIO (firmware.bin).
 *   - Reinicio automático del microcontrolador al completar el grabado.
 *
 * Uso rápido:
 *   1. Instanciar:  OTAHelper ota;
 *   2. Iniciar:     ota.begin();           // en setup(), tras conectar Wi-Fi
 *   3. Atender:     ota.handle();          // en loop()
 *
 * ============================================================
 */

class OTAHelper
{
public:
    // ========================================================
    // CONSTRUCTOR
    // ========================================================
    explicit OTAHelper(uint16_t port = 80)
        : server_(port), port_(port), is_running_(false), endpoint_("/update")
    {
    }

    // ========================================================
    // INICIALIZACIÓN DEL SERVIDOR OTA
    // ========================================================
    // Llamar en setup() una vez que la conexión Wi-Fi esté establecida.
    bool begin(const char * endpoint = "/update")
    {
        endpoint_ = endpoint;

        if (WiFi.status() != WL_CONNECTED)
        {
            Serial.println("[OTA] Error: Wi-Fi no está conectado. No se puede iniciar el servidor OTA.");
            return false;
        }

        // ----------------------------------------------------
        // 1. Manejo de Preflight CORS y Private Network Access
        // ----------------------------------------------------
        // Necesario para que Google Chrome, Microsoft Edge y navegadores
        // modernos basados en Chromium permitan enviar archivos desde
        // una página web (flasherLab Studio) a una IP privada local.
        server_.on(endpoint_, HTTP_OPTIONS, [this]() {
            server_.sendHeader("Access-Control-Allow-Origin", "*");
            server_.sendHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
            server_.sendHeader("Access-Control-Allow-Headers", "Content-Type, Origin, Accept");
            server_.sendHeader("Access-Control-Allow-Private-Network", "true");
            server_.send(200, "text/plain", "OK");
        });

        // ----------------------------------------------------
        // 2. Ruta raíz de verificación (Ping / Estado)
        // ----------------------------------------------------
        server_.on("/", HTTP_GET, [this]() {
            server_.sendHeader("Access-Control-Allow-Origin", "*");
            String html = "<html><body style='font-family:sans-serif;text-align:center;padding:2rem;background:#0B1727;color:#fff;'>"
                          "<h2 style='color:#22D3EE;'>flasherLab Studio · OTA Receiver</h2>"
                          "<p>Servidor activo en ESP32.</p>"
                          "<p>Endpoint OTA: <code>" + String(endpoint_) + "</code></p>"
                          "</body></html>";
            server_.send(200, "text/html", html);
        });

        // ----------------------------------------------------
        // 3. Endpoint de Recepción y Grabado de Firmware
        // ----------------------------------------------------
        server_.on(
            endpoint_,
            HTTP_POST,
            [this]() {
                // Callback final de la petición HTTP
                server_.sendHeader("Access-Control-Allow-Origin", "*");
                server_.sendHeader("Connection", "close");

                if (Update.hasError())
                {
                    server_.send(500, "text/plain", "FAIL");
                    Serial.println("[OTA] Fallo en la actualización.");
                }
                else
                {
                    server_.send(200, "text/plain", "OK");
                    Serial.println("[OTA] ¡Firmware transferido con éxito! Reiniciando microcontrolador en 1 segundo...");
                    delay(1000);
                    ESP.restart();
                }
            },
            [this]() {
                // Callback de transmisión de fragmentos (Chunks)
                HTTPUpload & upload = server_.upload();

                if (upload.status == UPLOAD_FILE_START)
                {
                    Serial.println("----------------------------------------");
                    Serial.printf("[OTA] Iniciando transferencia de archivo: %s\n", upload.filename.c_str());

                    // UPDATE_SIZE_UNKNOWN usa el tamaño máximo disponible de la partición OTA
                    if (!Update.begin(UPDATE_SIZE_UNKNOWN))
                    {
                        Update.printError(Serial);
                    }
                }
                else if (upload.status == UPLOAD_FILE_WRITE)
                {
                    if (Update.write(upload.buf, upload.currentSize) != upload.currentSize)
                    {
                        Update.printError(Serial);
                    }
                }
                else if (upload.status == UPLOAD_FILE_END)
                {
                    if (Update.end(true)) // true establece el tamaño final al total transmitido
                    {
                        Serial.printf("[OTA] Transferencia completada: %u bytes grabados con éxito.\n", upload.totalSize);
                    }
                    else
                    {
                        Update.printError(Serial);
                    }
                    Serial.println("----------------------------------------");
                }
                else if (upload.status == UPLOAD_FILE_ABORTED)
                {
                    Update.end();
                    Serial.println("[OTA] Transferencia abortada por el cliente.");
                }
            }
        );

        server_.begin();
        is_running_ = true;

        Serial.println("----------------------------------------");
        Serial.print("[OTA] Servidor OTA activo en: http://");
        Serial.print(WiFi.localIP());
        if (port_ != 80)
        {
            Serial.printf(":%u", port_);
        }
        Serial.println(endpoint_);
        Serial.println("----------------------------------------");

        return true;
    }

    // ========================================================
    // ATENCIÓN DE CLIENTES EN CADA CICLO
    // ========================================================
    // Llamar en loop() continuamente.
    void handle()
    {
        if (is_running_)
        {
            server_.handleClient();
        }
    }

    // Detener el servidor si es necesario
    void stop()
    {
        if (is_running_)
        {
            server_.stop();
            is_running_ = false;
            Serial.println("[OTA] Servidor detenido.");
        }
    }

    bool isRunning() const
    {
        return is_running_;
    }

    uint16_t getPort() const
    {
        return port_;
    }

    const char * getEndpoint() const
    {
        return endpoint_;
    }

private:
    WebServer server_;
    uint16_t port_;
    bool is_running_;
    const char * endpoint_;
};
