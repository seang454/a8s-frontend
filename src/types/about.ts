import type { LucideIcon } from "lucide-react";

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

export type AboutImpactStat = {
  value: string;
  label: string;
};
