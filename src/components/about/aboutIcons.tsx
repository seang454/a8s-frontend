import { BookOpenText, Rocket, Target } from "lucide-react";
import type { AboutStoryIconKey } from "@/types/about";

const aboutStoryIconMap = {
  history: BookOpenText,
  vision: Target,
  mission: Rocket,
} as const;

export function getAboutStoryIcon(iconKey: AboutStoryIconKey) {
  return aboutStoryIconMap[iconKey];
}

export function AboutStoryIcon({
  iconKey,
  size,
  color,
}: {
  iconKey: AboutStoryIconKey;
  size: number;
  color: string;
}) {
  const Icon = aboutStoryIconMap[iconKey];

  return <Icon size={size} color={color} />;
}
