import type { AboutPerson } from "@/types/about";

export function getAboutHeroInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getAboutHeroLane(person: AboutPerson) {
  return person.lane ?? person.role.replace(/\s+(Engineer|Designer)$/i, "");
}

export function getAboutHeroSummary(person: AboutPerson) {
  return (
    person.summary ??
    `${person.name} helps drive ${person.role.toLowerCase()} work across the A8S team.`
  );
}

export function getAboutHeroGreeting(person: AboutPerson) {
  return `Meet ${person.name}. ${person.role}.`;
}

export function getAboutHeroCardMetrics(
  index: number,
  isMobile: boolean,
  isTablet: boolean,
) {
  const desktopHeights = [338, 296, 362, 284, 328, 304, 354, 276, 322, 292];
  const tabletHeights = [294, 258, 316, 248, 286, 268, 308, 242, 280, 254];
  const mobileHeights = [252, 228, 270, 218, 244, 232, 264, 212, 240, 224];

  const desktopShifts = [0, 36, 8, 44, 12, 34, 6, 46, 18, 30];
  const tabletShifts = [0, 28, 6, 34, 10, 24, 4, 36, 12, 20];
  const mobileShifts = [0, 18, 4, 22, 8, 16, 4, 20, 8, 14];

  return {
    width: isMobile ? 118 : isTablet ? 136 : 106,
    height: isMobile
      ? mobileHeights[index % mobileHeights.length] - 10
      : isTablet
        ? tabletHeights[index % tabletHeights.length] - 12
        : desktopHeights[index % desktopHeights.length],
    shift: isMobile
      ? mobileShifts[index % mobileShifts.length]
      : isTablet
        ? tabletShifts[index % tabletShifts.length]
        : desktopShifts[index % desktopShifts.length],
  };
}
