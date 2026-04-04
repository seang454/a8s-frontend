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

      @keyframes monitor-float-focus {
        0%, 100% {
          transform: translate3d(0, 0, 0) scale(1.01);
        }
        50% {
          transform: translate3d(0, -8px, 0) scale(1.025);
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

      @keyframes monitor-card-drift {
        0%, 100% {
          transform: translate3d(0, 0, 0);
        }
        50% {
          transform: translate3d(0, -8px, 0);
        }
      }

      @keyframes monitor-panel-drift {
        0%, 100% {
          transform: translate3d(0, 0, 0);
        }
        50% {
          transform: translate3d(0, -10px, 0);
        }
      }

      @keyframes monitor-dock-bob {
        0%, 100% {
          transform: translate3d(-50%, 0, 0);
        }
        50% {
          transform: translate3d(-50%, -7px, 0);
        }
      }

      @keyframes monitor-accent-breathe {
        0%, 100% {
          opacity: 1;
          filter: drop-shadow(0 10px 18px rgb(var(--brand-primary-rgb) / .12));
        }
        50% {
          opacity: .92;
          filter: drop-shadow(0 14px 28px rgb(var(--brand-primary-rgb) / .18));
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

      @keyframes monitor-log-line-enter {
        0% {
          opacity: 0;
          transform: translate3d(0, 8px, 0);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0);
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

      .monitor-stage-rise,
      .monitor-stage-fade {
        transition:
          opacity .62s cubic-bezier(.16, 1, .3, 1),
          transform .62s cubic-bezier(.16, 1, .3, 1),
          filter .62s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--monitor-item-delay, 0ms);
        will-change: opacity, transform, filter;
      }

      .monitor-feature-reveal .monitor-stage-rise {
        opacity: 0;
        transform: translate3d(var(--monitor-stage-x, 0), var(--monitor-stage-y, 24px), 0) scale(.986);
        filter: blur(10px);
      }

      .monitor-feature-reveal .monitor-stage-fade {
        opacity: 0;
        filter: blur(10px);
      }

      .monitor-feature-reveal.is-visible .monitor-stage-rise {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .monitor-feature-reveal.is-visible .monitor-stage-fade {
        opacity: 1;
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
        animation: monitor-accent-breathe 3.4s ease-in-out infinite;
      }

      .monitor-preview-stage {
        position: relative;
        isolation: isolate;
        min-height: 690px;
        width: min(100%, 1240px);
        margin: 0 auto;
      }

      .monitor-preview-stage::before {
        content: "";
        position: absolute;
        left: 50%;
        top: 45%;
        width: min(74vw, 820px);
        height: 320px;
        transform: translate(-50%, -50%);
        border-radius: 999px;
        background: radial-gradient(circle, rgb(var(--brand-primary-rgb) / .18) 0%, rgb(var(--brand-primary-rgb) / .1) 36%, transparent 76%);
        filter: blur(24px);
        pointer-events: none;
        z-index: 0;
      }

      .monitor-preview-stage::after {
        content: "";
        position: absolute;
        left: 50%;
        top: 46%;
        width: min(76vw, 940px);
        height: 520px;
        transform: translate(-50%, -50%);
        border-radius: 34px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .08);
        background: linear-gradient(180deg, rgb(255 255 255 / .02) 0%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .monitor-preview-board,
      .monitor-preview-mini-card,
      .monitor-pillar-card,
      .monitor-capability-card,
      .monitor-testing-card,
      .monitor-log-info-card,
      .monitor-log-window {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }

      .monitor-preview-board::before,
      .monitor-preview-mini-card::before,
      .monitor-pillar-card::before,
      .monitor-capability-card::before,
      .monitor-testing-card::before,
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
      .monitor-capability-card > *,
      .monitor-testing-card > *,
      .monitor-log-info-card > *,
      .monitor-log-window > * {
        position: relative;
        z-index: 1;
      }

      .monitor-preview-board {
        animation: monitor-float-focus 5.8s ease-in-out infinite;
      }

      .monitor-preview-mini-card {
        position: absolute;
        z-index: 3;
        backdrop-filter: blur(12px);
        animation: monitor-card-drift 6.5s ease-in-out infinite;
        opacity: .9;
        transition:
          transform .34s cubic-bezier(.22, 1, .36, 1),
          box-shadow .28s ease,
          border-color .28s ease;
      }

      .monitor-preview-mini-card[data-position="leftTop"] {
        top: 24%;
        left: -13%;
        animation-delay: -.2s;
      }

      .monitor-preview-mini-card[data-position="leftMiddle"] {
        top: 39%;
        left: -13%;
        animation-delay: -.9s;
      }

      .monitor-preview-mini-card[data-position="leftBottom"] {
        top: 54.5%;
        left: -13%;
        animation-delay: -1.6s;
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
        --monitor-pillar-mascot-offset-x: -140px;
        --monitor-pillar-mascot-offset-y: -140px;
        --monitor-pillar-light-offset-x: -70px;
        --monitor-pillar-light-offset-y: -70px;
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
        width: 138px;
        height: 138px;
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
          0 0 0 18px rgb(var(--brand-primary-rgb) / .05),
          0 0 44px rgb(var(--brand-primary-rgb) / .12);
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
        inset: -22px;
        background:
          radial-gradient(circle, rgb(var(--brand-primary-rgb) / .26) 0%, rgb(var(--brand-primary-rgb) / .12) 38%, transparent 70%);
        filter: blur(12px);
        transform: translate(var(--monitor-pillar-light-offset-x), var(--monitor-pillar-light-offset-y));
      }

      .monitor-pillar-core-ring {
        display: none;
      }

      .monitor-pillar-core-ring-secondary {
        display: none;
      }

      .monitor-pillar-guide.hero-avatar-shell {
        --avatar-shell-size: 110px;
        --avatar-orb-size: 78px;
        --avatar-horn-top: -36px;
        --avatar-horn-left: 18px;
        --avatar-horn-width: 44px;
        --avatar-eye-top: 28px;
        --avatar-eye-width: 17px;
        --avatar-eye-height: 22px;
        --avatar-eye-side: 16px;
        --avatar-pupil-width: 7px;
        --avatar-pupil-height: 10px;
        position: relative;
        z-index: 3;
        cursor: default;
        pointer-events: none;
        margin-top: var(--monitor-pillar-mascot-offset-y);
        margin-left: var(--monitor-pillar-mascot-offset-x);
        filter: drop-shadow(0 8px 14px rgb(var(--brand-primary-rgb) / .1));
      }

      .monitor-pillar-guide.hero-avatar-shell:focus-visible {
        outline: none !important;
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
        animation: monitor-card-drift 7.4s ease-in-out infinite;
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

      .monitor-pillar-card[data-pillar-position="metrics"] {
        animation-delay: -.4s;
      }

      .monitor-pillar-card[data-pillar-position="visualization"] {
        animation-delay: -1.3s;
      }

      .monitor-pillar-card[data-pillar-position="alerts"],
      .monitor-pillar-card[data-pillar-position="logs"] {
        padding-top: 6px;
      }

      .monitor-pillar-card[data-pillar-position="alerts"] {
        animation-delay: -.9s;
      }

      .monitor-pillar-card[data-pillar-position="logs"] {
        animation-delay: -1.8s;
      }

      .monitor-capability-grid {
        display: grid;
        grid-template-columns: repeat(12, minmax(0, 1fr));
        gap: 18px;
      }

      .monitor-capability-card {
        display: flex;
        flex-direction: column;
        min-height: 220px;
        animation: monitor-card-drift 7.2s ease-in-out infinite;
        transition:
          transform .34s cubic-bezier(.22, 1, .36, 1),
          box-shadow .28s ease,
          border-color .28s ease;
      }

      .monitor-capability-card[data-capability="metrics"] {
        grid-column: span 7;
        min-height: 250px;
      }

      .monitor-capability-card[data-capability="scoped"] {
        grid-column: span 5;
      }

      .monitor-capability-card[data-capability="alerts"] {
        grid-column: span 5;
      }

      .monitor-capability-card[data-capability="deploymentLogs"] {
        grid-column: span 7;
        min-height: 236px;
      }

      .monitor-capability-card[data-capability="scaling"] {
        grid-column: span 4;
      }

      .monitor-capability-card[data-capability="performance"] {
        grid-column: span 8;
        display: grid;
        grid-template-columns: 72px minmax(0, 1fr);
        column-gap: 18px;
        align-content: start;
      }

      .monitor-capability-card[data-capability="performance"] > div:first-child {
        grid-row: 1 / span 2;
        margin-bottom: 0 !important;
      }

      .monitor-capability-card[data-capability="performance"] > h3,
      .monitor-capability-card[data-capability="performance"] > p {
        margin-left: 0 !important;
      }

      .monitor-capability-card[data-capability="metrics"]::before {
        background:
          radial-gradient(circle at 18% 16%, rgb(var(--brand-primary-rgb) / .18) 0%, transparent 30%),
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 24%, transparent 100%);
      }

      .monitor-capability-card[data-capability="alerts"]::before {
        background:
          radial-gradient(circle at 86% 20%, rgb(245 179 29 / .14) 0%, transparent 24%),
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 24%, transparent 100%);
      }

      .monitor-capability-card[data-capability="deploymentLogs"]::before {
        background:
          radial-gradient(circle at 80% 16%, rgb(96 165 250 / .14) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 24%, transparent 100%);
      }

      .monitor-capability-card:nth-child(2n) {
        animation-delay: -.9s;
      }

      .monitor-capability-card:nth-child(3n) {
        animation-delay: -1.5s;
      }

      .monitor-testing-audit-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 22px;
        align-items: stretch;
      }

      .monitor-testing-card {
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        min-height: 300px;
        height: 100%;
        animation: monitor-panel-drift 7.8s ease-in-out infinite;
        transition:
          transform .34s cubic-bezier(.22, 1, .36, 1),
          box-shadow .28s ease,
          border-color .28s ease;
      }

      .monitor-testing-card:nth-child(2n) {
        animation-delay: -1.4s;
      }

      .monitor-testing-card[data-testing-card="testing"]::before {
        background:
          radial-gradient(circle at 18% 18%, rgb(var(--brand-primary-rgb) / .18) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .05) 0%, transparent 24%, transparent 100%);
      }

      .monitor-testing-card[data-testing-card="audit"]::before {
        background:
          radial-gradient(circle at 82% 18%, rgb(96 165 250 / .14) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 24%, transparent 100%);
      }

      .monitor-log-shell {
        display: grid;
        grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
        gap: 28px;
        align-items: stretch;
      }

      .monitor-log-shell > * {
        min-width: 0;
      }

      .monitor-log-info-card,
      .monitor-log-window {
        height: 360px;
        min-height: 360px;
        max-height: 360px;
      }

      .monitor-log-stream {
        scrollbar-width: none;
      }

      .monitor-log-stream::-webkit-scrollbar {
        display: none;
      }

      .monitor-log-line {
        display: block;
        animation: monitor-log-line-enter .24s cubic-bezier(.22, 1, .36, 1) both;
      }

      .monitor-log-line-latest {
        filter: brightness(1.04);
      }

      .monitor-log-line:last-child .monitor-log-caret {
        display: inline-block;
        animation: monitor-log-caret 1s steps(1, end) infinite;
      }

      .monitor-preview-center {
        position: relative;
        z-index: 2;
        width: min(74vw, 920px);
        margin: 0 auto;
      }

      .monitor-preview-center::before {
        content: "";
        position: absolute;
        inset: -18px;
        border-radius: 38px;
        background: radial-gradient(circle at 50% 32%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 66%);
        filter: blur(18px);
        pointer-events: none;
        z-index: 0;
      }

      .monitor-preview-alert-panel {
        position: absolute;
        top: 4%;
        right: -15%;
        width: min(28vw, 352px);
        z-index: 3;
        animation: monitor-panel-drift 7.2s ease-in-out infinite;
        opacity: .96;
      }

      .monitor-preview-uptime-panel {
        position: absolute;
        right: -15%;
        bottom: -10%;
        width: min(34vw, 470px);
        z-index: 3;
        animation: monitor-panel-drift 8s ease-in-out infinite;
        animation-delay: -2.1s;
        opacity: .97;
      }

      .monitor-preview-dock {
        position: absolute;
        left: 50%;
        bottom: -3%;
        transform: translateX(-50%);
        z-index: 3;
        animation: monitor-dock-bob 6.2s ease-in-out infinite;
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

      html[data-theme="light"] .monitor-preview-stage::before {
        background: radial-gradient(circle, rgb(var(--brand-primary-rgb) / .12) 0%, rgb(var(--brand-primary-rgb) / .06) 36%, transparent 76%);
        opacity: .78;
      }

      html[data-theme="light"] .monitor-preview-stage::after {
        border-color: rgb(var(--brand-primary-rgb) / .08);
        background: linear-gradient(180deg, rgb(255 255 255 / .22) 0%, transparent 100%);
      }

      html[data-theme="light"] .monitor-preview-board::before,
      html[data-theme="light"] .monitor-preview-mini-card::before,
      html[data-theme="light"] .monitor-capability-card::before,
      html[data-theme="light"] .monitor-testing-card::before,
      html[data-theme="light"] .monitor-log-info-card::before,
      html[data-theme="light"] .monitor-log-window::before {
        background:
          radial-gradient(circle at 82% 18%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .24) 0%, transparent 22%, transparent 100%);
      }

      html[data-theme="light"] .monitor-preview-alert-panel::after,
      html[data-theme="light"] .monitor-preview-uptime-panel::after {
        background: radial-gradient(circle, rgb(var(--brand-primary-rgb) / .14) 0%, rgb(var(--brand-primary-rgb) / .06) 46%, transparent 76%);
      }

      html[data-theme="light"] .monitor-pillar-grid::before {
        background: linear-gradient(180deg, rgb(var(--brand-primary-rgb) / .02) 0%, rgb(var(--brand-primary-rgb) / .24) 48%, rgb(var(--brand-primary-rgb) / .02) 100%);
      }

      html[data-theme="light"] .monitor-pillar-grid::after {
        background: linear-gradient(90deg, rgb(var(--brand-primary-rgb) / .02) 0%, rgb(var(--brand-primary-rgb) / .24) 48%, rgb(var(--brand-primary-rgb) / .02) 100%);
      }

      html[data-theme="light"] .monitor-pillar-core::before {
        background:
          radial-gradient(circle, rgb(255 255 255 / .98) 0%, rgb(var(--brand-primary-rgb) / .12) 26%, rgb(var(--brand-primary-rgb) / .28) 46%, rgb(var(--brand-primary-rgb) / .06) 74%, transparent 100%);
        box-shadow:
          0 0 0 18px rgb(var(--brand-primary-rgb) / .04),
          0 0 36px rgb(var(--brand-primary-rgb) / .08);
      }

      html[data-theme="light"] .monitor-pillar-core-glow {
        background:
          radial-gradient(circle, rgb(var(--brand-primary-rgb) / .18) 0%, rgb(var(--brand-primary-rgb) / .08) 38%, transparent 70%);
      }

      @media (max-width: 1240px) {
        .monitor-preview-stage {
          min-height: 630px;
        }

        .monitor-preview-center {
          width: min(72vw, 820px);
        }

        .monitor-preview-mini-card[data-position="leftTop"] {
          left: -9%;
        }

        .monitor-preview-mini-card[data-position="leftMiddle"] {
          left: -9%;
        }

        .monitor-preview-mini-card[data-position="leftBottom"] {
          left: -9%;
        }

        .monitor-preview-alert-panel {
          right: -9%;
          width: min(31vw, 336px);
        }

        .monitor-preview-uptime-panel {
          right: -10%;
          width: min(35vw, 430px);
        }

        .monitor-preview-dock {
          bottom: -6%;
        }

        .monitor-pillar-grid {
          gap: 22px 42px;
          min-height: 590px;
        }
      }

      @media (hover: hover) and (pointer: fine) {
        .monitor-preview-mini-card:hover,
        .monitor-pillar-card:hover,
        .monitor-capability-card:hover,
        .monitor-testing-card:hover,
        .monitor-log-info-card:hover,
        .monitor-log-window:hover {
          transform: translateY(-6px);
          box-shadow: 0 20px 36px rgb(var(--app-shadow-rgb) / .14);
          border-color: rgb(var(--brand-primary-rgb) / .28) !important;
        }
      }

      @media (max-width: 1080px) {
        .monitor-preview-center {
          width: min(74vw, 760px);
        }

        .monitor-preview-alert-panel {
          width: min(32vw, 324px);
        }

        .monitor-preview-uptime-panel {
          width: min(36vw, 420px);
        }

        .monitor-log-shell {
          grid-template-columns: 1fr;
        }

        .monitor-log-info-card {
          max-width: 560px;
          width: 100%;
          margin: 0 auto;
        }

        .monitor-capability-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .monitor-capability-card[data-capability] {
          grid-column: auto;
          display: flex;
        }

        .monitor-capability-card[data-capability="performance"] {
          display: flex;
        }
      }

      @media (max-width: 1120px) {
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
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .monitor-preview-dock {
          position: relative;
          left: auto;
          bottom: auto;
          transform: none;
          justify-self: center;
          margin-top: 12px;
          animation-name: monitor-card-drift;
          animation-duration: 6.2s;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }

        .monitor-pillar-grid {
          gap: 26px;
          min-height: 0;
        }
      }

      @media (max-width: 900px) {
        .monitor-preview-mini-card-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .monitor-pillar-grid {
          gap: 22px 28px;
          min-height: 540px;
        }

        .monitor-testing-audit-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 820px) {
        .monitor-pillar-grid {
          grid-template-columns: 1fr;
          gap: 22px;
          min-height: 0;
        }

        .monitor-pillar-grid::before,
        .monitor-pillar-grid::after,
        .monitor-pillar-core {
          display: none;
        }
      }

      @media (max-width: 700px) {
        .monitor-preview-mini-card-grid {
          grid-template-columns: 1fr;
        }

        .monitor-capability-grid {
          grid-template-columns: 1fr;
        }

        .monitor-preview-dock {
          margin-top: 6px;
        }

        .monitor-log-window {
          height: 320px;
          min-height: 320px;
          max-height: 320px;
        }

        .monitor-log-info-card,
        .monitor-log-window {
          height: 320px;
          min-height: 320px;
          max-height: 320px;
          border-radius: 24px !important;
        }

        .monitor-capability-card,
        .monitor-testing-card {
          border-radius: 24px !important;
        }
      }

      @media (max-width: 560px) {
        .monitor-preview-stage {
          gap: 14px;
        }

        .monitor-preview-mini-card-grid {
          gap: 12px;
        }

        .monitor-log-info-card,
        .monitor-log-window {
          height: 300px;
          min-height: 300px;
          max-height: 300px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .monitor-feature-shell,
        .monitor-feature-reveal,
        .monitor-preview-board,
        .monitor-preview-mini-card,
        .monitor-preview-alert-panel,
        .monitor-preview-uptime-panel,
        .monitor-preview-dock,
        .monitor-preview-orb,
        .monitor-preview-chart-line,
        .monitor-preview-sparkline,
        .monitor-stage-rise,
        .monitor-stage-fade,
        .monitor-pillar-core,
        .monitor-pillar-card,
        .monitor-capability-card,
        .monitor-testing-card,
        .monitor-log-info-card,
        .monitor-log-window,
        .monitor-log-line,
        .monitor-log-caret,
        .monitor-hero-title-accent {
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
