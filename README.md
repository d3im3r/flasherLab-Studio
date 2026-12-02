<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/d3im3r/horizontal-dark.svg" />
    <img src="public/brand/d3im3r/horizontal-light.svg" alt="d3im3r owl-chip signature" width="360" />
  </picture>
  <h1>flasherLab Studio · Beta 0.0.1</h1>
  <p>Web Serial USB flasher, Cloud PlatformIO compiler, Zero-Install firmware catalog, Wireless OTA updater, and NVS rescue studio for ESP32 &amp; micro-ROS.</p>
  <p>Created by <a href="https://github.com/d3im3r">d3im3r</a></p>
  <p>
    <a href="https://github.com/d3im3r/flasherLab-Studio"><img src="https://img.shields.io/badge/version-Beta%200.0.1-22d3ee?style=flat" alt="Beta 0.0.1" /></a>
    <a href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API"><img src="https://img.shields.io/badge/Web%20Serial%20API-Chromium%20Native-4ade80?style=flat" alt="Web Serial API" /></a>
    <a href="https://github.com/d3im3r/microROS-Studio"><img src="https://img.shields.io/badge/microROS%20Studio-Compatible-0891b2?style=flat" alt="microROS Studio" /></a>
    <a href="https://github.com/features/actions"><img src="https://img.shields.io/badge/Cloud%20Compiler-GitHub%20Actions-f97316?style=flat&amp;logo=githubactions&amp;logoColor=white" alt="GitHub Actions Compiler" /></a>
  </p>
  <p>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.4-000000?style=flat&amp;logo=nextdotjs&amp;logoColor=white" alt="Next.js 16" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.3-149eca?style=flat&amp;logo=react&amp;logoColor=white" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat&amp;logo=typescript&amp;logoColor=white" alt="TypeScript 5" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind%20CSS-4.x-06b6d4?style=flat&amp;logo=tailwindcss&amp;logoColor=white" alt="Tailwind CSS 4" /></a>
    <a href="https://www.better-auth.com/"><img src="https://img.shields.io/badge/Auth-better--auth-0f172a?style=flat" alt="better-auth" /></a>
    <a href="https://vercel.com/"><img src="https://img.shields.io/badge/Deploy-Vercel-000000?style=flat&amp;logo=vercel&amp;logoColor=white" alt="Deploy Vercel" /></a>
  </p>
</div>

Laboratorio web integral para **flasheo USB por Web Serial API**, **compilación online de firmware PlatformIO**, **catálogo de binarios listos para usar**, **actualización inalámbrica OTA**, **limpieza/rescate NVS** y **monitor serie interactivo** para placas **ESP32** y el ecosistema **micro-ROS (ROS 2 Humble)**.

![flasherLab Studio Preview](docs/flasherlab-preview.png)

---

## ⚡ Módulos y Características (Beta 0.0.1)

| Módulo | Descripción |
| :--- | :--- |
| **1. Flasheador USB Web Serial (`esptool-js`)** | Conexión directa USB en Chromium sin instalar Python ni drivers externos. Modo **Merged (`0x0000`)** por defecto, offsets manuales (`0x1000`, `0x8000`, `0x10000`), modal de confirmación previa y pulso de **Auto-Reset (RTS/DTR)** configurable. |
| **2. Monitor Serie Interactivo** | Decodificación UTF-8 en vivo, **selector de baudrate en caliente** (`9600`, `74880`, `115200`, hasta `921600`), botón **Pausar / Reanudar flujo** anti-saturación (para bootloops/WDT), auto-scroll, envío de comandos y exportación a `.txt`. |
| **3. Compilador Online (PlatformIO + GitHub Actions)** | Editor limpio centrado únicamente en **`src/main.cpp`** y **`platformio.ini`**. Incluye dos arquitecturas oficiales con OTA y Portal Cautivo integrados bajo el capó:<br>• **micro-ROS & OTA (ROS 2 Humble):** `/counter`, `/chip_temperature`, `/led`, `colcon.meta`, `ESP32_ROS_AP` (`192.168.4.1`), OLED/Serial y `/update`.<br>• **General ESP32 & OTA (Blink + Portal):** Arduino ligero sin ROS, `ESP32_CONFIG_AP` (`192.168.4.1`), OLED/Serial, Blink no bloqueante y `/update`.<br>Genera automáticamente **`firmware-merged.bin`** (USB `0x0000`) y **`firmware.bin`** (OTA). |
| **4. Catálogo Zero-Install** | Firmwares reales precompilados y listos en 1 clic para cargar al Flasheador USB o al Actualizador OTA (Denky32, ESP32 DevKit, ESP32-S3, ESP32-C3, ESP32-CAM). |
| **5. Actualizador OTA Inalámbrico (Wi-Fi)** | Ping de comprobación, detección de binarios merged incompatibles con OTA, modal de confirmación previa, envío directo o vía proxy local (`/api/ota`) compatible con `OTAHelper.h` (CORS + PNA). |
| **6. Restaurador NVS & Factory Reset** | Borrado completo de memoria Flash (`erase_flash` a `0xFF`) para rescatar placas bloqueadas o limpiar credenciales Wi-Fi guardadas en NVS. |
| **7. Autenticación, Admin, i18n y Temas** | Autenticación con **better-auth** (Email/Password + Google OAuth opcional), panel de administración con aprobación de usuarios (admin persistente `d3im3r@gmail.com`), selector **EN / ES**, paletas (`default`, `d3im3r`, `clean-slate`), modo **Claro / Oscuro** y guía de ayuda bilingüe integrada. |

