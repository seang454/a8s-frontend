import type {
  AboutPersonData,
  AboutStoryCardData,
} from "@/types/about";

const mentorSocialLinks = [
  { platform: "facebook", href: "https://facebook.com" },
  { platform: "git", href: "https://github.com" },
  { platform: "linkedin", href: "https://linkedin.com" },
] as const;

const teamSocialLinks = [
  { platform: "facebook", href: "https://facebook.com" },
  { platform: "git", href: "https://github.com" },
  { platform: "linkedin", href: "https://linkedin.com" },
] as const;

const spotlightMemberData: AboutPersonData[] = [
  {
    accent: "#ff8a3d",
    imageSrc: "/members/porkeat.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#f97316",
    imageSrc: "/members/eric.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#fb7185",
    imageSrc: "/members/hong.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#f59e0b",
    imageSrc: "/members/piseth.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#22c55e",
    imageSrc: "/members/ratana.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#ff7a3d",
    imageSrc: "/members/marineth.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#fb923c",
    imageSrc: "/members/peng_seang.JPG",
    imagePosition: "center 75%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#fb7185",
    imageSrc: "/members/taingAn.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#38bdf8",
    imageSrc: "/members/vith.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#a78bfa",
    imageSrc: "/members/vuthy.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
];

const mentorMemberData: AboutPersonData[] = [
  {
    socials: [...mentorSocialLinks],
    accent: "#f97316",
    imageSrc: "/mentors/teacher_cheatV2.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
  {
    socials: [...mentorSocialLinks],
    accent: "#fb7185",
    imageSrc: "/mentors/teacher_keo.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
];

const teamMemberData: AboutPersonData[] = [
  {
    socials: [...teamSocialLinks],
    accent: "#f97316",
    imageSrc: "/members/porkeat.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#fb923c",
    imageSrc: "/members/peng_seang.JPG",
    imagePosition: "center 75%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#fb7185",
    imageSrc: "/members/eric.JPG",
    imagePosition: "center 40%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#38bdf8",
    imageSrc: "/members/hong.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#2dd4bf",
    imageSrc: "/members/piseth.jpg",
    imagePosition: "center 80%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#f59e0b",
    imageSrc: "/members/ratana.JPG",
    imagePosition: "center 30%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#a78bfa",
    imageSrc: "/members/marineth.JPG",
    imagePosition: "center 75%",
    imageScale: 1.6,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#f97316",
    imageSrc: "/members/taingAn.jpg",
    imagePosition: "center 15%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#38bdf8",
    imageSrc: "/members/vith.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: [...teamSocialLinks],
    accent: "#ff7a3d",
    imageSrc: "/members/vuthy.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
];

const storyCardData: AboutStoryCardData[] = [
  {
    iconKey: "history",
    accent: "#f97316",
  },
  {
    iconKey: "vision",
    accent: "#fb923c",
    reverse: true,
  },
  {
    iconKey: "mission",
    accent: "#ff6b2c",
  },
];

export {
  mentorMemberData,
  spotlightMemberData,
  storyCardData,
  teamMemberData,
};
