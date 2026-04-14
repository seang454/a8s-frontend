type AboutPersonSocialPlatform = "facebook" | "git" | "linkedin" | "youtube";

type AboutPersonSocialCopy = {
  label: string;
};

type AboutPersonSocialData = {
  platform: AboutPersonSocialPlatform;
  href?: string;
};

type AboutPersonSocial = {
  platform: AboutPersonSocialPlatform;
  label: string;
  href?: string;
};

type AboutPersonCopy = {
  name: string;
  role: string;
  lane?: string;
  summary?: string;
  socials?: AboutPersonSocialCopy[];
};

type AboutPersonData = {
  socials?: AboutPersonSocialData[];
  accent: string;
  imageSrc?: string;
  imagePosition?: string;
  imageScale?: number;
  hoverMascotVertical?: "top" | "bottom";
  hoverMascotOffsetX?: number;
  hoverMascotOffsetY?: number;
  shape?: "portrait" | "circle";
};

type AboutPerson = AboutPersonCopy & {
  socials?: AboutPersonSocial[];
} & AboutPersonData;

type AboutStoryIconKey = "history" | "vision" | "mission";

type AboutStoryCardCopy = {
  title: string;
  eyebrow: string;
  chips: string[];
  description: string;
  detail: string;
};

type AboutStoryCardData = {
  iconKey: AboutStoryIconKey;
  accent: string;
  reverse?: boolean;
};

type AboutStoryCard = AboutStoryCardCopy & AboutStoryCardData;

type AboutImpactStat = {
  value: string;
  label: string;
};

type AboutHeroMemberCardProps = {
  person: AboutPerson;
  index: number;
  isMobile: boolean;
  isTablet: boolean;
  isActive: boolean;
  onSelect: () => void;
};

type AboutHeroSpotlightPanelProps = {
  person: AboutPerson;
  position: number;
  total: number;
  isMobile: boolean;
  isTablet: boolean;
  onClose: () => void;
};

type AboutPageHeroCopy = {
  badge: string;
  titleLead: string;
  titleBrand: string;
  subtitle: string;
  membersCountLabel: string;
  closeMemberSpotlightLabel: string;
};

type AboutPageStatsCopy = {
  heading: string;
  description: string;
};

type AboutPageSectionsCopy = {
  mentorsTitle: string;
  teamTitle: string;
};

type AboutPageUICopy = {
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

type AboutPageCopy = {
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

type AboutPageLocalizedCopy = {
  hero: AboutPageHeroCopy;
  stats: AboutPageStatsCopy;
  sections: AboutPageSectionsCopy;
  ui: AboutPageUICopy;
  spotlightMembers: AboutPersonCopy[];
  mentorMembers: AboutPersonCopy[];
  teamMembers: AboutPersonCopy[];
  impactStats: AboutImpactStat[];
  storyCards: AboutStoryCardCopy[];
};

export type {
  AboutHeroMemberCardProps,
  AboutHeroSpotlightPanelProps,
  AboutImpactStat,
  AboutPageCopy,
  AboutPageHeroCopy,
  AboutPageLocalizedCopy,
  AboutPageSectionsCopy,
  AboutPageStatsCopy,
  AboutPageUICopy,
  AboutPerson,
  AboutPersonCopy,
  AboutPersonData,
  AboutPersonSocial,
  AboutPersonSocialCopy,
  AboutPersonSocialData,
  AboutPersonSocialPlatform,
  AboutStoryCard,
  AboutStoryCardCopy,
  AboutStoryCardData,
  AboutStoryIconKey,
};
