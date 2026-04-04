export function ArtifactFeaturePageStyles() {
  return (
    <style>{`
      @keyframes artifact-page-fade-in {
        0% { opacity: 0; }
        100% { opacity: 1; }
      }

      @keyframes artifact-float {
        0%, 100% { transform: translate3d(0, 0, 0); }
        50% { transform: translate3d(0, -8px, 0); }
      }

      @keyframes artifact-orbit {
        0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
        50% { transform: translate3d(0, -7px, 0) scale(1.04); }
      }

      @keyframes artifact-orbit-spin {
        0% { transform: translate(-50%, -50%) rotate(0deg); }
        100% { transform: translate(-50%, -50%) rotate(360deg); }
      }

      @keyframes artifact-hero-image-drift {
        0%, 100% { transform: translate3d(0, 0, 0) rotate(-2.2deg) scale(1); }
        50% { transform: translate3d(0, -10px, 0) rotate(1.6deg) scale(1.018); }
      }

      @keyframes artifact-pulse {
        0%, 100% { opacity: .82; transform: scale(1); }
        50% { opacity: 1; transform: scale(1.05); }
      }

      @keyframes artifact-cosmos-breathe {
        0%, 100% { opacity: .72; transform: translate(-50%, -50%) scale(1); }
        50% { opacity: .96; transform: translate(-50%, -50%) scale(1.04); }
      }

      @keyframes artifact-star-twinkle {
        0%, 100% { opacity: .24; transform: scale(.94); }
        50% { opacity: .9; transform: scale(1.1); }
      }

      @keyframes artifact-log-caret {
        0%, 45% { opacity: 1; }
        55%, 100% { opacity: 0; }
      }

      @keyframes artifact-log-line-enter {
        0% {
          opacity: 0;
          transform: translate3d(0, 8px, 0);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }
      }

      .artifact-feature-shell {
        animation: artifact-page-fade-in .42s ease-out both;
      }

      .artifact-feature-reveal {
        opacity: 0;
        transform: translate3d(0, 24px, 0) scale(.992);
        filter: blur(10px);
        transition:
          opacity .6s cubic-bezier(.16, 1, .3, 1),
          transform .6s cubic-bezier(.16, 1, .3, 1),
          filter .6s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--artifact-reveal-delay, 0ms);
      }

      .artifact-feature-reveal.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .artifact-stage-rise,
      .artifact-stage-fade {
        transition:
          opacity .62s cubic-bezier(.16, 1, .3, 1),
          transform .62s cubic-bezier(.16, 1, .3, 1),
          filter .62s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--artifact-item-delay, 0ms);
      }

      .artifact-feature-reveal .artifact-stage-rise {
        opacity: 0;
        transform: translate3d(0, 26px, 0) scale(.988);
        filter: blur(10px);
      }

      .artifact-feature-reveal .artifact-stage-fade {
        opacity: 0;
        filter: blur(10px);
      }

      .artifact-feature-reveal.is-visible .artifact-stage-rise {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .artifact-feature-reveal.is-visible .artifact-stage-fade {
        opacity: 1;
        filter: blur(0);
      }

      .artifact-hero-grid {
        display: grid;
        grid-template-columns: minmax(0, .94fr) minmax(360px, .86fr);
        gap: 28px;
        align-items: center;
      }

      .artifact-hero-title-line {
        display: block;
        line-height: 1.02;
      }

      .artifact-hero-title-line + .artifact-hero-title-line {
        margin-top: .06em;
      }

      .artifact-hero-accent {
        background-clip: text !important;
        -webkit-background-clip: text !important;
        color: transparent !important;
        -webkit-text-fill-color: transparent;
      }

      .artifact-hero-visual {
        position: relative;
        min-height: 460px;
        display: flex;
        align-items: center;
        justify-content: center;
        isolation: isolate;
      }

      .artifact-hero-visual::before,
      .artifact-hero-visual::after {
        content: "";
        position: absolute;
        inset: 50% auto auto 50%;
        transform: translate(-50%, -50%);
        border-radius: 999px;
        pointer-events: none;
      }

      .artifact-hero-visual::before {
        width: 468px;
        height: 468px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .08);
        box-shadow: inset 0 0 0 1px rgb(255 255 255 / .2);
      }

      .artifact-hero-visual::after {
        width: 360px;
        height: 360px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .05);
      }

      .artifact-hero-glow {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 392px;
        height: 392px;
        border-radius: 999px;
        transform: translate(-50%, -50%);
        background:
          radial-gradient(circle, rgb(var(--brand-primary-rgb) / .18) 0%, rgb(var(--brand-primary-rgb) / .08) 40%, transparent 74%);
        filter: blur(28px);
        pointer-events: none;
        animation: artifact-pulse 4s ease-in-out infinite;
      }

      .artifact-hero-universe {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 520px;
        height: 520px;
        border-radius: 999px;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 0;
        background:
          radial-gradient(circle at 50% 50%, rgb(var(--brand-primary-rgb) / .07) 0%, transparent 26%),
          radial-gradient(circle at 28% 32%, rgb(var(--brand-primary-rgb) / .14) 0 2px, transparent 3px),
          radial-gradient(circle at 76% 26%, rgb(59 130 246 / .18) 0 2px, transparent 3px),
          radial-gradient(circle at 18% 62%, rgb(245 158 11 / .12) 0 2px, transparent 3px),
          radial-gradient(circle at 84% 68%, rgb(var(--brand-primary-rgb) / .16) 0 2px, transparent 3px),
          radial-gradient(circle at 62% 86%, rgb(147 197 253 / .14) 0 1.5px, transparent 2.5px);
        filter: blur(.2px);
        animation: artifact-cosmos-breathe 8s ease-in-out infinite;
      }

      .artifact-hero-universe::before,
      .artifact-hero-universe::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
      }

      .artifact-hero-universe::before {
        background:
          radial-gradient(circle at 22% 18%, rgb(255 255 255 / .88) 0 1px, transparent 2px),
          radial-gradient(circle at 66% 14%, rgb(var(--brand-primary-rgb) / .52) 0 1px, transparent 2px),
          radial-gradient(circle at 90% 38%, rgb(255 255 255 / .72) 0 1px, transparent 2px),
          radial-gradient(circle at 16% 82%, rgb(var(--brand-primary-rgb) / .44) 0 1px, transparent 2px),
          radial-gradient(circle at 76% 82%, rgb(255 255 255 / .82) 0 1px, transparent 2px),
          radial-gradient(circle at 42% 92%, rgb(var(--brand-primary-rgb) / .48) 0 1px, transparent 2px);
        animation: artifact-star-twinkle 4.8s ease-in-out infinite;
      }

      .artifact-hero-universe::after {
        inset: 8%;
        border: 1px dashed rgb(var(--brand-primary-rgb) / .06);
        opacity: .72;
      }

      .artifact-hero-orbit {
        position: absolute;
        left: 50%;
        top: 50%;
        border-radius: 999px;
        transform: translate(-50%, -50%);
        pointer-events: none;
        animation: artifact-orbit-spin 18s linear infinite;
      }

      .artifact-hero-orbit::before,
      .artifact-hero-orbit::after {
        content: "";
        position: absolute;
        width: 10px;
        height: 10px;
        border-radius: 999px;
        background: rgb(var(--brand-primary-rgb) / .9);
        box-shadow:
          0 0 0 6px rgb(var(--brand-primary-rgb) / .1),
          0 0 22px rgb(var(--brand-primary-rgb) / .18);
      }

      .artifact-hero-orbit-outer {
        width: 420px;
        height: 420px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .08);
        animation-delay: -.4s;
      }

      .artifact-hero-orbit-outer::before {
        left: 50%;
        top: -5px;
        transform: translateX(-50%);
      }

      .artifact-hero-orbit-outer::after {
        right: 8%;
        bottom: 10%;
        width: 8px;
        height: 8px;
        background: rgb(59 130 246 / .82);
        box-shadow:
          0 0 0 5px rgb(59 130 246 / .1),
          0 0 18px rgb(59 130 246 / .16);
      }

      .artifact-hero-orbit-inner {
        width: 320px;
        height: 320px;
        border: 1px dashed rgb(var(--brand-primary-rgb) / .08);
        animation-delay: -1.1s;
        animation-direction: reverse;
      }

      .artifact-hero-orbit-inner::before {
        left: 14%;
        top: 22%;
        width: 8px;
        height: 8px;
        background: rgb(245 158 11 / .82);
        box-shadow:
          0 0 0 5px rgb(245 158 11 / .1),
          0 0 18px rgb(245 158 11 / .16);
      }

      .artifact-hero-orbit-inner::after {
        right: 16%;
        bottom: 16%;
        width: 7px;
        height: 7px;
        background: rgb(255 255 255 / .86);
        box-shadow:
          0 0 0 4px rgb(255 255 255 / .1),
          0 0 16px rgb(255 255 255 / .16);
      }

      .artifact-hero-image-shell {
        position: relative;
        width: min(100%, 452px);
        aspect-ratio: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2;
        animation: artifact-hero-image-drift 6.6s ease-in-out infinite;
      }

      .artifact-hero-image-shell::before,
      .artifact-hero-image-shell::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: 999px;
        pointer-events: none;
      }

      .artifact-hero-image-shell::before {
        inset: 18%;
        background:
          radial-gradient(circle, rgb(var(--brand-primary-rgb) / .16) 0%, rgb(var(--brand-primary-rgb) / .07) 44%, transparent 78%);
        filter: blur(24px);
      }

      .artifact-hero-image-shell::after {
        inset: 12%;
        border: 1px solid rgb(var(--brand-primary-rgb) / .06);
        box-shadow: inset 0 0 0 1px rgb(255 255 255 / .16);
      }

      .artifact-hero-image {
        position: relative;
        z-index: 2;
        width: min(100%, 422px);
        height: auto;
        object-fit: contain;
        filter: drop-shadow(0 22px 34px rgb(var(--brand-primary-rgb) / .16));
      }

      .artifact-hero-spark {
        position: absolute;
        z-index: 1;
        width: 10px;
        height: 10px;
        border-radius: 999px;
        background: rgb(var(--brand-primary-rgb) / .8);
        box-shadow:
          0 0 0 6px rgb(var(--brand-primary-rgb) / .12),
          0 0 24px rgb(var(--brand-primary-rgb) / .24);
        animation: artifact-pulse 4.8s ease-in-out infinite;
      }

      .artifact-hero-spark-one {
        left: 9%;
        top: 24%;
        animation-delay: -.4s;
      }

      .artifact-hero-spark-two {
        right: 12%;
        top: 18%;
        animation-delay: -1.2s;
      }

      .artifact-hero-spark-three {
        right: 18%;
        bottom: 14%;
        animation-delay: -2s;
      }

      .artifact-benefit-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;
      }

      .artifact-benefit-card,
      .artifact-scan-info-card,
      .artifact-scan-window,
      .artifact-rbac-panel,
      .artifact-rbac-table {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }

      .artifact-benefit-card::before,
      .artifact-scan-info-card::before,
      .artifact-scan-window::before,
      .artifact-rbac-panel::before,
      .artifact-rbac-table::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 86% 18%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 30%),
          linear-gradient(180deg, rgb(255 255 255 / .06) 0%, transparent 26%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .artifact-benefit-card > *,
      .artifact-scan-info-card > *,
      .artifact-scan-window > *,
      .artifact-rbac-panel > *,
      .artifact-rbac-table > * {
        position: relative;
        z-index: 1;
      }

      .artifact-scan-shell {
        display: grid;
        grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
        gap: 30px;
        align-items: stretch;
      }

      .artifact-scan-window {
        height: 340px;
        min-height: 340px;
        max-height: 340px;
      }

      .artifact-log-stream {
        scrollbar-width: none;
      }

      .artifact-log-stream::-webkit-scrollbar {
        display: none;
      }

      .artifact-log-line {
        display: block;
        animation: artifact-log-line-enter .24s cubic-bezier(.22, 1, .36, 1) both;
      }

      .artifact-log-line:last-child .artifact-log-caret {
        display: inline-block;
        animation: artifact-log-caret 1s steps(1, end) infinite;
      }

      .artifact-rbac-panel-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;
        margin-bottom: 18px;
      }

      .artifact-rbac-table table {
        width: 100%;
        border-collapse: collapse;
      }

      .artifact-rbac-table th,
      .artifact-rbac-table td {
        padding: 13px 14px;
        text-align: left;
      }

      .artifact-rbac-table tbody tr + tr td {
        border-top: 1px solid rgb(var(--brand-primary-rgb) / .08);
      }

      .artifact-rbac-table thead th {
        border-bottom: 1px solid rgb(var(--brand-primary-rgb) / .1);
      }

      @media (hover: hover) and (pointer: fine) {
        .artifact-benefit-card:hover,
        .artifact-rbac-panel:hover,
        .artifact-rbac-table:hover,
        .artifact-scan-info-card:hover,
        .artifact-scan-window:hover {
          transform: translateY(-6px);
          box-shadow: 0 22px 42px rgb(var(--app-shadow-rgb) / .1);
        }
      }

      @media (max-width: 1100px) {
        .artifact-hero-grid {
          grid-template-columns: 1fr;
        }

        .artifact-hero-visual {
          min-height: 380px;
        }

        .artifact-hero-universe {
          width: 430px;
          height: 430px;
        }

        .artifact-hero-orbit-outer {
          width: 380px;
          height: 380px;
        }

        .artifact-hero-orbit-inner {
          width: 294px;
          height: 294px;
        }
      }

      @media (max-width: 980px) {
        .artifact-scan-shell,
        .artifact-rbac-panel-grid,
        .artifact-benefit-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 720px) {
        .artifact-hero-visual {
          min-height: 320px;
        }

        .artifact-hero-universe {
          width: 340px;
          height: 340px;
        }

        .artifact-hero-orbit-outer {
          width: 304px;
          height: 304px;
        }

        .artifact-hero-orbit-inner {
          width: 236px;
          height: 236px;
        }

        .artifact-hero-image-shell {
          width: min(100%, 320px);
        }

        .artifact-hero-image {
          width: min(100%, 286px);
        }

        .artifact-scan-window {
          height: 300px;
          min-height: 300px;
          max-height: 300px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .artifact-feature-shell,
        .artifact-feature-reveal,
        .artifact-stage-rise,
        .artifact-stage-fade,
        .artifact-hero-universe,
        .artifact-hero-glow,
        .artifact-hero-orbit,
        .artifact-hero-image-shell,
        .artifact-hero-spark,
        .artifact-log-line,
        .artifact-log-caret {
          animation: none !important;
          transition: none !important;
          transform: none !important;
          filter: none !important;
        }
      }
    `}</style>
  );
}
