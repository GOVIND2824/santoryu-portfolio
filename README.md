# Santoryu | Govind Aggarwal

My interactive portfolio, built with Next.js, TypeScript and Three.js. I work across software development, applied AI, and data analytics. I graduated from CHRIST University, Bengaluru, with a B.Sc. in Computer Science and Mathematics.

**[Live portfolio](https://govind-aggarwal.vercel.app)** · [Resume](public/Govind-Aggarwal.pdf) · [LinkedIn](https://www.linkedin.com/in/govind-aggarwal-25a237288/) · [GitHub](https://github.com/GOVIND2824)

## Selected work

- **[CUESG](https://github.com/GOVIND2824/cuesg)**: emissions data validation, bill checks using OCR, and anomaly detection with the Green Computing Foundation team.
- **[Community Q&A](https://govindstack-overflow-clone.netlify.app/)**: a Stack Overflow clone built with React, Express and MongoDB during my NullClass internship. [Source](https://github.com/GOVIND2824/Stackoverflow)
- **[QualiFlow AI](https://github.com/GOVIND2824/QualiFlow-AI)**: a workflow for sorting pharmaceutical complaints by risk and suggesting possible causes for human review.
- **[Resume matcher](https://github.com/GOVIND2824/ai-resume-screener)**: compares resumes with a job description and highlights missing skills.

## Inside the portfolio

- A persistent 3D scene changes pose and framing as visitors move between chapters. The sword collection has its own inspection controls and three narrated reveals.
- Ask Govind maps questions to a fixed set of answers with Fuse.js. Text matching happens in the browser. Optional voice input uses the browser's speech recognition service.
- The site loads recorded lines on demand. The avatar samples a time-aligned mouth track from the audio playback clock, so a dropped frame cannot accumulate dialogue drift. Navigation interrupts dialogue, and music fades down for speech and effects.
- The opening can be skipped. Reduced motion, keyboard controls and illustration fallbacks keep the main content accessible without the 3D scene.

## Run locally

Use Node.js 24 and npm. No API key, Blender installation or live voice service is required.

```sh
npm ci
npm run dev
```

Visit [localhost:3000](http://localhost:3000). Run `npm test` for the question matcher, audio inventory and rendering checks. Use `npm run build` followed by `npm start` for a production build.

The web-ready models are included. The optional `npm run models` command rebuilds the swords and stand. The separate avatar export script requires the private Blender intermediate `creative/avatar/tailored.glb` and is not part of the website build.

When replacing a recording, run `node scripts/sync.mjs` with FFmpeg and [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) on your path. The tool generates mouth cues from the final MP3s. Tests check the audio fingerprints to flag stale timing data.

## Credits

This is a personal fan project, not an official One Piece production. See [media credits and attribution](public/credits.txt) for model sources, modifications, effects and music. The narration is synthetic. The resume, portrait, clips and third-party assets are not offered as a reusable asset pack.
