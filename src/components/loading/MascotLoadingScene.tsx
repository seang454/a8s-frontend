"use client";

import { LoaderCircle } from "lucide-react";
import { GuideMascotStyles } from "@/components/GuideMascotStyles";
import { LocalizedText } from "@/components/LocalizedText";
import { GuideMascot } from "@/components/home";
import { borderRadius } from "@/styles/border";
import { withBrandOpacity, withThemeOpacity } from "@/styles/colors";

type MascotLoadingTone = "default" | "dashboard" | "sign-out";

type MascotLoadingSceneProps = {
  className?: string;
  description?: string;
  status?: string;
  title?: string;
  tone?: MascotLoadingTone;
};

const defaultStatusByTone: Record<MascotLoadingTone, string> = {
  default: "Almost ready",
  dashboard: "Opening dashboard",
  "sign-out": "Signing out securely",
};

function getLoadingAccent(tone: MascotLoadingTone) {
  if (tone === "sign-out") {
    return withBrandOpacity("secondary", 0.9);
  }

  return withBrandOpacity("primary", 0.9);
}

export function MascotLoadingScene({
  className,
  description,
  status,
  title = "Loading...",
  tone = "default",
}: MascotLoadingSceneProps) {
  const currentStatus = status ?? defaultStatusByTone[tone];
  const accentColor = getLoadingAccent(tone);

  return (
    <section
      className={
        className ? `mascot-loading-scene ${className}` : "mascot-loading-scene"
      }
      style={{
        width: "min(100%, 430px)",
        display: "grid",
        justifyItems: "center",
        gap: 15,
        textAlign: "center",
      }}
    >
      <GuideMascotStyles />
      <style>{`
        @keyframes mascot-loading-enter {
          from { opacity: 0; transform: translateY(10px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes mascot-loading-phone-float {
          0%, 100% { transform: translateX(-50%) translateY(0) rotate(8deg); }
          50% { transform: translateX(-50%) translateY(-5px) rotate(11deg); }
        }

        @keyframes mascot-loading-hand-left {
          0%, 100% { transform: translate(-1px, 0) rotate(-7deg); }
          50% { transform: translate(1px, -2px) rotate(-2deg); }
        }

        @keyframes mascot-loading-hand-right {
          0%, 100% { transform: translate(1px, 0) rotate(7deg); }
          50% { transform: translate(-1px, -2px) rotate(2deg); }
        }

        .mascot-loading-scene {
          --mascot-phone-frame-top: #1f2937;
          --mascot-phone-frame-bottom: #05070b;
          --mascot-phone-rim: rgb(255 255 255 / .16);
          --mascot-phone-screen-top: #f8fafc;
          --mascot-phone-screen-bottom: #eef4fb;
          --mascot-phone-screen-border: rgb(15 23 42 / .08);
          --mascot-phone-hardware: rgb(255 255 255 / .34);
          animation: mascot-loading-enter .34s ease-out both;
        }

        html[data-theme="light"] .mascot-loading-scene {
          --mascot-phone-frame-top: #27313f;
          --mascot-phone-frame-bottom: #070b12;
          --mascot-phone-rim: rgb(15 23 42 / .88);
          --mascot-phone-screen-top: #ffffff;
          --mascot-phone-screen-bottom: #f7fafc;
          --mascot-phone-screen-border: rgb(15 23 42 / .1);
          --mascot-phone-hardware: rgb(255 255 255 / .38);
        }

        html[data-theme="dark"] .mascot-loading-scene {
          --mascot-phone-frame-top: #202835;
          --mascot-phone-frame-bottom: #030507;
          --mascot-phone-rim: rgb(255 255 255 / .18);
          --mascot-phone-screen-top: #fbfdff;
          --mascot-phone-screen-bottom: #eaf0f7;
          --mascot-phone-screen-border: rgb(255 255 255 / .14);
          --mascot-phone-hardware: rgb(255 255 255 / .42);
        }

        .mascot-loading-title {
          font-size: clamp(1.05rem, 2.4vw, 1.25rem);
          line-height: 1.45;
          color: ${withThemeOpacity("text", 0.62)};
        }

        .mascot-loading-description {
          max-width: 330px;
          font-size: clamp(.86rem, 1.8vw, .95rem);
          line-height: 1.65;
          color: ${withThemeOpacity("text", 0.48)};
        }

        .mascot-loading-stage {
          position: relative;
          width: clamp(138px, 19vw, 170px);
          height: clamp(140px, 19vw, 174px);
          display: grid;
          place-items: center;
          isolation: isolate;
        }

        .mascot-loading-halo {
          position: absolute;
          inset: 20% 6% 0;
          border-radius: ${borderRadius.circle};
          background:
            radial-gradient(circle, ${withBrandOpacity("primary", 0.22)} 0%, transparent 66%),
            radial-gradient(circle at 66% 48%, ${withBrandOpacity("secondary", 0.14)} 0%, transparent 52%);
          filter: blur(18px);
          opacity: .82;
          z-index: -1;
        }

        .mascot-loading-avatar.hero-avatar-shell {
          --avatar-shell-size: clamp(118px, 16vw, 148px);
          --avatar-orb-size: calc(var(--avatar-shell-size) * .74);
          --avatar-horn-top: calc(var(--avatar-shell-size) * -.33);
          --avatar-horn-left: calc(var(--avatar-shell-size) * .19);
          --avatar-horn-width: calc(var(--avatar-shell-size) * .43);
          --avatar-eye-top: calc(var(--avatar-shell-size) * .285);
          --avatar-eye-width: calc(var(--avatar-shell-size) * .16);
          --avatar-eye-height: calc(var(--avatar-shell-size) * .21);
          --avatar-eye-side: calc(var(--avatar-shell-size) * .18);
          --avatar-pupil-width: calc(var(--avatar-shell-size) * .066);
          --avatar-pupil-height: calc(var(--avatar-shell-size) * .086);
          cursor: default;
          pointer-events: none;
        }

        .mascot-loading-avatar .hero-avatar-orb {
          box-shadow:
            0 18px 34px ${withBrandOpacity("primary", 0.13)},
            inset 0 0 0 1px rgb(255 255 255 / .12);
        }

        .mascot-loading-phone {
          position: absolute;
          left: 54%;
          bottom: clamp(34px, 4.8vw, 44px);
          width: clamp(44px, 6.2vw, 56px);
          height: clamp(72px, 9.2vw, 88px);
          display: grid;
          place-items: center;
          border-radius: clamp(13px, 2vw, 18px);
          border: 2px solid var(--mascot-phone-rim);
          background:
            linear-gradient(150deg, var(--mascot-phone-frame-top) 0%, var(--mascot-phone-frame-bottom) 100%);
          box-shadow:
            0 20px 36px ${withThemeOpacity("shadow", 0.18)},
            0 0 0 1px ${withThemeOpacity("text", 0.08)},
            inset 0 1px 0 rgb(255 255 255 / .18);
          animation: mascot-loading-phone-float 2.1s ease-in-out infinite;
          transform-origin: 50% 84%;
          z-index: 5;
        }

        .mascot-loading-phone-screen {
          position: absolute;
          inset: 9px 5px 8px;
          display: grid;
          place-items: center;
          overflow: hidden;
          border-radius: clamp(9px, 1.5vw, 13px);
          border: 1px solid var(--mascot-phone-screen-border);
          background:
            radial-gradient(circle at 50% 36%, ${withBrandOpacity("primary", 0.18)} 0%, transparent 48%),
            linear-gradient(180deg, var(--mascot-phone-screen-top) 0%, var(--mascot-phone-screen-bottom) 100%);
        }

        .mascot-loading-phone-screen::before {
          content: "";
          position: absolute;
          inset: -35% -20% auto;
          height: 56%;
          background: linear-gradient(110deg, transparent 0%, rgb(255 255 255 / .18) 48%, transparent 100%);
          transform: rotate(-18deg);
        }

        .mascot-loading-phone-speaker {
          position: absolute;
          top: 4px;
          left: 50%;
          width: 14px;
          height: 2px;
          border-radius: ${borderRadius.pill};
          background: var(--mascot-phone-hardware);
          transform: translateX(-50%);
          z-index: 2;
        }

        .mascot-loading-phone-home {
          position: absolute;
          bottom: 3px;
          left: 50%;
          width: 16px;
          height: 2px;
          border-radius: ${borderRadius.pill};
          background: var(--mascot-phone-hardware);
          transform: translateX(-50%);
          z-index: 2;
        }

        .mascot-loading-phone-spinner {
          position: relative;
          z-index: 2;
          color: ${accentColor};
          filter: drop-shadow(0 4px 8px ${withBrandOpacity("primary", 0.18)});
        }

        .mascot-loading-phone-dots {
          position: absolute;
          left: 50%;
          bottom: clamp(10px, 1.6vw, 14px);
          display: inline-flex;
          gap: 3px;
          transform: translateX(-50%);
          z-index: 2;
        }

        .mascot-loading-phone-dots span {
          width: 3px;
          height: 3px;
          border-radius: ${borderRadius.circle};
          background: ${withBrandOpacity("primary", 0.34)};
        }

        .mascot-loading-phone-dots span:nth-child(2) {
          background: ${accentColor};
          box-shadow: 0 0 10px ${withBrandOpacity("primary", 0.2)};
        }

        .mascot-loading-hand {
          position: absolute;
          bottom: clamp(58px, 7vw, 69px);
          width: clamp(19px, 2.5vw, 23px);
          height: clamp(19px, 2.5vw, 23px);
          border-radius: ${borderRadius.circle};
          background: linear-gradient(135deg, ${withBrandOpacity("primary", 0.95)}, ${withBrandOpacity("secondary", 0.9)});
          box-shadow: 0 8px 14px ${withBrandOpacity("primary", 0.12)};
          z-index: 6;
        }

        .mascot-loading-hand-left {
          left: calc(54% - clamp(31px, 4.3vw, 38px));
          animation: mascot-loading-hand-left 2.1s ease-in-out infinite;
        }

        .mascot-loading-hand-right {
          right: calc(46% - clamp(31px, 4.3vw, 38px));
          animation: mascot-loading-hand-right 2.1s ease-in-out infinite;
        }

        .mascot-loading-status {
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 0 15px;
          border-radius: ${borderRadius.pill};
          border: 1px solid ${withThemeOpacity("text", 0.07)};
          background: ${withThemeOpacity("surfaceStrong", 0.52)};
          color: ${withThemeOpacity("text", 0.64)};
          box-shadow: 0 12px 30px ${withThemeOpacity("shadow", 0.06)};
        }

        .mascot-loading-status svg {
          color: ${accentColor};
        }

        @media (max-width: 520px) {
          .mascot-loading-scene {
            gap: 13px;
          }

          .mascot-loading-description {
            max-width: 260px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .mascot-loading-scene,
          .mascot-loading-phone,
          .mascot-loading-hand-left,
          .mascot-loading-hand-right {
            animation: none !important;
          }
        }
      `}</style>

      <div className="grid justify-items-center gap-1.5">
        <p className="mascot-loading-title type-body weight-medium m-0">
          <LocalizedText text={title} />
        </p>
        {description ? (
          <p className="mascot-loading-description type-body m-0">
            <LocalizedText text={description} />
          </p>
        ) : null}
      </div>

      <div className="mascot-loading-stage" aria-hidden="true">
        <span className="mascot-loading-halo" />
        <GuideMascot className="mascot-loading-avatar" />
        <span className="mascot-loading-hand mascot-loading-hand-left" />
        <span className="mascot-loading-hand mascot-loading-hand-right" />
        <span className="mascot-loading-phone">
          <span className="mascot-loading-phone-speaker" />
          <span className="mascot-loading-phone-screen">
            <LoaderCircle
              aria-hidden="true"
              className="mascot-loading-phone-spinner animate-spin"
              size={19}
              strokeWidth={2.25}
            />
            <span className="mascot-loading-phone-dots">
              <span />
              <span />
              <span />
            </span>
          </span>
          <span className="mascot-loading-phone-home" />
        </span>
      </div>

      {currentStatus ? (
        <div className="mascot-loading-status type-caption weight-bold">
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin"
            size={15}
            strokeWidth={2.3}
          />
          <LocalizedText text={currentStatus} />
        </div>
      ) : null}
    </section>
  );
}
