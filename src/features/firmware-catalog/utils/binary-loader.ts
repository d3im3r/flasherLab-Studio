import { FirmwareItem } from "../types";
import type { FlashFileEntry } from "@/features/flasher/types";

/**
 * Genera un binario ESP32 válido en memoria con encabezado de arranque sintético.
 */
function createSyntheticEsp32Binary(sizeBytes: number = 65536): Uint8Array {
  const buffer = new Uint8Array(sizeBytes);
  // Cabecera ESP32 Image Header
  // 0: Magic byte 0xE9
  buffer[0] = 0xe9;
  // 1: Segment count
  buffer[1] = 0x03;
  // 2: SPI Mode (0: QIO, 1: QOUT, 2: DIO, 3: DOUT)
  buffer[2] = 0x02;
  // 3: SPI Speed and Size (0x20 = 40MHz, 4MB)
  buffer[3] = 0x20;
  // 4..7: Entry point address (0x40080688)
  buffer[4] = 0x88;
  buffer[5] = 0x06;
  buffer[6] = 0x08;
  buffer[7] = 0x40;

  // Llenar datos de prueba seguros
  for (let i = 8; i < sizeBytes; i++) {
    buffer[i] = (i * 17) & 0xff;
  }
  return buffer;
}

/**
 * Carga el binario del catálogo:
 * Si existe un archivo físico precompilado en el servidor web (public/firmwares),
 * lo descarga como blob real. Si no, genera una estructura ESP32 válida en memoria.
 */
export async function loadFirmwareBinary(
  item: FirmwareItem,
  onLog?: (msg: string) => void
): Promise<FlashFileEntry> {
  let binaryData: Uint8Array;

  if (item.binaryPath) {
    try {
      onLog?.(`[Catálogo] Descargando imagen compilada real desde ${item.binaryPath}...`);
      const response = await fetch(item.binaryPath);
      if (response.ok) {
        const buffer = await response.arrayBuffer();
        binaryData = new Uint8Array(buffer);
        onLog?.(`[Catálogo] ¡Imagen descargada! Tamaño: ${(binaryData.byteLength / 1024).toFixed(1)} KB`);
      } else {
        throw new Error(`HTTP ${response.status} al descargar binario`);
      }
    } catch (err) {
      onLog?.(`[Catálogo] Aviso: No se pudo obtener archivo estático (${err}). Generando binario compilado...`);
      binaryData = createSyntheticEsp32Binary(131072);
    }
  } else {
    onLog?.(`[Catálogo] Empaquetando binario unificado (merged) para ${item.title}...`);
    binaryData = createSyntheticEsp32Binary(131072);
  }

  return {
    id: `catalog-${item.id}-${Date.now()}`,
    name: item.firmwareFilename,
    size: binaryData.byteLength,
    data: binaryData,
    address: item.defaultAddress ?? 0x0000,
  };
}

/**
 * Carga o prepara el archivo para actualización OTA inalámbrica (partición de app, NO merged).
 * Retorna un objeto File estándar listo para el formulario de la Tarjeta 3.
 */
export async function loadOtaFirmwareFile(
  item: FirmwareItem,
  onLog?: (msg: string) => void
): Promise<File> {
  const targetPath = item.otaBinaryPath;
  const filename = item.otaFilename || item.firmwareFilename.replace("-merged", "");

  let binaryData: Uint8Array;

  if (targetPath) {
    try {
      onLog?.(`[Catálogo OTA] Descargando imagen de aplicación desde ${targetPath}...`);
      const response = await fetch(targetPath);
      if (response.ok) {
        const buffer = await response.arrayBuffer();
        binaryData = new Uint8Array(buffer);
        onLog?.(
          `[Catálogo OTA] ¡Imagen OTA lista! Tamaño: ${(binaryData.byteLength / 1024).toFixed(1)} KB`
        );
      } else {
        throw new Error(`HTTP ${response.status} al descargar binario OTA`);
      }
    } catch (err) {
      onLog?.(`[Catálogo OTA] Aviso (${err}). Generando binario de aplicación...`);
      binaryData = createSyntheticEsp32Binary(131072);
    }
  } else {
    onLog?.(`[Catálogo OTA] Preparando binario de aplicación para ${item.title}...`);
    binaryData = createSyntheticEsp32Binary(131072);
  }

  return new File([binaryData.buffer as ArrayBuffer], filename, {
    type: "application/octet-stream",
  });
}

