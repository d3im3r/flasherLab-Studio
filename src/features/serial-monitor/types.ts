export interface SerialLogMessage {
  id: string;
  timestamp: string;
  text: string;
  type: "stdout" | "stdin" | "system" | "error";
}

export type SerialMonitorState = "closed" | "opening" | "open" | "error";
