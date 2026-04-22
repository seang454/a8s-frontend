"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { getPublicAssetUrl } from "@/lib/assets";
import { withBrandOpacity } from "@/styles/colors";
import type { GuideMascotProps } from "@/types/components";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getGuideSide(node: HTMLDivElement | null) {
  if (!node) {
    return "left";
  }

  const guideTrack = node.closest("[data-guide-side]");

  return guideTrack instanceof HTMLElement && guideTrack.dataset.guideSide === "right"
    ? "right"
    : "left";
}

function updateAvatarMotion(
  node: HTMLDivElement | null,
  clientX: number,
  clientY: number,
) {
  if (!node) {
    return;
  }

  const rect = node.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const offsetX = clamp(((clientX - centerX) / rect.width) * 26, -12, 12);
  const offsetY = clamp(((clientY - centerY) / rect.height) * 26, -12, 12);
  const lookRatioX = clamp((clientX - centerX) / (rect.width / 2 || 1), -1, 1);
  const guideSide = getGuideSide(node);
  const currentHornFlip =
    node.style.getPropertyValue("--hero-horn-flip").trim() || "1";
  let nextHornFlip = currentHornFlip;

  if (lookRatioX > 0.08) {
    nextHornFlip = "1";
  } else if (lookRatioX < -0.08) {
    nextHornFlip = "-1";
  }

  const hornFlipOffsetX =
    nextHornFlip === "-1"
      ? guideSide === "left"
        ? "-20px"
        : "-12px"
      : guideSide === "right"
        ? "22px"
        : "6px";
  const hornFlipOffsetY = nextHornFlip === "-1" ? "2px" : "0px";

  node.style.setProperty("--avatar-parallax-x", `${offsetX.toFixed(2)}px`);
  node.style.setProperty("--avatar-parallax-y", `${offsetY.toFixed(2)}px`);
  node.style.setProperty("--avatar-glow-x", `${(offsetX * -0.95).toFixed(2)}px`);
  node.style.setProperty("--avatar-glow-y", `${(offsetY * -1.15).toFixed(2)}px`);
  node.style.setProperty(
    "--hero-horn-look-shift-x",
    `${(lookRatioX * 8).toFixed(2)}px`,
  );
  node.style.setProperty(
    "--hero-horn-look-rotate",
    `${(lookRatioX * 8).toFixed(2)}deg`,
  );
  node.style.setProperty("--hero-horn-flip", nextHornFlip);
  node.style.setProperty("--hero-horn-flip-offset-x", hornFlipOffsetX);
  node.style.setProperty("--hero-horn-flip-offset-y", hornFlipOffsetY);
}