---

## 🌐 Servicios Necesarios para Funcionar 100% Online

Para desplegar **Beta 0.0.1** en la nube (por ejemplo en **Vercel**) y operar sin depender de tu PC local:

| Servicio | Estado | Proveedor Recomendado (Plan Free) | Variables de Entorno | Para qué sirve |
| :--- | :---: | :--- | :--- | :--- |
| **Hosting Web HTTPS** | **Obligatorio** | **Vercel** (Hobby $0/mes) o Railway/Render | `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` | Sirve la app Next.js con **HTTPS automático** (exigido por los navegadores para habilitar Web Serial API). |
| **Base de Datos PostgreSQL** | **Obligatorio** *(en serverless)* | **Neon** o **Supabase** ($0/mes) | `DATABASE_URL` | Persiste usuarios, roles de administrador y sesiones de `better-auth`. *(En local funciona sin BD usando `.data/auth-store.json`, pero Vercel tiene disco efímero).* |
| **GitHub Actions (Runners Cloud)** | **Obligatorio** *(para compilar online)* | **GitHub** (2,000 min/mes gratis en privado; ilimitado en público) | `GITHUB_TOKEN`, `GITHUB_REPOSITORY` | Ejecuta `.github/workflows/compile-firmware.yml` con PlatformIO + `merge-bin.py` y devuelve `firmware-merged.bin` y `firmware.bin` reales. |
| **Google Cloud OAuth** | Opcional | **Google Cloud Console** ($0/mes) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Habilita el botón *"Continue with Google"*. Sin esto, el inicio de sesión por Email + Contraseña funciona sin problema. |

> [!NOTE]
> **Nota importante sobre OTA inalámbrico cuando la app corre en la nube (HTTPS):**
> * **Flasheo USB, Monitor Serie, Catálogo, Factory Reset y Compilador Online** funcionan **100% online** desde `https://tu-dominio.vercel.app`.
> * Para **OTA por Wi-Fi (`http://192.168.x.x/update`)**, un servidor en la nube no puede alcanzar IPs privadas de tu red local (el proxy `/api/ota` solo aplica cuando corres la app en tu LAN local). Desde HTTPS en la nube, debes desactivar *"Anti-CORS Proxy"* (modo directo) y habilitar *"Contenido no seguro / Insecure content"* para tu dominio en Chrome/Edge, o ejecutar la app localmente dentro de tu red del laboratorio.

---

## 🚀 Guía de Despliegue Online (Vercel + Neon + GitHub Actions)

