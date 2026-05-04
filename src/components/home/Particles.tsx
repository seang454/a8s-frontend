"use client";

import { useEffect, useMemo, useState } from "react";
import { homeParticles } from "@/data/home/homeVisualData";
import { brandColors } from "@/styles/colors";

function Particles() {
  const [visibleCount, setVisibleCount] = useState<number>(homeParticles.length);
  const lightweightDevMode = process.env.NODE_ENV === "development";

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointerQuery = window.matchMedia("(pointer: coarse)");

    const updateVisibleCount = () => {
      if (document.visibilityState !== "visible") {
        setVisibleCount(0);
        return;
      }

      if (motionQuery.matches || coarsePointerQuery.matches) {
        setVisibleCount(0);
        return;
      }

      if (window.innerWidth < 640) {
        setVisibleCount(lightweightDevMode ? 1 : 2);
        return;
      }

      if (window.innerWidth < 1024) {
        setVisibleCount(lightweightDevMode ? 2 : 4);
        return;
      }

      setVisibleCount(lightweightDevMode ? 4 : 8);
    };

    updateVisibleCount();

    window.addEventListener("resize", updateVisibleCount, { passive: true });
    document.addEventListener("visibilitychange", updateVisibleCount);
    motionQuery.addEventListener("change", updateVisibleCount);
    coarsePointerQuery.addEventListener("change", updateVisibleCount);

    return () => {
      window.removeEventListener("resize", updateVisibleCount);
      document.removeEventListener("visibilitychange", updateVisibleCount);
      motionQuery.removeEventListener("change", updateVisibleCount);
      coarsePointerQuery.removeEventListener("change", updateVisibleCount);
    };
  }, [lightweightDevMode]);

  const visibleParticles = useMemo(
    () => homeParticles.slice(0, visibleCount),
    [visibleCount],
  );

  if (visibleParticles.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      style={{
        contain: "layout paint style",
      }}
    >
      {visibleParticles.map((particle) => (
        <div className="absolute rounded-full"
          key={particle.id}
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
            background: brandColors.primary,
            opacity: particle.opacity,
            animation: `particle-float ${particle.duration}s ease-in-out ${particle.delay}s infinite`,
            willChange: "transform",
          }}
        />
      ))}
    </div>
  );
}

export { Particles };
