"use client";

export function AmbientEdgeGlow() {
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
