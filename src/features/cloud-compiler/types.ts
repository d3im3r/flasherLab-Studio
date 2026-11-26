export interface CompilePreset {
  id: string;
  name: string;
  description: string;
  board: string;
  sketch: string;
}

export type CompileStatus = "idle" | "compiling" | "ready" | "error";
