import { GuideMascotStyles } from "@/components/GuideMascotStyles";

export function MonitorFeaturePageStyles() {
  return (
    <>
      <GuideMascotStyles />
      <style>{`
      @keyframes monitor-page-fade-in {
        0% {
          opacity: 0;
        }
        100% {
          opacity: 1;
        }
      }

      @keyframes monitor-page-reveal {
        0% {
          opacity: 0;
          transform: translate3d(0, 28px, 0) scale(.988);
          filter: blur(12px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes monitor-float {
        0%, 100% {
          transform: translate3d(0, 0, 0);
        }
        50% {
          transform: translate3d(0, -8px, 0);
        }
      }

      @keyframes monitor-soft-pulse {
        0%, 100% {
          opacity: .5;
          transform: scale(1);
        }
        50% {
          opacity: 1;
          transform: scale(1.06);
        }
      }

      @keyframes monitor-chart-glow {
        0%, 100% {
          opacity: .72;
          filter: brightness(.96);
        }
        50% {
          opacity: 1;
          filter: brightness(1.08);
        }
      }

      @keyframes monitor-log-caret {
        0%, 45% {
          opacity: 1;
        }
        55%, 100% {
          opacity: 0;
        }
      }

      .monitor-feature-shell {
        animation: monitor-page-fade-in .4s ease-out both;
      }

      .monitor-feature-reveal {
        opacity: 0;
        transform: translate3d(0, 22px, 0) scale(.992);
        filter: blur(8px);
        transition:
          opacity .58s cubic-bezier(.16, 1, .3, 1),
          transform .58s cubic-bezier(.16, 1, .3, 1),
          filter .58s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--monitor-reveal-delay, 0ms);
      }

      .monitor-feature-reveal.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .monitor-hero-title {
        text-wrap: balance;
      }

      .monitor-hero-title-line {
        display: block;
        line-height: 1.02;
      }

      .monitor-hero-title-line + .monitor-hero-title-line {
        margin-top: .05em;
      }

      .monitor-hero-title-accent {
        width: fit-content;
        background-clip: text !important;
        -webkit-background-clip: text !important;
        color: transparent !important;
        -webkit-text-fill-color: transparent;
        filter: drop-shadow(0 12px 24px rgb(var(--brand-primary-rgb) / .16));
      }

      .monitor-preview-stage {
        position: relative;
        isolation: isolate;
        min-height: 670px;
        width: min(100%, 1280px);
        margin: 0 auto;
      }

      .monitor-preview-stage::before {
        content: "";
        position: absolute;
        left: 50%;
        top: 44%;
        width: min(88vw, 980px);
        height: 360px;
        transform: translate(-50%, -50%);
        border-radius: 999px;
        background: radial-gradient(circle, rgb(var(--brand-primary-rgb) / .16) 0%, rgb(var(--brand-primary-rgb) / .08) 34%, transparent 76%);
        filter: blur(22px);
        pointer-events: none;
        z-index: 0;
      }

      .monitor-preview-board,
      .monitor-preview-mini-card,
      .monitor-pillar-card,
      .monitor-log-info-card,
      .monitor-log-window {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }

      .monitor-preview-board::before,
      .monitor-preview-mini-card::before,
      .monitor-pillar-card::before,
      .monitor-log-info-card::before,
      .monitor-log-window::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 82% 18%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 22%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .monitor-preview-board > *,
      .monitor-preview-mini-card > *,
      .monitor-pillar-card > *,
      .monitor-log-info-card > *,
      .monitor-log-window > * {
        position: relative;
        z-index: 1;
      }

      .monitor-preview-board {
        animation: monitor-float 5.6s ease-in-out infinite;
      }

      .monitor-preview-mini-card {
        position: absolute;
        z-index: 3;
        backdrop-filter: blur(16px);
        transition:
          transform .34s cubic-bezier(.22, 1, .36, 1),
          box-shadow .28s ease,
          border-color .28s ease;
      }

      .monitor-preview-mini-card[data-position="leftTop"] {
        top: 24%;
        left: -13%;
      }

      .monitor-preview-mini-card[data-position="leftMiddle"] {
        top: 39%;
        left: -13%;
      }

      .monitor-preview-mini-card[data-position="leftBottom"] {
        top: 54.5%;
        left: -13%;
      }

      .monitor-preview-orb {
        animation: monitor-soft-pulse 3s ease-in-out infinite;
      }

      .monitor-preview-chart-line,
      .monitor-preview-sparkline {
        animation: monitor-chart-glow 4.2s ease-in-out infinite;
      }

      .monitor-pillar-layout {
        position: relative;
      }

      .monitor-pillar-grid {
        position: relative;
        --monitor-pillar-center-x: 48%;
        --monitor-pillar-center-y: 50%;
        --monitor-pillar-mascot-offset-x: -160px;
        --monitor-pillar-mascot-offset-y: -160px;
        --monitor-pillar-light-offset-x: -80px;
        --monitor-pillar-light-offset-y: -80px;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 28px 56px;
        align-items: stretch;
        min-height: 650px;
      }

      .monitor-pillar-grid::before,
      .monitor-pillar-grid::after {
        content: "";
        position: absolute;
        pointer-events: none;
        z-index: 0;
      }

      .monitor-pillar-grid::before {
        left: var(--monitor-pillar-center-x);
        top: var(--monitor-pillar-center-y);
        width: 1px;
        height: 64%;
        transform: translate(-50%, -50%);
        background: linear-gradient(180deg, rgb(var(--brand-primary-rgb) / .02) 0%, rgb(var(--brand-primary-rgb) / .34) 48%, rgb(var(--brand-primary-rgb) / .02) 100%);
      }

      .monitor-pillar-grid::after {
        top: var(--monitor-pillar-center-y);
        left: var(--monitor-pillar-center-x);
        width: 64%;
        height: 1px;
        transform: translate(-50%, -50%);
        background: linear-gradient(90deg, rgb(var(--brand-primary-rgb) / .02) 0%, rgb(var(--brand-primary-rgb) / .34) 48%, rgb(var(--brand-primary-rgb) / .02) 100%);
      }

      .monitor-pillar-core {
        position: absolute;
        left: var(--monitor-pillar-center-x);
        top: var(--monitor-pillar-center-y);
        width: 170px;
        height: 170px;
        transform: translate(-50%, -50%);
        border-radius: 999px;
        z-index: 2;
        animation: monitor-soft-pulse 2.8s ease-in-out infinite;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: visible;
        isolation: isolate;
      }

      .monitor-pillar-core::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background:
          radial-gradient(circle, rgb(255 255 255 / .94) 0%, rgb(var(--brand-primary-rgb) / .16) 26%, rgb(var(--brand-primary-rgb) / .46) 46%, rgb(var(--brand-primary-rgb) / .08) 74%, transparent 100%);
        box-shadow:
          0 0 0 26px rgb(var(--brand-primary-rgb) / .05),
          0 0 66px rgb(var(--brand-primary-rgb) / .12);
        transform: translate(var(--monitor-pillar-light-offset-x), var(--monitor-pillar-light-offset-y));
        z-index: 0;
        pointer-events: none;
      }

      .monitor-pillar-core-glow,
      .monitor-pillar-core-ring {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        z-index: 0;
      }

      .monitor-pillar-core-glow {
        inset: -30px;
        background:
          radial-gradient(circle, rgb(var(--brand-primary-rgb) / .26) 0%, rgb(var(--brand-primary-rgb) / .12) 38%, transparent 70%);
        filter: blur(16px);
        transform: translate(var(--monitor-pillar-light-offset-x), var(--monitor-pillar-light-offset-y));
      }

      .monitor-pillar-core-ring {
        inset: 20px;
        border: 1px solid rgb(255 255 255 / .4);
        box-shadow:
          0 0 0 1px rgb(var(--brand-primary-rgb) / .18),
          0 0 0 22px rgb(var(--brand-primary-rgb) / .04);
        transform: translate(var(--monitor-pillar-light-offset-x), var(--monitor-pillar-light-offset-y));
      }

      .monitor-pillar-core-ring-secondary {
        inset: 6px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .08);
        box-shadow: none;
      }

      .monitor-pillar-guide.hero-avatar-shell {
        --avatar-shell-size: 130px;
        --avatar-orb-size: 92px;
        --avatar-horn-top: -42px;
        --avatar-horn-left: 20px;
        --avatar-horn-width: 52px;
        --avatar-eye-top: 34px;
        --avatar-eye-width: 20px;
        --avatar-eye-height: 26px;
        --avatar-eye-side: 19px;
        --avatar-pupil-width: 8px;
        --avatar-pupil-height: 11px;
        position: relative;
        z-index: 3;
        cursor: default;
        pointer-events: none;
        margin-top: var(--monitor-pillar-mascot-offset-y);
        margin-left: var(--monitor-pillar-mascot-offset-x);
        filter: drop-shadow(0 10px 16px rgb(var(--brand-primary-rgb) / .1));
      }

      .monitor-pillar-guide .hero-avatar-drift {
        transform: none !important;
      }

      .monitor-pillar-guide .hero-avatar-orb {
        box-shadow:
          0 10px 18px rgb(var(--brand-primary-rgb) / .12),
          inset 0 0 0 1px rgb(255 255 255 / .1);
        animation: none !important;
      }

      .monitor-pillar-card {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        text-align: center;
        border: none !important;
        background: transparent !important;
        box-shadow: none !important;
        overflow: visible;
        isolation: auto;
        transition:
          transform .34s cubic-bezier(.22, 1, .36, 1),
          border-color .28s ease,
          box-shadow .28s ease;
      }

      .monitor-pillar-card::before {
        display: none;
      }

      .monitor-pillar-card[data-pillar-position="metrics"],
      .monitor-pillar-card[data-pillar-position="visualization"] {
        padding-top: 0;
      }

      .monitor-pillar-card[data-pillar-position="alerts"],
      .monitor-pillar-card[data-pillar-position="logs"] {
        padding-top: 6px;
      }

      .monitor-log-shell {
        display: grid;
        grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
        gap: 28px;
        align-items: center;
      }

      .monitor-log-window {
        min-height: 360px;
      }

      .monitor-log-line:last-child .monitor-log-caret {
        display: inline-block;
        animation: monitor-log-caret 1s steps(1, end) infinite;
      }

      .monitor-preview-center {
        position: relative;
        z-index: 2;
        width: min(70vw, 860px);
        margin: 0 auto;
      }

      .monitor-preview-alert-panel {
        position: absolute;
        top: 4%;
        right: -15%;
        width: min(28vw, 352px);
        z-index: 3;
      }

      .monitor-preview-uptime-panel {
        position: absolute;
        right: -15%;
        bottom: -10%;
        width: min(34vw, 470px);
        z-index: 3;
      }

      .monitor-preview-dock {
        position: absolute;
        left: 50%;
        bottom: -3%;
        transform: translateX(-50%);
        z-index: 3;
      }

      .monitor-preview-alert-panel::after,
      .monitor-preview-uptime-panel::after {
        content: "";
        position: absolute;
        left: -26px;
        top: 12%;
        width: 122px;
        height: 72%;
        border-radius: 999px;
        background: radial-gradient(circle, rgb(21 16 13 / .34) 0%, rgb(21 16 13 / .18) 46%, transparent 76%);
        filter: blur(15px);
        pointer-events: none;
        z-index: 1;
      }

      .monitor-preview-alert-panel > *,
      .monitor-preview-uptime-panel > * {
        position: relative;
        z-index: 2;
      }

      @media (hover: hover) and (pointer: fine) {
        .monitor-preview-mini-card:hover,
        .monitor-pillar-card:hover,
        .monitor-log-info-card:hover,
        .monitor-log-window:hover {
          transform: translateY(-6px);
          box-shadow: 0 20px 36px rgb(var(--app-shadow-rgb) / .14);
          border-color: rgb(var(--brand-primary-rgb) / .28) !important;
        }
      }

      @media (max-width: 1080px) {
        .monitor-preview-center {
          width: min(68vw, 760px);
        }

        .monitor-preview-alert-panel {
          width: min(30vw, 324px);
        }

        .monitor-preview-uptime-panel {
          width: min(34vw, 420px);
        }

        .monitor-log-shell {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 960px) {
        .monitor-preview-stage {
          display: grid;
          gap: 18px;
          min-height: 0;
          width: 100%;
        }

        .monitor-preview-mini-card {
          position: relative !important;
          inset: auto !important;
          max-width: none !important;
        }

        .monitor-preview-center,
        .monitor-preview-alert-panel,
        .monitor-preview-uptime-panel {
          position: relative;
          width: 100%;
          right: auto;
          top: auto;
          bottom: auto;
          margin: 0;
        }

        .monitor-preview-alert-panel::after,
        .monitor-preview-uptime-panel::after {
          display: none;
        }

        .monitor-preview-mini-card-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .monitor-preview-dock {
          position: relative;
          left: auto;
          bottom: auto;
          transform: none;
          justify-self: center;
          margin-top: 12px;
        }

        .monitor-pillar-grid {
          gap: 26px;
          min-height: 0;
        }
      }

      @media (max-width: 700px) {
        .monitor-pillar-grid {
          grid-template-columns: 1fr;
          gap: 24px;
          min-height: 0;
        }

        .monitor-pillar-grid::before,
        .monitor-pillar-grid::after,
        .monitor-pillar-core {
          display: none;
        }

        .monitor-preview-mini-card-grid {
          grid-template-columns: 1fr;
        }

        .monitor-preview-dock {
          margin-top: 6px;
        }

        .monitor-log-window {
          min-height: 320px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .monitor-feature-shell,
        .monitor-feature-reveal,
        .monitor-preview-board,
        .monitor-preview-mini-card,
        .monitor-preview-orb,
        .monitor-preview-chart-line,
        .monitor-preview-sparkline,
        .monitor-pillar-core,
        .monitor-pillar-card,
        .monitor-log-info-card,
        .monitor-log-window,
        .monitor-log-caret {
          animation: none !important;
          transition: none !important;
          transform: none !important;
          filter: none !important;
        }
      }
    `}</style>
    </>
  );
}