### Paso 1: Crear Base de Datos PostgreSQL (Neon o Supabase)
1. Crea un proyecto gratuito en [neon.tech](https://neon.tech) o [supabase.com](https://supabase.com) y copia el `DATABASE_URL` (`postgresql://...?sslmode=require`).
2. Crea las tablas de `better-auth` una única vez ejecutando en tu terminal local con esa `DATABASE_URL`:
   ```bash
   DATABASE_URL="postgresql://..." npx @better-auth/cli@latest migrate --config src/features/auth/server.ts
   ```

### Paso 2: Crear Token de GitHub para el Compilador Online
1. En GitHub ve a **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Selecciona únicamente el repositorio `d3im3r/flasherLab-Studio`.
3. Asigna permisos de repositorio:
   * **Actions:** `Read and write` *(para disparar workflows y descargar artefactos)*
   * **Contents:** `Read-only`
4. Copia el token generado (`github_pat_...`).

### Paso 3: Desplegar en Vercel
1. Importa `d3im3r/flasherLab-Studio` en [vercel.com/new](https://vercel.com/new).
2. En **Environment Variables**, configura las variables descritas en [`.env.example`](.env.example):
   * `BETTER_AUTH_SECRET` *(genera una clave aleatoria: `openssl rand -base64 32`)*
   * `BETTER_AUTH_URL` *(ej. `https://flasherlab-studio.vercel.app`)*
   * `DATABASE_URL` *(tu URL de Neon/Supabase)*
   * `GITHUB_REPOSITORY` (`d3im3r/flasherLab-Studio`)
   * `GITHUB_TOKEN` *(tu PAT con `actions:write`)*
   * *(Opcional)* `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` (Callback URL: `https://<tu-dominio>/api/auth/callback/google`)
3. Haz clic en **Deploy**.

---

## 🖥️ Ejecución Local (Desarrollo o Laboratorio LAN)

### Requisitos Previos
* **Node.js 20+ / 22 LTS**
* **Navegador Chromium** (Chrome, Edge, Brave u Opera) con soporte Web Serial API.
* **Permisos USB en Linux:**
  ```bash
  # Ubuntu / Debian:
  sudo usermod -a -G dialout $USER

  # Arch Linux / Manjaro:
  sudo usermod -a -G uucp $USER
  ```
* *(Opcional)* **PlatformIO Core** instalado en `~/.platformio/penv/bin/pio` si deseas compilar localmente en 3–6 segundos sin gastar minutos de GitHub Actions.

### Comandos
```bash
# 1. Clonar e instalar
git clone https://github.com/d3im3r/flasherLab-Studio.git
cd flasherLab-Studio
npm install

# 2. Copiar variables de entorno (opcional en desarrollo local)
cp .env.example .env.local

# 3. Modo desarrollo
npm run dev

# 4. Modo producción local
npm run build
npm run start -- -p 3000
```

Abre [http://localhost:3000](http://localhost:3000).

---

## 📋 Placas Compatibles

| Microcontrolador | Arquitectura | Conexión USB | Web Serial |
| :--- | :--- | :--- | :---: |
| **Denky32 / ESP32 DevKit** | Xtensa dual-core 240 MHz | USB-UART (CP2102, CH340, FTDI) | ✅ |
| **ESP32-S3** (DevKitC-1, Touch LCD) | Xtensa dual-core | USB Nativo / USB-JTAG | ✅ |
| **ESP32-C3** (SuperMini, DevKitM-1) | RISC-V 160 MHz | USB-CDC / UART | ✅ |
| **ESP32-CAM** (AI-Thinker) | Xtensa dual-core + PSRAM | Adaptador USB-TTL / FTDI | ✅ |

---

## 🏗️ Arquitectura del Proyecto

```text
flasherLab-Studio/
├── .github/workflows/
│   └── compile-firmware.yml     # Runner PlatformIO + caché + merge-bin.py + artefactos
├── firmware-templates/
│   ├── microros/                # Plantilla base ROS 2 Humble (colcon.meta, helpers, merge-bin.py)
│   └── general/                 # Plantilla base General ESP32 Blink + Portal + OTA
├── public/firmwares/            # Binarios reales precompilados (merged + app OTA)
├── src/
│   ├── app/
│   │   ├── api/auth/[...all]/   # Endpoints better-auth
│   │   ├── api/compile/         # Compilador híbrido (GitHub Actions / PlatformIO local)
│   │   └── api/ota/             # Proxy OTA para redes LAN
│   ├── features/
│   │   ├── auth/                # Login, roles y panel de administración
│   │   ├── cloud-compiler/      # Editor main.cpp + platformio.ini y polling de compilación
│   │   ├── connection/          # Web Serial API, baudrate dinámico y Hardware Reset
│   │   ├── factory-reset/       # Borrado total Flash / NVS
│   │   ├── firmware-catalog/    # Catálogo Zero-Install
│   │   ├── flasher/             # Motor esptool-js y modal de confirmación
│   │   ├── help/                # Manual operativo bilingüe EN / ES
│   │   ├── language/            # Internacionalización EN / ES
│   │   ├── ota-update/          # Actualizador OTA Wi-Fi y modal de confirmación
│   │   └── serial-monitor/      # Consola serie con baudrate en caliente y pausa anti-flood
│   └── shared/                  # Header, Sidebar, temas claro/oscuro e identidad d3im3r
└── .env.example                 # Plantilla de variables de entorno para despliegue
```

---

## 🧪 Verificación antes de Desplegar

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 👨‍💻 Autor y Licencia

* **Autor:** [Deimer Miranda Montoya (`d3im3r`)](https://github.com/d3im3r)
* **Ecosistema:** Diseñado como suite complementaria de [microROS-Studio](https://github.com/d3im3r/microROS-Studio)
* **Licencia:** MIT
