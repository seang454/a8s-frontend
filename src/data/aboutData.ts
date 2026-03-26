import type { LucideIcon } from "lucide-react";
import { BookOpenText, Rocket, Target } from "lucide-react";

export type AboutPerson = {
  name: string;
  role: string;
  accent: string;
  imageSrc?: string;
  shape?: "portrait" | "circle";
};

export type AboutStoryCard = {
  title: string;
  description: string;
  detail: string;
  Icon: LucideIcon;
  accent: string;
  reverse?: boolean;
};

export const spotlightMembers: AboutPerson[] = [
  {
    name: "Porkeat",
    role: "DevOps Engineer",
    accent: "#ff8a3d",
    imageSrc: "/members/porkeat.JPG",
    shape: "portrait",
  },
  {
    name: "Eric",
    role: "Frontend Engineer",
    accent: "#f97316",
    imageSrc: "/members/eric.JPG",
    shape: "portrait",
  },
  {
    name: "Hong",
    role: "Backend Engineer",
    accent: "#fb7185",
    imageSrc: "/members/hong.jpg",
    shape: "portrait",
  },
  {
    name: "Piseth",
    role: "Full-Stack Engineer",
    accent: "#f59e0b",
    imageSrc: "/members/piseth.jpg",
    shape: "portrait",
  },
  {
    name: "Ratana",
    role: "QA Engineer",
    accent: "#22c55e",
    imageSrc: "/members/ratana.JPG",
    shape: "portrait",
  },
  {
    name: "Marineth",
    role: "UI/UX Designer",
    accent: "#ff7a3d",
    imageSrc: "/members/marineth.JPG",
    shape: "portrait",
  },
  {
    name: "Peng Seang",
    role: "Platform Engineer",
    accent: "#fb923c",
    imageSrc: "/members/peng_seang.JPG",
    shape: "portrait",
  },
  {
    name: "Taing An",
    role: "Product Designer",
    accent: "#fb7185",
    imageSrc: "/members/taingAn.jpg",
    shape: "portrait",
  },
  {
    name: "Vith",
    role: "Cloud Engineer",
    accent: "#38bdf8",
    imageSrc: "/members/vith.JPG",
    shape: "portrait",
  },
  {
    name: "Vuthy",
    role: "Software Engineer",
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

export const impactStats = [
  { value: "10", label: "Core builders" },
  { value: "200K", label: "Events processed" },
  { value: "50K", label: "Build steps" },
  { value: "10min", label: "Fast setup" },
] as const;

export const storyCards: AboutStoryCard[] = [
  {
    title: "Our History",
    description:
      "A8S started as a student-built platform for simplifying deployment work.",
    detail:
      "We turned repetitive release setup into one cleaner path from code to production.",
    Icon: BookOpenText,
    accent: "#f97316",
  },
  {
    title: "Our Vision",
    description:
      "We want DevOps to feel accessible, modern, and easier to adopt for every team.",
    detail:
      "The goal is a delivery platform that feels simple on day one and reliable at scale.",
    Icon: Target,
    accent: "#fb923c",
    reverse: true,
  },
  {
    title: "Our Mission",
    description:
      "We build automation that helps teams ship faster with visibility and rollback confidence.",
    detail:
      "Every A8S flow is designed to reduce manual work and make releases feel safer.",
    Icon: Rocket,
    accent: "#ff6b2c",
  },
];
