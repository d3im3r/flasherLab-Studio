<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/d3im3r/horizontal-dark.svg" />
    <img src="public/brand/d3im3r/horizontal-light.svg" alt="d3im3r owl-chip signature" width="360" />
  </picture>
  <h1>flasherLab Studio · Beta 0.1</h1>
  <p>Official Web Serial flashing, Cloud compiling and OTA update laboratory for ESP32 & micro-ROS.</p>
  <p>Created by <a href="https://github.com/d3im3r">d3im3r</a></p>
  <p>
    <a href="https://github.com/d3im3r/d3im3r-flasher-lab"><img src="https://img.shields.io/badge/version-Beta%200.1-22d3ee?style=flat" alt="Beta 0.1" /></a>
    <a href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API"><img src="https://img.shields.io/badge/Web%20Serial%20API-Chromium%20Native-4ade80?style=flat" alt="Web Serial API" /></a>
    <a href="https://github.com/d3im3r/microROS-Studio"><img src="https://img.shields.io/badge/microROS%20Studio-Compatible-0891b2?style=flat" alt="microROS Studio" /></a>
  </p>
  <p>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.4-000000?style=flat&amp;logo=nextdotjs&amp;logoColor=white" alt="Next.js 16" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.3-149eca?style=flat&amp;logo=react&amp;logoColor=white" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat&amp;logo=typescript&amp;logoColor=white" alt="TypeScript 5" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind%20CSS-4.x-06b6d4?style=flat&amp;logo=tailwindcss&amp;logoColor=white" alt="Tailwind CSS 4" /></a>
    <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22-5fa04e?style=flat&amp;logo=nodedotjs&amp;logoColor=white" alt="Node.js 22" /></a>
    <a href="https://vercel.com/"><img src="https://img.shields.io/badge/Deploy-Vercel-000000?style=flat&amp;logo=vercel&amp;logoColor=white" alt="Deploy Vercel" /></a>
  </p>
</div>

Laboratorio web autónomo para flasheo por USB directo mediante **Web Serial API**, actualización inalámbrica **OTA**, compilación en la nube y monitor serie interactivo para microcontroladores ESP32 y el ecosistema **microROS-Studio**. 100% en el navegador, sin instalar Python, esptool CLI, drivers propietarios ni software local en el ordenador.

![flasherLab Studio Beta 0.1 Dashboard](docs/flasherlab-preview.png)

---

## ⚡ Características Principales

- **Flasheo Web Serial Nativo (`esptool-js`):** Grabación directa de binarios `.bin` a través de USB sin intermediarios ni drivers especiales en navegadores basados en Chromium (Google Chrome, Microsoft Edge, Opera, Brave).
- **Modo Binario Unificado (Merged `0x0000`):** Modo recomendado y activo por defecto que graba bootloader, tabla de particiones y firmware de aplicación en un solo archivo a offset `0x0000` eliminando errores de arranque.
- **Offsets de Memoria Manuales:** Selector desplegable para flasheo por bloques independientes (`0x1000` Bootloader, `0x8000` Partitions, `0x10000` App).
- **Pulso de Hardware Reset Físico (RTS/DTR):** Conmutación controlada de señales de hardware para reiniciar el microcontrolador y pasar de modo bootloader a ejecución de aplicación de usuario sin desconectar el cable USB.
- **Monitor Serie Streaming en Vivo:** Conexión continua con decodificación UTF-8 en tiempo real, soporte de *auto-scroll*, envío de comandos bidireccionales y exportación de logs a `.txt`.
- **Actualización OTA por Wi-Fi:** Envío directo de firmwares a través de la red de área local (LAN) hacia endpoints HTTP (`/update`) del microcontrolador.
- **Compilador en la Nube:** Mockup y pipeline preparado para recibir código fuente, compilar binarios unificados con micro-ROS Humble y cargarlos directamente a la cola de flasheo.
- **Identidad Oficial d3im3r & microROS Studio:** Interfaz responsive con selector de tema claro/oscuro de alto contraste sincronizado con `useSyncExternalStore` libre de parpadeos de hidratación.

---

## 🖥️ Cómo Descargar y Desplegar en Otro PC

### 1. Requisitos Previos

