"use client";

import { cn } from "../lib/utils";
import { useLanguage } from "@/features/language";

interface StatusBadgeProps {
  status: "idle" | "connecting" | "connected" | "flashing" | "success" | "error";
  text?: string;
}

export function StatusBadge({ status, text }: StatusBadgeProps) {
  const { translate } = useLanguage();

  const configs = {
    idle: {
      color: "bg-app-bg text-app-muted border-app-grid",
      dot: "bg-app-muted",
      label: translate("Disconnected"),
    },
    connecting: {
      color: "bg-app-orange/15 text-app-orange border-app-orange/40",
      dot: "bg-app-orange animate-pulse",
      label: translate("Connecting..."),
    },
    connected: {
      color: "bg-app-green/15 text-app-green border-app-green/40",
      dot: "bg-app-green",
      label: translate("Connected"),
    },
    flashing: {
      color: "bg-app-cyan/15 text-app-cyan border-app-cyan/40",
      dot: "bg-app-cyan animate-ping",
      label: translate("Flashing..."),
    },
    success: {
      color: "bg-app-green/15 text-app-green border-app-green/40",
      dot: "bg-app-green",
      label: translate("Success"),
    },
    error: {
      color: "bg-app-red/15 text-app-red border-app-red/40",
      dot: "bg-app-red",
      label: translate("Error"),
    },
  };

  const current = configs[status] || configs.idle;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium border",
        current.color
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full", current.dot)} />
      <span>{text ? translate(text) : current.label}</span>
    </span>
  );
}
