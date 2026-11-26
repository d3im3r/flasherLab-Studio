# flasherLab Studio · BETA 0.1

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-blue?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-4.x-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Web Serial API](https://img.shields.io/badge/Web_Serial-Enabled-22d3ee)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API)

Laboratorio oficial de flasheo Web Serial, actualización OTA, compilación cloud y monitor serie para microcontroladores ESP32 y el ecosistema **microROS-Studio**. 100% en el navegador, sin instalar Python, esptool CLI ni controladores adicionales.

---

## 🎨 Identidad Visual y Arquitectura

Diseñado con el lenguaje visual de **d3im3r** y **microROS-Studio**:
- **Soporte de Tema Dinámico**: Modo Oscuro y Modo Claro con paleta técnica de alto contraste basada en CSS variables (`--app-bg`, `--app-panel`, `--app-grid`, `--app-cyan`, `--app-orange`, `--app-green`, `--app-red`).
- **Arquitectura Feature-First**: Módulos independientes, desacoplados y fácilmente testeables.

```text
src/
├── app/                         # App Router (Next.js 16 + React 19)
│   ├── layout.tsx               # Shell y metadatos (flasherLab Studio · BETA 0.1)
│   ├── page.tsx                 # Dashboard integrador
│   └── globals.css              # Definición de tokens y variables de tema
├── features/
│   ├── connection/              # 1. Gestión de Web Serial con ROM Bootloader y Hardware Reset
│   │   ├── components/device-connect-card.tsx
│   │   ├── hooks/use-esp-connection.ts
│   │   ├── types.ts
│   │   └── index.ts
│   ├── flasher/                 # 2. Grabado de binarios en memoria Flash (esptool-js + Merged 0x0000)
│   │   ├── components/flash-manager-card.tsx
│   │   ├── hooks/use-flasher.ts
│   │   ├── types.ts
│   │   └── index.ts
│   ├── serial-monitor/          # 3. Consola serie interactiva en vivo con auto-scroll y exportación
│   │   ├── components/serial-console.tsx
│   │   ├── hooks/use-serial-monitor.ts
│   │   ├── types.ts
│   │   └── index.ts
│   ├── ota-update/              # 4. Actualización inalámbrica por Wi-Fi (HTTP POST)
│   │   ├── components/ota-card.tsx
│   │   ├── hooks/use-ota.ts
│   │   ├── types.ts
│   │   └── index.ts
│   └── cloud-compiler/          # 5. Pipeline de compilación en la nube para binarios unificados
│       ├── components/cloud-compile-card.tsx
│       ├── types.ts
│       └── index.ts
└── shared/                      # Componentes e utilidades compartidas
    ├── components/
    │   ├── header.tsx           # Cabecera oficial microROS Studio + d3im3r signature
    │   ├── brand-signature.tsx  # Firma d3im3r adaptable a temas
    │   ├── d3im3r-logo.tsx      # Isotipo vectorial owl-chip
    │   ├── status-badge.tsx     # Badges de estado de conexión y flasheo
    │   └── theme-toggle.tsx     # Control de cambio de tema (Sol / Luna)
    ├── hooks/
    │   └── use-theme.ts         # Hook de tema sincronizado vía useSyncExternalStore
    └── lib/
        └── utils.ts             # Formatters, cálculo de bytes y conversión hexadecimal
```

---

## ⚡ Capacidades Principales

1. **Web Serial Nativo (`esptool-js` & W3C Web Serial API):**
   - Conexión directa USB a velocidades configurables (115200 a 921600 baudios).
   - Detección de chip, MAC address y memoria flash.
   - Modo Monitor Activo: No detiene la ejecución del ESP32 al conectarse.
   - Pulso de reinicio por hardware físico vía conmutación de líneas RTS/DTR.

2. **Modo Binario Unificado (Merged `0x0000`):**
   - Modo recomendado y predeterminado para evitar errores de partición y bootloader.
   - Selector colapsable para direcciones manuales (`0x1000`, `0x8000`, `0x10000`).
   - Opción de borrado completo de flash antes del grabado.

3. **Consola y Monitor Serie en Tiempo Real:**
   - Decodificación en streaming UTF-8.
   - Auto-scroll configurable y exportación de logs a archivo de texto.
   - Envío de comandos interactivos al microcontrolador.

4. **Actualización OTA (Over-The-Air):**
   - Envío de binarios a través de la red local Wi-Fi directamente a endpoints HTTP del ESP32.

---

## 🛠️ Comandos de Desarrollo y Verificación

```bash
# Instalar dependencias
npm install

# Verificación de tipos TypeScript estricto
npx tsc --noEmit

# Análisis estático y linter (ESLint 9 + React 19 rules)
npm run lint

# Compilación de producción optimizada
npm run build

# Servidor de desarrollo
npm run dev
```

---

## 📄 Licencia

MIT © [d3im3r](https://github.com/d3im3r)