- **Node.js**: Versión **20.x** o **22.x LTS** ([nodejs.org](https://nodejs.org/)).
- **Navegador**: Navegador compatible con la especificación **Web Serial API**:
  - Google Chrome (versión 89+)
  - Microsoft Edge (versión 89+)
  - Chromium / Brave (con flags de serial activos)
- **Permisos en Linux (Importante):** En sistemas GNU/Linux (Arch, Ubuntu, Debian, Fedora), tu usuario debe pertenecer al grupo `dialout` o `uucp` para poder abrir puertos serie USB (`/dev/ttyUSB*` o `/dev/ttyACM*`):
  ```bash
  # En Ubuntu / Debian:
  sudo usermod -a -G dialout $USER

  # En Arch Linux / Manjaro:
  sudo usermod -a -G uucp $USER
  ```
  *(Reinicia sesión después de agregar tu usuario al grupo).*

---

### 2. Ejecutar en Modo Desarrollo

Para clonar y poner en marcha el proyecto en cualquier ordenador:

```bash
# 1. Clonar el repositorio
git clone https://github.com/d3im3r/d3im3r-flasher-lab.git
cd d3im3r-flasher-lab

# 2. Instalar dependencias limpias
npm install

# 3. Iniciar servidor de desarrollo
npm run dev
```

Abre tu navegador en [http://localhost:3000](http://localhost:3000).

---

### 3. Compilación y Despliegue de Producción Local

Para ejecutar la versión compilada y optimizada para alto rendimiento:

```bash
# 1. Generar la compilación estática y bundles de producción
npm run build

# 2. Iniciar el servidor Next.js en producción
npm run start -- -p 3000
```

---

### 4. Despliegue en la Nube (Vercel)

> [!IMPORTANT]
> La **Web Serial API** exige un contexto seguro (**HTTPS**) o `localhost`. Desplegar en **Vercel** proporciona automáticamente un certificado SSL/TLS con HTTPS gratuito, permitiendo que cualquier usuario pueda conectar su ESP32 por USB directamente desde la web.

1. Sube tu código a GitHub.
2. Ingresa a [vercel.com](https://vercel.com) e inicia sesión con tu cuenta.
3. Haz clic en **"Add New Project"** e importa el repositorio `d3im3r-flasher-lab`.
4. Deja la configuración predeterminada:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
5. Haz clic en **Deploy**. En menos de 2 minutos tendrás tu URL `https://tu-proyecto.vercel.app` completamente operativa con soporte Web Serial por HTTPS.

---

### 5. Despliegue con Docker (Opcional)

Puedes construir y ejecutar la aplicación dentro de un contenedor estándar:

```dockerfile
# Dockerfile
FROM node:22-alpine AS runner
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "start"]
```

```bash
docker build -t flasherlab-studio .
docker run -d -p 3000:3000 --name flasherlab flasherlab-studio
```

---

## 🔬 Flujo de Trabajo y Modos de Flasheo

### 1. Binario Unificado (Merged `0x0000`) — Recomendado
Cuando compilas un proyecto ESP32 en PlatformIO o Arduino IDE, se generan normalmente tres archivos:
- `bootloader.bin` (offset `0x1000`)
- `partitions.bin` (offset `0x8000`)
- `firmware.bin` (offset `0x10000`)

Al unificarlos con el comando `esptool.py merge_bin` o mediante el compilador cloud, obtienes un único archivo `firmware-merged.bin`. **flasherLab Studio** graba este binario en la dirección base `0x0000`, garantizando que todas las cabeceras de arranque y particiones queden en su posición exacta sin riesgo de incompatibilidades.

### 2. Conmutación Automática y Hardware Reset
- Al pulsar **Conectar**, el puerto se abre en modo Monitor Serie continuo para escuchar los mensajes de la placa.
- Al pulsar **Flashear ESP32 Ahora**, el monitor libera el puerto de forma transparente, `esptool-js` toma el control a alta velocidad (hasta 921600 baudios), borra o escribe la memoria Flash, y al finalizar envía un pulso de hardware en las líneas RTS/DTR para reiniciar el ESP32 en código de usuario.
- Inmediatamente después, el monitor serie se reanuda automáticamente para mostrar los primeros registros de arranque de la aplicación.

---

## 📋 Placas y Microcontroladores Compatibles

| Microcontrolador | Arquitectura | Conexión USB | Soporte Web Serial |
| :--- | :--- | :--- | :--- |
| **ESP32 Clásico** (DevKit, Denky32, DOIT) | Xtensa dual-core 240 MHz | USB-UART (CP2102, CH340, FTDI) | ✅ Nativo |
| **ESP32-S3** (DevKitC-1, XIAO S3) | Xtensa dual-core con vector ext. | USB Nativo / USB-JTAG | ✅ Nativo |
| **ESP32-C3** (SuperMini, DevKitM-1) | RISC-V single-core 160 MHz | USB-CDC / UART | ✅ Nativo |
| **ESP32-CAM** (AI-Thinker) | Xtensa dual-core | Módulo FTDI externo | ✅ Nativo |

---

## 🏗️ Arquitectura Feature-First

El proyecto sigue una estructura limpia, escalable y modular donde cada característica encapsula sus componentes, ganchos de estado (*hooks*) y tipos:

```text
src/
├── app/                         # App Router de Next.js
│   ├── layout.tsx               # Metadatos globales y fuentes Geist
│   ├── page.tsx                 # Dashboard integrador principal
│   └── globals.css              # Tokens de color y temas CSS
├── features/
│   ├── connection/              # Web Serial API, estado de enlace y Hardware Reset
│   │   ├── components/device-connect-card.tsx
│   │   ├── hooks/use-esp-connection.ts
│   │   ├── types.ts
│   │   └── index.ts
│   ├── flasher/                 # Flasheador esptool-js, cola de binarios y modo merged
│   │   ├── components/flash-manager-card.tsx
│   │   ├── hooks/use-flasher.ts
│   │   ├── types.ts
│   │   └── index.ts
│   ├── serial-monitor/          # Consola serie interactiva, autoscroll y exportación
│   │   ├── components/serial-console.tsx
│   │   ├── hooks/use-serial-monitor.ts
│   │   ├── types.ts
│   │   └── index.ts
│   ├── ota-update/              # Actualizaciones de firmware por red Wi-Fi local
│   │   ├── components/ota-card.tsx
│   │   ├── hooks/use-ota.ts
│   │   ├── types.ts
│   │   └── index.ts
│   └── cloud-compiler/          # Pipeline de compilación y empaquetado merged
│       ├── components/cloud-compile-card.tsx
│       ├── types.ts
│       └── index.ts
└── shared/                      # Primitivas de UI e identidad visual
    ├── components/
    │   ├── header.tsx           # Cabecera oficial microROS Studio + d3im3r
    │   ├── brand-signature.tsx  # Firma visual adaptable a claro/oscuro
    │   ├── d3im3r-logo.tsx      # Logotipo vectorial owl-chip
    │   ├── status-badge.tsx     # Insignias de estado de conexión y progreso
    │   └── theme-toggle.tsx     # Selector de tema (Sol / Luna)
    ├── hooks/
    │   └── use-theme.ts         # Hook de tema seguro con useSyncExternalStore
    └── lib/
        └── utils.ts             # Utilidades de formato, bytes y conversión hexadecimal
```

---

## 🧪 Pruebas y Verificación de Código

El repositorio cuenta con validación estricta de TypeScript y reglas de ESLint 9 para React 19:

```bash
# 1. Comprobación estricta de tipos de TypeScript (0 errores)
npx tsc --noEmit

# 2. Análisis estático y reglas de hooks React 19 (0 problemas)
npm run lint

# 3. Compilación de producción con Turbopack
npm run build
```

---

## 👨‍💻 Autor y Créditos

- **Desarrollado por:** [Deimer Miranda Montoya (`d3im3r`)](https://github.com/d3im3r)
- **Identidad de Marca:** Logotipos y firma vectorial oficial extraídos de [d3im3r-brand-assets](https://github.com/d3im3r/d3im3r-brand-assets).
- **Inspiración y Ecosistema:** Diseñado como banco de pruebas y módulo complementario de [microROS-Studio](https://github.com/d3im3r/microROS-Studio).

---

## 📄 Licencia

Este proyecto está bajo la Licencia **MIT** — consulta el archivo `LICENSE` para más detalles.
