"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import type { chapterCues } from "@/lib/content";
import { articulation, type Take, type Recordings } from "@/lib/voice";

type ChapterCue = (typeof chapterCues)[keyof typeof chapterCues];
const bedLevel = 0.18;

export function useSound(recordings: Recordings) {
  const [enabled, setEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const music = useRef<HTMLAudioElement | null>(null);
  const fadeFrame = useRef(0);
  const fx = useRef<HTMLAudioElement | null>(null);
  const active = useRef(true);
  const sequence = useRef(0);
  const cinematic = useRef(false);
  const voice = useRef<HTMLAudioElement | null>(null);
  const meter = useRef<{
    context: AudioContext;
    analyser: AnalyserNode;
    samples: Uint8Array<ArrayBuffer>;
  } | null>(null);
  const fadeMusic = useCallback((target: number, duration: number) => {
    cancelAnimationFrame(fadeFrame.current);
    const track = music.current;
    if (!track || track.paused || track.volume === target) return;
    const from = track.volume;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      track.volume = from + (target - from) * t * (2 - t);
      if (t < 1) fadeFrame.current = requestAnimationFrame(tick);
    };
    fadeFrame.current = requestAnimationFrame(tick);
  }, []);
  const pauseMusic = useCallback(() => {
    cancelAnimationFrame(fadeFrame.current);
    music.current?.pause();
  }, []);
  const stop = useCallback(() => {
    sequence.current++;
    fx.current?.pause();
    fx.current = null;
    if (voice.current) {
      voice.current.onended = voice.current.onerror = null;
      voice.current.pause();
    }
    setSpeaking(false);
    fadeMusic(bedLevel, 620);
  }, [fadeMusic]);
  const begin = useCallback(() => {
    if (!active.current || document.hidden || cinematic.current) return;
    if (!music.current) {
      const bg = new Audio("/night.mp3");
      bg.loop = true;
      bg.volume = 0;
      // Some mobile browsers ignore element volume. Never play a full-volume
      // backing track over a spoken answer on those devices.
      if (bg.volume !== 0) return;
      music.current = bg;
    }
    if (music.current.paused) {
      music.current.volume = 0;
      void music.current.play().catch(() => {});
      fadeMusic(bedLevel, 1100);
    }
  }, [fadeMusic]);
  const focusMovie = useCallback(
    (value: boolean) => {
      cinematic.current = value;
      if (value) {
        stop();
        pauseMusic();
      } else if (music.current || navigator.userActivation?.hasBeenActive)
        begin();
    },
    [begin, pauseMusic, stop],
  );
  useEffect(() => {
    try {
      active.current = localStorage.getItem("sound") !== "off";
    } catch {}
    setEnabled(active.current);
    const visibility = () => {
      if (document.hidden) {
        stop();
        pauseMusic();
      } else if (music.current) begin();
    };
    window.addEventListener("pointerdown", begin);
    window.addEventListener("keydown", begin);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pointerdown", begin);
      window.removeEventListener("keydown", begin);
      document.removeEventListener("visibilitychange", visibility);
      stop();
      pauseMusic();
      void meter.current?.context.close();
      meter.current = null;
      voice.current = null;
    };
  }, [begin, pauseMusic, stop]);
  const play = useCallback(
    (file: ChapterCue | "return" | "steel") => {
      stop();
      if (!active.current || document.hidden || cinematic.current)
        return sequence.current;
      const clip = new Audio("/" + file + ".mp3");
      clip.volume = file === "steel" ? 0.78 : 0.55;
      fx.current = clip;
      fadeMusic(0.065, 100);
      const id = sequence.current;
      const restore = () => {
        if (sequence.current !== id) return;
        fx.current = null;
        fadeMusic(bedLevel, 520);
      };
      clip.onended = clip.onerror = restore;
      void clip.play().catch(restore);
      return sequence.current;
    },
    [fadeMusic, stop],
  );
  const speak = useCallback(
    (take: Take, expected?: number) => {
      const file = recordings[take];
      if (!file || (expected !== undefined && sequence.current !== expected)) return;
      if (!active.current || document.hidden || cinematic.current) return;
      stop();
      const id = sequence.current;
      if (!voice.current) {
        voice.current = new Audio();
        if (window.AudioContext) {
          try {
            const context = new AudioContext();
            const analyser = context.createAnalyser();
            analyser.fftSize = 512;
            analyser.smoothingTimeConstant = .32;
            context.createMediaElementSource(voice.current).connect(analyser);
            analyser.connect(context.destination);
            meter.current = { context, analyser, samples: new Uint8Array(analyser.frequencyBinCount) };
          } catch {
            // Media playback still works on browsers without analysis support.
            voice.current = new Audio();
          }
        }
      }
      const clip = voice.current;
      const finish = () => { if (id === sequence.current) stop(); };
      clip.src = file;
      clip.onended = clip.onerror = finish;
      if (meter.current?.context.state === "suspended") {
        void meter.current.context.resume().catch(finish);
      }
      fadeMusic(0.035, 110);
      setSpeaking(true);
      void clip.play().catch(finish);
    },
    [fadeMusic, stop, recordings],
  );
  const mouth = useCallback(() => {
    const m = meter.current;
    if (!m || !voice.current || voice.current.paused) return null;
    m.analyser.getByteFrequencyData(m.samples);
    return articulation(m.samples, m.context.sampleRate);
  }, []);
  const toggle = () => {
    active.current = !active.current;
    setEnabled(active.current);
    try {
      localStorage.setItem("sound", active.current ? "on" : "off");
    } catch {}
    if (!active.current) {
      stop();
      pauseMusic();
    } else begin();
  };
  return { enabled, speaking, play, speak, stop, toggle, focusMovie, recordings, mouth };
}