function updateEyePosition(
  eye: HTMLDivElement | null,
  clientX: number,
  clientY: number,
) {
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

function updateScrollMotion(node: HTMLDivElement | null, scrollY: number) {
  if (!node) {
    return;
  }

  const scrollShift = Math.sin(scrollY * 0.0042) * 10;
  const scrollRotate = Math.sin(scrollY * 0.0027) * 2.8;

  node.style.setProperty("--avatar-scroll-y", `${scrollShift.toFixed(2)}px`);
  node.style.setProperty(
    "--avatar-scroll-rotate",
    `${scrollRotate.toFixed(2)}deg`,
  );
}

function resetEyePosition(eye: HTMLDivElement | null) {
  if (!eye) {
    return;
  }

  eye.style.setProperty("--pupil-x", "0px");
  eye.style.setProperty("--pupil-y", "0px");
}

function getRestingHornFlip(node: HTMLDivElement | null) {
  return getGuideSide(node) === "right" ? "-1" : "1";
}

function getRestingHornFlipOffsetX(node: HTMLDivElement | null) {
  return getRestingHornFlip(node) === "-1"
    ? getGuideSide(node) === "left"
      ? "-20px"
      : "-12px"
    : getGuideSide(node) === "right"
      ? "22px"
      : "6px";
}

function getRestingHornFlipOffsetY(node: HTMLDivElement | null) {
  return getRestingHornFlip(node) === "-1" ? "2px" : "0px";
}

export function GuideMascot({
  autoHideMs = 2400,
  autoMessageKey,
  autoShowMessage = false,
  className,
  greetingText,
  showGreetingOnHover = false,
  style,
}: GuideMascotProps) {
  const isInteractive = Boolean(greetingText);
  const [displayedGreeting, setDisplayedGreeting] = useState("");
  const [hornVisible, setHornVisible] = useState(true);
  const [isGreetingVisible, setIsGreetingVisible] = useState(false);
  const [isTypingGreeting, setIsTypingGreeting] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const leftEyeRef = useRef<HTMLDivElement>(null);
  const rightEyeRef = useRef<HTMLDivElement>(null);
  const greetingTimeoutRef = useRef<number | null>(null);
  const greetingTypingRef = useRef<number | null>(null);
  const hornFillId = useId();
  const hornAccentId = useId();

  useEffect(() => {
    return () => {
      if (greetingTypingRef.current !== null) {
        window.clearInterval(greetingTypingRef.current);
      }

      if (greetingTimeoutRef.current !== null) {
        window.clearTimeout(greetingTimeoutRef.current);
      }
    };
  }, []);

  const startGreeting = useCallback(() => {
    if (!greetingText) {
      return;
    }

    setIsGreetingVisible(true);
    setIsTypingGreeting(true);
    setDisplayedGreeting(greetingText.slice(0, 1));

    if (greetingTypingRef.current !== null) {
      window.clearInterval(greetingTypingRef.current);
    }

    if (greetingTimeoutRef.current !== null) {
      window.clearTimeout(greetingTimeoutRef.current);
    }

    let nextIndex = 1;

    greetingTypingRef.current = window.setInterval(() => {
      nextIndex += 1;
      setDisplayedGreeting(greetingText.slice(0, nextIndex));

      if (nextIndex >= greetingText.length) {
        if (greetingTypingRef.current !== null) {
          window.clearInterval(greetingTypingRef.current);
          greetingTypingRef.current = null;
        }

        setIsTypingGreeting(false);
      }
    }, 28);

    greetingTimeoutRef.current = window.setTimeout(() => {
      setIsGreetingVisible(false);
      setIsTypingGreeting(false);
      setDisplayedGreeting("");

      if (greetingTypingRef.current !== null) {
        window.clearInterval(greetingTypingRef.current);
        greetingTypingRef.current = null;
      }

      greetingTimeoutRef.current = null;
    }, autoHideMs);
  }, [autoHideMs, greetingText]);

  useEffect(() => {
    if (!autoShowMessage || !autoMessageKey || !greetingText) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      startGreeting();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [autoMessageKey, autoShowMessage, greetingText, startGreeting]);

  useEffect(() => {
    let frameId = 0;
    let lastClientX = window.innerWidth / 2;
    let lastClientY = window.innerHeight / 2;
    let lastScrollY = window.scrollY;
    let isPageVisible = document.visibilityState === "visible";

    const applyMotion = () => {
      frameId = 0;

      if (!isPageVisible) {
        return;
      }

      updateAvatarMotion(shellRef.current, lastClientX, lastClientY);
      updateEyePosition(leftEyeRef.current, lastClientX, lastClientY);
      updateEyePosition(rightEyeRef.current, lastClientX, lastClientY);
      updateScrollMotion(shellRef.current, lastScrollY);
    };

    const scheduleMotion = () => {
      if (frameId || !isPageVisible) {
        return;
      }

      frameId = window.requestAnimationFrame(applyMotion);
    };

    const handlePointerMove = (event: PointerEvent) => {
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      scheduleMotion();
    };

    const handleScroll = () => {
      lastScrollY = window.scrollY;
      scheduleMotion();
    };

    const handleViewportChange = () => {
      scheduleMotion();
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
      shellRef.current?.style.setProperty("--avatar-scroll-y", "0px");
      shellRef.current?.style.setProperty("--avatar-scroll-rotate", "0deg");
      shellRef.current?.style.setProperty("--hero-horn-look-shift-x", "0px");
      shellRef.current?.style.setProperty("--hero-horn-look-rotate", "0deg");
      shellRef.current?.style.setProperty(
        "--hero-horn-flip",
        getRestingHornFlip(shellRef.current),
      );
      shellRef.current?.style.setProperty(
        "--hero-horn-flip-offset-x",
        getRestingHornFlipOffsetX(shellRef.current),
      );
      shellRef.current?.style.setProperty(
        "--hero-horn-flip-offset-y",
        getRestingHornFlipOffsetY(shellRef.current),
      );
      resetEyePosition(leftEyeRef.current);
      resetEyePosition(rightEyeRef.current);
    };

    const handleVisibilityChange = () => {
      isPageVisible = document.visibilityState === "visible";

      if (isPageVisible) {
        scheduleMotion();
        return;
      }

      resetMotion();
    };

    scheduleMotion();

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("blur", resetMotion);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("blur", resetMotion);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <div
      ref={shellRef}
      className={className ? `hero-avatar-shell ${className}` : "hero-avatar-shell"}
      role={isInteractive ? "button" : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-label={isInteractive ? "Show mascot greeting" : undefined}
      onClick={isInteractive ? startGreeting : undefined}
      onMouseEnter={() => {
        if (isInteractive && showGreetingOnHover) {
          startGreeting();
        }
      }}
      onFocus={() => {
        if (isInteractive && showGreetingOnHover) {
          startGreeting();
        }
      }}
      onKeyDown={(event) => {
        if (!isInteractive) {
          return;
        }

        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          startGreeting();
        }
      }}
      style={style}
    >
      {greetingText ? (
        <div
          aria-hidden={!isGreetingVisible}
          className={
            isGreetingVisible
              ? "hero-avatar-greeting hero-avatar-greeting-visible"
              : "hero-avatar-greeting"
          }
        >
          <span className="hero-avatar-greeting-text">
            {displayedGreeting ? <LocalizedText text={displayedGreeting} /> : "\u00a0"}
          </span>
          <span className="hero-avatar-greeting-dots" aria-hidden="true">
            <span className={isTypingGreeting ? "typing-dot-active" : ""} />
            <span className={isTypingGreeting ? "typing-dot-active" : ""} />
            <span className={isTypingGreeting ? "typing-dot-active" : ""} />
          </span>
        </div>
      ) : null}

      <div className="absolute rounded-full pointer-events-none"
        style={{
          inset: "18% 8% 2% 8%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.26)} 0%, transparent 66%)`,
          filter: "blur(18px)",
          transform:
            "translate3d(var(--avatar-glow-x, 0px), var(--avatar-glow-y, 0px), 0)",
          transition: "transform 0.22s ease-out",
        }}
      />

      <div className="hero-avatar-drift">
        <div className="hero-avatar-orb">
          <div className="hero-avatar-orb-track">
            <div className="hero-avatar-horn-wrap" aria-hidden="true">
              {hornVisible ? (
                <Image
                  src={getPublicAssetUrl("/mascot/horn.svg")}
                  alt="Kon Neak mascot horn"
                  width={92}
                  height={92}
                  sizes="(max-width: 720px) 80px, (max-width: 1100px) 84px, 92px"
                  priority
                  className="hero-avatar-horn"
                  draggable={false}
                  onError={() => setHornVisible(false)}
                />
              ) : (
                <svg
                  className="hero-avatar-horn-fallback"
                  viewBox="0 0 124 166"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id={hornFillId}
                      x1="30"
                      y1="146"
                      x2="92"
                      y2="18"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0" stopColor="#ff3b14" />
                      <stop offset="0.55" stopColor="#ff7021" />
                      <stop offset="1" stopColor="#ffd4ad" />
                    </linearGradient>
                    <linearGradient
                      id={hornAccentId}
                      x1="24"
                      y1="126"
                      x2="86"
                      y2="18"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
                      <stop offset="1" stopColor="#ffffff" stopOpacity="0.08" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M59 158C59 126 54 100 44 81C34 62 31 42 39 23C44 12 52 3 63 0C58 18 62 34 77 47C96 64 105 85 102 108C99 130 84 144 75 157H59Z"
                    fill={`url(#${hornFillId})`}
                  />
                  <path
                    d="M56 152C56 122 51 99 44 84C58 90 71 90 81 84C90 79 98 68 101 53C106 72 103 92 94 109C86 126 73 138 66 158"
                    stroke={`url(#${hornAccentId})`}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M48 80C59 84 70 83 79 76C87 70 92 61 93 49"
                    stroke="white"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M58 34C64 45 73 51 84 54"
                    stroke="white"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>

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
    </div>
  );
}
