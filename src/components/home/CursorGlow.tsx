"use client";

import { useEffect, useRef } from "react";
import { withBrandOpacity } from "@/styles/colors";

export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glowNode = glowRef.current;

    if (!glowNode) {
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointerQuery = window.matchMedia("(pointer: coarse)");
    let frameId = 0;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let isEnabled = true;

    const applyPosition = (clientX: number, clientY: number) => {
      glowNode.style.transform = `translate3d(${(clientX - 320).toFixed(1)}px, ${(clientY - 320).toFixed(1)}px, 0)`;
    };

    const updateEnabledState = () => {
      isEnabled = !motionQuery.matches && !coarsePointerQuery.matches;
      glowNode.style.opacity = isEnabled ? "1" : "0";

      if (isEnabled) {
        applyPosition(targetX, targetY);
      }
    };

    const flushPosition = () => {
      frameId = 0;

      if (!isEnabled) {
        return;
      }

      applyPosition(targetX, targetY);
    };

    const schedulePosition = () => {
      if (frameId !== 0) {
        return;
      }

      frameId = window.requestAnimationFrame(flushPosition);
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      schedulePosition();
    };

    const handleResize = () => {
      targetX = Math.min(targetX, window.innerWidth);
      targetY = Math.min(targetY, window.innerHeight);
      schedulePosition();
    };

    updateEnabledState();

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    motionQuery.addEventListener("change", updateEnabledState);
    coarsePointerQuery.addEventListener("change", updateEnabledState);

    return () => {
      if (frameId !== 0) {
        window.cancelAnimationFrame(frameId);
      }

      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      motionQuery.removeEventListener("change", updateEnabledState);
      coarsePointerQuery.removeEventListener("change", updateEnabledState);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        pointerEvents: "none",
        zIndex: 0,
        left: 0,
        top: 0,
        width: 640,
        height: 640,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.1)} 0%, ${withBrandOpacity("secondary", 0.06)} 26%, transparent 66%)`,
        transform: "translate3d(-640px, -640px, 0)",
        transition: "transform 0.14s ease, opacity 0.2s ease",
        contain: "layout paint style",
      }}
    />
  );
}
