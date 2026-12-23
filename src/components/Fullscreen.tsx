"use client";

import { useCallback, useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";

type ScreenMode = "unavailable" | "window" | "fullscreen";
type WebKitDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void;
};
type WebKitRoot = HTMLElement & { webkitRequestFullscreen?: () => void };

function readMode(): ScreenMode {
  const doc = document as WebKitDocument;
  const root = doc.documentElement as WebKitRoot;
  if (doc.fullscreenElement || doc.webkitFullscreenElement) return "fullscreen";
  if (doc.fullscreenEnabled && typeof root.requestFullscreen === "function") return "window";
  if (doc.webkitFullscreenEnabled && root.webkitRequestFullscreen) return "window";
  return "unavailable";
}

export function useFullscreen() {
  const [mode, setMode] = useState<ScreenMode>("unavailable");
  useEffect(() => {
    const sync = () => setMode(readMode());
    sync();
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const toggle = useCallback(async () => {
    const doc = document as WebKitDocument;
    const root = doc.documentElement as WebKitRoot;
    try {
      if (doc.fullscreenElement) await doc.exitFullscreen();
      else if (doc.webkitFullscreenElement) doc.webkitExitFullscreen?.();
      else if (doc.fullscreenEnabled) await root.requestFullscreen();
      else root.webkitRequestFullscreen?.();
    } catch {
      // A denied request must not interrupt the film or navigation.
      setMode(readMode());
    }
  }, []);

  return { mode, toggle };
}

export function FullscreenButton({ screen, className }: {
  screen: ReturnType<typeof useFullscreen>;
  className: string;
}) {
  if (screen.mode === "unavailable") return null;
  const active = screen.mode === "fullscreen";
  const label = active ? "Exit fullscreen" : "Enter fullscreen";
  const Icon = active ? Minimize : Maximize;
  return (
    <button type="button" onClick={screen.toggle} className={className} title={label} aria-label={label}>
      <Icon size={18} />
    </button>
  );
}
