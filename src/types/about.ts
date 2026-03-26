export type AboutPerson = {
  name: string;
  role: string;
  lane?: string;
  summary?: string;
  accent: string;
  imageSrc?: string;
  shape?: "portrait" | "circle";
};

export type AboutStoryIconKey = "history" | "vision" | "mission";

export type AboutStoryCard = {
  title: string;
  description: string;
  detail: string;
  iconKey: AboutStoryIconKey;
  accent: string;
  reverse?: boolean;
};

export type AboutImpactStat = {
  value: string;
  label: string;
};

export type AboutHeroMemberCardProps = {
  person: AboutPerson;
  index: number;
  isMobile: boolean;
  isTablet: boolean;
  isActive: boolean;
  onSelect: () => void;
};

export type AboutHeroSpotlightPanelProps = {
  person: AboutPerson;
  position: number;
  total: number;
  isMobile: boolean;
  isTablet: boolean;
  onClose: () => void;
};
