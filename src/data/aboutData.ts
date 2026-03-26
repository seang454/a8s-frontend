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
    shape: "portrait",
  },
  {
    name: "Eric",
    role: "Frontend Engineer",
    lane: "Frontend",
    summary:
      "Shapes the product experience so every workflow feels faster, clearer, and easier to trust.",
    accent: "#f97316",
    imageSrc: "/members/eric.JPG",
    shape: "portrait",
  },
  {
    name: "Hong",
    role: "Backend Engineer",
    lane: "Backend",
    summary:
      "Builds the service layer that keeps A8S stable, fast, and ready for real delivery traffic.",
    accent: "#fb7185",
    imageSrc: "/members/hong.jpg",
    shape: "portrait",
  },
  {
    name: "Piseth",
    role: "Full-Stack Engineer",
    lane: "Full-Stack",
    summary:
      "Connects product and platform work into one smooth path from interface to production system.",
    accent: "#f59e0b",
    imageSrc: "/members/piseth.jpg",
    shape: "portrait",
  },
  {
    name: "Ratana",
    role: "QA Engineer",
    lane: "QA",
    summary:
      "Protects release quality with careful validation, testing confidence, and cleaner launch checks.",
    accent: "#22c55e",
    imageSrc: "/members/ratana.JPG",
    shape: "portrait",
  },
  {
    name: "Marineth",
    role: "UI/UX Designer",
    lane: "UI/UX",
    summary:
      "Crafts the visual language and product flow so the platform feels modern and easy to use.",
    accent: "#ff7a3d",
    imageSrc: "/members/marineth.JPG",
    shape: "portrait",
  },
  {
    name: "Peng Seang",
    role: "Platform Engineer",
    lane: "Platform",
    summary:
      "Improves the internal foundation that powers builds, deployment orchestration, and team scale.",
    accent: "#fb923c",
    imageSrc: "/members/peng_seang.JPG",
    shape: "portrait",
  },
  {
    name: "Taing An",
    role: "Product Designer",
    lane: "Product",
    summary:
      "Turns product goals into clearer interactions, stronger structure, and more confident user journeys.",
    accent: "#fb7185",
    imageSrc: "/members/taingAn.jpg",
    shape: "portrait",
  },
  {
    name: "Vith",
    role: "Cloud Engineer",
    lane: "Cloud",
    summary:
      "Works on infrastructure and environment readiness so delivery remains reliable at every stage.",
    accent: "#38bdf8",
    imageSrc: "/members/vith.JPG",
    shape: "portrait",
  },
  {
    name: "Vuthy",
    role: "Software Engineer",
    lane: "Software",
    summary:
      "Supports core platform features and helps turn delivery ideas into working product experiences.",
    accent: "#a78bfa",
    imageSrc: "/members/vuthy.JPG",
    shape: "portrait",
  },
];

export const mentorMembers: AboutPerson[] = [
  {
    name: "Academic Mentor",
    role: "Mentor",
    accent: "#f97316",
    shape: "circle",
  },
  {
    name: "Industry Mentor",
    role: "Mentor",
    accent: "#fb923c",
    shape: "circle",
  },
];

export const teamMembers: AboutPerson[] = [
  {
    name: "Team Member 01",
    role: "Engineering",
    accent: "#f97316",
    shape: "circle",
  },
  {
    name: "Team Member 02",
    role: "Engineering",
    accent: "#fb923c",
    shape: "circle",
  },
  {
    name: "Team Member 03",
    role: "Design",
    accent: "#fb7185",
    shape: "circle",
  },
  {
    name: "Team Member 04",
    role: "Platform",
    accent: "#38bdf8",
    shape: "circle",
  },
  {
    name: "Team Member 05",
    role: "Delivery",
    accent: "#2dd4bf",
    shape: "circle",
  },
  {
    name: "Team Member 06",
    role: "Research",
    accent: "#f59e0b",
    shape: "circle",
  },
  {
    name: "Team Member 07",
    role: "Product",
    accent: "#a78bfa",
    shape: "circle",
  },
  {
    name: "Team Member 08",
    role: "QA",
    accent: "#f97316",
    shape: "circle",
  },
];

export const impactStats: AboutImpactStat[] = [
  { value: "10", label: "Core builders" },
  { value: "200K", label: "Events processed" },
  { value: "50K", label: "Build steps" },
  { value: "10min", label: "Fast setup" },
];

export const storyCards: AboutStoryCard[] = [
  {
    title: "Our History",
    description:
      "A8S started as a student-built platform for simplifying deployment work.",
    detail:
      "We turned repetitive release setup into one cleaner path from code to production.",
    iconKey: "history",
    accent: "#f97316",
  },
  {
    title: "Our Vision",
    description:
      "We want DevOps to feel accessible, modern, and easier to adopt for every team.",
    detail:
      "The goal is a delivery platform that feels simple on day one and reliable at scale.",
    iconKey: "vision",
    accent: "#fb923c",
    reverse: true,
  },
  {
    title: "Our Mission",
    description:
      "We build automation that helps teams ship faster with visibility and rollback confidence.",
    detail:
      "Every A8S flow is designed to reduce manual work and make releases feel safer.",
    iconKey: "mission",
    accent: "#ff6b2c",
  },
];
