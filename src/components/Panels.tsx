"use client";
import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Download,
  Mic,
  Square,
  X,
  Send,
  Volume2,
} from "lucide-react";
import { usePortfolio } from "@/components/Shell";
import { pdf } from "@/lib/content";
import { BountyScene } from "@/components/Cinematics";
import "@fontsource/rye/latin-400.css";
import { match, answers, type Topic } from "@/lib/answers";

type Recognizer = {
  lang: string;
  start: () => void;
  abort: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognizer;
  webkitSpeechRecognition?: new () => Recognizer;
};
const recognition = () =>
  (window as RecognitionWindow).SpeechRecognition ??
  (window as RecognitionWindow).webkitSpeechRecognition;

export default function Panels({
  panel,
  close,
}: {
  panel: "poster" | "ask" | "bio";
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { audio, show } = usePortfolio();
  const { speak, stop } = audio;
  const [topic, setTopic] = useState<Topic | null>(
    panel === "bio" ? "intro" : null,
  );
  const [phrase, setPhrase] = useState("");
  const [asked, setAsked] = useState("");
  const [note, setNote] = useState("");
  const [secret, setSecret] = useState(false);
  const [listening, setListening] = useState(false);
  const [mic, setMic] = useState(false);
  const recorder = useRef<Recognizer | null>(null);
  const introduced = useRef(false);
  const poster = panel === "poster";
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    setMic(!!recognition());
    if (panel === "bio" && !introduced.current) {
      introduced.current = true;
      speak("intro");
    }
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
      el.close();
      recorder.current?.abort();
    };
  }, [panel, speak]);
  const ask = (input: string) => {
    if (!input.trim()) return;
    recorder.current?.abort();
    stop();
    const t = match(input, topic ?? undefined);
    setPhrase("");
    setAsked(input);
    setTopic(t);
    setNote("");
    if (t === "resume") {
      show("poster");
      return;
    }
    if (t) speak(t);
  };
  const listen = () => {
    const Recognition = recognition();
    if (!Recognition) return;
    if (listening) {
      recorder.current?.abort();
      return;
    }
    stop();
    setNote("");
    const r = new Recognition();
    recorder.current = r;
    r.lang = "en-IN";
    r.onresult = (e) => {
      r.onerror = () => {};
      ask(e.results[0][0].transcript);
    };
    r.onend = () => setListening(false);
    r.onerror = () =>
      setNote("Voice input stopped. You can still type your question.");
    try {
      r.start();
      setListening(true);
    } catch {
      r.onerror();
    }
  };
  return (
    <dialog
      aria-label={poster ? "Govind’s resume" : "Ask Govind"}
      className={poster ? "posterDialog" : "askDialog"}
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      {poster ? (
        <BountyScene close={close}>
          <h2>WANTED</h2>
          <div
            className="print"
            role="img"
            aria-label="Ink portrait of Govind Aggarwal with the Thousand Sunny and Straw Hat flag"
          />
          <div className="notice">Dead or Alive</div>
          <h3>Govind Aggarwal</h3>
          <p>
            Computer Science & Mathematics
            <br />
            CHRIST University, Bengaluru
          </p>
          <p>Software · Applied AI · Data analytics</p>
          <button
            className="bounty"
            title="Bounty meaning"
            aria-expanded={secret}
            onClick={() => setSecret(!secret)}
          >
            ฿ 321,000,000
          </button>
          {secret && <p>Three swords. Two cities. One Me.</p>}
          <div className="flex justify-center gap-5">
            <a href={pdf} target="_blank" rel="noreferrer">
              View resume <ArrowUpRight size={17} />
            </a>
            <a href={pdf} download>
              Download <Download size={16} />
            </a>
          </div>
        </BountyScene>
      ) : (
        <div className="chat">
          <button className="x" aria-label="Close" onClick={close}>
            <X size={23} />
          </button>
          <div className="eyebrow">Govind Aggarwal</div>
          <h2>{topic ? answers[topic][0] : "Ask Govind"}</h2>
          {asked && <p className="question">{asked}</p>}
          <div aria-live="polite">
            {topic ? (
              <>
                <p>{answers[topic][1]}</p>
                <div className="answerTools">
                  <Link href={answers[topic][2]} onClick={close}>
                    Explore <ArrowUpRight size={17} />
                  </Link>
                  {audio.enabled && topic !== "resume" && audio.recordings[topic] && (
                      <button
                        onClick={() =>
                          audio.speaking ? stop() : speak(topic)
                        }
                      >
                        {audio.speaking ? (
                          <Square size={15} />
                        ) : (
                          <Volume2 size={17} />
                        )}
                        {audio.speaking ? "Stop" : "Listen"}
                      </button>
                    )}
                </div>
              </>
            ) : (
              asked && (
                <p>
                  I can answer questions about my work, education and skills.
                  Which topic would you like to explore?
                </p>
              )
            )}
          </div>
          <div className="suggest">
            {(topic === "experience"
              ? ["First internship", "Second internship"]
              : ["Roles", "AI research", "Internships", "Skills", "Resume"]
            ).map((label) => (
              <button key={label} onClick={() => ask(label)}>
                {label}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(phrase);
            }}
          >
            <input
              type="text"
              value={phrase}
              maxLength={240}
              aria-label="Question about Govind"
              placeholder={listening ? "Listening…" : "What have you built?"}
              onChange={(e) => setPhrase(e.target.value)}
            />
            {mic && (
              <button
                type="button"
                onClick={listen}
                title="Voice input"
                aria-label={listening ? "Stop listening" : "Ask by voice"}
              >
                {listening ? <Square /> : <Mic />}
              </button>
            )}
            <button disabled={!phrase.trim()} aria-label="Send question">
              <Send />
            </button>
          </form>
          {note && <small role="status">{note}</small>}
        </div>
      )}
    </dialog>
  );
}
