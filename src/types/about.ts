export type AboutPersonSocialPlatform = "facebook" | "git" | "linkedin";

export type AboutPersonSocial = {
  platform: AboutPersonSocialPlatform;
  label: string;
  href?: string;
};

export type AboutPerson = {
  name: string;
  role: string;
  lane?: string;
  summary?: string;
  socials?: AboutPersonSocial[];
  accent: string;
  imageSrc?: string;
  imagePosition?: string;
  imageScale?: number;
  shape?: "portrait" | "circle";
};

export type AboutStoryIconKey = "history" | "vision" | "mission";

export type AboutStoryCard = {
  title: string;
  eyebrow: string;
  chips: string[];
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

export type AboutPageHeroCopy = {
  badge: string;
  titleLead: string;
  titleBrand: string;
  subtitle: string;
  membersLabel: string;
  closeMemberSpotlightLabel: string;
};

export type AboutPageStatsCopy = {
  heading: string;
  description: string;
};

export type AboutPageSectionsCopy = {
  mentorsTitle: string;
  teamTitle: string;
};

export type AboutPageUICopy = {
  mascotIntro: string;
  clickMascotReplay: string;
  selected: string;
  coreTeam: string;
  roleLabel: string;
  currentLaneLabel: string;
  selectedLabel: string;
  tapPortraitsToSwitch: string;
  mentorSpotlight: string;
  mentorGuide: string;
  closeMemberSpotlightLabel: string;
  closeMentorSpotlightLabel: string;
  memberLabel: string;
  teamHoverGreeting: string;
  mentorGreeting: string;
  heroGreeting: string;
  heroFallbackSummary: string;
  mentorFallbackSummary: string;
  mentorPanelFallbackSummary: string;
};

export type AboutPageCopy = {
  hero: AboutPageHeroCopy;
  stats: AboutPageStatsCopy;
  sections: AboutPageSectionsCopy;
  ui: AboutPageUICopy;
  spotlightMembers: AboutPerson[];
  mentorMembers: AboutPerson[];
  teamMembers: AboutPerson[];
  impactStats: AboutImpactStat[];
  storyCards: AboutStoryCard[];
};
