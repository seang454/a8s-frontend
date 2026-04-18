export function ArtifactFeaturePageStyles() {
  return (
    <style>{`
      @keyframes artifact-page-fade-in {
        0% { opacity: 0; }
        100% { opacity: 1; }
      }

      @keyframes artifact-soft-bob {
        0%, 100% { transform: translate3d(0, 0, 0); }
        50% { transform: translate3d(0, -5px, 0); }
      }

      @keyframes artifact-control-dock-bob {
        0%, 100% { transform: translate3d(var(--artifact-control-dock-x, -50%), 0, 0); }
        50% { transform: translate3d(var(--artifact-control-dock-x, -50%), -5px, 0); }
      }

      @keyframes artifact-soft-bob-reverse {
        0%, 100% { transform: translate3d(0, 0, 0); }
        50% { transform: translate3d(0, 5px, 0); }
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

      @keyframes artifact-logo-orbit-spin {
        0% { transform: translate(-50%, -50%) rotate(0deg); }
        100% { transform: translate(-50%, -50%) rotate(360deg); }
      }

      @keyframes artifact-logo-counter-spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(-360deg); }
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

      @keyframes artifact-glass-breathe {
        0%, 100% { opacity: .72; }
        50% { opacity: 1; }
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

      @keyframes artifact-panel-drift {
        0%, 100% {
          transform: translate3d(0, 0, 0);
        }
        50% {
          transform: translate3d(0, -6px, 0);
        }
      }

      @keyframes artifact-panel-drift-reverse {
        0%, 100% {
          transform: translate3d(0, 0, 0);
        }
        50% {
          transform: translate3d(0, 6px, 0);
        }
      }

      @keyframes artifact-signal-run {
        0% {
          opacity: 0;
          transform: translateX(-42%);
        }
        12% {
          opacity: .95;
        }
        88% {
          opacity: .92;
        }
        100% {
          opacity: 0;
          transform: translateX(42%);
        }
      }

      .artifact-feature-shell {
        --artifact-panel-border: rgb(var(--brand-primary-rgb) / .08);
        --artifact-panel-shadow: 0 20px 38px rgb(var(--app-shadow-rgb) / .08);
        --artifact-panel-bg:
          linear-gradient(145deg, rgb(var(--app-surface-strong-rgb) / .98) 0%, rgb(var(--app-surface-rgb) / .94) 66%, rgb(var(--brand-primary-rgb) / .06) 100%);
        --artifact-panel-bg-soft:
          linear-gradient(145deg, rgb(var(--app-surface-strong-rgb) / .94) 0%, rgb(var(--app-surface-rgb) / .88) 72%, rgb(var(--brand-primary-rgb) / .04) 100%);
        --artifact-chip-bg:
          linear-gradient(180deg, rgb(var(--app-surface-strong-rgb) / .86) 0%, rgb(var(--app-surface-rgb) / .72) 100%);
        --artifact-row-bg:
          linear-gradient(180deg, rgb(var(--app-surface-strong-rgb) / .74) 0%, rgb(var(--app-surface-rgb) / .58) 100%);
        animation: artifact-page-fade-in .42s ease-out both;
      }

      html[data-theme="light"] .artifact-feature-shell {
        --artifact-panel-shadow: 0 20px 38px rgb(var(--app-shadow-rgb) / .08);
        --artifact-panel-bg:
          linear-gradient(180deg, rgba(255,252,249,0.97) 0%, rgba(255,245,238,0.92) 100%);
        --artifact-panel-bg-soft:
          linear-gradient(180deg, rgba(255,250,246,0.96) 0%, rgba(255,244,236,0.92) 100%);
        --artifact-chip-bg:
          linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(255,248,243,0.68) 100%);
        --artifact-row-bg:
          linear-gradient(180deg, rgba(255,255,255,0.74) 0%, rgba(255,250,245,0.56) 100%);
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

      .artifact-hero-accent {
        background-clip: text !important;
        -webkit-background-clip: text !important;
        color: transparent !important;
        -webkit-text-fill-color: transparent;
      }

      .artifact-hero-copy {
        position: relative;
        z-index: 2;
      }

      .artifact-hero-actions {
        position: relative;
      }

      .artifact-hero-button {
        transition:
          transform .22s cubic-bezier(.16, 1, .3, 1),
          box-shadow .22s cubic-bezier(.16, 1, .3, 1),
          border-color .22s ease,
          background-color .22s ease;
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

      .artifact-hero-logo-ring {
        position: absolute;
        left: 50%;
        top: 50%;
        z-index: 3;
        width: 430px;
        height: 430px;
        transform: translate(-50%, -50%);
        pointer-events: none;
        animation: artifact-logo-orbit-spin 24s linear infinite;
      }

      .artifact-hero-logo-node {
        position: absolute;
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
      }

      .artifact-hero-logo-node-harbor {
        left: 50%;
        top: -8px;
        transform: translateX(-50%);
      }

      .artifact-hero-logo-node-trivy {
        right: 2%;
        bottom: 17%;
        animation-delay: -1.4s;
      }

      .artifact-hero-logo-node-sonarqube {
        left: 4%;
        bottom: 20%;
        animation-delay: -2.7s;
      }

      .artifact-hero-logo-image {
        position: relative;
        z-index: 1;
        display: block;
        width: 24px;
        height: 24px;
        object-fit: contain;
        animation: artifact-logo-counter-spin 24s linear infinite;
        filter:
          drop-shadow(0 5px 9px rgb(var(--app-shadow-rgb) / .22))
          drop-shadow(0 0 12px rgb(var(--brand-primary-rgb) / .16));
      }

      .artifact-hero-logo-image-harbor {
        width: 26px;
        height: 26px;
        border-radius: 8px;
      }

      .artifact-hero-logo-image-trivy {
        width: 25px;
        height: 24px;
      }

      .artifact-hero-logo-image-sonarqube {
        width: 25px;
        height: 25px;
        border-radius: 8px;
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

      .artifact-section-header {
        display: grid;
        gap: 14px;
        text-align: center;
      }

      .artifact-section-header-mark {
        width: 72px;
        height: 9px;
        margin: 0 auto;
        border-radius: 999px;
        background:
          linear-gradient(90deg, rgb(var(--brand-primary-rgb) / .14) 0%, rgb(var(--brand-primary-rgb) / .86) 50%, rgb(var(--brand-primary-rgb) / .14) 100%);
        box-shadow:
          0 0 0 1px rgb(var(--brand-primary-rgb) / .08),
          0 10px 20px rgb(var(--brand-primary-rgb) / .12);
      }

      .artifact-section-header-title {
        margin: 0;
        color: rgb(var(--brand-primary-rgb));
        font-family: var(--font-body-latin), Arial, Helvetica, sans-serif;
        font-weight: 800;
        line-height: 1.08;
        letter-spacing: -0.05em;
        text-wrap: balance;
      }

      .artifact-section-header-description {
        margin: 0 auto;
        color: rgb(var(--app-text-muted-rgb));
        font-size: 15px;
        line-height: 1.64;
      }

      .artifact-benefit-card,
      .artifact-scan-info-card,
      .artifact-scan-report-stage,
      .artifact-scan-window,
      .artifact-version-browser,
      .artifact-version-side,
      .artifact-deploy-card,
      .artifact-integrations-panel,
      .artifact-rbac-panel,
      .artifact-rbac-table {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }

      .artifact-benefit-card::before,
      .artifact-scan-info-card::before,
      .artifact-scan-report-stage::before,
      .artifact-scan-window::before,
      .artifact-version-browser::before,
      .artifact-version-side::before,
      .artifact-deploy-card::before,
      .artifact-integrations-panel::before,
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
      .artifact-scan-report-stage > *,
      .artifact-scan-window > *,
      .artifact-version-browser > *,
      .artifact-version-side > *,
      .artifact-deploy-card > *,
      .artifact-integrations-panel > *,
      .artifact-rbac-panel > *,
      .artifact-rbac-table > * {
        position: relative;
        z-index: 1;
      }

      .artifact-benefit-card,
      .artifact-version-browser,
      .artifact-version-side,
      .artifact-deploy-card,
      .artifact-integrations-panel,
      .artifact-rbac-panel,
      .artifact-rbac-table {
        border: 1px solid var(--artifact-panel-border);
        box-shadow: var(--artifact-panel-shadow);
      }

      .artifact-benefit-card,
      .artifact-version-browser,
      .artifact-version-side,
      .artifact-rbac-table {
        background: var(--artifact-panel-bg);
      }

      .artifact-rbac-panel {
        background:
          linear-gradient(145deg, color-mix(in srgb, var(--artifact-card-accent, rgb(var(--brand-primary-rgb))) 9%, rgb(var(--app-surface-strong-rgb))) 0%, rgb(var(--app-surface-rgb) / .92) 100%);
      }

      .artifact-feature-reveal.is-visible .artifact-benefit-card::before,
      .artifact-feature-reveal.is-visible .artifact-scan-report-stage::before,
      .artifact-feature-reveal.is-visible .artifact-version-browser::before,
      .artifact-feature-reveal.is-visible .artifact-version-side::before,
      .artifact-feature-reveal.is-visible .artifact-deploy-card::before,
      .artifact-feature-reveal.is-visible .artifact-integrations-panel::before,
      .artifact-feature-reveal.is-visible .artifact-rbac-panel::before,
      .artifact-feature-reveal.is-visible .artifact-rbac-table::before {
        animation: artifact-glass-breathe 7.2s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-benefit-card:nth-child(2)::before,
      .artifact-feature-reveal.is-visible .artifact-rbac-panel:nth-child(2)::before {
        animation-delay: -1.4s;
      }

      .artifact-feature-reveal.is-visible .artifact-benefit-card:nth-child(3)::before,
      .artifact-feature-reveal.is-visible .artifact-rbac-table::before {
        animation-delay: -2.8s;
      }

      .artifact-feature-reveal.is-visible .artifact-benefit-card:nth-child(4)::before,
      .artifact-feature-reveal.is-visible .artifact-scan-report-stage::before {
        animation-delay: -4.2s;
      }

      .artifact-feature-reveal.is-visible .artifact-benefit-card > div:first-child,
      .artifact-feature-reveal.is-visible .artifact-rbac-panel > div:first-child {
        animation: artifact-soft-bob 6.8s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-benefit-card:nth-child(even) > div:first-child,
      .artifact-feature-reveal.is-visible .artifact-rbac-panel:nth-child(even) > div:first-child {
        animation-name: artifact-soft-bob-reverse;
      }

      .artifact-feature-reveal.is-visible .artifact-scan-report-stage {
        animation: artifact-panel-drift 8.4s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-version-browser,
      .artifact-feature-reveal.is-visible .artifact-control-version-panel,
      .artifact-feature-reveal.is-visible .artifact-integrations-panel:nth-child(odd),
      .artifact-feature-reveal.is-visible .artifact-rbac-panel:nth-child(odd) {
        animation: artifact-panel-drift 8.8s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-version-side,
      .artifact-feature-reveal.is-visible .artifact-control-registry-panel,
      .artifact-feature-reveal.is-visible .artifact-integrations-panel:nth-child(even),
      .artifact-feature-reveal.is-visible .artifact-rbac-panel:nth-child(even),
      .artifact-feature-reveal.is-visible .artifact-rbac-table {
        animation: artifact-panel-drift-reverse 9.2s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-control-action-card:first-child {
        animation: artifact-panel-drift 8s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-control-action-card:last-child {
        animation: artifact-panel-drift-reverse 8.6s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-control-dock {
        animation: artifact-control-dock-bob 7.2s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-control-step-node {
        animation: artifact-pulse 4.2s ease-in-out infinite;
      }

      .artifact-feature-reveal.is-visible .artifact-control-step:nth-child(2) .artifact-control-step-node {
        animation-delay: -.8s;
      }

      .artifact-feature-reveal.is-visible .artifact-control-step:nth-child(3) .artifact-control-step-node {
        animation-delay: -1.6s;
      }

      .artifact-feature-reveal.is-visible .artifact-control-step:nth-child(4) .artifact-control-step-node {
        animation-delay: -2.4s;
      }

      .artifact-scan-shell {
        display: grid;
        grid-template-columns: minmax(320px, .82fr) minmax(460px, 1fr);
        gap: 34px;
        align-items: end;
      }

      .artifact-scan-copy {
        min-height: 100%;
        padding-right: 8px;
      }

      .artifact-scan-report-stage {
        padding-bottom: 48px;
      }

      .artifact-feature-reveal.is-visible .artifact-scan-dock {
        animation: artifact-soft-bob 7.2s ease-in-out infinite;
      }

      .artifact-scan-report-stage::before {
        background:
          radial-gradient(circle at 18% 18%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 30%),
          radial-gradient(circle at 82% 78%, rgb(var(--brand-primary-rgb) / .05) 0%, transparent 28%);
        opacity: .9;
      }

      .artifact-scan-window {
        border: 1px solid rgba(255,255,255,0.08);
        background:
          linear-gradient(180deg, rgba(27,25,31,0.985) 0%, rgba(18,16,22,0.96) 100%);
        box-shadow: 0 24px 48px rgba(0,0,0,0.18);
        color: #ffffff;
        min-height: 366px;
      }

      .artifact-scan-window-head {
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }

      .artifact-scan-window-title {
        color: rgba(255,255,255,0.92);
      }

      .artifact-scan-window-time {
        color: rgba(255,255,255,0.36);
      }

      .artifact-scan-summary-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }

      .artifact-scan-summary-cell {
        padding: 16px 10px 14px;
        text-align: center;
      }

      .artifact-scan-summary-cell + .artifact-scan-summary-cell {
        border-left: 1px solid rgba(255,255,255,0.05);
      }

      .artifact-scan-summary-label {
        margin-top: 6px;
        color: rgba(255,255,255,0.28);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 10px;
        line-height: 1.2;
        letter-spacing: 0.1em;
        text-transform: uppercase;
      }

      .artifact-scan-report-list {
        display: grid;
      }

      .artifact-scan-report-row {
        display: grid;
        grid-template-columns: minmax(148px, 1.18fr) minmax(132px, 1fr) auto 36px;
        gap: 14px;
        align-items: center;
        padding: 13px 18px;
        border-top: 1px solid rgba(255,255,255,0.05);
      }

      .artifact-scan-report-cve {
        color: #7db2ff;
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 12px;
        line-height: 1.35;
        font-weight: 600;
      }

      .artifact-scan-report-package {
        color: rgba(255,255,255,0.54);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 11.5px;
        line-height: 1.35;
        text-align: right;
      }

      .artifact-scan-report-severity {
        justify-self: end;
        padding: 4px 8px;
        border-radius: 999px;
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 10px;
        line-height: 1;
        letter-spacing: 0.08em;
        font-weight: 700;
        text-transform: uppercase;
      }

      .artifact-scan-report-score {
        color: rgba(255,255,255,0.52);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 12px;
        line-height: 1.2;
        text-align: right;
      }

      .artifact-scan-dock {
        position: absolute;
        left: 56px;
        bottom: 0;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 64px;
        padding: 10px 14px;
        border-radius: var(--radius-xl);
        overflow: hidden;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .28) 0%, rgb(255 255 255 / .11) 100%),
          radial-gradient(circle at 0% 0%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 40%),
          radial-gradient(circle at 100% 100%, rgb(var(--brand-secondary-rgb) / .06) 0%, transparent 34%);
        border: 1px solid rgb(255 255 255 / .18);
        box-shadow:
          0 10px 20px rgb(var(--app-shadow-rgb) / .08),
          inset 0 1px 0 rgb(255 255 255 / .18);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        isolation: isolate;
      }

      .artifact-scan-dock::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .16) 0%, transparent 34%);
        pointer-events: none;
      }

      .artifact-scan-dock-icon {
        width: 42px;
        height: 42px;
        border-radius: var(--radius-md);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        position: relative;
        z-index: 1;
        border: 1px solid rgb(255 255 255 / .1);
        background:
          linear-gradient(180deg, rgb(var(--app-surface-rgb) / .78) 0%, rgb(var(--app-surface-rgb) / .54) 100%);
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .04),
          0 6px 10px rgb(var(--app-shadow-rgb) / .05);
      }

      .artifact-scan-dock-image {
        width: 28px;
        height: 28px;
        object-fit: contain;
        display: block;
      }

      .artifact-scan-dock-image-harbor {
        width: 30px;
        height: 30px;
      }

      .artifact-scan-dock-image-trivy {
        width: 28px;
        height: 28px;
      }

      .artifact-scan-dock-image-sonarqube {
        width: 28px;
        height: 28px;
      }

      .artifact-scan-dock-icon-harbor {
        background:
          linear-gradient(180deg, rgb(var(--app-surface-rgb) / .78) 0%, rgb(var(--app-surface-rgb) / .54) 100%);
      }

      .artifact-scan-dock-icon-trivy {
        background:
          linear-gradient(180deg, rgb(var(--app-surface-rgb) / .78) 0%, rgb(var(--app-surface-rgb) / .54) 100%);
      }

      .artifact-scan-dock-icon-sonarqube {
        background:
          linear-gradient(180deg, rgb(var(--app-surface-rgb) / .78) 0%, rgb(var(--app-surface-rgb) / .54) 100%);
      }

      .artifact-scan-points {
        max-width: 540px;
      }

      .artifact-version-shell {
        display: grid;
        grid-template-columns: minmax(0, 1.08fr) minmax(320px, .92fr);
        gap: 22px;
        align-items: stretch;
      }

      .artifact-version-browser,
      .artifact-version-side,
      .artifact-deploy-card,
      .artifact-integrations-panel {
        position: relative;
        overflow: hidden;
        border-radius: 28px;
        isolation: isolate;
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        display: flex;
        flex-direction: column;
        min-height: 100%;
      }

      .artifact-version-browser,
      .artifact-version-side,
      .artifact-deploy-card,
      .artifact-integrations-panel,
      .artifact-deploy-flow {
        transition:
          transform .24s cubic-bezier(.16, 1, .3, 1),
          box-shadow .24s cubic-bezier(.16, 1, .3, 1),
          border-color .24s ease;
      }

      .artifact-version-browser::before,
      .artifact-version-side::before,
      .artifact-deploy-card::before,
      .artifact-integrations-panel::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .08) 0%, transparent 20%),
          radial-gradient(circle at 12% 0%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 28%);
        pointer-events: none;
        z-index: 0;
      }

      .artifact-version-browser {
        background: var(--artifact-panel-bg-soft);
      }

      .artifact-version-browser-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 18px 20px;
        border-bottom: 1px solid rgb(var(--brand-primary-rgb) / .08);
      }

      .artifact-version-browser-title {
        color: rgb(var(--app-text-rgb) / .92);
        font-size: 13px;
        line-height: 1.35;
        font-weight: 600;
      }

      .artifact-version-browser-subtitle {
        color: rgb(var(--app-text-muted-rgb) / .68);
        font-size: 11.5px;
        line-height: 1.2;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .artifact-version-browser-table {
        display: grid;
      }

      .artifact-version-row {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) auto auto auto;
        gap: 12px;
        align-items: center;
        padding: 16px 20px;
        border-top: 1px solid rgb(var(--brand-primary-rgb) / .06);
      }

      .artifact-version-row-main {
        min-width: 0;
      }

      .artifact-version-tag {
        color: rgb(var(--app-text-rgb) / .96);
        font-size: 14.5px;
        line-height: 1.3;
        font-weight: 700;
      }

      .artifact-version-digest,
      .artifact-version-time,
      .artifact-version-size {
        color: rgb(var(--app-text-muted-rgb) / .76);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 11.5px;
        line-height: 1.35;
      }

      .artifact-version-status {
        justify-self: end;
        padding: 5px 10px;
        border-radius: 999px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .14);
        background: rgb(var(--brand-primary-rgb) / .08);
        color: rgb(var(--brand-primary-rgb));
        font-size: 10.5px;
        line-height: 1;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .artifact-version-side {
        background:
          linear-gradient(145deg, color-mix(in srgb, rgb(var(--brand-primary-rgb)) 8%, rgb(var(--app-surface-strong-rgb))) 0%, rgb(var(--app-surface-rgb) / .9) 100%);
        padding: 26px 24px;
      }

      .artifact-version-side-icon,
      .artifact-deploy-icon,
      .artifact-integrations-panel-icon {
        width: 52px;
        height: 52px;
        border-radius: 18px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid color-mix(in srgb, var(--artifact-card-accent, rgb(var(--brand-primary-rgb))) 26%, rgb(var(--app-surface-rgb)));
        background:
          linear-gradient(180deg, color-mix(in srgb, var(--artifact-card-accent, rgb(var(--brand-primary-rgb))) 14%, rgb(var(--app-surface-strong-rgb))) 0%, color-mix(in srgb, var(--artifact-card-accent, rgb(var(--brand-primary-rgb))) 8%, rgb(var(--app-surface-rgb))) 100%);
        color: var(--artifact-card-accent, rgb(var(--brand-primary-rgb)));
        margin-bottom: 18px;
      }

      .artifact-version-side-title,
      .artifact-deploy-title,
      .artifact-integrations-panel-title {
        margin: 0;
        color: rgb(var(--app-text-rgb));
        font-size: 22px;
        line-height: 1.14;
        letter-spacing: -0.04em;
        font-weight: 700;
      }

      .artifact-version-side-description,
      .artifact-deploy-description,
      .artifact-integrations-panel-description {
        margin: 12px 0 0;
        color: rgb(var(--app-text-muted-rgb));
        font-size: var(--type-size-card-description);
        line-height: var(--type-line-card-description);
        font-weight: var(--type-weight-card-description);
      }

      .artifact-version-points,
      .artifact-integrations-points {
        display: grid;
        gap: 12px;
        margin-top: 18px;
      }

      .artifact-version-point,
      .artifact-integrations-point {
        display: flex;
        align-items: flex-start;
        gap: 10px;
      }

      .artifact-version-point p,
      .artifact-integrations-point p {
        margin: 0;
        color: rgb(var(--app-text-muted-rgb));
        font-size: 14.5px;
        line-height: 1.58;
      }

      .artifact-deploy-grid {
        display: grid;
        grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr);
        gap: 18px;
        grid-template-areas:
          "deploy external"
          "rollback external";
        align-items: stretch;
      }

      .artifact-deploy-card {
        background:
          linear-gradient(145deg, color-mix(in srgb, var(--artifact-card-accent) 11%, rgb(var(--app-surface-strong-rgb))) 0%, rgb(var(--app-surface-rgb) / .92) 100%);
        padding: 24px 22px;
      }

      .artifact-deploy-card[data-artifact-deploy-card="deploy"] {
        grid-area: deploy;
      }

      .artifact-deploy-card[data-artifact-deploy-card="rollback"] {
        grid-area: rollback;
      }

      .artifact-deploy-card[data-artifact-deploy-card="external"] {
        grid-area: external;
      }

      .artifact-deploy-flow {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 12px;
        margin: 22px auto 0;
        max-width: 780px;
      }

      .artifact-deploy-flow-step {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        padding: 10px 14px;
        border-radius: 999px;
        border: 1px solid var(--artifact-panel-border);
        background: var(--artifact-chip-bg);
        box-shadow: 0 10px 20px rgb(var(--app-shadow-rgb) / .06);
      }

      .artifact-deploy-flow-step-index {
        width: 24px;
        height: 24px;
        border-radius: 999px;
        display: inline-grid;
        place-items: center;
        background: rgb(var(--brand-primary-rgb));
        color: white;
        font-size: 12px;
        line-height: 1;
        font-weight: 700;
      }

      .artifact-deploy-flow-step-label {
        color: rgb(var(--app-text-rgb));
        font-size: 13px;
        line-height: 1.2;
        font-weight: 600;
      }

      .artifact-control-board {
        position: relative;
        padding: 28px 28px 92px;
        border-radius: 34px;
        overflow: hidden;
        isolation: isolate;
        background:
          radial-gradient(circle at 10% 0%, rgb(var(--brand-primary-rgb) / .22) 0%, transparent 30%),
          radial-gradient(circle at 100% 100%, rgb(96 165 250 / .16) 0%, transparent 34%),
          linear-gradient(180deg, rgba(23,18,25,.985) 0%, rgba(13,11,16,.97) 100%);
        border: 1px solid rgba(255,255,255,.08);
        box-shadow:
          0 28px 58px rgba(0,0,0,.22),
          inset 0 1px 0 rgba(255,255,255,.05);
      }

      .artifact-control-board::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,.03) 1px, transparent 1px);
        background-size: 42px 42px;
        mask-image: linear-gradient(180deg, rgba(255,255,255,.82), rgba(255,255,255,.16));
        -webkit-mask-image: linear-gradient(180deg, rgba(255,255,255,.82), rgba(255,255,255,.16));
        opacity: .42;
        pointer-events: none;
      }

      .artifact-control-board::after {
        content: "";
        position: absolute;
        inset: 1px;
        border-radius: inherit;
        border: 1px solid rgb(var(--brand-primary-rgb) / .08);
        pointer-events: none;
      }

      .artifact-control-board > * {
        position: relative;
        z-index: 1;
      }

      .artifact-control-flow {
        position: relative;
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
        align-items: stretch;
        margin-bottom: 24px;
      }

      .artifact-control-flow::before,
      .artifact-control-flow::after {
        content: "";
        position: absolute;
        left: 6%;
        right: 6%;
        top: 17px;
        pointer-events: none;
      }

      .artifact-control-flow::before {
        height: 1px;
        background: linear-gradient(90deg, rgb(var(--brand-primary-rgb) / .16), rgb(245 158 11 / .22), rgb(96 165 250 / .18));
      }

      .artifact-control-flow::after {
        height: 4px;
        background: linear-gradient(90deg, transparent 0%, rgb(var(--brand-primary-rgb) / .92) 28%, rgb(245 158 11 / .86) 58%, rgb(96 165 250 / .72) 78%, transparent 100%);
        filter: blur(4px);
        animation: artifact-signal-run 4.8s linear infinite;
      }

      .artifact-control-step {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        min-height: 76px;
        width: 100%;
      }

      .artifact-control-step-node {
        width: 36px;
        height: 36px;
        border-radius: 999px;
        display: inline-grid;
        place-items: center;
        background:
          linear-gradient(180deg, rgb(var(--brand-primary-rgb) / .22) 0%, rgb(var(--brand-primary-rgb) / .08) 100%);
        border: 1px solid rgb(var(--brand-primary-rgb) / .24);
        box-shadow:
          0 0 0 5px rgb(var(--brand-primary-rgb) / .06),
          0 10px 20px rgba(0,0,0,.18);
        color: rgb(255 242 234);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 12px;
        line-height: 1;
        font-weight: 700;
      }

      .artifact-control-step-label {
        color: rgba(255,255,255,.74);
        font-size: 12.5px;
        line-height: 1.45;
        font-weight: 600;
        max-width: 12ch;
        min-height: calc(1.45em * 2);
      }

      .artifact-control-layout {
        display: grid;
        grid-template-columns: minmax(240px, .84fr) minmax(0, 1.24fr) minmax(280px, .96fr);
        gap: 18px;
        align-items: stretch;
      }

      .artifact-control-stack {
        display: grid;
        grid-template-rows: repeat(2, minmax(0, 1fr));
        gap: 18px;
        align-self: stretch;
        min-height: 100%;
      }

      .artifact-control-stack > .artifact-control-action-card {
        grid-area: auto !important;
      }

      .artifact-control-action-card,
      .artifact-control-version-panel,
      .artifact-control-registry-panel {
        position: relative;
        overflow: hidden;
        border-radius: 30px;
        min-height: 100%;
        display: flex;
        flex-direction: column;
        border: 1px solid rgba(255,255,255,.08);
        box-shadow:
          0 18px 34px rgba(0,0,0,.18),
          inset 0 1px 0 rgba(255,255,255,.05);
      }

      .artifact-control-action-card::before,
      .artifact-control-version-panel::before,
      .artifact-control-registry-panel::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
      }

      .artifact-control-action-card {
        background:
          linear-gradient(180deg, rgba(19,16,24,.96) 0%, rgba(13,11,16,.94) 100%);
        padding: 24px 22px;
        min-height: 248px;
      }

      .artifact-control-action-card::before {
        background:
          radial-gradient(circle at 0% 0%, color-mix(in srgb, var(--artifact-card-accent) 28%, transparent) 0%, transparent 40%),
          linear-gradient(180deg, rgba(255,255,255,.05) 0%, transparent 26%);
      }

      .artifact-control-action-card .artifact-deploy-icon {
        margin-bottom: 20px;
      }

      .artifact-control-action-card .artifact-deploy-title {
        color: rgba(255,255,255,.96);
      }

      .artifact-control-action-card .artifact-deploy-description {
        color: rgba(255,255,255,.66);
        max-width: 32ch;
      }

      .artifact-control-card-secondary {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 16px;
      }

      .artifact-control-card-detail {
        display: inline-flex;
        align-items: center;
        min-height: 28px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.08);
        background: rgba(255,255,255,.04);
        color: rgba(255,255,255,.58);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 10.5px;
        line-height: 1.2;
        letter-spacing: .02em;
      }

      .artifact-control-card-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-top: auto;
        padding-top: 18px;
        border-top: 1px solid rgba(255,255,255,.08);
      }

      .artifact-control-card-meta-label {
        color: rgba(255,255,255,.42);
        font-size: 10px;
        line-height: 1.2;
        letter-spacing: .12em;
        font-weight: 700;
        text-transform: uppercase;
      }

      .artifact-control-card-meta-value {
        color: rgb(255 244 236);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 12px;
        line-height: 1.2;
        font-weight: 700;
      }

      .artifact-control-version-panel {
        background:
          linear-gradient(180deg, rgba(21,18,24,.98) 0%, rgba(16,14,20,.94) 100%);
      }

      .artifact-control-version-panel::before {
        background:
          radial-gradient(circle at 100% 0%, rgba(96,165,250,.18) 0%, transparent 36%),
          linear-gradient(180deg, rgba(255,255,255,.05) 0%, transparent 24%);
      }

      .artifact-control-panel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 18px 20px;
        border-bottom: 1px solid rgba(255,255,255,.07);
      }

      .artifact-control-panel-title {
        color: rgba(255,255,255,.94);
        font-size: 13px;
        line-height: 1.35;
        font-weight: 700;
      }

      .artifact-control-panel-subtitle {
        color: rgba(255,255,255,.34);
        font-size: 11px;
        line-height: 1.2;
        letter-spacing: .08em;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .artifact-control-panel-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        padding: 16px 20px 4px;
      }

      .artifact-control-chip {
        display: inline-flex;
        align-items: center;
        min-height: 28px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.07);
        background: rgba(255,255,255,.04);
        color: rgba(255,255,255,.6);
        font-size: 10.5px;
        line-height: 1.2;
        font-weight: 700;
        letter-spacing: .08em;
        text-transform: uppercase;
      }

      .artifact-control-version-list {
        display: grid;
        padding: 12px 16px 16px;
      }

      .artifact-control-version-row {
        display: grid;
        grid-template-columns: minmax(0, 1.34fr) auto auto auto;
        gap: 12px;
        align-items: center;
        padding: 14px 12px;
        border-top: 1px solid rgba(255,255,255,.06);
      }

      .artifact-control-version-main {
        min-width: 0;
      }

      .artifact-control-version-tag {
        color: rgba(255,255,255,.94);
        font-size: 14px;
        line-height: 1.3;
        font-weight: 700;
      }

      .artifact-control-version-digest,
      .artifact-control-version-time,
      .artifact-control-version-size {
        color: rgba(255,255,255,.48);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 11px;
        line-height: 1.35;
      }

      .artifact-control-version-status {
        justify-self: end;
        padding: 5px 9px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.08);
        font-size: 10px;
        line-height: 1;
        font-weight: 700;
        letter-spacing: .08em;
        text-transform: uppercase;
      }

      .artifact-control-registry-panel {
        background:
          linear-gradient(180deg, rgba(16,20,29,.96) 0%, rgba(13,15,22,.94) 100%);
        padding: 22px 22px 20px;
      }

      .artifact-control-registry-panel::before {
        background:
          radial-gradient(circle at 100% 0%, rgba(96,165,250,.18) 0%, transparent 34%),
          linear-gradient(180deg, rgba(255,255,255,.05) 0%, transparent 24%);
      }

      .artifact-control-registry-head {
        display: flex;
        align-items: flex-start;
        gap: 14px;
      }

      .artifact-control-registry-icon {
        width: 52px;
        height: 52px;
        border-radius: 18px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #60a5fa;
        border: 1px solid rgba(96,165,250,.22);
        background: linear-gradient(180deg, rgba(20,31,55,.9) 0%, rgba(14,22,40,.78) 100%);
        box-shadow: inset 0 1px 0 rgba(255,255,255,.04);
        flex: 0 0 auto;
      }

      .artifact-control-registry-title {
        margin: 0;
        color: rgba(255,255,255,.95);
        font-size: 22px;
        line-height: 1.14;
        letter-spacing: -.04em;
        font-weight: 700;
      }

      .artifact-control-registry-description {
        margin: 10px 0 0;
        color: rgba(255,255,255,.66);
        font-size: var(--type-size-card-description);
        line-height: var(--type-line-card-description);
        font-weight: var(--type-weight-card-description);
      }

      .artifact-control-credentials,
      .artifact-control-target-list {
        display: grid;
        gap: 10px;
      }

      .artifact-control-credentials {
        margin-top: 18px;
      }

      .artifact-control-credential-row,
      .artifact-control-target-row {
        display: grid;
        grid-template-columns: auto 1fr;
        align-items: center;
        gap: 10px 14px;
        padding: 12px 14px;
        border-radius: 18px;
        border: 1px solid rgba(255,255,255,.07);
        background: rgba(255,255,255,.04);
      }

      .artifact-control-credential-row span {
        color: rgba(255,255,255,.36);
        font-size: 10px;
        line-height: 1.2;
        letter-spacing: .1em;
        font-weight: 700;
        text-transform: uppercase;
      }

      .artifact-control-credential-row strong {
        color: rgba(255,255,255,.88);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 11px;
        line-height: 1.35;
        text-align: right;
      }

      .artifact-control-target-list {
        margin-top: 16px;
        margin-top: auto;
      }

      .artifact-control-target-row {
        grid-template-columns: minmax(0, 1fr) auto;
      }

      .artifact-control-target-main {
        min-width: 0;
      }

      .artifact-control-target-name {
        color: rgba(255,255,255,.9);
        font-size: 13.5px;
        line-height: 1.35;
        font-weight: 700;
      }

      .artifact-control-target-location {
        color: rgba(255,255,255,.46);
        font-family: var(--font-geist-mono), var(--font-mono), monospace;
        font-size: 10.5px;
        line-height: 1.45;
        margin-top: 3px;
        overflow-wrap: anywhere;
      }

      .artifact-control-target-status {
        display: inline-flex;
        align-items: center;
        min-height: 26px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,.08);
        font-size: 10px;
        line-height: 1;
        font-weight: 700;
        letter-spacing: .08em;
        text-transform: uppercase;
      }

      .artifact-control-dock {
        --artifact-control-dock-x: -50%;
        position: absolute;
        left: 50%;
        bottom: 18px;
        transform: translate3d(var(--artifact-control-dock-x), 0, 0);
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 64px;
        padding: 10px 14px;
        border-radius: 24px;
        background:
          linear-gradient(180deg, rgba(255,255,255,.18) 0%, rgba(255,255,255,.06) 100%),
          linear-gradient(180deg, rgba(35,30,40,.68) 0%, rgba(24,20,29,.52) 100%);
        border: 1px solid rgba(255,255,255,.14);
        box-shadow:
          0 14px 26px rgba(0,0,0,.2),
          inset 0 1px 0 rgba(255,255,255,.14);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        isolation: isolate;
      }

      .artifact-control-dock::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background: linear-gradient(180deg, rgba(255,255,255,.14) 0%, transparent 38%);
        pointer-events: none;
      }

      .artifact-control-dock-tile {
        width: 42px;
        height: 42px;
        border-radius: 15px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        position: relative;
        z-index: 1;
        border: 1px solid rgba(255,255,255,.08);
        background:
          linear-gradient(180deg, rgba(15,15,20,.78) 0%, rgba(28,26,34,.54) 100%);
        box-shadow:
          inset 0 1px 0 rgba(255,255,255,.04),
          0 8px 12px rgba(0,0,0,.14);
        color: rgba(255,255,255,.82);
      }

      .artifact-control-dock-image {
        width: 28px;
        height: 28px;
        object-fit: contain;
        display: block;
      }

      .artifact-control-dock-image-harbor {
        width: 30px;
        height: 30px;
      }

      .artifact-control-dock-image-trivy {
        width: 28px;
        height: 28px;
      }

      .artifact-control-dock-icon-tile {
        color: rgba(255,255,255,.7);
      }

      html[data-theme="light"] .artifact-scan-window {
        border-color: rgba(255,255,255,0.08);
        background:
          linear-gradient(180deg, rgba(27,25,31,0.985) 0%, rgba(18,16,22,0.96) 100%);
        box-shadow: 0 24px 48px rgba(0,0,0,0.18);
        color: #ffffff;
      }

      html[data-theme="light"] .artifact-scan-window-head {
        border-bottom-color: rgba(255,255,255,0.06);
      }

      html[data-theme="light"] .artifact-scan-window-title {
        color: rgba(255,255,255,0.92);
      }

      html[data-theme="light"] .artifact-scan-window-time {
        color: rgba(255,255,255,0.36);
      }

      html[data-theme="light"] .artifact-scan-summary-grid {
        border-bottom-color: rgba(255,255,255,0.06);
      }

      html[data-theme="light"] .artifact-scan-summary-cell + .artifact-scan-summary-cell {
        border-left-color: rgba(255,255,255,0.05);
      }

      html[data-theme="light"] .artifact-scan-summary-label {
        color: rgba(255,255,255,0.28);
      }

      html[data-theme="light"] .artifact-scan-report-row {
        border-top-color: rgba(255,255,255,0.06);
      }

      html[data-theme="light"] .artifact-scan-report-package,
      html[data-theme="light"] .artifact-scan-report-score {
        color: rgba(255,255,255,0.62);
      }

      html[data-theme="light"] .artifact-control-board {
        background:
          radial-gradient(circle at 10% 0%, rgba(255,106,34,0.16) 0%, transparent 30%),
          radial-gradient(circle at 100% 100%, rgba(96,165,250,0.12) 0%, transparent 34%),
          linear-gradient(180deg, rgba(255,251,247,0.98) 0%, rgba(255,244,236,0.96) 100%);
        border-color: rgba(255,106,34,0.1);
        box-shadow:
          0 24px 48px rgba(191,102,48,0.09),
          inset 0 1px 0 rgba(255,255,255,0.78);
      }

      html[data-theme="light"] .artifact-control-board::before {
        background:
          linear-gradient(rgba(255,106,34,.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,106,34,.04) 1px, transparent 1px);
        opacity: .32;
      }

      html[data-theme="light"] .artifact-control-board::after {
        border-color: rgba(255,106,34,0.08);
      }

      html[data-theme="light"] .artifact-control-flow::before {
        background: linear-gradient(90deg, rgba(255,106,34,.16), rgba(245,158,11,.2), rgba(96,165,250,.18));
      }

      html[data-theme="light"] .artifact-control-flow::after {
        background: linear-gradient(90deg, transparent 0%, rgba(255,106,34,.72) 28%, rgba(245,158,11,.72) 58%, rgba(96,165,250,.6) 78%, transparent 100%);
      }

      html[data-theme="light"] .artifact-control-step-label {
        color: rgb(var(--app-text-rgb) / .72);
      }

      html[data-theme="light"] .artifact-control-step-node {
        color: rgb(var(--brand-primary-rgb));
        background:
          linear-gradient(180deg, rgba(255,106,34,.16) 0%, rgba(255,106,34,.06) 100%);
        border-color: rgba(255,106,34,.18);
        box-shadow:
          0 0 0 5px rgba(255,106,34,.06),
          0 10px 20px rgba(191,102,48,.08);
      }

      html[data-theme="light"] .artifact-control-action-card {
        background:
          linear-gradient(180deg, rgba(255,252,248,.96) 0%, rgba(255,244,237,.94) 100%);
        border-color: rgba(255,106,34,.09);
        box-shadow:
          0 18px 32px rgba(191,102,48,.08),
          inset 0 1px 0 rgba(255,255,255,.74);
      }

      html[data-theme="light"] .artifact-control-action-card .artifact-deploy-title,
      html[data-theme="light"] .artifact-control-panel-title,
      html[data-theme="light"] .artifact-control-registry-title,
      html[data-theme="light"] .artifact-control-version-tag,
      html[data-theme="light"] .artifact-control-target-name {
        color: rgb(var(--app-text-rgb));
      }

      html[data-theme="light"] .artifact-control-action-card .artifact-deploy-description,
      html[data-theme="light"] .artifact-control-registry-description {
        color: rgb(var(--app-text-muted-rgb));
      }

      html[data-theme="light"] .artifact-control-card-detail,
      html[data-theme="light"] .artifact-control-chip,
      html[data-theme="light"] .artifact-control-credential-row,
      html[data-theme="light"] .artifact-control-target-row {
        border-color: rgba(255,106,34,0.08);
        background: rgba(255,255,255,0.56);
      }

      html[data-theme="light"] .artifact-control-card-detail,
      html[data-theme="light"] .artifact-control-panel-subtitle,
      html[data-theme="light"] .artifact-control-version-digest,
      html[data-theme="light"] .artifact-control-version-time,
      html[data-theme="light"] .artifact-control-version-size,
      html[data-theme="light"] .artifact-control-target-location,
      html[data-theme="light"] .artifact-control-credential-row span,
      html[data-theme="light"] .artifact-control-card-meta-label,
      html[data-theme="light"] .artifact-control-chip {
        color: rgb(var(--app-text-muted-rgb) / .72);
      }

      html[data-theme="light"] .artifact-control-card-meta {
        border-top-color: rgba(255,106,34,0.08);
      }

      html[data-theme="light"] .artifact-control-card-meta-value,
      html[data-theme="light"] .artifact-control-credential-row strong {
        color: rgb(var(--app-text-rgb));
      }

      html[data-theme="light"] .artifact-control-version-panel {
        background:
          linear-gradient(180deg, rgba(252,250,255,.96) 0%, rgba(244,243,250,.94) 100%);
        border-color: rgba(96,165,250,0.12);
        box-shadow:
          0 18px 34px rgba(89,107,153,.08),
          inset 0 1px 0 rgba(255,255,255,.74);
      }

      html[data-theme="light"] .artifact-control-version-panel::before {
        background:
          radial-gradient(circle at 100% 0%, rgba(96,165,250,.12) 0%, transparent 36%),
          linear-gradient(180deg, rgba(255,255,255,.46) 0%, transparent 24%);
      }

      html[data-theme="light"] .artifact-control-panel-head {
        border-bottom-color: rgba(96,165,250,0.1);
      }

      html[data-theme="light"] .artifact-control-version-row {
        border-top-color: rgba(96,165,250,0.08);
      }

      html[data-theme="light"] .artifact-control-registry-panel {
        background:
          linear-gradient(180deg, rgba(245,249,255,.96) 0%, rgba(238,244,252,.94) 100%);
        border-color: rgba(96,165,250,0.12);
        box-shadow:
          0 18px 34px rgba(89,107,153,.08),
          inset 0 1px 0 rgba(255,255,255,.72);
      }

      html[data-theme="light"] .artifact-control-registry-panel::before {
        background:
          radial-gradient(circle at 100% 0%, rgba(96,165,250,.12) 0%, transparent 34%),
          linear-gradient(180deg, rgba(255,255,255,.4) 0%, transparent 24%);
      }

      html[data-theme="light"] .artifact-control-registry-icon {
        color: #3b82f6;
        border-color: rgba(59,130,246,.16);
        background: linear-gradient(180deg, rgba(236,244,255,.96) 0%, rgba(226,238,252,.92) 100%);
        box-shadow: inset 0 1px 0 rgba(255,255,255,.72);
      }

      html[data-theme="light"] .artifact-control-dock {
        background:
          linear-gradient(180deg, rgba(255,255,255,.78) 0%, rgba(255,247,241,.54) 100%);
        border-color: rgba(255,255,255,.62);
        box-shadow:
          0 14px 24px rgba(191,102,48,.1),
          inset 0 1px 0 rgba(255,255,255,.74);
      }

      html[data-theme="light"] .artifact-control-dock-tile {
        border-color: rgba(255,106,34,.08);
        background:
          linear-gradient(180deg, rgba(255,255,255,.86) 0%, rgba(248,240,233,.62) 100%);
        box-shadow:
          inset 0 1px 0 rgba(255,255,255,.7),
          0 8px 12px rgba(191,102,48,.08);
        color: rgb(var(--app-text-rgb) / .78);
      }

      .artifact-integrations-grid {
        display: grid;
        grid-template-columns: minmax(0, .94fr) minmax(0, 1.06fr);
        gap: 18px;
        align-items: stretch;
      }

      .artifact-integrations-panel {
        display: flex;
        flex-direction: column;
        min-height: 100%;
        background:
          linear-gradient(145deg, color-mix(in srgb, var(--artifact-card-accent) 10%, rgb(var(--app-surface-strong-rgb))) 0%, rgb(var(--app-surface-rgb) / .92) 100%);
        padding: 26px 24px;
      }

      .artifact-integrations-credentials,
      .artifact-metadata-list {
        display: grid;
        grid-template-rows: repeat(3, minmax(58px, auto));
        gap: 10px;
        margin-top: auto;
        padding-top: 20px;
      }

      .artifact-credential-row,
      .artifact-metadata-row {
        display: grid;
        grid-template-columns: auto 1fr;
        align-items: center;
        gap: 12px 16px;
        min-height: 58px;
        padding: 14px 16px;
        border-radius: 18px;
        border: 1px solid var(--artifact-panel-border);
        background: var(--artifact-row-bg);
      }

      .artifact-credential-row span,
      .artifact-metadata-row span {
        color: rgb(var(--app-text-muted-rgb) / .72);
        font-size: 11px;
        line-height: 1.2;
        letter-spacing: 0.08em;
        font-weight: 700;
        text-transform: uppercase;
      }

      .artifact-credential-row strong,
      .artifact-metadata-row strong {
        color: rgb(var(--app-text-rgb));
        font-size: 14px;
        line-height: 1.4;
        font-weight: 600;
        text-align: right;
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
        .artifact-hero-button:hover {
          transform: translateY(-2px);
        }

        .artifact-benefit-card:hover,
        .artifact-version-browser:hover,
        .artifact-version-side:hover,
        .artifact-deploy-card:hover,
        .artifact-control-version-panel:hover,
        .artifact-control-registry-panel:hover,
        .artifact-integrations-panel:hover,
        .artifact-rbac-panel:hover,
        .artifact-rbac-table:hover,
        .artifact-scan-info-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 22px 42px rgb(var(--app-shadow-rgb) / .1);
        }
      }

      @media (max-width: 1100px) {
        .artifact-hero-grid {
          grid-template-columns: 1fr;
          gap: 40px;
        }

        .artifact-version-shell {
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

        .artifact-hero-logo-ring {
          width: 388px;
          height: 388px;
        }

        .artifact-benefit-grid {
          gap: 16px;
        }

        .artifact-section-header-description {
          max-width: min(100%, 680px) !important;
        }

        .artifact-control-layout {
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        }

        .artifact-control-version-panel {
          grid-column: 1 / -1;
        }
      }

      @media (max-width: 980px) {
        .artifact-scan-shell,
        .artifact-version-shell,
        .artifact-integrations-grid,
        .artifact-rbac-panel-grid,
        .artifact-benefit-grid {
          grid-template-columns: 1fr;
        }

        .artifact-scan-shell {
          gap: 26px;
          align-items: stretch;
        }

        .artifact-section-header {
          margin-bottom: 4px;
        }

        .artifact-scan-report-stage {
          padding-bottom: 40px;
        }

        .artifact-scan-dock {
          left: 28px;
        }

        .artifact-rbac-table table {
          min-width: 420px;
        }

        .artifact-control-board {
          padding: 24px 24px 88px;
        }

        .artifact-control-flow {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .artifact-control-flow::before,
        .artifact-control-flow::after {
          display: none;
        }

        .artifact-scan-summary-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .artifact-scan-summary-cell + .artifact-scan-summary-cell {
          border-left: none;
        }
      }

      @media (max-width: 860px) {
        .artifact-hero-grid {
          gap: 32px;
        }

        .artifact-hero-copy {
          max-width: 760px;
          margin: 0 auto;
        }

        .artifact-scan-copy {
          padding-right: 0;
        }

        .artifact-scan-report-stage {
          padding-bottom: 34px;
        }

        .artifact-rbac-table th,
        .artifact-rbac-table td {
          padding: 12px 12px;
        }

        .artifact-version-row {
          grid-template-columns: minmax(0, 1fr) auto auto;
        }

        .artifact-version-time {
          justify-self: end;
        }

        .artifact-version-size {
          justify-self: start;
        }

        .artifact-version-status {
          grid-column: span 3;
          justify-self: start;
        }

        .artifact-integrations-panel,
        .artifact-deploy-card {
          padding: 24px 22px;
        }

        .artifact-section-header {
          gap: 12px;
        }

        .artifact-section-header-description {
          font-size: 14.5px;
        }

        .artifact-control-layout {
          grid-template-columns: 1fr;
        }

        .artifact-control-version-panel {
          grid-column: auto;
        }

        .artifact-control-stack {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          grid-template-rows: none;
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

        .artifact-hero-logo-ring {
          width: 304px;
          height: 304px;
        }

        .artifact-hero-logo-node {
          width: 30px;
          height: 30px;
        }

        .artifact-hero-logo-image {
          width: 22px;
          height: 22px;
        }

        .artifact-hero-image-shell {
          width: min(100%, 320px);
        }

        .artifact-hero-image {
          width: min(100%, 286px);
        }

        .artifact-benefit-card,
        .artifact-version-browser,
        .artifact-version-side,
        .artifact-deploy-card,
        .artifact-control-version-panel,
        .artifact-control-registry-panel,
        .artifact-integrations-panel,
        .artifact-rbac-panel,
        .artifact-rbac-table,
        .artifact-scan-window {
          border-radius: 22px !important;
        }

        .artifact-version-browser-head {
          padding: 16px 16px 14px;
          flex-wrap: wrap;
        }

        .artifact-version-row {
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 10px 12px;
          padding: 14px 16px;
        }

        .artifact-version-digest {
          overflow-wrap: anywhere;
        }

        .artifact-version-time,
        .artifact-version-size {
          text-align: left;
        }

        .artifact-version-size {
          justify-self: start;
        }

        .artifact-version-status {
          grid-column: 1 / -1;
        }

        .artifact-scan-window {
          min-height: 0;
        }

        .artifact-scan-summary-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .artifact-scan-summary-cell {
          padding: 14px 6px 12px;
        }

        .artifact-scan-report-row {
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 10px 12px;
          padding: 12px 14px;
        }

        .artifact-scan-report-package {
          grid-column: 1 / -1;
          text-align: left;
        }

        .artifact-scan-dock {
          position: relative;
          left: auto;
          bottom: auto;
          margin: 16px auto 0;
          justify-content: center;
        }

        .artifact-scan-dock-icon {
          width: 42px;
          height: 42px;
        }

        .artifact-deploy-card,
        .artifact-integrations-panel,
        .artifact-version-side {
          padding: 22px 20px;
        }

        .artifact-control-board {
          padding: 20px 18px 18px;
        }

        .artifact-control-flow {
          grid-template-columns: 1fr;
          gap: 12px;
        }

        .artifact-control-step {
          flex-direction: row;
          align-items: center;
          min-height: auto;
        }

        .artifact-control-step-label {
          max-width: none;
        }

        .artifact-control-stack {
          grid-template-columns: 1fr;
        }

        .artifact-control-panel-head {
          padding: 16px 16px 14px;
          flex-wrap: wrap;
        }

        .artifact-control-panel-chips {
          padding: 14px 16px 2px;
        }

        .artifact-control-version-list {
          padding: 10px 12px 12px;
        }

        .artifact-control-version-row {
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 10px 12px;
          padding: 12px 10px;
        }

        .artifact-control-version-size {
          justify-self: start;
        }

        .artifact-control-version-status {
          grid-column: 1 / -1;
          justify-self: start;
        }

        .artifact-control-credential-row {
          grid-template-columns: 1fr;
        }

        .artifact-control-credential-row strong {
          text-align: left;
          overflow-wrap: anywhere;
        }

        .artifact-control-dock {
          --artifact-control-dock-x: 0;
          position: relative;
          left: auto;
          bottom: auto;
          transform: translate3d(0, 0, 0);
          width: fit-content;
          margin: 18px auto 0;
        }

        .artifact-credential-row strong,
        .artifact-metadata-row strong {
          overflow-wrap: anywhere;
          text-align: left;
        }

        .artifact-rbac-table th,
        .artifact-rbac-table td {
          padding: 11px 10px;
        }
      }

      @media (max-width: 560px) {
        .artifact-hero-grid {
          gap: 28px;
        }

        .artifact-hero-copy h1 {
          font-size: 40px !important;
        }

        .artifact-benefit-grid,
        .artifact-deploy-grid,
        .artifact-integrations-grid,
        .artifact-rbac-panel-grid {
          gap: 14px;
        }

        .artifact-scan-shell {
          gap: 22px;
        }

        .artifact-version-shell {
          gap: 14px;
        }

        .artifact-hero-actions {
          display: grid !important;
          grid-template-columns: 1fr;
          justify-content: stretch !important;
        }

        .artifact-hero-button {
          width: 100%;
          justify-content: center;
        }

        .artifact-scan-summary-label {
          font-size: 9px;
          letter-spacing: 0.07em;
        }

        .artifact-scan-report-cve,
        .artifact-scan-report-package,
        .artifact-scan-report-score {
          font-size: 11px;
        }

        .artifact-rbac-table table {
          min-width: 360px;
        }

        .artifact-rbac-table td:first-child {
          min-width: 140px !important;
        }

        .artifact-version-browser-title,
        .artifact-version-browser-subtitle {
          width: 100%;
        }

        .artifact-version-browser-head {
          align-items: flex-start;
        }

        .artifact-credential-row,
        .artifact-metadata-row {
          grid-template-columns: 1fr;
          padding: 12px 14px;
        }

        .artifact-section-header-mark {
          width: 62px;
        }

        .artifact-control-board {
          border-radius: 26px;
        }

        .artifact-control-action-card,
        .artifact-control-registry-panel,
        .artifact-control-version-panel {
          border-radius: 22px;
        }
      }

      @media (max-width: 420px) {
        .artifact-hero-visual {
          min-height: 272px;
        }

        .artifact-hero-universe {
          width: 290px;
          height: 290px;
        }

        .artifact-hero-orbit-outer {
          width: 258px;
          height: 258px;
        }

        .artifact-hero-orbit-inner {
          width: 196px;
          height: 196px;
        }

        .artifact-hero-logo-ring {
          width: 256px;
          height: 256px;
        }

        .artifact-hero-logo-node {
          width: 28px;
          height: 28px;
        }

        .artifact-hero-logo-image {
          width: 20px;
          height: 20px;
        }

        .artifact-hero-image-shell {
          width: min(100%, 268px);
        }

        .artifact-hero-image {
          width: min(100%, 238px);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .artifact-feature-shell,
        .artifact-feature-reveal,
        .artifact-stage-rise,
        .artifact-stage-fade,
        .artifact-hero-button,
        .artifact-hero-universe,
        .artifact-hero-glow,
        .artifact-hero-orbit,
        .artifact-hero-logo-ring,
        .artifact-hero-logo-image,
        .artifact-hero-image-shell,
        .artifact-hero-spark,
        .artifact-benefit-card::before,
        .artifact-version-browser::before,
        .artifact-version-side::before,
        .artifact-deploy-card::before,
        .artifact-control-flow::after,
        .artifact-control-dock,
        .artifact-control-board::before,
        .artifact-scan-report-stage,
        .artifact-version-browser,
        .artifact-version-side,
        .artifact-control-action-card,
        .artifact-control-version-panel,
        .artifact-control-registry-panel,
        .artifact-integrations-panel,
        .artifact-rbac-panel,
        .artifact-rbac-table,
        .artifact-control-step-node,
        .artifact-integrations-panel::before,
        .artifact-rbac-panel::before,
        .artifact-rbac-table::before,
        .artifact-scan-report-stage::before,
        .artifact-scan-dock,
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
