export type BoardTargetId =
  | "esp32dev"
  | "denky32"
  | "esp32s3_touch_lcd_147"
  | "esp32c3"
  | "esp32cam";

export interface BoardTarget {
  id: BoardTargetId;
  name: string;
  badge: string;
  chip: string;
  flash: string;
  description: string;
}

export type FirmwareCategory = "microros" | "standalone_iot" | "hardware_demo";

export interface FirmwareCategoryInfo {
  id: FirmwareCategory;
  label: string;
  iconName: string;
  description: string;
}

export interface FirmwareItem {
  id: string;
  title: string;
  category: FirmwareCategory;
  board: BoardTargetId;
  badge: string;
  tagline: string;
  description: string;
  features: string[];
  portalSsid: string;
  portalIp: string;
  otaSupported: boolean;
  defaultAddress: number; // 0x0000 for merged binary
  firmwareFilename: string;
  binarySizeEstimate: string;
  binaryPath?: string;
  otaBinaryPath?: string;
  otaFilename?: string;
  cppSourcePreview: string;
}
