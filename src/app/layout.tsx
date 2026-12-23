import type { Metadata } from "next";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { takes, type Recordings } from "@/lib/voice";
import "@fontsource-variable/manrope";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/anton/latin-400.css";
import "@fontsource/pirata-one/latin-400.css";
import "./globals.css";
import "./cinema.css";
import "./avatar.css";
import Shell from "@/components/Shell";

export const metadata: Metadata = {
  title: {
    default: "Govind Aggarwal | Portfolio",
    template: "%s | Govind Aggarwal",
  },
  description:
    "Explore Govind Aggarwal's full-stack projects, applied AI research and data dashboards, along with his internships and resume.",
  icons: { icon: "/crest.webp" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  const recordings: Recordings = {};
  for (const take of takes) {
    for (const extension of ["mp3", "wav", "m4a"]) {
      const file = `voice/${take}.${extension}`;
      if (existsSync(join(process.cwd(), "public", file))) {
        recordings[take] = "/" + file;
        break;
      }
    }
  }
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        {/* Only the matching lightweight first frame is requested, not the 3D bundle. */}
        <link
          rel="preload"
          as="image"
          href="/rack-wide.webp"
          media="(aspect-ratio > 11/10) and (prefers-reduced-motion: no-preference)"
        />
        <link
          rel="preload"
          as="image"
          href="/rack-tablet.webp"
          media="(3/5 < aspect-ratio <= 11/10) and (prefers-reduced-motion: no-preference)"
        />
        <link
          rel="preload"
          as="image"
          href="/rack-tall.webp"
          media="(aspect-ratio <= 3/5) and (prefers-reduced-motion: no-preference)"
        />
      </head>
      <body>
        <Shell recordings={recordings}>{children}</Shell>
      </body>
    </html>
  );
}
