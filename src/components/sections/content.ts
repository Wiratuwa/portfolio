// All text is carried over from legacy/index.html and legacy/js/data.js.

export const profile = {
  name: "Aloysius Wiratetua",
  firstName: "Aloysius",
  lastName: "Wiratetua",
  role: "Student Developer",
  year: 2026,
  stackLine: "Python · FastAPI · ML · IoT",
  // The legacy role line, split in three for the hero.
  intro: [
    "Student developer building backend APIs,",
    "machine learning pipelines,",
    "and connected IoT systems.",
  ],
  email: "wiratetualoysius@gmail.com",
}

// The message a visitor starts from when they click the email link.
const subject = "Let's talk: I saw your portfolio"
const body = [
  `Hi ${profile.firstName},`,
  "",
  "I came across your portfolio and would like to talk about:",
  "[internship / research collaboration / project]",
  "",
  "A bit about me and what I have in mind:",
  "",
  "",
  "Best regards,",
  "[your name]",
].join("\r\n")

const query = (params: Record<string, string>) =>
  Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&")

export const mailtoHref = `mailto:${profile.email}?${query({ subject, body })}`
export const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${profile.email}&${query({ su: subject, body })}`

export const sections = [
  { id: "projects", label: "Projects" },
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
]

export const tiles = [
  { src: "/tile-1.png", label: "About me" },
  { src: "/tile-2.png", label: "Coding" },
  { src: "/tile-3.png", label: "Data + ML" },
  { src: "/tile-4.png", label: "IoT" },
  { src: "/tile-5.png", label: "Web" },
  { src: "/tile-6.png", label: "Teamwork" },
]

export interface Project {
  id: number
  title: string
  year: number
  cover: string
  summary: string
  stack: string[]
  link: string
}

// TODO: every `link` below is a placeholder; point each at the real project.
export const projects: Project[] = [
  {
    id: 1,
    title: "Toko Kita",
    year: 2026,
    cover: "/cover-1.png",
    summary:
      "Point-of-sale and neighborhood inventory platform built for small retail storefronts with real-time stock tracking and daily sales summaries.",
    stack: ["Python", "FastAPI", "PostgreSQL"],
    link: "#contact",
  },
  {
    id: 2,
    title: "Angle detection",
    year: 2026,
    cover: "/cover-2.png",
    summary:
      "Facial orientation and pose classification pipeline using MediaPipe landmarks, PCA dimensionality reduction, and K-means clustering across profile and frontal views.",
    stack: ["Python", "MediaPipe", "PCA", "K-means"],
    link: "#contact",
  },
  {
    id: 3,
    title: "Karhutla model",
    year: 2026,
    cover: "/cover-3.png",
    summary:
      "Forest and peatland fire risk prediction workflow combining remote-sensing satellite features with tabular environmental indicators.",
    stack: ["Python", "Satellite data", "Scikit-learn"],
    link: "#contact",
  },
  {
    id: 4,
    title: "Mist sprinkler",
    year: 2026,
    cover: "/cover-4.png",
    summary:
      "Connected ESP32 microclimate misting controller communicating over MQTT for automated outdoor cooling and humidity regulation.",
    stack: ["ESP32", "MQTT", "C++", "Python"],
    link: "#contact",
  },
]

export const skills = [
  { group: "Languages", items: "Python, JavaScript, SQL, HTML, CSS, C++ (embedded)" },
  { group: "Backend", items: "FastAPI, REST APIs, PostgreSQL, schema design, authentication" },
  { group: "Data & ML", items: "MediaPipe, PCA, K-means clustering, Scikit-learn, satellite imagery pipelines" },
  { group: "IoT", items: "ESP32, MQTT telemetry, environmental sensors, relay & actuator control" },
  { group: "Frontend", items: "Semantic HTML, responsive CSS, vanilla ES modules, Web Animations API" },
  { group: "Tools", items: "Git, Linux, Docker basics, VS Code, technical presenting" },
]

export const education = [
  {
    id: "smk",
    object: "school",
    when: "2021 – 2024",
    title: "SMK Dharma Paramitha",
    short: "SMK Dharma Paramitha",
    detail: "Multimedia",
    line: "Three-year vocational program in multimedia.",
  },
  {
    id: "internship",
    object: "drafting",
    when: "May 2023",
    title: "PT Nataruang Karsacipta Utama",
    short: "PT Nataruang",
    detail: "Trainee drafter and graphic designer",
    line: "One-month internship in drafting and graphic design.",
  },
  {
    id: "campus",
    object: "campus",
    when: "Aug 2024 – present",
    title: "Universitas Bunda Mulia",
    short: "Universitas Bunda Mulia",
    detail: "Informatics",
    line: "Informatics student, currently in semester 5.",
  },
]

// TODO: month of the Bosshire competition, and results for Bosshire and GBECC.
export const competitions = [
  {
    id: "sft",
    object: "books",
    when: "May 2026",
    dateTime: "2026-05",
    title: "Samsung Solve for Tomorrow",
    short: "Solve for Tomorrow",
    role: "Backend",
    line: "Built an adaptive learning and testing project for students.",
    status: "Semifinalist",
  },
  {
    id: "sic",
    object: "sprinkler",
    when: "Aug 2026",
    dateTime: "2026-08",
    title: "Samsung Innovation Campus",
    short: "Innovation Campus",
    role: "Backend",
    line: "Built a mist sprinkler system for outdoor cooling.",
  },
  {
    id: "gbecc",
    object: "globe",
    when: "Aug 2026",
    dateTime: "2026-08",
    title: "GBECC, by 180 Degrees",
    short: "GBECC",
    role: "Researcher",
    line: "Pitch deck for LUX: “Reimagining Value by Aligning Profit and Planet within the Modern Market”.",
  },
  {
    id: "martech",
    object: "speaker",
    when: "Dec 2026",
    dateTime: "2026-12",
    title: "Martech Hackathon, 1ENGAGE x Meta",
    short: "Martech Hackathon",
    role: "Backend and frontend",
    line: "Developing an always-on, voice-powered AI chatbot prototype.",
    status: "In progress",
  },
  {
    id: "bosshire",
    object: "truck",
    when: "2026",
    dateTime: "2026",
    title: "Bosshire x PPIT Xiamen business case competition",
    short: "Bosshire x PPIT Xiamen",
    role: "Researcher, Team Kocak",
    line: "Worked on a logistics case.",
  },
]

/** The first three get a large row each; the other five sit on the five fingertips, thumb first. */
export const aiTools = [
  { id: "claude", name: "Claude", use: "Planning and thinking" },
  { id: "gemini", name: "Gemini", use: "Images" },
  { id: "gpt", name: "GPT", use: "Imagination" },
  { id: "deepseek", name: "DeepSeek", use: "Debugging and logic" },
  { id: "grok", name: "Grok", use: "Trends and quick takes" },
  { id: "qwen", name: "Qwen", use: "Coding help" },
  { id: "kimi", name: "Kimi", use: "Reading long documents" },
  { id: "mistral", name: "Mistral", use: "Quick drafts" },
] as const

export type AiId = (typeof aiTools)[number]["id"]

// TODO: GitHub and LinkedIn still point at the home pages, not your profiles.
export const contactLinks = [
  { label: "GitHub", href: "https://github.com/" },
  { label: "LinkedIn", href: "https://www.linkedin.com/" },
]
