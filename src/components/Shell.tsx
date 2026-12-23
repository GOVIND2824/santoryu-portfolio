"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  useState,
  useEffect,
  useLayoutEffect,
  createContext,
  useContext,
  useRef,
  useCallback,
} from "react";
import {
  MoveUpRight,
  X,
  Menu,
  VolumeX,
  MessagesSquare,
  RotateCcw,
  Github,
  Linkedin,
  Mail,
  ChevronsDown,
  ScrollText,
  ArrowRight,
} from "lucide-react";
import { useSound } from "@/hooks/useSound";
import { chapters, chapterCues, github, linkedin, email } from "@/lib/content";
import { Opening, Passage } from "@/components/Cinematics";
import { MotionConfig } from "framer-motion";
import Avatar from "@/components/Avatar";
import { FullscreenButton, useFullscreen } from "@/components/Fullscreen";
import type { Recordings } from "@/lib/voice";
import type { Sword } from "@/lib/avatar";
const VisualCanvas = dynamic(() => import("@/components/VisualCanvas"), {
  ssr: false,
});
const Panels = dynamic(() => import("@/components/Panels"));
type Panel = "ask" | "poster" | "bio";
const Context = createContext<{
  show: (p: Panel) => void;
  audio: ReturnType<typeof useSound>;
  screen: ReturnType<typeof useFullscreen>;
  sceneVisible: boolean;
  reactToSword: (sword: Sword | null) => void;
} | null>(null);
export function usePortfolio() {
  return useContext(Context)!;
}

