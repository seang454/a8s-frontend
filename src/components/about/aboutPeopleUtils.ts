import { formatCopy } from "@/lib/i18n/formatCopy";
import type { AboutPerson } from "@/types/about";

export type TeamHoverMascotPosition = {
  vertical: "top" | "bottom";
};

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getSharedTeamFooterWidth(
  people: AboutPerson[],
  isMobile: boolean,
) {
  const longestName = people.reduce((currentLongest, person) => {
    return person.name.trim().length > currentLongest.trim().length
      ? person.name.trim()
      : currentLongest;
  }, "");

  const longestNameLength = longestName.length;
  const extraDockWidth = isMobile ? 44 : 100;
  const estimatedWidth =
    longestNameLength * (isMobile ? 10.2 : 11.4) +
    (isMobile ? 138 : 166) +
    extraDockWidth;

  return Math.round(
    Math.max(
      isMobile ? 292 : 408,
      Math.min(estimatedWidth, isMobile ? 360 : 520),
    ),
  );
}

export function getTeamHoverGreeting(template: string, person: AboutPerson) {
  return formatCopy(template, {
    name: person.name,
    role: person.role,
  });
}
