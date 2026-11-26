export interface OtaTargetConfig {
  ipAddress: string;
  port: number;
  endpointPath: string; // e.g. "/update"
}

export type OtaProgressStatus = "idle" | "uploading" | "rebooting" | "success" | "error";
