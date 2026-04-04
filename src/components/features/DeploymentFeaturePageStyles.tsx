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
          transform: scale(1.015);
          filter: blur(8px);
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
          transform: translate3d(0, 22px, 0) scale(.96);
          filter: blur(16px);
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
          transform: translate3d(0, 26px, 0) scale(.995);
          filter: blur(10px);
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
          transform: translate3d(0, 16px, 0) scale(.995);
          filter: blur(6px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes deployment-accent-pulse {
        0%, 100% {
          filter: drop-shadow(0 6px 12px rgb(var(--brand-primary-rgb) / .1));
        }
        50% {
          filter: drop-shadow(0 10px 18px rgb(var(--brand-primary-rgb) / .14));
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

      @keyframes deployment-log-line-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 8px, 0);
          filter: blur(6px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          filter: blur(0);
        }
      }

      @keyframes deployment-log-cursor-blink {
        0%, 100% {
          opacity: .22;
        }
        45% {
          opacity: 1;
        }
      }

      @keyframes deployment-preview-float-soft {
        0%, 100% {
          transform: translate3d(0, 0, 0);
        }
        50% {
          transform: translate3d(0, -4px, 0);
        }
      }

      @keyframes deployment-preview-float-soft-reverse {
        0%, 100% {
          transform: translate3d(0, 0, 0);
        }
        50% {
          transform: translate3d(0, 4px, 0);
        }
      }

      @keyframes deployment-window-bar-in {
        0% {
          opacity: 0;
          transform: translate3d(0, -10px, 0);
          filter: blur(8px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          filter: blur(0);
        }
      }

      .deployment-page-shell {
        animation: deployment-page-shell-in .36s ease-out both;
      }

      .deployment-page-grid {
        animation: deployment-page-grid-in .72s cubic-bezier(.16, 1, .3, 1) .03s both;
        transform-origin: center top;
      }

      .deployment-page-orb {
        animation: deployment-page-orb-in .8s cubic-bezier(.16, 1, .3, 1) both;
      }

      .deployment-page-stage {
        animation: deployment-page-stage-in .76s cubic-bezier(.16, 1, .3, 1) .04s both;
        transform-origin: center top;
      }

      .deployment-page-reveal {
        opacity: 0;
        transform: translate3d(0, 16px, 0) scale(.995);
        filter: blur(6px);
        transition:
          opacity .42s cubic-bezier(.16, 1, .3, 1),
          transform .42s cubic-bezier(.16, 1, .3, 1),
          filter .42s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--deployment-reveal-delay, 0ms);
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
        animation: deployment-accent-pulse 1.6s ease-out 1 both;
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

      .deployment-feature-section-types::before {
        left: 2%;
        top: 6%;
        width: 26%;
        height: 220px;
        border-radius: 999px;
        background:
          radial-gradient(circle, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 70%);
        filter: blur(34px);
        opacity: .78;
      }

      .deployment-feature-section-types::after {
        right: 4%;
        bottom: 10%;
        width: 26%;
        height: 180px;
        border-radius: 999px;
        background:
          radial-gradient(circle, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 70%);
        filter: blur(32px);
        opacity: .65;
      }

      .deployment-feature-section-capabilities::before {
        left: 8%;
        top: 14%;
        width: 24%;
        height: 160px;
        border-radius: 999px;
        background:
          radial-gradient(circle, rgb(var(--brand-primary-rgb) / .14) 0%, transparent 72%);
        filter: blur(30px);
        opacity: .72;
      }

      .deployment-feature-section-capabilities::after {
        right: 5%;
        bottom: 12%;
        width: 24%;
        height: 150px;
        border-radius: 999px;
        background:
          radial-gradient(circle, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 72%);
        filter: blur(28px);
        opacity: .62;
      }

      .deployment-feature-section-flow::before {
        left: 10%;
        right: 10%;
        top: 8%;
        height: 130px;
        border-radius: 999px;
        background:
          radial-gradient(circle at 24% 50%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 22%),
          radial-gradient(circle at 76% 50%, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 20%);
        filter: blur(32px);
        opacity: .72;
      }

      .deployment-feature-section-flow::after {
        left: 18%;
        right: 18%;
        bottom: 2%;
        height: 120px;
        border-radius: 999px;
        background:
          radial-gradient(circle at 50% 50%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 42%);
        filter: blur(36px);
        opacity: .58;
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

      .deployment-types-aside-panel,
      .deployment-types-mascot-card,
      .deployment-type-card,
      .deployment-capability-card,
      .deployment-flow-stage-card,
      .deployment-flow-summary-card,
      .deployment-flow-environment-card {
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        transition:
          transform .24s cubic-bezier(.16, 1, .3, 1),
          box-shadow .24s cubic-bezier(.16, 1, .3, 1),
          border-color .24s ease;
      }

      .deployment-type-highlight,
      .deployment-type-detail-card,
      .deployment-types-index-row,
      .deployment-capability-point,
      .deployment-flow-highlight,
      .deployment-environment-row {
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        transition:
          transform .22s cubic-bezier(.16, 1, .3, 1),
          box-shadow .22s ease,
          border-color .22s ease;
      }

      .deployment-types-aside-panel {
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
      }

      .deployment-types-mascot {
        position: relative;
        filter: drop-shadow(0 10px 18px rgb(var(--app-shadow-rgb) / .08));
      }

      .deployment-types-aside-panel::before,
      .deployment-type-card::before,
      .deployment-capability-card::before,
      .deployment-flow-stage-card::before,
      .deployment-flow-summary-card::before,
      .deployment-flow-environment-card::before {
        border-radius: inherit;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .08) 0%, transparent 18%),
          radial-gradient(circle at 12% 0%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 28%);
        opacity: .82;
      }

      .deployment-type-card:hover,
      .deployment-capability-card:hover,
      .deployment-flow-stage-card:hover,
      .deployment-flow-summary-card:hover,
      .deployment-flow-environment-card:hover {
        transform: translate3d(0, -3px, 0);
        box-shadow:
          0 14px 28px rgb(var(--app-shadow-rgb) / .08),
          0 0 0 1px rgb(var(--brand-primary-rgb) / .06);
      }

      .deployment-types-aside-panel:hover .deployment-types-index-row,
      .deployment-type-card:hover .deployment-type-detail-card,
      .deployment-type-card:hover .deployment-type-highlight,
      .deployment-capability-card:hover .deployment-capability-point,
      .deployment-flow-summary-card:hover .deployment-flow-highlight,
      .deployment-flow-environment-card:hover .deployment-environment-row {
        transform: translate3d(0, -1px, 0);
        box-shadow:
          0 8px 14px rgb(var(--app-shadow-rgb) / .05),
          inset 0 1px 0 rgb(255 255 255 / .08);
      }

      .deployment-flow-stage-rail {
        position: relative;
      }

      .deployment-flow-stage-rail::before {
        display: none;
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
      .deployment-types-aside-panel,
      .deployment-types-mascot-card,
      .deployment-type-card,
      .deployment-capability-card,
      .deployment-flow-stage-card,
      .deployment-flow-summary-card,
      .deployment-flow-environment-card,
      .deployment-step-card,
      .deployment-log-window {
        position: relative;
        isolation: isolate;
      }

      .deployment-preview-shell::before,
      .deployment-types-aside-panel::before,
      .deployment-types-mascot-card::before,
      .deployment-type-card::before,
      .deployment-capability-card::before,
      .deployment-flow-stage-card::before,
      .deployment-flow-summary-card::before,
      .deployment-flow-environment-card::before,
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

      .deployment-types-aside-panel::before {
        background:
          radial-gradient(circle at 14% 0%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 30%),
          radial-gradient(circle at 100% 100%, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 24%),
          linear-gradient(180deg, rgb(255 255 255 / .08) 0%, transparent 24%);
        opacity: .82;
      }

      .deployment-types-mascot-card::before {
        background:
          radial-gradient(circle at 12% 0%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 30%),
          linear-gradient(180deg, rgb(255 255 255 / .08) 0%, transparent 24%);
        opacity: .8;
      }

      .deployment-preview-board {
        overflow: hidden;
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        transform: translateZ(0);
        transition:
          transform .24s cubic-bezier(.16, 1, .3, 1),
          box-shadow .24s cubic-bezier(.16, 1, .3, 1),
          border-color .24s ease;
      }

      .deployment-preview-board::before {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        border-radius: inherit;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .07) 0%, transparent 15%, transparent 76%, rgb(255 255 255 / .025) 100%),
          radial-gradient(circle at 8% 0%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 28%),
          radial-gradient(circle at 92% 100%, rgb(var(--brand-secondary-rgb) / .08) 0%, transparent 26%);
        opacity: .88;
        z-index: 0;
      }

      .deployment-preview-board:hover {
        transform: translate3d(0, -3px, 0);
        box-shadow:
          0 20px 38px rgb(var(--app-shadow-rgb) / .12),
          0 0 0 1px rgb(var(--brand-primary-rgb) / .08);
      }

      .deployment-preview-window-bar {
        position: relative;
        z-index: 2;
        animation: deployment-window-bar-in .52s cubic-bezier(.16, 1, .3, 1) .08s both;
      }

      .deployment-preview-floating-badge,
      .deployment-preview-floating-dock {
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
      }

      .deployment-preview-floating-badge,
      .deployment-preview-floating-dock-icon {
        width: 42px;
        height: 42px;
        border-radius: var(--radius-md);
        display: grid;
        place-items: center;
        background:
          linear-gradient(180deg, rgb(var(--app-surface-rgb) / .78) 0%, rgb(var(--app-surface-rgb) / .54) 100%);
        border: 1px solid rgb(255 255 255 / .1);
        color: var(--app-text);
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .04),
          0 6px 10px rgb(var(--app-shadow-rgb) / .05);
      }

      .deployment-preview-floating-badge {
        position: relative;
        overflow: hidden;
      }

      .deployment-preview-kubernetes-mark {
        position: relative;
        z-index: 1;
        width: auto;
        height: auto;
        filter:
          drop-shadow(0 4px 8px rgb(var(--app-shadow-rgb) / .08))
          drop-shadow(0 0 6px rgb(var(--brand-primary-rgb) / .04));
      }

      .deployment-preview-floating-dock {
        position: relative;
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
      }

      .deployment-preview-floating-badge-wrap {
        min-height: auto;
        padding: 8px;
        gap: 0;
        animation: deployment-preview-float-soft 7.2s ease-in-out infinite;
      }

      .deployment-preview-floating-badge-wrap .deployment-preview-floating-badge {
        background: transparent;
        border: none;
        box-shadow: none;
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
        transition:
          transform .28s cubic-bezier(.16, 1, .3, 1),
          box-shadow .28s ease,
          background .28s ease;
      }

      .deployment-preview-floating-dock-icon svg,
      .deployment-preview-floating-dock-icon img {
        position: relative;
        z-index: 1;
      }

      .deployment-preview-floating-dock-left {
        animation: deployment-preview-float-soft 7.8s ease-in-out infinite;
      }

      .deployment-preview-floating-dock-right {
        animation: deployment-preview-float-soft-reverse 8.4s ease-in-out infinite;
      }

      .deployment-preview-floating-dock:hover .deployment-preview-floating-dock-icon {
        transform: translateY(-1px);
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .06),
          0 8px 14px rgb(var(--app-shadow-rgb) / .06);
      }

      .deployment-preview-meta-row {
        position: relative;
        z-index: 2;
      }

      .deployment-preview-image-frame {
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .04),
          0 10px 18px rgb(var(--app-shadow-rgb) / .1);
      }

      .deployment-preview-screenshot {
        transition: transform .48s cubic-bezier(.16, 1, .3, 1);
      }

      .deployment-preview-board:hover .deployment-preview-screenshot {
        transform: scale(1.01);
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
        transform: translateY(-1px);
        box-shadow:
          0 8px 16px rgb(var(--app-shadow-rgb) / .05),
          inset 0 1px 0 rgb(255 255 255 / .1);
      }

      .deployment-preview-mobile-dock {
        min-height: auto;
        padding: 8px 10px;
        gap: 8px;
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
        display: none;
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
        transform: translate3d(0, -3px, 0);
        box-shadow:
          0 12px 24px rgb(var(--app-shadow-rgb) / .08),
          0 0 0 1px rgb(var(--brand-primary-rgb) / .08);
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
        animation: deployment-terminal-scan 8s linear infinite;
        opacity: .34;
      }

      .deployment-log-line:hover {
        color: var(--app-text);
      }

      .deployment-log-line {
        display: block;
        animation: deployment-log-line-in .28s cubic-bezier(.16, 1, .3, 1) both;
      }

      .deployment-log-line-latest {
        color: var(--app-text);
      }

      .deployment-log-cursor {
        display: inline-block;
        margin-left: 2px;
        color: rgb(var(--brand-primary-rgb) / .92);
        animation: deployment-log-cursor-blink .92s ease-in-out infinite;
      }

      .deployment-log-window pre {
        scrollbar-width: none;
      }

      .deployment-log-window pre::-webkit-scrollbar {
        display: none;
      }

      html[data-theme="light"] .deployment-preview-shell::before {
        background:
          radial-gradient(circle at 12% 18%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 24%),
          radial-gradient(circle at 88% 12%, rgb(var(--brand-secondary-rgb) / .08) 0%, transparent 22%);
        opacity: .72;
      }

      html[data-theme="light"] .deployment-preview-board::before {
        background:
          linear-gradient(180deg, rgb(255 255 255 / .34) 0%, transparent 18%, transparent 76%, rgb(255 255 255 / .14) 100%),
          radial-gradient(circle at 8% 0%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 28%),
          radial-gradient(circle at 92% 100%, rgb(var(--brand-secondary-rgb) / .06) 0%, transparent 26%);
      }

      html[data-theme="light"] .deployment-preview-board::after {
        background:
          radial-gradient(circle at 72% 22%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 22%),
          linear-gradient(180deg, rgb(255 255 255 / .24) 0%, transparent 16%);
        opacity: .62;
      }

      html[data-theme="light"] .deployment-preview-floating-badge,
      html[data-theme="light"] .deployment-preview-floating-dock-icon {
        background:
          linear-gradient(180deg, rgb(255 255 255 / .88) 0%, rgb(248 240 232 / .64) 100%);
        border-color: rgb(var(--brand-primary-rgb) / .08);
        color: var(--app-text);
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .38),
          0 8px 12px rgb(var(--app-shadow-rgb) / .06);
      }

      html[data-theme="light"] .deployment-preview-floating-dock {
        background:
          linear-gradient(180deg, rgb(255 255 255 / .78) 0%, rgb(255 248 241 / .54) 100%),
          radial-gradient(circle at 0% 0%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 40%),
          radial-gradient(circle at 100% 100%, rgb(var(--brand-secondary-rgb) / .05) 0%, transparent 34%);
        border-color: rgb(255 255 255 / .58);
        box-shadow:
          0 10px 20px rgb(var(--app-shadow-rgb) / .07),
          inset 0 1px 0 rgb(255 255 255 / .66);
      }

      html[data-theme="light"] .deployment-preview-image-frame {
        box-shadow:
          inset 0 0 0 1px rgb(255 255 255 / .2),
          0 10px 18px rgb(var(--app-shadow-rgb) / .08);
      }

      html[data-theme="light"] .deployment-log-window::before {
        opacity: .2;
      }

      html[data-theme="light"] .deployment-dark-panel::before {
        background:
          linear-gradient(180deg, rgb(255 255 255 / .2) 0%, transparent 18%),
          radial-gradient(circle at 82% 20%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 24%);
        opacity: .52;
      }

      html[data-theme="light"] .deployment-step-card::before {
        background:
          radial-gradient(circle at 50% 0%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 36%),
          linear-gradient(180deg, rgb(255 255 255 / .24) 0%, transparent 24%);
        opacity: .58;
      }

      .deployment-mini-mascot {
        pointer-events: auto;
      }

      .deployment-preview-mascot {
        position: relative;
        filter: drop-shadow(0 10px 18px rgb(var(--app-shadow-rgb) / .08));
      }

      .deployment-logs-mascot {
        position: relative;
        z-index: 2;
        filter: drop-shadow(0 10px 16px rgb(var(--app-shadow-rgb) / .08));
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
          left: -18px;
          bottom: 26px;
          margin-bottom: 0 !important;
        }
      }

      @media (max-width: 980px) {
        .deployment-step-rail::before {
          display: none;
        }

        .deployment-flow-stage-rail::before {
          display: none;
        }

        .deployment-preview-board:hover {
          transform: none;
        }
      }

      @media (max-width: 768px) {
        .deployment-feature-section-preview::before,
        .deployment-feature-section-types::before,
        .deployment-feature-section-types::after,
        .deployment-feature-section-capabilities::before,
        .deployment-feature-section-capabilities::after,
        .deployment-feature-section-flow::before,
        .deployment-feature-section-flow::after,
        .deployment-feature-section-steps::before,
        .deployment-feature-section-steps::after,
        .deployment-feature-section-logs::before {
          opacity: .45;
          filter: blur(24px);
        }

        .deployment-preview-meta-row {
          justify-content: center;
        }

        .deployment-preview-window-bar {
          gap: 10px;
        }

        .deployment-preview-mobile-tools {
          position: relative;
          z-index: 2;
        }

        .deployment-preview-mobile-dock {
          animation: deployment-preview-float-soft 5.8s ease-in-out infinite;
        }

        .deployment-type-card:hover,
        .deployment-capability-card:hover,
        .deployment-flow-stage-card:hover,
        .deployment-flow-summary-card:hover,
        .deployment-flow-environment-card:hover {
          transform: none;
        }

        .deployment-types-aside-panel:hover .deployment-types-index-row,
        .deployment-type-card:hover .deployment-type-detail-card,
        .deployment-type-card:hover .deployment-type-highlight,
        .deployment-capability-card:hover .deployment-capability-point,
        .deployment-flow-summary-card:hover .deployment-flow-highlight,
        .deployment-flow-environment-card:hover .deployment-environment-row {
          transform: none;
          box-shadow: none;
        }
      }

      @media (max-width: 1120px) {
        .deployment-preview-floating-badge,
        .deployment-preview-floating-dock-icon {
          width: 38px;
          height: 38px;
        }

        .deployment-preview-floating-dock {
          min-height: 58px;
          padding: 8px 12px;
        }

        .deployment-preview-floating-badge-wrap {
          min-height: auto;
          padding: 7px;
        }

        .deployment-preview-floating-badge-wrap,
        .deployment-preview-floating-dock-left,
        .deployment-preview-floating-dock-right {
          animation: none;
        }
      }

      @media (max-width: 560px) {
        .deployment-preview-mobile-dock {
          width: 100%;
          justify-content: center;
        }

        .deployment-preview-window-bar {
          flex-wrap: wrap;
          justify-content: center;
        }

        .deployment-types-aside-panel,
        .deployment-types-mascot-card {
          justify-items: center;
        }

        .deployment-preview-board,
        .deployment-step-card,
        .deployment-type-card,
        .deployment-capability-card,
        .deployment-flow-stage-card,
        .deployment-flow-summary-card,
        .deployment-flow-environment-card,
        .deployment-log-window {
          box-shadow: none !important;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .deployment-page-shell,
        .deployment-page-grid,
        .deployment-page-orb,
        .deployment-page-stage,
        .deployment-title-accent,
        .deployment-status-dot,
        .deployment-log-window::before,
        .deployment-preview-window-bar,
        .deployment-preview-floating-badge-wrap,
        .deployment-preview-floating-dock-left,
        .deployment-preview-floating-dock-right,
        .deployment-preview-mobile-dock {
          animation: none !important;
        }

        .deployment-page-reveal {
          opacity: 1;
          transform: none;
          filter: none;
          transition: none;
        }

        .deployment-step-card,
        .deployment-types-aside-panel,
        .deployment-types-mascot-card,
        .deployment-type-card,
        .deployment-type-detail-card,
        .deployment-types-index-row,
        .deployment-type-highlight,
        .deployment-capability-card,
        .deployment-capability-point,
        .deployment-flow-stage-card,
        .deployment-flow-summary-card,
        .deployment-flow-highlight,
        .deployment-flow-environment-card,
        .deployment-environment-row,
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
