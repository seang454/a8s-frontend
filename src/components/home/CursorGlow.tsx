"use client";

import { useEffect, useState } from "react";
import { withBrandOpacity } from "@/styles/colors";

export function CursorGlow() {
  const [position, setPosition] = useState({ x: -260, y: -260 });

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setPosition({ x: event.clientX, y: event.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        pointerEvents: "none",
        zIndex: 0,
        left: position.x - 320,
        top: position.y - 320,
        width: 640,
        height: 640,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, ${withBrandOpacity("secondary", 0.06)} 26%, transparent 66%)`,
        transition: "left 0.14s ease, top 0.14s ease",
      }}
    />
  );
}
