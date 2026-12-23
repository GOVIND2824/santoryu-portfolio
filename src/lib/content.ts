export const chapters = [
  ["about", "Origins", "About"],
  ["projects", "Shipyard", "Projects"],
  ["experience", "Voyages", "Experience"],
  ["arsenal", "Arsenal", "Achievements"],
  ["contact", "Signal", "Contact"],
] as const;
export const chapterCues = {
  "/": "deck",
  "/about": "paper",
  "/projects": "shipyard",
  "/experience": "voyages",
  "/arsenal": "arsenal",
  "/contact": "signal",
} as const satisfies Record<"/" | `/${(typeof chapters)[number][0]}`, string>;
export const email = "govind007india@gmail.com";
export const github = "https://github.com/GOVIND2824";
export const linkedin =
  "https://www.linkedin.com/in/govind-aggarwal-25a237288/";
export const pdf = "/Govind-Aggarwal.pdf";

export const work = [
  {
    title: "Congestion control",
    type: "AI research",
    stack: "Python · NetworkX · SimPy",
    text: "What happens when several agents compete for the same bandwidth? I used game theory and explainable multi-agent reinforcement learning to compare how they shared a simulated network.",
  },
  {
    title: "CUESG",
    type: "Green Computing Foundation",
    stack: "Python · scikit-learn · Tesseract · Streamlit",
    text: "I worked on validating emissions data across Scopes 1, 2 and 3. I built anomaly detection models, checked bills with OCR, and created interactive dashboards and an ESG chatbot.",
    repo: "cuesg",
  },
  {
    title: "QualiFlow AI",
    type: "Technical assessment",
    stack: "React · FastAPI · LangGraph · Groq",
    text: "I designed a workflow to review pharmaceutical complaints from PDF, text and email files. It extracts the complaint, classifies risk and suggests possible root causes for review.",
    repo: "QualiFlow-AI",
  },
  {
    title: "AI resume screener",
    type: "Technical assessment",
    stack: "Python · Streamlit · Groq · pypdf",
    text: "I built a job description matcher that compares resumes across five fields, highlights missing skills and ranks candidates. I tested it on seven resumes.",
    repo: "ai-resume-screener",
  },
  {
    title: "Community Q&A",
    type: "NullClass EdTech",
    stack: "MongoDB · Express · React · Node.js",
    text: "I built a Stack Overflow clone where people can ask questions, post answers and vote. I connected profiles and discussions through ten REST routes and added JWT authentication.",
    site: "https://govindstack-overflow-clone.netlify.app/",
    repo: "Stackoverflow",
  },
  {
    title: "Graduation Galaxy",
    type: "Interactive web",
    stack: "JavaScript · HTML5 Canvas · AES-256-GCM",
    text: "I created six personalized graduation pages. Each visitor solves a riddle to reach their encrypted page.",
  },
  {
    title: "Wedding invitations",
    type: "Independent work",
    stack: "Responsive web · Animation · Canva",
    text: "I built two responsive wedding invitation websites with animated sequences and event navigation, and designed an invitation card and monogram.",
  },
];
export const internships = [
  {
    company: "Green Computing Foundation",
    role: "AI Intern",
    when: "Feb – Mar 2026",
    project: 1,
    description:
      "I worked with three teammates on CUESG. I helped design the interface for a platform with 12-month emissions forecasts and presented our work at MSME Idea Hackathon 6.0.",
  },
  {
    company: "NullClass EdTech",
    role: "Web Developer Intern",
    when: "Jun – Jul 2024",
    project: 4,
    description:
      "I built a full-stack discussion platform from the React interface to the Express API. I used MongoDB to store questions, answers and user profiles.",
  },
];
export const honors = [
  {
    blade: "Wado Ichimonji",
    kanji: "和道一文字",
    result: "1st",
    title: "DataQuest",
    sub: "Xactitude 2025",
    text: "I entered DataQuest at Kristu Jayanti College with an interactive Power BI dashboard. It took first place.",
    color: "#f4f1da",
  },
  {
    blade: "Sandai Kitetsu",
    kanji: "三代鬼徹",
    result: "100+",
    title: "Event participants",
    sub: "Convergence & TechLeons",
    text: "I led planning for Convergence and TechLeons. Our team of 15 worked with about 35 volunteers. Over 100 people took part.",
    color: "#ff917b",
  },
  {
    blade: "Enma",
    kanji: "閻魔",
    result: "≈23%",
    title: "Less congestion in simulation",
    sub: "Network research",
    text: "In my network simulations, congestion fell by about 23%. Just as important, fairness improved by about 30%.",
    color: "#d2adff",
  },
];
export const skills = [
  ["Programming", "Python, Java, C, JavaScript, SQL, MySQL, MongoDB"],
  [
    "Web & mobile",
    "HTML, CSS, React, Node.js, FastAPI, REST APIs, Android Studio",
  ],
  [
    "AI & machine learning",
    "Reinforcement learning, deep learning, scikit-learn, PyTorch, NLP, LLMs, generative AI, prompt engineering, anomaly detection, OCR",
  ],
  [
    "Data analytics",
    "Pandas, NumPy, Matplotlib, Seaborn, Power BI, Excel, Streamlit",
  ],
  ["Design & testing", "UI/UX design, Canva, usability and software testing"],
  [
    "Tools & fundamentals",
    "Git, Linux, algorithms, data structures, DBMS, operating systems, computer networks, cybersecurity, AES encryption",
  ],
  ["AI-assisted development", "OpenAI Codex, ChatGPT, Gemini, Claude"],
];
export const training = [
  ["Coursera", "Automated Cyber Security Incident Response"],
  ["Deloitte · Forage", "Data Analytics Job Simulation"],
  ["Infosys Springboard", "Web Development"],
  ["NPTEL", "Introduction to Marketing Essentials"],
];
