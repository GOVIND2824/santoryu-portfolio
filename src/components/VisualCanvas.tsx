"use client";
import { useEffect, useRef } from "react";
import { usePerformanceMode } from "@/hooks/usePerformanceMode";

export default function VisualCanvas({ route }: { route: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { light, still } = usePerformanceMode();
  useEffect(() => {
    if (still) return;
    const el = canvas.current!,
      ctx = el.getContext("2d");
    if (!ctx) return;
    let w = 0,
      h = 0,
      frame = 0,
      px = 0,
      py = 0,
      dx = 0,
      dy = 0,
      last = 0;
    const rain = route === "/experience";
    const motes = Array.from({ length: light ? 23 : 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      d: 0.2 + Math.random(),
      a: Math.random() * 6,
    }));
    function size() {
      const ratio = Math.min(devicePixelRatio, light ? 1 : 1.5);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * ratio;
      el.height = h * ratio;
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function pointer(e: PointerEvent) {
      px = (e.clientX / w - 0.5) * 38;
      py = (e.clientY / h - 0.5) * 22;
    }
    function draw(t: number) {
      frame = requestAnimationFrame(draw);
      if (t - last < (light ? 32 : 21)) return;
      const dt = Math.min(40, t - last);
      last = t;
      dx += (px - dx) * 0.05;
      dy += (py - dy) * 0.05;
      ctx!.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.y = (1 + m.y + dt * (rain ? 0.00067 : -0.000039) * m.d) % 1;
        m.x = (1 + m.x + dt * (rain ? -0.00014 : 0.000023) * m.d) % 1;
        const x = m.x * w + dx * m.d + Math.sin(m.a + t * 0.0007) * 21,
          y = m.y * h + dy * m.d;
        ctx!.globalAlpha = (0.42 + 0.36 * Math.sin(m.a + t * 0.002)) * m.d;
        ctx!.fillStyle = rain
          ? "#aad8fe"
          : route === "/about"
            ? "#ffd6cd"
            : m.a > 2
              ? "#7afab0"
              : "#ffc074";
        ctx!.beginPath();
        ctx!.ellipse(
          x,
          y,
          (rain ? 8 : 3) * m.d,
          (rain ? 0.42 : 1.05) * m.d,
          rain ? -1.18 : -0.72 + Math.sin(m.a + t * 0.002) * 0.35,
          0,
          Math.PI * 2,
        );
        ctx!.fill();
      }
    }
    size();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", pointer);
    return () => {
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", pointer);
      cancelAnimationFrame(frame);
    };
  }, [route, still, light]);
  return <canvas className="weather" ref={canvas} aria-hidden="true" />;
}
