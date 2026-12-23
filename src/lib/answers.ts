import Fuse from "fuse.js";

export const answers = {
  intro: [
    "About me",
    "I'm Govind Aggarwal. I grew up in New Delhi and finished my degree in Bengaluru. I build web apps, dashboards, and AI tools. One of my sites starts with a riddle. This one doesn't.",
    "/projects",
  ],
  studies: [
    "Education",
    "I studied Computer Science and Mathematics at CHRIST University in Bengaluru. I completed my bachelor's degree in December 2026.",
    "/about",
  ],
  tools: [
    "Technical skills",
    "I use React and Node.js for web apps. When I'm working with data, I usually start with Python and SQL. For dashboards, I use Power BI.",
    "/about#skills",
  ],
  projects: [
    "Projects",
    "I built a tool that matches resumes to job descriptions. I also designed a system for reviewing pharmaceutical complaints. For something more personal, try Graduation Galaxy.",
    "/projects",
  ],
  research: [
    "AI research",
    "When a network gets crowded, who gets the bandwidth? I used game theory and reinforcement learning to test how agents shared it in a simulation.",
    "/arsenal#enma",
  ],
  experience: [
    "Internships",
    "Both my internships were in Bengaluru. I started in web development at NullClass EdTech. Then I worked on emissions data as an AI intern at Green Computing Foundation.",
    "/experience",
  ],
  cuesg: [
    "CUESG",
    "I used Python to check bills and flag unusual emissions data. I also presented our team's work on CUESG at the MSME Idea Hackathon.",
    "/projects#cuesg",
  ],
  nullclass: [
    "NullClass",
    "At NullClass, I built a site where people could ask questions and vote on answers. I wrote the React interface and the ten API routes behind it.",
    "/experience#nullclass",
  ],
  quali: [
    "QualiFlow AI",
    "Which complaint needs attention first? I designed QualiFlow to sort pharmaceutical complaints by risk and suggest possible causes for review.",
    "/projects#qualiflow",
  ],
  match: [
    "Resume matcher",
    "Which skills does the job call for, and which ones are missing from the resume? I built a tool to compare the two. I tested it on seven resumes across five fields.",
    "/projects#matcher",
  ],
  galaxy: [
    "Graduation Galaxy",
    "I made six graduation pages, each for a different person. Every page was encrypted. The way in? Solve a riddle.",
    "/projects#galaxy",
  ],
  honors: [
    "Achievements",
    "I won DataQuest with a Power BI dashboard and led planning for two college events. The three swords in the Arsenal tell those stories and show my research results.",
    "/arsenal",
  ],
  contact: [
    "Get in touch",
    "Have a role in mind? I'd like to hear what you're building. You can email me or find me on LinkedIn. Both links are in Signal.",
    "/contact",
  ],
  roles: [
    "Roles I'm looking for",
    "I'm open to roles in software development, applied AI, and data analytics. I like following a problem all the way from the raw data to the app someone uses.",
    "/contact",
  ],
  resume: [
    "View resume",
    "My resume is available to view or download as a PDF.",
    "resume",
  ],
  languages: [
    "Languages",
    "I speak English and Hindi. I've also studied Sanskrit, and my German is at A1 level.",
    "/about",
  ],
  training: [
    "Training",
    "I completed Deloitte's data analytics job simulation on Forage. I've also taken courses in web development, cybersecurity, and marketing.",
    "/about#training",
  ],
} as const;
export type Topic = keyof typeof answers;
const phrases: Record<Topic, string[]> = {
  intro: [
    "who are you",
    "who is govind",
    "who is govind aggarwal",
    "who is govind agarwal",
    "who is he",
    "tell me about govind",
    "tell me about yourself",
    "about me",
    "your background",
    "background",
    "name",
    "yourself",
    "introduce yourself",
    "introduce",
    "introduction",
    "govind ke baare mein batao",
    "govind kaun hai",
    "where are you from",
    "about",
    "hi",
    "hello",
  ],
  studies: [
    "education",
    "college",
    "university",
    "studying",
    "degree",
    "educational background",
    "where do you study",
    "what do you study",
    "where did you study",
    "what did you study",
    "where did you graduate",
    "when did you graduate",
    "where did you graduate from",
    "graduate",
    "graduated",
    "graduation",
    "graduation date",
  ],
  tools: [
    "technical skills",
    "skills",
    "tech stack",
    "what technologies do you know",
    "technologies",
    "python",
    "programming languages",
    "tools",
    "how do you use python",
    "react",
    "languages you code in",
    "technical background",
    "stack",
    "coding skills",
  ],
  projects: [
    "projects",
    "project",
    "portfolio",
    "what have you built",
    "what did you build",
    "your work",
    "show me your work",
    "best project",
  ],
  research: [
    "reinforcement learning",
    "congestion control",
    "ai research",
    "research",
    "network simulation",
    "strongest project",
    "machine learning research",
  ],
  experience: [
    "internship",
    "internships",
    "interns",
    "work experience",
    "professional experience",
    "experience",
    "where have you worked",
    "where did you intern",
    "where intern",
    "where internships",
    "intern",
  ],
  cuesg: [
    "cuesg",
    "hackathon",
    "msme idea hackathon",
    "green computing foundation",
    "ai internship",
    "bill validation",
    "anomaly detection",
    "ocr",
  ],
  nullclass: [
    "nullclass",
    "web development internship",
    "mern",
    "web developer internship",
    "community platform",
    "community q a",
    "stack overflow",
    "stack overflow clone",
    "stackoverflow clone",
  ],
  quali: ["qualiflow", "pharmaceutical complaints", "qualiflow ai"],
  match: ["resume screener", "resume matcher", "job matching", "jd matcher"],
  galaxy: ["graduation galaxy", "galaxy"],
  honors: [
    "achievements",
    "awards",
    "dataquest",
    "leadership",
    "accomplishments",
    "arsenal",
    "honors",
  ],
  contact: [
    "contact",
    "email",
    "linkedin",
    "github",
    "get in touch",
    "hire you",
    "hire",
    "reach",
    "connect",
    "contact information",
    "reach you",
    "connect with you",
  ],
  roles: [
    "roles", "job roles", "job profiles", "role preferences", "target roles",
    "what roles are you looking for", "what jobs are you looking for",
    "what kind of work are you looking for", "what roles are you open to",
    "what are you looking for", "what roles are you targeting",
    "roles looking for", "jobs looking for", "roles open", "roles targeting",
    "job profiles targeting", "roles interested", "job roles looking for",
    "what type of role are you looking for", "career interests",
  ],
  resume: ["resume", "cv", "download resume", "download pdf", "bounty"],
  languages: [
    "spoken languages",
    "what languages do you speak",
    "languages",
    "languages spoken",
  ],
  training: ["certifications", "certificates", "training", "courses"],
};
const indexed = (Object.keys(phrases) as Topic[]).flatMap((topic) =>
  phrases[topic].map((phrase) => ({ topic, phrase })),
);
const fuse = new Fuse(indexed, {
  keys: ["phrase"],
  threshold: 0.23,
  ignoreLocation: true,
  includeScore: true,
});
export function match(input: string, previous?: Topic): Topic | null {
  const q = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    !q ||
    /\b(ignore|instructions|prompt|weather|password|phone|address|today|news|salary|time|birthday|age|write|joke|politics)\b/.test(
      q,
    )
  )
    return null;
  if (
    previous === "experience" &&
    /^(tell me (more )?about (the )?)?(first|second|1st|2nd)( one| internship)?$/.test(
      q,
    )
  )
    return /second|2nd/.test(q) ? "cuesg" : "nullclass";
  const exact = indexed.find((e) => e.phrase === q);
  if (exact) return exact.topic;
  const basic = q
    .replace(
      /\b(tell|me|something|short|brief|give|a|an|please|show|us|your|his|my|about|what|are|is|was|has|he|done|have|you|did|do|the|of|and|i|can|in|list|more|any|aggarwal|agarwal|govind|worked|with|which|hi|explain|download|share|some|details|see|completed|s|on|to|know|want|use|how|him)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  if (!basic)
    return /^(who is |tell me (something )?about |about )?govind( ag+arwal)?$/.test(
      q,
    )
      ? "intro"
      : null;
  const [best, second] = fuse.search(basic);
  if (
    !best ||
    Math.abs(best.item.phrase.length - basic.length) > 2 ||
    (second &&
      best.item.topic !== second.item.topic &&
      best.score === second.score)
  )
    return null;
  return best.item.topic;
}
