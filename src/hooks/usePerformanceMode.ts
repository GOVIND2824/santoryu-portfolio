"use client";
import { useEffect, useState } from "react";

let supports3D: boolean | undefined;
function hasWebGL() {
  if (supports3D === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2");
    supports3D = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return supports3D;
}

export function usePerformanceMode() {
  const [mode, setMode] = useState({
    light: true,
    still: true,
    webgl: false,
  });
  useEffect(() => {
    const small = matchMedia("(max-width: 820px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const webgl = hasWebGL();
    function update() {
      setMode({
        light:
          small.matches ||
          devicePixelRatio > 2 ||
          navigator.hardwareConcurrency <= 4,
        still: reduced.matches,
        webgl,
      });
    }
    update();
    small.addEventListener?.("change", update);
    reduced.addEventListener?.("change", update);
    return () => {
      small.removeEventListener?.("change", update);
      reduced.removeEventListener?.("change", update);
    };
  }, []);
  return mode;
}
