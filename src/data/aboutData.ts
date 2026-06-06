import type {
  AboutPersonData,
  AboutPersonSocialData,
  AboutStoryCardData,
} from "@/types/about";

const mentorSocialLinks = [
  { platform: "facebook", href: "https://facebook.com" },
  { platform: "git", href: "https://github.com" },
  { platform: "linkedin", href: "https://linkedin.com" },
] as const;

export const MEMBER_IMAGES = {
  porkeat: "/members/Porkeatv2.jpg",
  eric: "/members/Eric.jpg",
  senghong: "/members/Senghong.jpg",
  piseth: "/members/Piseth.jpg",
  ratana: "/members/Ratana.jpg",
  marinet: "/members/Marinet.jpg",
  pengseang: "/members/Pengseang.jpg",
  taingan: "/members/Taingan.jpg",
  devith: "/members/Devith.jpg",
  vuthy: "/members/Vuthy.jpg",
} as const;

function createTeamSocialLinks({
  facebook,
  git,
  linkedin,
  youtube,
}: {
  facebook?: string;
  git?: string;
  linkedin?: string;
  youtube?: string;
}): AboutPersonSocialData[] {
  const links: AboutPersonSocialData[] = [];

  if (facebook) {
    links.push({ platform: "facebook", href: facebook });
  }

  if (git) {
    links.push({ platform: "git", href: git });
  }

  if (linkedin) {
    links.push({ platform: "linkedin", href: linkedin });
  }

  if (youtube) {
    links.push({ platform: "youtube", href: youtube });
  }

  return links;
}

const spotlightMemberData: AboutPersonData[] = [
  {
    accent: "#ff8a3d",
    imageSrc: MEMBER_IMAGES.porkeat,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#f97316",
    imageSrc: MEMBER_IMAGES.eric,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#fb7185",
    imageSrc: MEMBER_IMAGES.senghong,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#f59e0b",
    imageSrc: MEMBER_IMAGES.piseth,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#22c55e",
    imageSrc: MEMBER_IMAGES.ratana,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#ff7a3d",
    imageSrc: MEMBER_IMAGES.marinet,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#fb923c",
    imageSrc: MEMBER_IMAGES.pengseang,
    imagePosition: "center 75%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#fb7185",
    imageSrc: MEMBER_IMAGES.taingan,
    imagePosition: "center 50%",
    imageScale: 1.1,
    shape: "portrait",
  },
  {
    accent: "#38bdf8",
    imageSrc: MEMBER_IMAGES.devith,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
  {
    accent: "#a78bfa",
    imageSrc: MEMBER_IMAGES.vuthy,
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "portrait",
  },
];

const mentorMemberData: AboutPersonData[] = [
  {
    socials: [...mentorSocialLinks],
    accent: "#fb7185",
    imageSrc: "/mentors/teacher_keo.jpg",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
  {
    socials: [...mentorSocialLinks],
    accent: "#f97316",
    imageSrc: "/mentors/teacher_cheatV2.JPG",
    imagePosition: "center 50%",
    imageScale: 1,
    shape: "circle",
  },
];

const teamMemberData: AboutPersonData[] = [
  {
    socials: createTeamSocialLinks({
      facebook: "https://www.facebook.com/share/1AqZwT9qmt/",
      git: "https://github.com/PorKeat",
      linkedin: "https://www.linkedin.com/in/porkeat-seng-06202134b/",
    }),
    accent: "#f97316",
    imageSrc: MEMBER_IMAGES.porkeat,
    imagePosition: "center 30%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://web.facebook.com/SimPengSeang",
      git: "https://github.com/seang454",
    }),
    accent: "#fb923c",
    imageSrc: MEMBER_IMAGES.pengseang,
    imagePosition: "center 28%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://www.facebook.com/share/17B6AzEhZV/?mibextid=wwXIfr",
      git: "https://github.com/ericva01",
      linkedin: "https://www.linkedin.com/in/eric-va-b38456303",
    }),
    accent: "#fb7185",
    imageSrc: MEMBER_IMAGES.eric,
    imagePosition: "center 30%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://web.facebook.com/thesenghong",
      git: "https://github.com/lengsenghong",
      linkedin: "https://www.linkedin.com/in/leng-senghong-55a830281/",
    }),
    accent: "#38bdf8",
    imageSrc: MEMBER_IMAGES.senghong,
    imagePosition: "center 40%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://www.facebook.com/piseth.mao.2025/",
      git: "https://github.com/PisethMao",
      youtube: "https://www.youtube.com/@maopiseth5456",
    }),
    accent: "#2dd4bf",
    imageSrc: MEMBER_IMAGES.piseth,
    imagePosition: "center 35%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://www.facebook.com/tochratana.me",
      git: "https://github.com/tochratana",
      linkedin: "https://www.linkedin.com/in/tochratana",
    }),
    accent: "#f59e0b",
    imageSrc: MEMBER_IMAGES.ratana,
    imagePosition: "center 40%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://www.facebook.com/mari.net.747997",
      git: "https://github.com/Sorn-Sophamarinet",
      linkedin: "https://www.linkedin.com/in/sorn-sophamarinet-8a4a4133a",
    }),
    accent: "#a78bfa",
    imageSrc: MEMBER_IMAGES.marinet,
    imagePosition: "center 40%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://www.facebook.com/violet.kta",
      git: "https://github.com/TaingAnKorm",
      linkedin: "https://www.linkedin.com/in/taing-an-005343325/",
    }),
    accent: "#f97316",
    imageSrc: MEMBER_IMAGES.taingan,
    imagePosition: "center 55%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://www.facebook.com/share/1CUpKEb32X/?mibextid=wwXIfr",
      git: "https://github.com/chengdevith",
      linkedin: "https://www.linkedin.com/in/cheng-devith-6505453b6",
    }),
    accent: "#38bdf8",
    imageSrc: MEMBER_IMAGES.devith,
    imagePosition: "center 50%",
    imageScale: 1,
    hoverMascotVertical: "top",
    hoverMascotOffsetX: 0,
    hoverMascotOffsetY: 0,
    shape: "circle",
  },
  {
    socials: createTeamSocialLinks({
      facebook: "https://facebook.com/Vuthy.Tourn/",
      git: "https://github.com/Vuthy-Tourn",
      linkedin: "https://www.linkedin.com/in/vuthy-tourn-14ab38354/",
    }),
    accent: "#ff7a3d",
    imageSrc: MEMBER_IMAGES.vuthy,
    imagePosition: "center 45%",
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

export { mentorMemberData, spotlightMemberData, storyCardData, teamMemberData };
