"use client";

import { usePathname } from "next/navigation";
import { isMarketingPath } from "@/components/theme/GridScanBackground";

/** Marketing pages get the colourful aura; the app gets three faint cool washes. */
export function AmbientEdgeGlow() {
  const pathname = usePathname();

  if (!isMarketingPath(pathname)) {
    return (
      <div className="a8s-ambience" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    );
  }

  return (
    <div className="a8s-ambient-aura" aria-hidden="true">
      <div className="a8s-ambient-aura-orbs">
        <span className="a8s-aura-orb a8s-aura-orb-tl" />
        <span className="a8s-aura-orb a8s-aura-orb-tc" />
        <span className="a8s-aura-orb a8s-aura-orb-tr" />
        <span className="a8s-aura-orb a8s-aura-orb-br" />
        <span className="a8s-aura-orb a8s-aura-orb-bl" />
      </div>
      <div className="a8s-ambient-aura-center" />
    </div>
  );
}
