"use client";

import { useEffect, useMemo, useState } from "react";
import { brandColors } from "@/styles/colors";

const particles = [
  { id: 0, x: 7, y: 14, size: 2.4, duration: 18, delay: 0.4, opacity: 0.18 },
  { id: 1, x: 15, y: 62, size: 3.1, duration: 12, delay: 1.1, opacity: 0.2 },
  { id: 2, x: 23, y: 28, size: 1.8, duration: 15, delay: 2.4, opacity: 0.12 },
  { id: 3, x: 31, y: 78, size: 2.7, duration: 10, delay: 0.8, opacity: 0.24 },
  { id: 4, x: 38, y: 46, size: 1.4, duration: 17, delay: 3.2, opacity: 0.14 },
  { id: 5, x: 44, y: 18, size: 2.2, duration: 13, delay: 1.9, opacity: 0.2 },
  { id: 6, x: 52, y: 68, size: 3.4, duration: 16, delay: 0.2, opacity: 0.16 },
  { id: 7, x: 59, y: 34, size: 1.9, duration: 11, delay: 2.8, opacity: 0.28 },
  { id: 8, x: 64, y: 82, size: 2.6, duration: 14, delay: 4.3, opacity: 0.11 },
  { id: 9, x: 70, y: 12, size: 1.5, duration: 19, delay: 1.4, opacity: 0.17 },
  { id: 10, x: 76, y: 54, size: 2.9, duration: 9, delay: 0.9, opacity: 0.22 },
  { id: 11, x: 81, y: 24, size: 1.7, duration: 16, delay: 3.6, opacity: 0.1 },
  { id: 12, x: 86, y: 71, size: 3.2, duration: 12, delay: 2.1, opacity: 0.2 },
  { id: 13, x: 91, y: 39, size: 2.1, duration: 18, delay: 5.1, opacity: 0.13 },
  { id: 14, x: 11, y: 88, size: 1.3, duration: 20, delay: 1.7, opacity: 0.09 },
  { id: 15, x: 27, y: 8, size: 2.5, duration: 14, delay: 4.9, opacity: 0.19 },
  { id: 16, x: 57, y: 92, size: 1.6, duration: 17, delay: 2.7, opacity: 0.15 },
  { id: 17, x: 94, y: 60, size: 2.8, duration: 11, delay: 0.6, opacity: 0.23 },
] as const;

export function Particles() {
  const [visibleCount, setVisibleCount] = useState<number>(particles.length);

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

      setVisibleCount(particles.length);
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
    () => particles.slice(0, visibleCount),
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
