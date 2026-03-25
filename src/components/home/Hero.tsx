import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Zap } from "lucide-react";
import Image from "next/image";
import { heroCards } from "../../data/homeData";
import { HeroCard } from "./HeroCard";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function updateAvatarMotion(node: HTMLDivElement | null, clientX: number, clientY: number) {
  if (!node) {
    return;
  }

  const rect = node.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const offsetX = clamp(((clientX - centerX) / rect.width) * 26, -12, 12);
  const offsetY = clamp(((clientY - centerY) / rect.height) * 26, -12, 12);

  node.style.setProperty("--avatar-parallax-x", `${offsetX.toFixed(2)}px`);
  node.style.setProperty("--avatar-parallax-y", `${offsetY.toFixed(2)}px`);
  node.style.setProperty("--avatar-glow-x", `${(offsetX * -0.95).toFixed(2)}px`);
  node.style.setProperty("--avatar-glow-y", `${(offsetY * -1.15).toFixed(2)}px`);
}

function updateEyePosition(eye: HTMLDivElement | null, clientX: number, clientY: number) {
  if (!eye) {
    return;
  }

  const rect = eye.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const deltaX = clientX - centerX;
  const deltaY = clientY - centerY;
  const distance = Math.hypot(deltaX, deltaY) || 1;
  const maxTravel = Math.min(rect.width, rect.height) * 0.16;
  const pupilX = (deltaX / distance) * maxTravel;
  const pupilY = (deltaY / distance) * maxTravel;

  eye.style.setProperty("--pupil-x", `${pupilX.toFixed(2)}px`);
  eye.style.setProperty("--pupil-y", `${pupilY.toFixed(2)}px`);
}

function resetEyePosition(eye: HTMLDivElement | null) {
  if (!eye) {
    return;
  }

  eye.style.setProperty("--pupil-x", "0px");
  eye.style.setProperty("--pupil-y", "0px");
}

