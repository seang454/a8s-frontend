import type { CSSProperties, ReactNode } from "react";
import type { HeroCardData } from "@/types/homeData";

type LocalizedTextProps = {
  text?: string | null;
};

type SectionDividerProps = {
  color: string;
};

type HeroCardProps = {
  card: HeroCardData;
  index: number;
  activeIndex: number;
  total: number;
  compact?: boolean;
  onClick: () => void;
};

type GuideMascotProps = {
  autoHideMs?: number;
  autoMessageKey?: string;
  autoShowMessage?: boolean;
  className?: string;
  greetingText?: string;
  showGreetingOnHover?: boolean;
  style?: CSSProperties;
};

type ScrollStackItemProps = {
  children: ReactNode;
  itemClassName?: string;
  itemStyle?: CSSProperties;
};

type ScrollStackProps = {
  children: ReactNode;
  className?: string;
  itemDistance?: number;
  itemScale?: number;
  itemStackDistance?: number;
  stackPosition?: string | number;
  scaleEndPosition?: string | number;
  baseScale?: number;
  rotationAmount?: number;
  blurAmount?: number;
  useWindowScroll?: boolean;
  topPadding?: string;
  bottomPadding?: string;
  sidePadding?: string;
  smoothDuration?: number;
  wheelMultiplier?: number;
  touchMultiplier?: number;
  syncTouchLerp?: number;
  onStackComplete?: () => void;
};

export type {
  GuideMascotProps,
  HeroCardProps,
  LocalizedTextProps,
  ScrollStackItemProps,
  ScrollStackProps,
  SectionDividerProps,
};
