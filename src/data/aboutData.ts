import type {
  AboutImpactStat,
  AboutPerson,
  AboutStoryCard,
} from "@/types/about";

export const spotlightMembers: AboutPerson[] = [
  {
    name: "Porkeat",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Keeps release automation, platform reliability, and production flow moving smoothly across A8S.",
    accent: "#ff8a3d",
    imageSrc: "/members/porkeat.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Eric",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Shapes the product experience so every workflow feels faster, clearer, and easier to trust.",
    accent: "#f97316",
    imageSrc: "/members/eric.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Hong",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Builds the service layer that keeps A8S stable, fast, and ready for real delivery traffic.",
    accent: "#fb7185",
    imageSrc: "/members/hong.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Piseth",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Connects product and platform work into one smooth path from interface to production system.",
    accent: "#f59e0b",
    imageSrc: "/members/piseth.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Ratana",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Protects release quality with careful validation, testing confidence, and cleaner launch checks.",
    accent: "#22c55e",
    imageSrc: "/members/ratana.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Marineth",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Crafts the visual language and product flow so the platform feels modern and easy to use.",
    accent: "#ff7a3d",
    imageSrc: "/members/marineth.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Peng Seang",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Improves the internal foundation that powers builds, deployment orchestration, and team scale.",
    accent: "#fb923c",
    imageSrc: "/members/peng_seang.JPG",
    imagePosition: "center 75%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Taing An",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Turns product goals into clearer interactions, stronger structure, and more confident user journeys.",
    accent: "#fb7185",
    imageSrc: "/members/taingAn.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Vith",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Works on infrastructure and environment readiness so delivery remains reliable at every stage.",
    accent: "#38bdf8",
    imageSrc: "/members/vith.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    name: "Vuthy",
    role: "DevOps Engineer",
    lane: "DevOps",
    summary:
      "Supports core platform features and helps turn delivery ideas into working product experiences.",
    accent: "#a78bfa",
    imageSrc: "/members/vuthy.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
];

export const mentorMembers: AboutPerson[] = [
  {
    name: "Sokcheat Srorng",
    role: "Mentor",
    lane: "Frontend",
    summary:
      "Helps the team shape stronger decisions, clearer structure, and more confident product direction across A8S.",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#f97316",
    imageSrc: "/mentors/teacher_cheatV2.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Kay Keo",
    role: "Mentor",
    lane: "DevOps",
    summary:
      "Brings practical technical support that sharpens execution, delivery discipline, and platform thinking for the team.",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#fb7185",
    imageSrc: "/mentors/teacher_keo.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
];

export const teamMembers: AboutPerson[] = [
  {
    name: "Seng Porkeat",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#f97316",
    imageSrc: "/members/porkeat.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Sim PengSeang",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#fb923c",
    imageSrc: "/members/peng_seang.JPG",
    imagePosition: "center 75%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Va Eric",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#fb7185",
    imageSrc: "/members/eric.JPG",
    imagePosition: "center 40%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Leng SengHong",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#38bdf8",
    imageSrc: "/members/hong.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Mao Piseth",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#2dd4bf",
    imageSrc: "/members/piseth.jpg",
    imagePosition: "center 80%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Toch Ratana",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#f59e0b",
    imageSrc: "/members/ratana.JPG",
    imagePosition: "center 30%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Sorn Sophamarinet",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#a78bfa",
    imageSrc: "/members/marineth.JPG",
    imagePosition: "center 75%",
    imageScale: 1.6,
    shape: "circle",
  },
  {
    name: "Korm TaingAn",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#f97316",
    imageSrc: "/members/taingAn.jpg",
    imagePosition: "center 15%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Cheng Devith",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#38bdf8",
    imageSrc: "/members/vith.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
  {
    name: "Tourn Vuthy",
    role: "DevOps Engineer",
    lane: "DevOps",
    socials: [
      { platform: "facebook", label: "Facebook", href: "https://facebook.com" },
      { platform: "git", label: "GitHub", href: "https://github.com" },
      { platform: "linkedin", label: "LinkedIn", href: "https://linkedin.com" },
    ],
    accent: "#ff7a3d",
    imageSrc: "/members/vuthy.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
];

export const impactStats: AboutImpactStat[] = [
  { value: "10", label: "Team Members" },
  { value: "200K", label: "Active Users" },
  { value: "50K", label: "Automated Pipelines" },
  { value: "<10min", label: "Time to Production" },
];

export const storyCards: AboutStoryCard[] = [
  {
    title: "Our History",
    eyebrow: "Origin Story",
    chips: ["Student-built", "From pain to platform"],
    description:
      "We built A8S because we felt that pain deep in our souls and knew there had to be a better way.",
    detail:
      'We poured months into grinding out integrations with ArgoCD and Vault just to create a vibe where everything finally clicks, taking you from "it\'s broken" to "it\'s live" in under 5 minutes.',
    iconKey: "history",
    accent: "#f97316",
  },
  {
    title: "Our Vision",
    eyebrow: "Future Flow",
    chips: ["Invisible boundary", "Single-click launch"],
    description:
      "At A8S, we envision a world where the boundary between development and deployment is invisible.",
    detail:
      "Our goal is to create a future where every developer, regardless of infrastructure expertise, can launch complex, secure, and high-availability applications with a single click.",
    iconKey: "vision",
    accent: "#fb923c",
    reverse: true,
  },
  {
    title: "Our Mission",
    eyebrow: "Core Purpose",
    chips: ["Automation-first", "Built to scale"],
    description:
      "To empower developers by removing the friction between code and production.",
    detail:
      "We strive to provide a unified, automated ecosystem where complex infrastructure, from Kubernetes orchestration to secure secret management, is handled seamlessly, allowing teams to focus entirely on building and scaling great software.",
    iconKey: "mission",
    accent: "#ff6b2c",
  },
];