export default function Shell({ children, recordings }: { children: React.ReactNode; recordings: Recordings }) {
  const route = usePathname();
  const home = route === "/";
  const audio = useSound(recordings);
  const screen = useFullscreen();
  const [sword, setSword] = useState<Sword | null>(null);
  const [hasAvatar, setHasAvatar] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { stop, play } = audio;
  const [panel, setPanel] = useState<Panel | null>(null);
  const [menu, setMenu] = useState(false);
  const [intro, setIntro] = useState<"initial" | "entrance" | "film" | null>("initial");
  const [loaded, setLoaded] = useState(false);
  const [passage, setPassage] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [lost, setLost] = useState(false);
  const [trail, setTrail] = useState(0);
  const nav = useRef<HTMLButtonElement>(null);
  const previous = useRef(route);
  const endIntro = useCallback(() => {
    setLoaded(true);
    setIntro(null);
  }, []);
  const startFilm = useCallback(() => {
    setLoaded(true);
    setIntro("film");
  }, []);
  const show = useCallback(
    (p: Panel) => {
      endIntro();
      setMenu(false);
      stop();
      setPanel(p);
    },
    [stop, endIntro],
  );
  useEffect(() => {
    // The shared layout mounts once per page load, not on chapter changes.
    if (new URLSearchParams(location.search).get("entrance") === "1" ||
        !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntro("entrance");
    } else endIntro();
  }, [endIntro]);
  const enterChapter = useCallback(
    (fromTab = false) => {
      endIntro();
      setPanel(null);
      setMenu(false);
      setExpanded(false);
      setSword(null);
      stop();
      // Next may retain scroll if the destination is already partly visible.
      if (fromTab || !location.hash) {
        window.scrollTo({ left: 0, top: 0, behavior: "instant" });
        setScrolled(false);
      }
      const cue = chapterCues[route as keyof typeof chapterCues];
      if (cue) {
        play(cue);
        setPassage((n) => n + 1);
      }
    },
    [route, play, endIntro, stop],
  );
  useLayoutEffect(() => {
    if (previous.current === route) return;
    previous.current = route;
    enterChapter();
  }, [route, enterChapter]);
  useEffect(() => {
    const reveal = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (target instanceof HTMLDetailsElement) {
        target.open = true;
        target.scrollIntoView({ block: "start" });
      }
    };
    const frame = requestAnimationFrame(reveal);
    window.addEventListener("hashchange", reveal);
    const check = () => setScrolled(window.scrollY > 35);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("hashchange", reveal);
      cancelAnimationFrame(frame);
    };
  }, [route]);
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        nav.current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [menu]);
  useEffect(() => {
    if (!lost) return;
    const t = setTimeout(() => setLost(false), 3200);
    return () => clearTimeout(t);
  }, [lost]);
  const close = () => {
    stop();
    setPanel(null);
  };
  const leave = () => {
    endIntro();
    setMenu(false);
    stop();
  };
  const tab = (path: string) => {
    if (path === route) enterChapter(true);
    else leave();
  };
  const sceneVisible = !intro && !expanded && !panel && !menu;
  return (
    <Context.Provider value={{ audio, screen, sceneVisible, show, reactToSword: setSword }}>
      <MotionConfig reducedMotion="user">
        <div
          data-avatar={hasAvatar ? "ready" : "art"}
          data-chapter={route.slice(1) || "deck"}
          data-conversation={panel === "bio" || panel === "ask" || undefined}
          className={
            "site " +
            (home ? "landing " : "chapter ") +
            (intro ? "arrival " : "")
          }
        >
          <div
            className="world"
            aria-hidden="true"
            data-scene={route.slice(1)}
          />
          {intro === "initial" && (
            <div className="entrancePreview" aria-hidden="true">
              <div className="gateArt" />
              <div className="rackPreview" />
            </div>
          )}
          {sceneVisible && <VisualCanvas route={route} />}
          {loaded && <Avatar
            route={route}
            chapter={passage}
            sword={sword}
            ready={hasAvatar}
            setReady={setHasAvatar}
            expanded={expanded}
            setExpanded={setExpanded}
            focused={panel === "bio" || panel === "ask"}
            blocked={!!intro || panel === "poster" || menu}
          />}
          <div className="portfolioContent" inert={expanded}>
          <header className={"mast " + (scrolled || menu ? "ink" : "")}>
            <Link
              className="logo"
              href="/"
              aria-label="Santoryu, home"
              onNavigate={() => {
                if (home) {
                  if (trail === 2) {
                    setLost(true);
                    setTrail(0);
                  } else setTrail(trail + 1);
                }
                tab("/");
              }}
            >
              <span className="crest" />
              <span>Santoryu</span>
            </Link>
            <nav
              id="chapters"
              aria-label="Portfolio"
              className={menu ? "open" : ""}
            >
              <Link
                href="/"
                aria-current={home ? "page" : undefined}
                title="Home"
                onNavigate={() => tab("/")}
              >
                Deck
              </Link>
              {chapters.map(([slug, name, label]) => (
                <Link
                  onNavigate={() => tab("/" + slug)}
                  href={"/" + slug}
                  key={slug}
                  title={label}
                  aria-label={name + ", " + label}
                  className={slug === "contact" ? "compact-only" : undefined}
                  aria-current={"/" + slug === route ? "page" : undefined}
                >
                  {name}
                </Link>
              ))}
              <button onClick={() => show("poster")} className="compact-only">
                <ScrollText size={17} /> Resume
              </button>
            </nav>
            <div className="headTools">
              <FullscreenButton screen={screen} className="audioBtn screenBtn" />
              <button
                onClick={audio.toggle}
                title={audio.enabled ? "Mute sound" : "Enable sound"}
                aria-label={audio.enabled ? "Mute sound" : "Enable sound"}
                aria-pressed={audio.enabled}
                className="audioBtn"
              >
                {audio.enabled ? (
                  <span className="equalizer" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                ) : (
                  <VolumeX size={19} />
                )}
              </button>
              <Link
                className="contactLink"
                href="/contact"
                title="Contact"
                aria-label="Signal, Contact"
                aria-current={route === "/contact" ? "page" : undefined}
                onNavigate={() => tab("/contact")}
              >
                Signal <MoveUpRight size={17} />
              </Link>
              <button
                className="compact-only menuBtn"
                ref={nav}
                aria-controls="chapters"
                aria-label={menu ? "Close menu" : "Open menu"}
                aria-expanded={menu}
                onClick={() => setMenu((s) => !s)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </header>
          {passage > 0 && <Passage key={passage} route={route} />}
          <main key={route} className={home ? "homeMain" : "inside"}>
            {children}
          </main>
          {home ? (
            <footer className="homeFooter">
              <Socials />
              <a
                href="#chapters-index"
                aria-label="Scroll to explore"
                onClick={leave}
                className="scrollDown"
              >
                <ChevronsDown size={20} />
                Scroll to explore
              </a>
              <button className="askBtn" onClick={() => show("ask")}>
                <MessagesSquare size={19} /> Ask Govind
              </button>
            </footer>
          ) : (
            <footer className="endbar">
              <Socials />
              <button onClick={() => show("poster")}>
                Resume <ScrollText size={16} />
              </button>
              <button onClick={() => show("ask")}>
                Ask Govind <MessagesSquare size={17} />
              </button>
            </footer>
          )}
          {home && (
            <section id="chapters-index" className="chapterIndex">
              <div>
                <p className="eyebrow">Portfolio index</p>
                <h2>Chapters</h2>
                <button
                  className="textLink"
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: "instant" });
                    stop();
                    setIntro("entrance");
                  }}
                >
                  <RotateCcw size={17} /> Replay intro
                </button>
                <a className="mt-4 inline-flex items-center gap-1 text-sm text-white/70 hover:text-white"
                  href="/credits.txt" target="_blank" rel="noreferrer">
                  Credits <MoveUpRight size={14} />
                </a>
              </div>
              <div className="indexLinks">
                {chapters.map(([slug, title, label], i) => (
                  <Link href={"/" + slug} key={slug}>
                    <small>0{i + 1}</small>
                    <span>
                      {title}
                      <em>{label}</em>
                    </span>
                    <ArrowRight />
                  </Link>
                ))}
              </div>
            </section>
          )}
          {intro && intro !== "initial" && <Opening finish={endIntro} onStart={startFilm} />}
          {lost && (
            <div role="status" className="lost">
              Back here again? I took a wrong turn.
            </div>
          )}
          {panel && <Panels key={panel} panel={panel} close={close} />}
          </div>
        </div>
      </MotionConfig>
    </Context.Provider>
  );
}
function Socials() {
  return (
    <div className="social">
      <a
        href={github}
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub"
        title="GitHub"
      >
        <Github />
      </a>
      <a
        href={linkedin}
        target="_blank"
        rel="noreferrer"
        aria-label="LinkedIn"
        title="LinkedIn"
      >
        <Linkedin />
      </a>
      <a href={"mailto:" + email} aria-label="Email Govind" title={email}>
        <Mail />
      </a>
    </div>
  );
}
