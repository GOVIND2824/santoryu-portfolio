"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import { usePerformanceMode } from "@/hooks/usePerformanceMode";
import {
  ArrowRight,
  Maximize,
  Play,
  Volume2,
  VolumeX,
  Compass,
  Waves,
  CloudLightning,
  Swords,
  PhoneCall,
  ShipWheel,
  X,
} from "lucide-react";
import { usePortfolio } from "@/components/Shell";
import { FullscreenButton } from "@/components/Fullscreen";
import { chapters } from "@/lib/content";

const GateRack = dynamic(() => import("@/components/GateRack"), { ssr: false });

function Entrance({ enter }: { enter: () => void }) {
  const { screen } = usePortfolio();
  const { webgl } = usePerformanceMode();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFailed(true), []);
  const live = webgl && !failed;
  if (live) {
    // Start both requests while the browser is loading the 3D code.
    for (const file of ["/models/stand.glb", "/models/arsenal.glb"]) {
      preload(file, { as: "fetch", crossOrigin: "anonymous" });
    }
  }
  const choice = screen.mode === "window";
  return (
    <div className="grandLine" data-live={live && ready}>
      <div className="gateArt" aria-hidden="true" />
      <div className="gateSparks" aria-hidden="true">
        {Array.from({ length: 30 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              animationDuration: 4 + (i % 5) + "s",
              animationDelay: -((i * 1.31) % 8) + "s",
            }}
          />
        ))}
      </div>
      {(!live || !ready) && <div className="rackPreview" aria-hidden="true" />}
      {live && <GateRack onFail={onFail} onReady={onReady} />}
      <div className="gateEntry">
        <h1 className="enterLine">
        <span>
          Enter the <strong>Grand Line</strong>
        </span>
        </h1>
        <div className="playModes">
          {choice && (
            <button type="button" className="playFull" onClick={() => {
              // Both calls must use the same click. Fullscreen can consume
              // activation, so start playback before requesting it.
              enter();
              void screen.toggle();
            }}>
              <Maximize size={17} /> Play fullscreen
            </button>
          )}
          <button type="button" className="playWindow" onClick={enter}>
            <Play size={15} fill="currentColor" /> {choice ? "Play in window" : "Play intro"}
          </button>
        </div>
      </div>
    </div>
  );
}

type FilmProps = {
  src: string;
  finish: () => void;
  impact?: () => void;
  opening?: boolean;
  onStart?: () => void;
};
export function Film({ src, finish, impact, opening, onStart }: FilmProps) {
  const video = useRef<HTMLVideoElement>(null);
  const {
    audio: { enabled, focusMovie, toggle }, screen,
  } = usePortfolio();
  const [fallback, setFallback] = useState<"entrance" | "muted" | null>(
    opening ? "entrance" : null,
  );
  const waiting = fallback === "entrance";
  const blocked = fallback === "muted";
  const delivered = useRef(false);
  const fail = useCallback(() => {
    if (!delivered.current) impact?.();
    delivered.current = true;
    finish();
  }, [finish, impact]);
  useEffect(() => {
    if (waiting) return;
    const player = video.current!;
    // Skip a stalled download, never a clip that is still making progress.
    let lastPosition = player.currentTime;
    const watchdog = window.setInterval(() => {
      if (!document.hidden && player.currentTime === lastPosition) fail();
      lastPosition = player.currentTime;
    }, 12500);
    return () => clearInterval(watchdog);
  }, [waiting, fail]);
  useEffect(() => {
    const player = video.current!;
    let running = true;
    focusMovie(true);
    const play = async () => {
      player.muted = !enabled || localStorageMuted();
      try {
        await player.play();
      } catch (e) {
        if (!running) return;
        if (e instanceof DOMException && e.name === "NotAllowedError") {
          player.muted = true;
          setFallback("muted");
          try {
            await player.play();
          } catch {
            if (running) fail();
          }
        } else fail();
      }
    };
    if (!opening) void play();
    let frame = 0;
    if (impact) {
      const check = () => {
        if (player.currentTime >= 4.02) {
          delivered.current = true;
          impact();
        } else frame = requestAnimationFrame(check);
      };
      frame = requestAnimationFrame(check);
    }
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      player.pause();
      focusMovie(false);
    };
    // Muting a playing film must not restart it.
  }, [src, fail, impact, focusMovie, opening]);
  const start = () => {
    const player = video.current!;
    // The browser needs play() directly inside the user's click handler.
    player.muted = !enabled;
    player.currentTime = 0;
    setFallback(null);
    void player.play().catch((error) => {
      if (!player.isConnected) return;
      if (error.name !== "NotAllowedError" || player.muted) return fail();
      player.muted = true;
      setFallback("muted");
      void player.play().catch(fail);
    });
  };
  const volume = () => {
    if (blocked) return start();
    video.current!.muted = enabled;
    toggle();
  };
  return (
    <>
      <video
        ref={video}
        src={src}
        playsInline
        preload={waiting ? "metadata" : "auto"}
        onPlaying={onStart}
        onError={fail}
        onEnded={fail}
        aria-hidden="true"
      />
      {waiting && <Entrance enter={start} />}
      {opening && (!waiting || screen.mode === "fullscreen") && (
        <FullscreenButton screen={screen} className="filmScreen" />
      )}
      <button
        className={blocked ? "filmVolume replaySound" : "filmVolume"}
        onClick={volume}
        aria-label={
          blocked
            ? "Replay with sound"
            : enabled
              ? "Mute sound"
              : "Enable sound"
        }
        title={
          blocked
            ? "Replay with sound"
            : enabled
              ? "Mute sound"
              : "Enable sound"
        }
      >
        {enabled && !blocked ? <Volume2 size={19} /> : <VolumeX size={19} />}
        {blocked && "Replay with sound"}
      </button>
    </>
  );
}
function localStorageMuted() {
  try {
    return localStorage.getItem("sound") === "off";
  } catch {
    return false;
  }
}

