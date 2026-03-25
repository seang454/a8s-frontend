import { useEffect, useState } from "react";
import { withBrandOpacity } from "@/styles/colors";

export function CursorGlow() {
  const [position, setPosition] = useState({ x: -200, y: -200 });

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setPosition({ x: event.clientX, y: event.clientY });
    };

    window.addEventListener("mousemove", handleMouseMove);

    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        pointerEvents: "none",
        zIndex: 0,
        left: position.x - 300,
        top: position.y - 300,
        width: 600,
        height: 600,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.06)} 0%, transparent 65%)`,
        transition: "left 0.12s ease, top 0.12s ease",
      }}
    />
  );
}
