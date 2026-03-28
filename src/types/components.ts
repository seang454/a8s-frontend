import type { CSSProperties, ReactNode } from "react";
import type { HeroCardData } from "@/types/homeData";

export type LocalizedTextProps = {
  text?: string | null;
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

export type ScrollStackItemProps = {
  children: ReactNode;
  itemClassName?: string;
  itemStyle?: CSSProperties;
};

export type ScrollStackProps = {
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
  onStackComplete?: () => void;
};