export function Opening({ finish, onStart }: { finish: () => void; onStart: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="opening"
      aria-label="Portfolio intro"
      onCancel={finish}
    >
      <Film src="/arrival.mp4" finish={finish} opening onStart={onStart} />
      <button onClick={finish} className="skipFilm">
        Skip intro <ArrowRight size={17} />
      </button>
    </dialog>
  );
}

export function BountyScene({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const [phase, setPhase] = useState<
    "harbor" | "arrival" | "reading" | "leaving"
  >(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "reading"
      : "harbor",
  );
  const [ended, setEnded] = useState(phase === "reading");
  const { audio } = usePortfolio();
  const land = useCallback(
    () => setPhase((prev) => (prev === "harbor" ? "arrival" : prev)),
    [],
  );
  const finish = useCallback(() => setEnded(true), []);
  const skip = () => {
    finish();
    setPhase("reading");
  };
  const dismiss = () => {
    if (
      phase === "harbor" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      close();
      return;
    }
    finish();
    setPhase("leaving");
    audio.play("paper");
  };
  return (
    <section
      className={"bountyScene " + phase}
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== "harbor") dismiss();
      }}
    >
      {!ended && <Film src="/bounty.mp4" finish={finish} impact={land} />}
      {phase === "harbor" ? (
        <button className="skipFilm" onClick={skip}>
          Skip to resume <ArrowRight size={17} />
        </button>
      ) : null}
      <button className="x" aria-label="Close" onClick={dismiss}>
        <X size={24} />
      </button>
      {phase !== "harbor" && (
        <div
          className="paper"
          onAnimationEnd={(e) => {
            if (e.target !== e.currentTarget) return;
            if (phase === "arrival") setPhase("reading");
            if (phase === "leaving") close();
          }}
        >
          {children}
        </div>
      )}
    </section>
  );
}
const emblems = [Compass, Waves, CloudLightning, Swords, PhoneCall];
export function Passage({ route }: { route: string }) {
  const index = chapters.findIndex(([slug]) => "/" + slug === route);
  const [done, setDone] = useState(false);
  if (done || (index < 0 && route !== "/")) return null;
  const Icon = route === "/" ? ShipWheel : emblems[index];
  const [slug, title] = route === "/" ? ["deck", "Deck"] : chapters[index];
  return (
    <div
      className={"passage to-" + slug}
      aria-hidden="true"
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setDone(true);
      }}
    >
      <div className="sceneFrame" />
      <div className="sceneGlyph">
        <Icon size={60} strokeWidth={1.45} />
        <span>{title}</span>
      </div>
      <b />
      <b />
      <b />
    </div>
  );
}
