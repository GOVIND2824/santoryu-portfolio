"use client";
import { usePortfolio } from "@/components/Shell";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ScrollText } from "lucide-react";
import "@fontsource/bangers/latin-400.css";

export default function Home() {
  const { show } = usePortfolio();
  return (
    <>
      <div className="heroCopy">
        <motion.h1
          aria-label="Govind Aggarwal"
          initial={{ clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)" }}
          animate={{ clipPath: "polygon(0 0, 145% 0, 100% 100%, 0 100%)" }}
          transition={{ duration: 0.76, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="nameLine">
            <span className="carved eyeScar">Govind</span>
            <span className="seal" lang="ja" aria-hidden="true">
              三刀流
            </span>
          </span>
          <span className="nameLine surname">
            <span className="carved bladeScar">Aggarwal</span>
          </span>
        </motion.h1>
        <p>
          I build full-stack web apps, develop AI models and turn data into
          interactive dashboards.
        </p>
        <div className="actions">
          <Link href="/projects" className="brush">
            Explore projects <ArrowRight size={21} />
          </Link>
          <button onClick={() => show("poster")} className="resumeLink">
            <ScrollText size={20} />
            Resume
          </button>
        </div>
      </div>
      <button
        className="heroFocus"
        aria-label="Meet Govind"
        title="Meet Govind"
        onClick={() => show("bio")}
      />
    </>
  );
}
