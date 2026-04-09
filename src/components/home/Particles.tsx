"use client";

import { useEffect, useMemo, useState } from "react";
import { homeParticles } from "@/data/home/homeVisualData";
import { brandColors } from "@/styles/colors";

function Particles() {
  const [visibleCount, setVisibleCount] = useState<number>(homeParticles.length);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointerQuery = window.matchMedia("(pointer: coarse)");

    const updateVisibleCount = () => {
      if (motionQuery.matches || coarsePointerQuery.matches) {
        setVisibleCount(0);
        return;
      }

      if (window.innerWidth < 640) {
        setVisibleCount(7);
        return;
      }

      if (window.innerWidth < 1024) {
        setVisibleCount(11);
        return;
      }

      setVisibleCount(homeParticles.length);
    };

    updateVisibleCount();

    window.addEventListener("resize", updateVisibleCount, { passive: true });
    motionQuery.addEventListener("change", updateVisibleCount);
    coarsePointerQuery.addEventListener("change", updateVisibleCount);

    return () => {
      window.removeEventListener("resize", updateVisibleCount);
      motionQuery.removeEventListener("change", updateVisibleCount);
      coarsePointerQuery.removeEventListener("change", updateVisibleCount);
    };
  }, []);

  const visibleParticles = useMemo(
    () => homeParticles.slice(0, visibleCount),
    [visibleCount],
  );

  if (visibleParticles.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 0,
        overflow: "hidden",
        contain: "layout paint style",
      }}
    >
      {visibleParticles.map((particle) => (
        <div
          key={particle.id}
          style={{
            position: "absolute",
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
            borderRadius: "50%",
            background: brandColors.primary,
            opacity: particle.opacity,
            animation: `particle-float ${particle.duration}s ease-in-out ${particle.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

export { Particles };