function HeroMascot({ mounted }: { mounted: boolean }) {
  const [hornVisible, setHornVisible] = useState(true);
  const shellRef = useRef<HTMLDivElement>(null);
  const leftEyeRef = useRef<HTMLDivElement>(null);
  const rightEyeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frameId = 0;
    let lastClientX = window.innerWidth / 2;
    let lastClientY = window.innerHeight / 2;

    const applyCursorMotion = () => {
      frameId = 0;
      updateAvatarMotion(shellRef.current, lastClientX, lastClientY);
      updateEyePosition(leftEyeRef.current, lastClientX, lastClientY);
      updateEyePosition(rightEyeRef.current, lastClientX, lastClientY);
    };

    const scheduleCursorMotion = () => {
      if (frameId) {
        return;
      }

      frameId = window.requestAnimationFrame(applyCursorMotion);
    };

    const handlePointerMove = (event: PointerEvent) => {
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      scheduleCursorMotion();
    };

    const handleViewportChange = () => {
      scheduleCursorMotion();
    };

    const resetMotion = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }

      shellRef.current?.style.setProperty("--avatar-parallax-x", "0px");
      shellRef.current?.style.setProperty("--avatar-parallax-y", "0px");
      shellRef.current?.style.setProperty("--avatar-glow-x", "0px");
      shellRef.current?.style.setProperty("--avatar-glow-y", "0px");
      resetEyePosition(leftEyeRef.current);
      resetEyePosition(rightEyeRef.current);
    };

    scheduleCursorMotion();

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, { passive: true });
    window.addEventListener("blur", resetMotion);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange);
      window.removeEventListener("blur", resetMotion);
    };
  }, []);

  return (
    <div
      ref={shellRef}
      className="hero-avatar-shell"
      style={{
        opacity: mounted ? 1 : 0,
        transform: mounted ? "translateY(0)" : "translateY(24px)",
        transition: "opacity 0.7s ease 0.58s, transform 0.7s ease 0.58s",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "18% 8% 2% 8%",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.26)} 0%, transparent 66%)`,
          filter: "blur(18px)",
          transform:
            "translate3d(var(--avatar-glow-x, 0px), var(--avatar-glow-y, 0px), 0)",
          transition: "transform 0.22s ease-out",
          pointerEvents: "none",
        }}
      />

      <div className="hero-avatar-orb">
        <div className="hero-avatar-orb-track">
          {hornVisible ? (
            <Image
              src="/mascot/horn.png"
              alt=""
              width={92}
              height={92}
              sizes="(max-width: 720px) 80px, (max-width: 1100px) 84px, 92px"
              className="hero-avatar-horn"
              draggable={false}
              onError={() => setHornVisible(false)}
            />
          ) : (
            <div className="hero-avatar-horn-fallback" aria-hidden="true" />
          )}

          <div
            ref={leftEyeRef}
            className="hero-avatar-eye hero-avatar-eye-left"
          >
            <span className="hero-avatar-pupil" />
          </div>
          <div
            ref={rightEyeRef}
            className="hero-avatar-eye hero-avatar-eye-right"
          >
            <span className="hero-avatar-pupil" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const [activeCard, setActiveCard] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setMounted(true), 100);

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setActiveCard((previous) => (previous + 1) % heroCards.length),
      3200,
    );

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        padding: "80px 80px 60px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -100,
          right: -100,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.2)} 0%, transparent 68%)`,
          animation: "orb-float-a 9s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -50,
          left: "20%",
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.13)} 0%, transparent 70%)`,
          animation: "orb-float-b 12s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "40%",
          left: "10%",
          width: 200,
          height: 200,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.07)} 0%, transparent 70%)`,
          animation: "orb-float-a 15s ease-in-out 2s infinite",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.03)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.03)} 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
          pointerEvents: "none",
        }}
      />

      <div style={{ flex: 1, maxWidth: 760, zIndex: 1 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: withBrandOpacity("primary", 0.1),
            border: `1px solid ${withBrandOpacity("primary", 0.25)}`,
            borderRadius: 20,
            padding: "5px 14px",
            marginBottom: 28,
            fontSize: 13,
            color: brandColors.primary,
            fontWeight: 600,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.7s ease 0.1s, transform 0.7s ease 0.1s",
          }}
        >
          <Zap size={13} fill={brandColors.primary} /> Zero-config deployment platform
        </div>

        {["Push.", "Deploy.", "Done."].map((word, index) => (
          <div
            key={word}
            style={{
              fontFamily: "'Bebas Neue','Arial Black',sans-serif",
              fontSize: "clamp(72px,8vw,112px)",
              lineHeight: 0.95,
              letterSpacing: "-1px",
              display: "block",
              opacity: mounted ? 1 : 0,
              transform: mounted ? "translateX(0)" : "translateX(-40px)",
              transition: `opacity 0.7s ease ${0.2 + index * 0.12}s, transform 0.7s ease ${0.2 + index * 0.12}s`,
              ...(index < 2
                ? { color: themeColors.text }
                : {
                    background: brandGradients.horizontal,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }),
              marginBottom: index === 2 ? 28 : 0,
            }}
          >
            {word}
          </div>
        ))}

        <div className="hero-intro-row">
          <HeroMascot mounted={mounted} />

          <div
            className="hero-intro-copy"
            style={{
              opacity: mounted ? 1 : 0,
              transform: mounted ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.7s ease 0.64s, transform 0.7s ease 0.64s",
            }}
          >
            <p
              style={{
                color: themeColors.textMuted,
                fontSize: 18,
                lineHeight: 1.7,
                margin: "0 0 28px",
                maxWidth: 520,
              }}
            >
              <strong style={{ color: themeColors.text, fontWeight: 800 }}>
                A8S
              </strong>{" "}
              automates your entire pipeline from git push to production in
              under 20 seconds. Zero config. Intelligent rollback. Built for
              teams who ship.
            </p>

            <div
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <button
                style={{
                  background: brandGradients.diagonal,
                  border: "none",
                  color: "white",
                  padding: "14px 28px",
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  boxShadow: `0 6px 24px ${withBrandOpacity("primary", 0.45)}`,
                  transition: "transform 0.2s, box-shadow 0.2s",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.transform =
                    "translateY(-3px) scale(1.02)";
                  event.currentTarget.style.boxShadow =
                    `0 14px 36px ${withBrandOpacity("primary", 0.6)}`;
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.transform = "translateY(0) scale(1)";
                  event.currentTarget.style.boxShadow =
                    `0 6px 24px ${withBrandOpacity("primary", 0.45)}`;
                }}
              >
                Get Started <ArrowRight size={16} />
              </button>
              <button
                style={{
                  background: withThemeOpacity("surface", 0.72),
                  border: `1px solid ${themeColors.borderStrong}`,
                  color: themeColors.text,
                  padding: "14px 28px",
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  transition: "all 0.2s",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.borderColor = withBrandOpacity(
                    "primary",
                    0.4,
                  );
                  event.currentTarget.style.background = withBrandOpacity(
                    "primary",
                    0.06,
                  );
                  event.currentTarget.style.color = brandColors.primary;
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.borderColor =
                    themeColors.borderStrong;
                  event.currentTarget.style.background = withThemeOpacity(
                    "surface",
                    0.72,
                  );
                  event.currentTarget.style.color = themeColors.text;
                }}
              >
                <BookOpen size={16} /> View Docs
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          position: "relative",
          zIndex: 1,
          minHeight: 460,
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateX(0)" : "translateX(60px)",
          transition: "opacity 0.9s ease 0.4s, transform 0.9s ease 0.4s",
        }}
      >
        <div style={{ position: "relative", width: 360, height: 360 }}>
          {heroCards.map((card, index) => (
            <HeroCard
              key={card.id}
              card={card}
              index={index}
              activeIndex={activeCard}
              total={heroCards.length}
              onClick={() => setActiveCard(index)}
            />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: -10,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: 8,
          }}
        >
          {heroCards.map((_, index) => (
            <button
              key={index}
              onClick={() => setActiveCard(index)}
              style={{
                width: index === activeCard ? 26 : 8,
                height: 8,
                borderRadius: 4,
                background:
                  index === activeCard
                    ? brandColors.primary
                    : themeColors.borderStrong,
                border: "none",
                cursor: "pointer",
                padding: 0,
                transition: "all 0.4s ease",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
