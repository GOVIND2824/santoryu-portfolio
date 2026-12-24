"use client";
import dynamic from "next/dynamic";
import { useState, useEffect, useRef } from "react";
import { RotateCcw, Minus, Plus, X, Play, Square } from "lucide-react";
import { honors } from "@/lib/content";
import { swordTakes } from "@/lib/voice";
import { usePortfolio } from "@/components/Shell";
import { usePerformanceMode } from "@/hooks/usePerformanceMode";
const Relics = dynamic(() => import("@/components/Relics"), { ssr: false });
export default function Arsenal() {
  const { audio, reactToSword, sceneVisible } = usePortfolio();
  const { speak } = audio;
  const cue = useRef(0);
  const { light, webgl, still } = usePerformanceMode();
  const [pick, setPick] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [reset, setReset] = useState(0);
  const [failed, setFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (sceneVisible) setMounted(true);
  }, [sceneVisible]);
  const current = pick === null ? null : honors[pick];
  const take = pick === null ? null : swordTakes[pick];
  useEffect(() => {
    reactToSword(take);
    return () => reactToSword(null);
  }, [take, reactToSword]);
  useEffect(() => {
    // From the research project, open the result without talking over the chapter cue.
    if (location.hash === "#enma") {
      setPick(2);
      setRevealed(true);
    }
  }, []);
  function select(i: number | null) {
    if (i === pick) return;
    cue.current = audio.play(i === null ? "return" : "steel");
    setRevealed(false);
    setPick(i);
    setZoom(1);
    setReset((n) => n + 1);
  }
  function frameSpeaker() {
    if (document.querySelector("dialog[open]")) return;
    window.scrollTo({ top: 0, behavior: still ? "instant" : "smooth" });
  }
  useEffect(() => {
    if (!take || revealed) return;
    // Reframe during the draw so the speaker is visible when the line starts.
    frameSpeaker();
    const id = cue.current;
    const delay = window.setTimeout(
      () => {
        setRevealed(true);
        speak(take, id);
      },
      1650,
    );
    return () => clearTimeout(delay);
  }, [take, revealed, speak, still]);
  return (
    <>
      <div className="gallery" id="enma">
        <div className="stage">
          {mounted && webgl && !failed ? (
            <Relics
              visible={sceneVisible}
              light={light}
              still={still}
              selected={pick}
              onSelect={select}
              zoom={zoom}
              reset={reset}
              onFail={() => setFailed(true)}
            />
          ) : (
            <div className="calligraphy" lang="ja">
              {current?.kanji ?? "三刀流"}
            </div>
          )}
          {current && webgl && !failed && (
            <div className="inspect">
              <button
                title="Zoom out"
                aria-label="Zoom out"
                disabled={zoom <= 0.8}
                onClick={() => setZoom((z) => Math.max(0.8, z - 0.25))}
              >
                <Minus />
              </button>
              <button
                title="Reset view"
                aria-label="Reset view"
                onClick={() => {
                  setZoom(1);
                  setReset((n) => n + 1);
                }}
              >
                <RotateCcw />
              </button>
              <button
                title="Zoom in"
                aria-label="Zoom in"
                disabled={zoom >= 2.5}
                onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
              >
                <Plus />
              </button>
              <button
                title="Return to collection"
                aria-label="Return to collection"
                onClick={() => select(null)}
              >
                <X />
              </button>
            </div>
          )}
        </div>
        <div className="honors">
          {honors.map((h, i) => (
            <button
              className="award"
              key={h.blade}
              style={{ "--tone": h.color } as React.CSSProperties}
              aria-pressed={i === pick}
              onClick={() => select(pick === i ? null : i)}
            >
              <strong>{h.result}</strong>
              <span>
                <em>{h.title}</em>
                <small>{h.blade}</small>
              </span>
              <b lang="ja" aria-hidden="true">
                {h.kanji}
              </b>
            </button>
          ))}
          <div aria-live="polite">
            {revealed && current && (
              <section
                className="honor"
                style={{ "--tone": current.color } as React.CSSProperties}
              >
                <strong>{current.sub}</strong>
                <p>{current.text}</p>
                {audio.enabled && take && audio.recordings[take] && (
                  <button
                    className="textLink"
                    onClick={() => {
                      if (audio.speaking) return audio.stop();
                      frameSpeaker();
                      audio.speak(take);
                    }}
                  >
                    {audio.speaking ? <Square size={15} /> : <Play size={15} />}
                    {audio.speaking ? "Stop" : "Listen"}
                  </button>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
