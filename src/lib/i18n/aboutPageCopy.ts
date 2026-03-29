import enAboutMessages from "../../../public/locales/en/about.json";
import kmAboutMessages from "../../../public/locales/km/about.json";
import {
  mentorMemberData,
  spotlightMemberData,
  storyCardData,
  teamMemberData,
} from "@/data/aboutData";
import type {
  AboutPageCopy,
  AboutPageLocalizedCopy,
  AboutPerson,
  AboutPersonCopy,
  AboutPersonData,
  AboutStoryCard,
  AboutStoryCardCopy,
  AboutStoryCardData,
} from "@/types/about";
import type { AppLocale } from "@/types/i18n";

function mergePeople(
  copy: AboutPersonCopy[],
  data: AboutPersonData[],
): AboutPerson[] {
  return copy.map((person, index) => {
    const personData = data[index];
    const socials = personData?.socials?.map((social, socialIndex) => ({
      ...social,
      label: person.socials?.[socialIndex]?.label ?? social.platform,
    }));

    return {
      ...person,
      ...(personData ?? {}),
      socials,
    };
  });
}

function mergeStoryCards(
  copy: AboutStoryCardCopy[],
  data: AboutStoryCardData[],
): AboutStoryCard[] {
  return copy.map((card, index) => ({
    ...card,
    ...(data[index] ?? {}),
  }));
}

function buildAboutPageCopy(localeCopy: AboutPageLocalizedCopy): AboutPageCopy {
  return {
    ...localeCopy,
    spotlightMembers: mergePeople(localeCopy.spotlightMembers, spotlightMemberData),
    mentorMembers: mergePeople(localeCopy.mentorMembers, mentorMemberData),
    teamMembers: mergePeople(localeCopy.teamMembers, teamMemberData),
    storyCards: mergeStoryCards(localeCopy.storyCards, storyCardData),
  };
}

const aboutPageCopyByLocale: Record<AppLocale, AboutPageCopy> = {
  EN: buildAboutPageCopy(enAboutMessages as AboutPageLocalizedCopy),
  KH: buildAboutPageCopy(kmAboutMessages as AboutPageLocalizedCopy),
};

export function getAboutPageCopy(locale: AppLocale) {
  return aboutPageCopyByLocale[locale];
}
