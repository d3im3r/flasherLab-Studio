import type { ESPLoader, Transport } from "esptool-js";

export interface SerialPortOptions {
  baudRate: number;
  dataBits?: number;
  stopBits?: number;
  parity?: "none" | "even" | "odd";
  bufferSize?: number;
  flowControl?: "none" | "hardware";
}

export interface SerialOutputSignals {
  dataTerminalReady?: boolean;
  requestToSend?: boolean;
  break?: boolean;
}

export interface WebSerialPort {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  open(options: SerialPortOptions): Promise<void>;
  close(): Promise<void>;
  setSignals(signals: SerialOutputSignals): Promise<void>;
}

export interface EspDeviceInfo {
  chipName: string;
  macAddress: string;
  flashSize?: string;
  crystalFreq?: string;
  features?: string[];
}

export type ConnectionState = "disconnected" | "connecting" | "connected" | "error";

export interface EspConnectionContextType {
  state: ConnectionState;
  deviceInfo: EspDeviceInfo | null;
  baudRate: number;
  setBaudRate: (baud: number) => void;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  hardwareReset: () => Promise<void>;
  sendSerialCommand: (cmd: string) => Promise<void>;
  prepareForFlashing: () => Promise<WebSerialPort | null>;
  resumeAfterFlashing: () => Promise<void>;
  error: string | null;
  serialPortRef: React.RefObject<WebSerialPort | null>;
  esploaderRef: React.RefObject<ESPLoader | null>;
  transportRef: React.RefObject<Transport | null>;
}
