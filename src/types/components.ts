import type { CSSProperties } from "react";
import type { HeroCardData } from "@/types/homeData";

export type LocalizedTextProps = {
  text: string;
};

export type SectionDividerProps = {
  color: string;
};

export type HeroCardProps = {
  card: HeroCardData;
  index: number;
  activeIndex: number;
  total: number;
  compact?: boolean;
  onClick: () => void;
};

export type GuideMascotProps = {
  autoHideMs?: number;
  autoMessageKey?: string;
  autoShowMessage?: boolean;
  className?: string;
  greetingText?: string;
  style?: CSSProperties;
};
