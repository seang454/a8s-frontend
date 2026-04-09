type NotFoundPosition = {
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
};

const primaryNotFoundLinks = [
  { href: "/home", label: "Return Home" },
  { href: "/features/deployment-features", label: "Explore Features" },
] as const;

const notFoundSignalNotes: readonly {
  style: NotFoundPosition;
  text: string;
}[] = [
  {
    style: { top: "12%", left: "18%" },
    text: "Autonomous / A8S / lost-route / signal drift",
  },
  {
    style: { top: "18%", right: "14%" },
    text: "ERR-404 // page_not_found",
  },
  {
    style: { bottom: "18%", left: "22%" },
    text: "Last stable waypoint: /home",
  },
] as const;

const notFoundOrbitDots: readonly NotFoundPosition[] = [
  { top: "18%", left: "30%" },
  { top: "31%", right: "18%" },
  { top: "63%", left: "22%" },
  { top: "74%", right: "29%" },
  { top: "48%", left: "12%" },
] as const;

export {
  notFoundOrbitDots,
  notFoundSignalNotes,
  primaryNotFoundLinks,
};
