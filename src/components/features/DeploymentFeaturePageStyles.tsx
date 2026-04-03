import { GuideMascotStyles } from "@/components/GuideMascotStyles";

export function DeploymentFeaturePageStyles() {
  return (
    <>
      <GuideMascotStyles />
      <style>{`
      @keyframes deployment-page-shell-in {
        0% { opacity: 0; }
        100% { opacity: 1; }
      }

      @keyframes deployment-page-grid-in {
        0% {
          opacity: 0;
          transform: scale(1.03);
          filter: blur(12px);
        }
        100% {
          opacity: 1;
          transform: scale(1);
          filter: blur(0);
        }
      }

      @keyframes deployment-page-orb-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 28px, 0) scale(.92);
          filter: blur(24px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes deployment-page-stage-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 34px, 0) scale(.99);
          filter: blur(16px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes deployment-page-reveal {
        0% {
          opacity: 0;
          transform: translate3d(0, 20px, 0) scale(.992);
          filter: blur(10px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes deployment-accent-pulse {
        0%, 100% {
          filter: drop-shadow(0 10px 18px rgb(var(--brand-primary-rgb) / .14));
        }
        50% {
          filter: drop-shadow(0 16px 24px rgb(var(--brand-primary-rgb) / .2));
        }
      }

      @keyframes deployment-panel-glow {
        0%, 100% {
          opacity: .36;
          transform: translate3d(0, 0, 0) scale(1);
        }
        50% {
          opacity: .58;
          transform: translate3d(0, -2px, 0) scale(1.01);
        }
      }

      @keyframes deployment-status-dot {
        0%, 100% {
          transform: scale(1);
          opacity: .82;
        }
        50% {
          transform: scale(1.12);
          opacity: 1;
        }
      }

      @keyframes deployment-terminal-scan {
        0% {
          transform: translateY(-100%);
        }
        100% {
          transform: translateY(100%);
        }
      }

      .deployment-page-shell {
        animation: deployment-page-shell-in .36s ease-out both;
      }

      .deployment-page-grid {
        animation: deployment-page-grid-in .72s cubic-bezier(.16, 1, .3, 1) .03s both;
        transform-origin: center top;
        will-change: opacity, transform, filter;
      }

      .deployment-page-orb {
        animation: deployment-page-orb-in .8s cubic-bezier(.16, 1, .3, 1) both;
        will-change: opacity, transform, filter;
      }

      .deployment-page-stage {
        animation: deployment-page-stage-in .76s cubic-bezier(.16, 1, .3, 1) .04s both;
        transform-origin: center top;
        will-change: opacity, transform, filter;
      }

      .deployment-page-reveal {
        opacity: 0;
        transform: translate3d(0, 20px, 0) scale(.992);
        filter: blur(8px);
        transition:
          opacity .52s cubic-bezier(.16, 1, .3, 1),
          transform .52s cubic-bezier(.16, 1, .3, 1),
          filter .52s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--deployment-reveal-delay, 0ms);
        will-change: opacity, transform, filter;
      }

      .deployment-page-reveal.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .deployment-title-accent {
        width: fit-content;
        background-clip: text !important;
        -webkit-background-clip: text !important;
        color: transparent !important;
        -webkit-text-fill-color: transparent;
        animation: deployment-accent-pulse 3.8s ease-in-out infinite;
      }

      .deployment-section-head h1,
      .deployment-section-head h2,
      .deployment-section-head h3,
      .deployment-section-head h4,
      .deployment-section-head p {
        text-wrap: balance;
      }

      .deployment-feature-hero-head {
        position: relative;
        z-index: 2;
      }

      .deployment-feature-section-shell {
        position: relative;
        isolation: isolate;
      }

      .deployment-feature-section-shell > * {
        position: relative;
        z-index: 1;
      }

      .deployment-feature-section-shell::before,
      .deployment-feature-section-shell::after {
        content: "";
        position: absolute;
        pointer-events: none;
        z-index: 0;
      }

      .deployment-feature-section-preview::before {
        left: 4%;
        right: 4%;
        top: 8%;
        height: 54%;
        border-radius: 999px;
        background:
          radial-gradient(circle at 18% 52%, rgb(var(--brand-primary-rgb) / .18) 0%, transparent 22%),
          radial-gradient(circle at 82% 20%, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 18%);
        filter: blur(28px);
        opacity: .8;
      }

      .deployment-feature-section-steps::before {
        left: 3%;
        bottom: 6%;
        width: 34%;
        height: 120px;
        border-radius: 999px;
        background: radial-gradient(circle, rgb(var(--brand-primary-rgb) / .18) 0%, transparent 70%);
        filter: blur(32px);
        opacity: .75;
      }

      .deployment-feature-section-steps::after {
        right: 6%;
        top: 10%;
        width: 22%;
        height: 110px;
        border-radius: 999px;
        background: radial-gradient(circle, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 72%);
        filter: blur(28px);
        opacity: .6;
      }

      .deployment-feature-section-logs::before {
        left: 12%;
        right: 12%;
        bottom: 2%;
        height: 140px;
        border-radius: 999px;
        background:
          radial-gradient(circle at 24% 40%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 26%),
          radial-gradient(circle at 78% 58%, rgb(var(--brand-secondary-rgb) / .1) 0%, transparent 22%);
        filter: blur(30px);
        opacity: .7;
      }

      .deployment-hero-cta {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }

      .deployment-hero-cta::before {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(115deg, transparent 18%, rgb(255 255 255 / .2) 48%, transparent 80%);
        transform: translateX(-140%);
        transition: transform .56s ease;
        pointer-events: none;
        z-index: 0;
      }

      .deployment-hero-cta:hover::before {
        transform: translateX(140%);
      }

      .deployment-preview-shell,
      .deployment-step-card,
      .deployment-log-window {
        position: relative;
        isolation: isolate;
      }

      .deployment-preview-shell::before,
      .deployment-step-card::before,
      .deployment-log-window::before {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 0;
      }

      .deployment-preview-shell::before {
        background:
          radial-gradient(circle at 12% 18%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 24%),
          radial-gradient(circle at 88% 12%, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 22%);
        opacity: .9;
      }

      .deployment-preview-board {
        overflow: hidden;
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        transform: translateZ(0);
        transition:
          transform .36s cubic-bezier(.16, 1, .3, 1),
          box-shadow .36s cubic-bezier(.16, 1, .3, 1),
          border-color .36s ease;
      }

      .deployment-preview-board::before {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        border-radius: inherit;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .08) 0%, transparent 16%, transparent 74%, rgb(255 255 255 / .03) 100%),
          radial-gradient(circle at 8% 0%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 28%),
          radial-gradient(circle at 92% 100%, rgb(var(--brand-secondary-rgb) / .1) 0%, transparent 26%);
        opacity: .92;
        z-index: 0;
      }

      .deployment-preview-board:hover {
        transform: translate3d(0, -6px, 0);
        box-shadow:
          0 34px 64px rgb(var(--app-shadow-rgb) / .18),
          0 0 0 1px rgb(var(--brand-primary-rgb) / .12);
      }

      .deployment-preview-floating-badge,
      .deployment-preview-floating-dock {
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
      }

      .deployment-preview-floating-badge {
        position: relative;
        width: 124px;
        height: 124px;
        border-radius: 999px;
        display: grid;
        place-items: center;
        overflow: hidden;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .34) 0%, rgb(255 255 255 / .12) 100%),
          radial-gradient(circle at 30% 24%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 34%),
          radial-gradient(circle at 72% 72%, rgb(var(--brand-secondary-rgb) / .1) 0%, transparent 38%);
        border: 1px solid rgb(255 255 255 / .22);
        box-shadow:
          0 18px 34px rgb(var(--app-shadow-rgb) / .14),
          inset 0 1px 0 rgb(255 255 255 / .24),
          inset 0 -18px 32px rgb(255 255 255 / .04);
      }

      .deployment-preview-floating-badge::before {
        content: "";
        position: absolute;
        inset: 12px;
        border-radius: inherit;
        border: 1px solid rgb(255 255 255 / .14);
        background: linear-gradient(180deg, rgb(255 255 255 / .12) 0%, transparent 100%);
        pointer-events: none;
      }

      .deployment-preview-floating-badge::after {
        content: "";
        position: absolute;
        inset: 22px 26px auto;
        height: 18px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgb(255 255 255 / .34), rgb(255 255 255 / 0));
        opacity: .42;
        filter: blur(6px);
        pointer-events: none;
      }

      .deployment-preview-kubernetes-mark {
        position: relative;
        z-index: 1;
        width: auto;
        height: auto;
        filter:
          drop-shadow(0 8px 16px rgb(var(--app-shadow-rgb) / .18))
          drop-shadow(0 0 14px rgb(var(--brand-primary-rgb) / .08));
      }

      .deployment-preview-floating-dock {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 64px;
        padding: 10px 14px;
        border-radius: 22px;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .32) 0%, rgb(255 255 255 / .12) 100%),
          radial-gradient(circle at 0% 0%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 40%),
          radial-gradient(circle at 100% 100%, rgb(var(--brand-secondary-rgb) / .08) 0%, transparent 34%);
        border: 1px solid rgb(255 255 255 / .22);
        box-shadow:
          0 18px 32px rgb(var(--app-shadow-rgb) / .14),
          inset 0 1px 0 rgb(255 255 255 / .24),
          inset 0 -12px 24px rgb(255 255 255 / .03);
      }

      .deployment-preview-floating-dock::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .16) 0%, transparent 34%);
        pointer-events: none;
      }

      .deployment-preview-floating-dock-icon {
        width: 42px;
        height: 42px;
        border-radius: 14px;
        display: grid;
        place-items: center;
        background:
          linear-gradient(180deg, rgb(var(--app-surface-rgb) / .82) 0%, rgb(var(--app-surface-rgb) / .56) 100%);
        border: 1px solid rgb(255 255 255 / .12);
        color: var(--app-text);
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .05),
          0 8px 16px rgb(var(--app-shadow-rgb) / .08);
        transition:
          transform .28s cubic-bezier(.16, 1, .3, 1),
          box-shadow .28s ease,
          background .28s ease;
      }

      .deployment-preview-floating-dock:hover .deployment-preview-floating-dock-icon {
        transform: translateY(-2px);
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .06),
          0 12px 20px rgb(var(--app-shadow-rgb) / .1);
      }

      .deployment-preview-meta-row {
        position: relative;
        z-index: 2;
      }

      .deployment-preview-image-frame {
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .04),
          0 14px 24px rgb(var(--app-shadow-rgb) / .16);
      }

      .deployment-preview-screenshot {
        transition: transform .72s cubic-bezier(.16, 1, .3, 1);
      }

      .deployment-preview-board:hover .deployment-preview-screenshot {
        transform: scale(1.018);
      }

      .deployment-preview-meta-chip {
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        transition:
          transform .28s cubic-bezier(.16, 1, .3, 1),
          box-shadow .28s ease,
          border-color .28s ease;
      }

      .deployment-preview-meta-chip:hover {
        transform: translateY(-2px);
        box-shadow:
          0 12px 24px rgb(var(--app-shadow-rgb) / .08),
          inset 0 1px 0 rgb(255 255 255 / .1);
      }

      .deployment-preview-board::after {
        content: "";
        position: absolute;
        inset: 1px;
        pointer-events: none;
        border-radius: inherit;
        background:
          radial-gradient(circle at 72% 22%, rgb(var(--brand-primary-rgb) / .14) 0%, transparent 22%),
          linear-gradient(180deg, rgb(255 255 255 / .06) 0%, transparent 16%);
        opacity: .7;
        z-index: 0;
      }

      .deployment-dark-panel {
        position: relative;
        overflow: hidden;
      }

      .deployment-dark-panel::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 18%),
          radial-gradient(circle at 82% 20%, rgb(var(--brand-primary-rgb) / .18) 0%, transparent 24%);
        opacity: .68;
        pointer-events: none;
        z-index: 0;
      }

      .deployment-status-dot {
        animation: deployment-status-dot 1.8s ease-in-out infinite;
      }

      .deployment-step-rail {
        position: relative;
      }

      .deployment-step-rail::before {
        content: "";
        position: absolute;
        left: 8%;
        right: 8%;
        top: 22px;
        height: 1px;
        background:
          linear-gradient(90deg, transparent 0%, rgb(var(--brand-primary-rgb) / .22) 10%, rgb(var(--brand-primary-rgb) / .42) 50%, rgb(var(--brand-secondary-rgb) / .24) 90%, transparent 100%);
        pointer-events: none;
      }

      .deployment-step-card::before {
        border-radius: inherit;
        background:
          radial-gradient(circle at 50% 0%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 36%),
          linear-gradient(180deg, rgb(255 255 255 / .1) 0%, transparent 24%);
        opacity: .75;
      }

      .deployment-step-card {
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
      }

      .deployment-step-card:hover {
        transform: translate3d(0, -6px, 0);
        box-shadow:
          0 18px 36px rgb(var(--app-shadow-rgb) / .12),
          0 0 0 1px rgb(var(--brand-primary-rgb) / .1);
      }

      .deployment-step-card,
      .deployment-sidebar-item,
      .deployment-log-window,
      .deployment-dark-panel,
      .deployment-hero-cta {
        transition:
          transform .28s ease,
          box-shadow .28s ease,
          border-color .28s ease,
          background .28s ease;
      }

      .deployment-sidebar-item:hover {
        transform: translateX(4px);
      }

      .deployment-log-window::before {
        top: -140%;
        bottom: auto;
        height: 60%;
        background: linear-gradient(180deg, transparent 0%, rgb(var(--brand-primary-rgb) / .12) 50%, transparent 100%);
        animation: deployment-terminal-scan 6.4s linear infinite;
        opacity: .52;
      }

      .deployment-log-line:hover {
        color: var(--app-text);
      }

      .deployment-log-line {
        display: block;
      }

      .deployment-mini-mascot {
        pointer-events: auto;
      }

      .deployment-preview-mascot {
        position: relative;
        filter: drop-shadow(0 16px 24px rgb(var(--app-shadow-rgb) / .1));
      }

      .deployment-logs-mascot {
        position: relative;
      }

      .deployment-logs-layout {
        position: relative;
      }

      .deployment-logs-mascot-wrap {
        z-index: 2;
      }

      @media (min-width: 769px) {
        .deployment-logs-mascot-wrap {
          position: absolute !important;
          left: 0;
          bottom: 22px;
          margin-bottom: 0 !important;
        }
      }

      @media (max-width: 980px) {
        .deployment-step-rail::before {
          display: none;
        }
      }

      @media (max-width: 768px) {
        .deployment-feature-section-preview::before,
        .deployment-feature-section-steps::before,
        .deployment-feature-section-steps::after,
        .deployment-feature-section-logs::before {
          opacity: .45;
          filter: blur(24px);
        }

        .deployment-preview-meta-row {
          justify-content: center;
        }
      }

      @media (max-width: 1120px) {
        .deployment-preview-floating-badge {
          width: 106px;
          height: 106px;
        }

        .deployment-preview-floating-dock {
          min-height: 58px;
          padding: 8px 12px;
          border-radius: 20px;
        }

        .deployment-preview-floating-dock-icon {
          width: 38px;
          height: 38px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .deployment-page-shell,
        .deployment-page-grid,
        .deployment-page-orb,
        .deployment-page-stage,
        .deployment-title-accent,
        .deployment-status-dot,
        .deployment-log-window::before {
          animation: none !important;
        }

        .deployment-page-reveal {
          opacity: 1;
          transform: none;
          filter: none;
          transition: none;
        }

        .deployment-step-card,
        .deployment-sidebar-item,
        .deployment-log-window,
        .deployment-dark-panel,
        .deployment-hero-cta {
          transition: none;
        }
      }
      `}</style>
    </>
  );
}
