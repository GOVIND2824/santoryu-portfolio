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
  const musicGain = useRef<GainNode | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const fadeFrame = useRef(0);
  const fx = useRef<HTMLAudioElement | null>(null);
  const active = useRef(true);
  const sequence = useRef(0);
  const cinematic = useRef(false);
  const voice = useRef<HTMLAudioElement | null>(null);
  const meter = useRef<{
    analyser: AnalyserNode;
    samples: Uint8Array<ArrayBuffer>;
  } | null>(null);
  const getContext = useCallback(() => {
    if (!window.AudioContext) return null;
    try {
      return (audioContext.current ??= new AudioContext());
    } catch {
      return null;
    }
  }, []);
  const fadeMusic = useCallback((target: number, duration: number) => {
    cancelAnimationFrame(fadeFrame.current);
    const track = music.current;
    if (!track || track.paused) return;
    const gain = musicGain.current;
    if (gain) {
      const now = gain.context.currentTime;
      const level = gain.gain.value;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(level, now);
      gain.gain.linearRampToValueAtTime(target, now + duration / 1000);
      return;
    }
    if (track.volume === target) return;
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
    if (!active.current || document.hidden) return;
    // Unlock on a real gesture, before delayed sword and cinematic cues.
    const context = getContext();
    if (context?.state === "suspended") void context.resume().catch(() => {});
    if (cinematic.current) return;
    if (!music.current) {
      const bg = new Audio();
      bg.loop = true;
      bg.volume = 0;
      // On devices with hardware-only element volume, mix through Web Audio.
      if (bg.volume !== 0) {
        if (!context) return;
        try {
          const gain = context.createGain();
          gain.gain.value = 0;
          context.createMediaElementSource(bg).connect(gain).connect(context.destination);
          musicGain.current = gain;
        } catch {
          return;
        }
      }
      bg.src = "/moonlit-deck.mp3";
      music.current = bg;
    }
    if (music.current.paused) {
      if (musicGain.current) {
        musicGain.current.gain.cancelScheduledValues(0);
        musicGain.current.gain.value = 0;
      } else music.current.volume = 0;
      void music.current.play().catch(() => {});
      fadeMusic(voice.current && !voice.current.paused ? 0.045 : bedLevel, 1100);
    }
  }, [fadeMusic, getContext]);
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
      music.current = null;
      musicGain.current = null;
      void audioContext.current?.close();
      audioContext.current = null;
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
      const context = getContext();
      if (!voice.current) {
        voice.current = new Audio();
        if (context) {
          try {
            const analyser = context.createAnalyser();
            analyser.fftSize = 512;
            analyser.smoothingTimeConstant = .32;
            context.createMediaElementSource(voice.current).connect(analyser);
            analyser.connect(context.destination);
            meter.current = { analyser, samples: new Uint8Array(analyser.frequencyBinCount) };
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
      if (meter.current && context?.state === "suspended") {
        void context.resume().catch(finish);
      }
      fadeMusic(0.045, 110);
      setSpeaking(true);
      void clip.play().catch(finish);
    },
    [fadeMusic, getContext, stop, recordings],
  );
  const mouth = useCallback(() => {
    const m = meter.current;
    if (!m || !voice.current || voice.current.paused) return null;
    m.analyser.getByteFrequencyData(m.samples);
    return articulation(m.samples, m.analyser.context.sampleRate);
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
