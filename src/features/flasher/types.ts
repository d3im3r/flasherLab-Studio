export interface FlashFileEntry {
  id: string;
  name: string;
  size: number;
  data: Uint8Array;
  address: number; // e.g. 0x10000
}

export type FlashStatus = "idle" | "erasing" | "writing" | "verifying" | "done" | "error";

export interface FlashProgress {
  percentage: number;
  writtenBytes: number;
  totalBytes: number;
  currentFileIndex: number;
  totalFiles: number;
  statusText: string;
}
