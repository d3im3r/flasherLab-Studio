export type Language = "en" | "es";

export const spanishTranslations: Record<string, string> = {
  // Navigation & Sidebar
  "Modules": "Módulos",
  "USB Flasher": "Flasheador USB",
  "Flasher": "Flasheador",
  "Serial Connection & Flashing": "Conexión Serial & Flasheo",
  "OTA Updater": "Actualizador OTA",
  "OTA": "OTA",
  "Local Wi-Fi Update": "Actualización Wi-Fi local",
  "Zero-Install Catalog": "Catálogo Zero-Install",
  "Catalog": "Catálogo",
  "Firmwares ready in 1 click": "Firmwares listos en 1 clic",
  "NVS Restorer": "Restaurador NVS",
  "NVS Reset": "Restaurador NVS",
  "Clean Flash & Rescue": "Clean Flash & Rescate",
  "All-in-One Panel (Full View)": "Panel Completo (Modo Todo-en-Uno)",
  "All-in-One Panel": "Panel Completo",
  "Full interactive view": "Vista expandida con todos los módulos",
  "Serial Monitor": "Monitor Serie",
  "Serial Terminal": "Terminal Serie",
  "Terminal": "Terminal",
  "Logs": "Registros",
  "Ready": "Listo",
  "Collapse sidebar": "Colapsar barra lateral",
  "Expand sidebar": "Expandir barra lateral",
  "Open / Hide Serial Monitor": "Abrir / Ocultar Monitor Serie",
  "ESP32 Connected": "ESP32 Conectado",
  "No Connection": "Sin Conexión",
  "ESP32 Connected via Web Serial": "ESP32 Conectado por Web Serial",

  // Header
  "Switch to dark theme": "Cambiar a tema oscuro",
  "Switch to light theme": "Cambiar a tema claro",
  "Switch to Spanish": "Cambiar a español",
  "Switch to English": "Cambiar a inglés",
  "Base project": "Proyecto base",
  "Admin panel": "Panel de administración",
  "Sign out": "Cerrar sesión",
  "Help": "Ayuda",
  "Workspace": "Espacio de trabajo",
  "Easter Egg Active": "Easter Egg Activo",
  "Back to Modules": "Volver a Módulos",

  // Browser Warning & Page Header
  "Browser not compatible with Web Serial": "Navegador no compatible con Web Serial",
  "To flash directly via USB from the browser without installing software, you need a browser supporting Web Serial like Google Chrome or Microsoft Edge.": "Para flashear directamente por USB desde el navegador sin instalar software, necesitas un navegador con soporte para Web Serial como Google Chrome o Microsoft Edge.",
  "Web Serial USB Flasher": "Flasheador Web Serial USB",
  "Wireless OTA Updates": "Actualizaciones Inalámbricas OTA",
  "Firmware Generator & Catalog": "Catálogo & Generador de Firmware",
  "NVS Cleaner & Factory Reset": "Limpiador NVS & Restaurador de Fábrica",
  "Direct USB link, baudrate sync and flashing with esptool-js.": "Enlace USB directo, sincronización de baudrate y grabación con esptool-js.",
  "Update your ESP32 firmware over Wi-Fi without cables or disconnects.": "Actualiza el firmware de tu ESP32 por Wi-Fi sin cables ni desconexiones.",
  "Precompiled firmwares ready for Denky32, ESP32-S3 Touch LCD and more.": "Firmwares precompilados listos para Denky32, ESP32-S3 Touch LCD y más.",
  "Format entire flash memory or clean NVS partitions for board rescue.": "Formatea la memoria flash completa o limpia particiones NVS para rescate de placas.",
  "Expanded view with all interactive modules on screen.": "Vista expandida con todos los módulos interactivos en pantalla.",

  // Card 1: Web Serial USB Connection
  "1. Web Serial USB Connection": "1. Conexión Web Serial USB",
  "Direct USB link to the ESP32 ROM bootloader from your browser": "Enlace USB directo con el bootloader ROM del ESP32 desde tu navegador",
  "Flashing Speed (Serial Baudrate):": "Velocidad de Flasheo (Baudrate Serial):",
  "Standard & safe speed": "Velocidad estándar y segura",
  "Stable intermediate": "Intermedio estable",
  "Recommended by esptool": "Velocidad recomendada por esptool",
  "Ultra-fast writing": "Grabación ultrarrápida",
  "Supported Microcontrollers": "Microcontroladores Soportados",
  "Device Status": "Estado del Dispositivo",
  "Standby": "En Espera",
  "Connected": "Conectado",
  "Connecting": "Conectando",
  "Disconnected": "Desconectado",
  "Chip Model:": "Modelo Chip:",
  "MAC Address:": "Dirección MAC:",
  "Flash Memory:": "Memoria Flash:",
  "Crystal Freq:": "Frec. Cristal:",
  "Connect your ESP32 board via USB cable and click the button below to select the COM or ttyUSB port.": "Conecta tu placa ESP32 por cable USB y haz clic en el botón inferior para seleccionar el puerto COM o ttyUSB.",
  "Connect ESP32 (Web Serial)": "Conectar ESP32 (Web Serial)",
  "🔌 Connect ESP32 (Web Serial)": "🔌 Conectar ESP32 (Web Serial)",
  "Disconnect Serial Port": "Desconectar Puerto Serial",
  "Hardware Reset": "Reset Físico de Hardware",
  "Reset Físico de Hardware": "Reset Físico de Hardware",
  "Synchronizing with ESP32...": "Sincronizando con ESP32...",
  "Opens native browser dialog to pair the port": "Abre el diálogo nativo del navegador para enlazar el puerto",
  "Board Selection Notice": "Aviso de Selección de Tarjeta",
  "Direct USB Link": "Enlace USB Directo",
  "If your board does not enter bootloader mode automatically, hold the BOOT button while connecting.": "Si tu placa no entra en modo bootloader automáticamente, mantén pulsado el botón BOOT al conectar.",
  "Close notice": "Cerrar aviso",
  "Compatible with standard USB-UART bridge chips (CP2102, CH340, FT232, CH9102) and native USB-CDC on ESP32-S3 and ESP32-C3 chips.": "Compatible con chips de puente USB-UART estándar (CP2102, CH340, FT232, CH9102) y conexión USB-CDC nativa en chips ESP32-S3 y ESP32-C3.",

  // Card 2: Web Serial Flasher
  "2. Web Serial USB Flasher": "2. Flasheador Web Serial USB",
  "Direct binary flashing to SPI Flash memory with checksum verification": "Grabación directa de binarios a la memoria Flash SPI con verificación de checksums",
  "Upload Custom Firmware (.bin):": "Subir Firmware Personalizado (.bin):",
  "Select .bin file...": "Seleccionar archivo .bin...",
  "Write Offset:": "Offset de Grabación:",
  "Binaries in Flash Queue": "Binarios en Cola de Grabación",
  "No files selected to flash.": "No hay archivos seleccionados para flashear.",
  "You can load a firmware from the Zero-Install Catalog or upload a local file.": "Puedes cargar un firmware desde el Catálogo Zero-Install o subir un archivo local.",
  "Erase all Flash memory before writing": "Borrar toda la memoria Flash antes de grabar",
  "recommended for unified image": "recomendado para firmware unificado",
  "Erase all Flash memory before writing (Erase All recommended for unified image)": "Borrar toda la memoria Flash antes de grabar (Erase All recomendado para firmware unificado)",
  "Merged (0x0000) mode contains Bootloader + Partitions + App in a single image for 100% reliable flashing.": "El modo Merged (0x0000) contiene Bootloader + Partitions + App en una única imagen para flasheo 100% confiable.",
  "Flashing Panel": "Panel de Flasheo",
  "USB Port:": "Puerto USB:",
  "Ready to Flash": "Listo para Grabar",
  "Connected & Ready": "Conectado y Listo",
  "Not Connected": "No Conectado",
  "Queued Files:": "Archivos en Cola:",
  "Total Size:": "Tamaño Total:",
  "Pre-erase:": "Borrado Previo:",
  "Enabled (Clean Flash)": "Activado (Flash Limpia)",
  "Disabled": "Desactivado",
  "Write Baudrate:": "Baudrate Grabación:",
  "Start Web Serial Flashing": "Iniciar Flasheo Web Serial",
  "🔥 Iniciar Flasheo Web Serial": "🔥 Iniciar Flasheo Web Serial",
  "🔥 Start Web Serial Flashing": "🔥 Iniciar Flasheo Web Serial",
  "Flashing Firmware": "Grabando Firmware",
  "Erasing Flash sectors...": "Borrando sectores Flash...",
  "Erasing Flash memory...": "Borrando memoria Flash...",
  "Writing Flash memory...": "Escribiendo memoria Flash...",
  "Verifying checksums...": "Verificando checksums...",
  "Firmware flashed successfully!": "¡Firmware grabado con éxito!",
  "The ESP32 now has the new code in memory.": "El ESP32 ya tiene el nuevo código en memoria.",
  "Restart ESP32 (Hardware Reset)": "Reiniciar ESP32 (Hardware Reset)",
  "Connect the ESP32 in Card 1 first": "Conecta el ESP32 en la Tarjeta 1 primero",
  "Load a firmware file to enable": "Carga un archivo de firmware para habilitar",
  "Flashes the firmware into Flash memory via USB cable": "Graba el firmware en la memoria Flash por cable USB",
  "1 file ready": "1 archivo listo",
  "files ready": "archivos listos",
  "Flashing Successful": "Grabación Exitosa",
  "Error during flashing": "Error durante el flasheo",
  "Remove from list": "Eliminar de la lista",
  "esptool-js WebAssembly Engine · SPI Flash Memory Writing": "Motor esptool-js WebAssembly · Grabación en memoria Flash SPI",
  "100% Plug & Play": "100% Plug & Play",

  // Card 3: OTA Updates
  "3. Wireless OTA Updates": "3. Actualizaciones Inalámbricas OTA",
  "Remote firmware update without cables or manual reboot via HTTP POST /update": "Actualización remota de firmware sin cables ni reinicios manuales vía endpoint HTTP POST",
  "ESP32 Code": "Código ESP32",
  "Arduino / PlatformIO code to enable the OTA server:": "Código Arduino / PlatformIO para habilitar el servidor OTA:",
  "Copy Code": "Copiar Código",
  "Copied": "Copiado",
  "ESP32 Local IP:": "IP Local del ESP32:",
  "Check connection (Ping)": "Verificar conexión (Ping)",
  "Checking...": "Verificando...",
  "Online ✓": "En línea ✓",
  "No response ✗": "No responde ✗",
  "OTA Endpoint:": "Endpoint OTA:",
  "Application Binary File (.bin):": "Archivo Binario de Aplicación (.bin):",
  "Use firmware.bin (pure app binary, not merged)": "Usa firmware.bin (binario de app, no merged)",
  "Incompatible OTA file detected": "Archivo incompatible con OTA detectado",
  "You selected a merged image (4MB full dump with bootloader and partitions). For Wi-Fi updates select the pure firmware.bin file.": "Has seleccionado una imagen merged (volcado total de 4MB con bootloader y particiones). Para actualizar por Wi-Fi debes seleccionar el archivo firmware.bin puro de aplicación.",
  "Use flasherLab Local Proxy (recommended, bypasses CORS and private network blocks in Chrome/Edge)": "Usar Proxy Local flasherLab (recomendado, elude bloqueos de CORS y redes privadas en Chrome/Edge)",
  "Make sure your computer and ESP32 are connected to the same Wi-Fi network or to the flasherLab-Setup access point.": "Asegúrate de que tu ordenador y el ESP32 estén conectados a la misma red Wi-Fi o al punto de acceso flasherLab-Setup.",
  "Wireless Deployment": "Despliegue Inalámbrico",
  "IP Address:": "Dirección IP:",
  "Unassigned": "Sin asignar",
  "Selected File:": "Archivo Seleccionado:",
  "None": "Ninguno",
  "Anti-CORS Proxy:": "Proxy Anti-CORS:",
  "Enabled (Proxy active)": "Habilitado (Proxy activo)",
  "Direct (No proxy)": "Directo (Sin proxy)",
  "Sending firmware blocks over Wi-Fi...": "Enviando bloques de firmware por Wi-Fi...",
  "Update Firmware via Wi-Fi": "Actualizar Firmware por Wi-Fi",
  "Uploading OTA Firmware": "Cargando Firmware OTA",
  "Select a .bin file or send it from the Catalog": "Selecciona un archivo .bin o envíalo desde el Catálogo",
  "Merged file not valid for OTA": "Archivo merged no válido para OTA",
  "Sends binary wirelessly without manual reboot": "Envía el binario de forma inalámbrica sin reiniciar manualmente",
  "OTA HTTP /update Protocol · Direct Wi-Fi Flashing": "Protocolo OTA HTTP /update · Flasheo directo por Wi-Fi",

  // Card 4: Firmware Catalog (Zero-Install)
  "4. Firmware Generator & Catalog": "4. Catálogo & Generador de Firmware",
  "Send precompiled firmwares to USB Flasher or OTA Updater": "Envía firmwares precompilados al Flasheador USB o al Actualizador OTA",
  "Flash precompiled firmwares immediately with zero local toolchains or compiling": "Flashea firmwares precompilados de inmediato sin necesidad de toolchains locales ni compilaciones",
  "Select your Microcontroller:": "Selecciona tu Microcontrolador:",
  "Selected Target Board:": "Placa Destino Seleccionada:",
  "Available Firmware Categories": "Categorías de Firmware Disponibles",
  "micro-ROS Ecosystem": "Ecosistema micro-ROS",
  "ROS 2 Humble & Wi-Fi Nodes": "Nodos ROS 2 Humble & Wi-Fi",
  "Autonomous IoT & Control": "IoT & Control Autónomo",
  "Web Server & GPIO Control": "Web Server & Control GPIO",
  "Demos": "Demos",
  "Demos & Hardware Test": "Demos",
  "Diagnostics, Buses & LCD": "Diagnóstico, Buses & LCD",
  "firmware": "firmware",
  "firmwares": "firmwares",
  "Tested on Hardware": "Probado en Hardware",
  "OTA Wi-Fi Ready": "OTA Wi-Fi Ready",
  "View C++ Source Code & Captive Portal": "Ver Código Fuente C++ & Portal Cautivo",
  "Firmware Features": "Características del Firmware",
  "Quick Deployment": "Despliegue Rápido",
  "Target Board:": "Placa Destino:",
  "Microcontroller:": "Microcontrolador:",
  "USB Flash:": "Flash USB:",
  "OTA Update:": "Actualización OTA:",
  "Load into USB Flasher (0x0000)": "Cargar en Flasheador USB (0x0000)",
  "To USB Flasher": "A Flasheador (USB)",
  "Loaded in USB Flasher": "Cargado en Flasheador USB",
  "Load into OTA Updater (Wi-Fi)": "Cargar en Actualizador OTA (Wi-Fi)",
  "To OTA (Wi-Fi)": "A OTA (Wi-Fi)",
  "Loaded in OTA Updater": "Cargado en Actualizador OTA",
  "In USB Flasher": "En Flasheador USB",
  "In OTA Wi-Fi": "En OTA Wi-Fi",
  "OTA update not available for this variant (USB only)": "Actualización OTA no disponible en esta variante (Solo USB)",
  "Flash via USB Serial cable with esptool-js": "Para flashear directamente por cable USB Serial con esptool-js",
  "Wireless update via /update endpoint without cables": "Actualización inalámbrica sin cables vía endpoint /update",
  "C++ Code & Helper": "Código C++ & Helper",
  "Code": "Código",
  "</> Code": "</> Código",
  "Captive Portal": "Portal Cautivo",
  "Dual Flasher: USB Serial (esptool-js) or Wi-Fi OTA": "Dual Flasheador: USB Serial o Wi-Fi OTA",
  "Dual Flasher: USB Serial or Wi-Fi OTA": "Dual Flasheador: USB Serial o Wi-Fi OTA",

  // Card 5: NVS Restorer & Factory Reset
  "5. NVS Cleaner & Factory Reset": "5. Limpiador NVS & Restaurador de Fábrica",
  "Format NVS partitions and restore microcontroller to pristine factory state": "Formatea particiones NVS y restaura el microcontrolador a su estado virgen de fábrica",
  "NVS C++ Code": "Código C++ NVS",
  "Arduino / C++ sketch for native NVS erasing:": "Sketch Arduino / C++ para borrado NVS nativo:",
  "When should you use the Factory Restorer?": "¿Cuándo usar el Restaurador de Fábrica?",
  "Use this tool if you changed Wi-Fi network, forgot the flasherLab-Setup captive portal credentials, the micro-ROS agent does not sync, or the ESP32 is trapped in a continuous bootloop from corrupted Flash/NVS data.": "Utiliza esta herramienta si cambiaste de red Wi-Fi, olvidaste las credenciales del portal flasherLab-Setup, el agente micro-ROS no sincroniza o el ESP32 está atrapado en un bucle continuo de reinicios (bootloop) por datos corruptos en la memoria Flash/NVS.",
  "Option A: Physical ROM Erase": "Opción A: Borrado Físico ROM",
  "Option B: NVS Cleaner Firmware": "Opción B: Firmware Limpiador",
  "Physical formatting erases the current program from the microcontroller. You will need to re-flash your firmware after cleaning.": "El formateo físico borra el programa actual del microcontrolador. Deberás volver a flashear tu sketch tras la limpieza.",
  "Rescue Execution": "Ejecución de Rescate",
  "Irreversible Action": "Acción Irreversible",
  "Rescue Baudrate:": "Baudrate de Rescate:",
  "I confirm I want to format all Flash memory": "Confirmo que deseo formatear toda la memoria Flash",
  "Format Full Flash (Direct USB)": "Formatear Flash Completa (USB Directo)",
  "Erasing full Flash memory...": "Borrando memoria Flash completa...",
  "Load NVS Cleaner into Card 2 (0x0000)": "Cargar Firmware Limpiador a Tarjeta 2 (0x0000)",
  "Cleaner Loaded in Card 2 (0x0000)": "Limpiador Cargado en Tarjeta 2 (0x0000)",
  "ESP32 microcontroller rescue · Safe formatting via ROM Bootloader": "Rescate de microcontroladores ESP32 · Formateo seguro vía ROM Bootloader",
  "Flash Memory Formatted Successfully": "Memoria Flash Formateada con Éxito",
  "All sectors have been erased to 0xFF. The microcontroller is now in a pristine factory state.": "Todos los sectores han sido borrados a 0xFF. El microcontrolador ahora está en estado virgen de fábrica.",

  // Serial Console
  "Web Serial Console & Logs": "Consola Web Serial & Logs",
  "lines": "líneas",
  "Auto-scroll": "Auto-scroll",
  "Download logs": "Descargar logs",
  "Clear console": "Limpiar consola",
  "Waiting for connection, bootloader or serial monitor messages...": "Esperando mensajes de conexión, bootloader o monitor serie...",
  "Send command or serial message (e.g. status, help, ping)...": "Enviar comando o mensaje serie (ej: status, help, ping)...",
  "Send Command (CR+LF)": "Enviar Comando (CR+LF)",
  "Send": "Enviar"
};

// Inverse dictionary (Spanish -> English) for transparent bidirectional translation
export const englishTranslations: Record<string, string> = {};
for (const [en, es] of Object.entries(spanishTranslations)) {
  englishTranslations[es] = en;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const esRegex = new RegExp(
  Object.keys(spanishTranslations)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|"),
  "g"
);

const enRegex = new RegExp(
  Object.keys(englishTranslations)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|"),
  "g"
);

export function translateText(text: string, language: Language): string {
  if (!text) return text;
  const trimmed = text.trim();

  if (language === "en") {
    // If exact match in Spanish -> English dictionary
    if (englishTranslations[trimmed]) {
      return text.replace(trimmed, englishTranslations[trimmed]);
    }
    // Sub-phrase replacement if necessary
    return text.replace(enRegex, (match) => englishTranslations[match] || match);
  }

  // Language is "es"
  if (spanishTranslations[trimmed]) {
    return text.replace(trimmed, spanishTranslations[trimmed]);
  }
  return text.replace(esRegex, (match) => spanishTranslations[match] || match);
}
