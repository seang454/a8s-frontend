export function MonitorFeaturePageStyles() {
  return (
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
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 26px 28px;
        align-items: stretch;
      }

      .monitor-pillar-grid::before,
      .monitor-pillar-grid::after {
        content: "";
        position: absolute;
        pointer-events: none;
        z-index: 0;
      }

      .monitor-pillar-grid::before {
        left: 50%;
        top: 18%;
        width: 1px;
        height: 64%;
        transform: translateX(-50%);
        background: linear-gradient(180deg, rgb(var(--brand-primary-rgb) / .08) 0%, rgb(var(--brand-primary-rgb) / .18) 48%, rgb(var(--brand-primary-rgb) / .08) 100%);
      }

      .monitor-pillar-grid::after {
        top: 50%;
        left: 15%;
        width: 70%;
        height: 1px;
        transform: translateY(-50%);
        background: linear-gradient(90deg, rgb(var(--brand-primary-rgb) / .08) 0%, rgb(var(--brand-primary-rgb) / .18) 48%, rgb(var(--brand-primary-rgb) / .08) 100%);
      }

      .monitor-pillar-core {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 58px;
        height: 58px;
        transform: translate(-50%, -50%);
        border-radius: 999px;
        background:
          radial-gradient(circle, rgb(255 255 255 / .8) 0%, rgb(var(--brand-primary-rgb) / .18) 22%, rgb(var(--brand-primary-rgb) / .8) 48%, rgb(var(--brand-primary-rgb) / .12) 72%, transparent 100%);
        box-shadow:
          0 0 0 12px rgb(var(--brand-primary-rgb) / .08),
          0 0 26px rgb(var(--brand-primary-rgb) / .22);
        z-index: 1;
        animation: monitor-soft-pulse 2.8s ease-in-out infinite;
      }

      .monitor-pillar-card {
        transition:
          transform .34s cubic-bezier(.22, 1, .36, 1),
          border-color .28s ease,
          box-shadow .28s ease;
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
          gap: 18px;
        }
      }

      @media (max-width: 700px) {
        .monitor-pillar-grid {
          grid-template-columns: 1fr;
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
  );
}
