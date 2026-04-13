export function CliFeaturePageStyles() {
  return (
    <style>{`
      @keyframes cli-feature-reveal-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 26px, 0) scale(.988);
          filter: blur(10px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes cli-feature-orbit-spin {
        from { transform: translate(-50%, -50%) rotate(0deg); }
        to { transform: translate(-50%, -50%) rotate(360deg); }
      }

      @keyframes cli-feature-node-pulse {
        0%, 100% {
          opacity: .45;
          transform: scale(1);
        }
        50% {
          opacity: 1;
          transform: scale(1.18);
        }
      }

      @keyframes cli-feature-panel-float {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-4px); }
      }

      @keyframes cli-feature-sheen {
        0% { transform: translateX(-130%); opacity: 0; }
        24% { opacity: .36; }
        100% { transform: translateX(160%); opacity: 0; }
      }

      @keyframes cli-feature-cursor {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0; }
      }

      @keyframes cli-feature-window-dot-pulse {
        0%, 100% {
          opacity: .62;
          transform: translateY(0) scale(.92);
        }
        42% {
          opacity: 1;
          transform: translateY(-1px) scale(1.08);
        }
      }

      @keyframes cli-feature-terminal-scan {
        0% {
          opacity: 0;
          transform: translateY(-42%);
        }
        16%, 54% {
          opacity: .5;
        }
        100% {
          opacity: 0;
          transform: translateY(128%);
        }
      }

      @keyframes cli-feature-terminal-type-mask {
        0% {
          clip-path: inset(0 100% 0 0);
          filter: brightness(1.24);
        }
        100% {
          clip-path: inset(0 0 0 0);
          filter: brightness(1);
        }
      }

      @keyframes cli-feature-terminal-progress-fill {
        0% {
          transform: scaleX(0);
          opacity: .66;
        }
        74% {
          opacity: 1;
        }
        100% {
          transform: scaleX(1);
          opacity: 1;
        }
      }

      @keyframes cli-feature-terminal-progress-shine {
        0% {
          transform: translateX(-120%);
          opacity: 0;
        }
        30%, 68% {
          opacity: .82;
        }
        100% {
          transform: translateX(130%);
          opacity: 0;
        }
      }

      @keyframes cli-feature-terminal-status-pulse {
        0%, 100% {
          box-shadow: 0 0 0 0 rgb(var(--brand-primary-rgb) / 0);
        }
        50% {
          box-shadow: 0 0 0 5px rgb(var(--brand-primary-rgb) / .08);
        }
      }

      @keyframes cli-feature-terminal-line-in {
        0% {
          opacity: 0;
          transform: translate3d(-8px, 0, 0);
          filter: blur(3px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          filter: blur(0);
        }
      }

      @keyframes cli-feature-swap {
        0% {
          opacity: 0;
          transform: translate3d(0, 16px, 0);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }
      }

      .cli-feature-reveal {
        opacity: 0;
        transform: translate3d(0, 16px, 0) scale(.996);
        filter: blur(5px);
        transition:
          opacity .46s cubic-bezier(.16, 1, .3, 1),
          transform .46s cubic-bezier(.16, 1, .3, 1),
          filter .46s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--cli-feature-delay, 0ms);
      }

      .cli-feature-reveal.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .cli-feature-hero-terminal,
      .cli-feature-command-detail-card,
      .cli-feature-step-card {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }

      .cli-feature-hero-terminal::before,
      .cli-feature-command-detail-card::before,
      .cli-feature-step-card::before {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          radial-gradient(circle at 84% 16%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 26%),
          linear-gradient(180deg, rgb(255 255 255 / .025) 0%, transparent 18%, transparent 100%);
        z-index: 0;
      }

      .cli-feature-hero-terminal::after,
      .cli-feature-command-detail-card::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: linear-gradient(110deg, transparent 0%, rgb(255 255 255 / .12) 48%, transparent 100%);
        transform: translateX(-130%);
        animation: cli-feature-sheen 10.8s ease-in-out infinite;
        z-index: 0;
      }

      .cli-feature-hero-terminal::before {
        background:
          radial-gradient(circle at 18% 2%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 26%),
          linear-gradient(180deg, rgb(255 255 255 / .024) 0%, transparent 18%, transparent 100%);
      }

      .cli-feature-hero-terminal::after {
        display: none;
      }

      .cli-feature-orbit {
        position: absolute;
        inset: 50% auto auto 50%;
        transform: translate(-50%, -50%);
        border-radius: 999px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .12);
        pointer-events: none;
      }

      .cli-feature-orbit.is-spinning {
        animation: cli-feature-orbit-spin 22s linear infinite;
      }

      .cli-feature-orbit-node {
        position: absolute;
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: rgb(var(--brand-primary-rgb) / .7);
        box-shadow: 0 0 0 8px rgb(var(--brand-primary-rgb) / .08);
        animation: cli-feature-node-pulse 2.8s ease-in-out infinite;
      }

      .cli-feature-command-nav-item,
      .cli-feature-step-card,
      .cli-feature-hero-cta,
      .cli-feature-command-chip {
        transition:
          transform .26s cubic-bezier(.22, 1, .36, 1),
          border-color .24s ease,
          box-shadow .24s ease,
          background .24s ease,
          color .24s ease;
      }

      .cli-feature-command-nav-item:hover,
      .cli-feature-step-card:hover {
        transform: translateY(-2px);
      }

      .cli-feature-command-nav-item.is-active {
        transform: none;
      }

      .cli-feature-command-nav-item:hover {
        transform: translateX(1px);
      }

      .cli-feature-command-content-swap {
        animation: cli-feature-swap .28s cubic-bezier(.22, 1, .36, 1);
      }

      .cli-feature-terminal-header {
        backdrop-filter: blur(10px);
      }

      .cli-feature-hero-terminal {
        text-align: left;
        box-shadow:
          0 30px 60px rgb(7 7 10 / .12),
          0 1px 0 rgb(255 255 255 / .04) inset,
          0 -16px 36px rgb(0 0 0 / .12) inset;
      }

      .cli-feature-window-dot {
        animation: cli-feature-window-dot-pulse 2.2s ease-in-out infinite;
        animation-delay: var(--cli-feature-dot-delay, 0ms);
      }

      .cli-feature-terminal-scan {
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background:
          linear-gradient(
            180deg,
            transparent 0%,
            rgb(72 211 210 / .06) 48%,
            rgb(255 106 34 / .1) 50%,
            rgb(72 211 210 / .04) 52%,
            transparent 100%
          );
        mix-blend-mode: screen;
        animation: cli-feature-terminal-scan 6.4s cubic-bezier(.22, 1, .36, 1) 1.2s infinite;
      }

      .cli-feature-terminal-header [data-terminal-status="true"] {
        animation: cli-feature-terminal-status-pulse 2.8s ease-in-out infinite;
      }

      .cli-feature-command-detail-card::after {
        display: none;
      }

      .cli-feature-terminal-body::after {
        content: "";
        position: absolute;
        inset: auto 0 0;
        height: 24%;
        background: linear-gradient(
          180deg,
          rgb(245 239 231 / 0) 0%,
          rgb(245 239 231 / .03) 56%,
          rgb(245 239 231 / .18) 100%
        );
        pointer-events: none;
        z-index: 0;
      }

      .cli-feature-terminal-brand-shell {
        position: relative;
        display: inline-flex;
        width: 100%;
        max-width: 100%;
        line-height: .88;
        white-space: nowrap;
        font-family:
          var(--font-geist-mono),
          var(--font-mono),
          "SFMono-Regular",
          Menlo,
          Monaco,
          Consolas,
          "Liberation Mono",
          monospace;
        user-select: none;
      }

      .cli-feature-terminal-brand,
      .cli-feature-terminal-brand-shadow {
        font-weight: 700;
        letter-spacing: .022em;
      }

      .cli-feature-terminal-brand-shadow {
        position: absolute;
        color: rgb(109 28 15 / .95);
        user-select: none;
        pointer-events: none;
      }

      .cli-feature-terminal-brand-shadow-back {
        inset: 6px auto auto 6px;
      }

      .cli-feature-terminal-brand-shadow-front {
        inset: 3px auto auto 3px;
        color: rgb(164 44 20 / .98);
      }

      .cli-feature-terminal-brand {
        position: relative;
        color: #ff5c2f;
        text-shadow:
          1px 0 0 rgb(255 96 54 / .18),
          0 1px 0 rgb(255 96 54 / .16),
          0 0 10px rgb(255 92 47 / .06);
      }

      .cli-feature-terminal-stream {
        text-align: left;
      }

      .cli-feature-terminal-line {
        font-family:
          var(--font-geist-mono),
          var(--font-mono),
          "SFMono-Regular",
          Menlo,
          Monaco,
          Consolas,
          "Liberation Mono",
          monospace;
        white-space: pre;
        tab-size: 2;
        position: relative;
        z-index: 1;
        text-rendering: geometricPrecision;
        text-align: left;
        width: 100%;
      }

      .cli-feature-terminal-line-text {
        display: inline-block;
        max-width: 100%;
        transform-origin: left center;
        animation: cli-feature-terminal-type-mask .7s steps(28, end) both;
        animation-delay: calc(var(--cli-feature-line-delay, 0ms) + 80ms);
      }

      .cli-feature-terminal-line.is-prompt .cli-feature-terminal-line-text,
      .cli-feature-terminal-line.is-success .cli-feature-terminal-line-text {
        text-shadow: 0 0 14px color-mix(in srgb, currentColor 24%, transparent);
      }

      .cli-feature-terminal-line-reveal {
        opacity: 0;
        animation: cli-feature-terminal-line-in .46s cubic-bezier(.22, 1, .36, 1) forwards;
        animation-delay: var(--cli-feature-line-delay, 0ms);
      }

      .cli-feature-terminal-divider {
        width: min(100%, 290px);
        height: 2px;
        margin: 4px 0 2px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgb(72 211 210 / .78), rgb(72 211 210 / .12));
        box-shadow: 0 0 0 1px rgb(72 211 210 / .06);
      }

      .cli-feature-terminal-spacer {
        flex: 1 0 auto;
      }

      .cli-feature-terminal-cursor {
        display: inline-block;
        width: 8px;
        height: 1.02em;
        margin-left: 4px;
        border-radius: 1px;
        background: currentColor;
        vertical-align: text-bottom;
        animation: cli-feature-cursor 1.05s steps(1) infinite;
      }

      .cli-feature-terminal-progress-track {
        position: relative;
        display: block;
        width: min(100%, 250px);
        height: 5px;
        margin-top: 7px;
        overflow: hidden;
        border-radius: 999px;
        background: rgb(255 255 255 / .08);
        box-shadow:
          0 0 0 1px rgb(255 255 255 / .04),
          0 8px 20px rgb(255 106 34 / .12);
      }

      .cli-feature-terminal-progress-fill {
        position: absolute;
        inset: 0;
        overflow: hidden;
        border-radius: inherit;
        transform: scaleX(0);
        transform-origin: left center;
        background: linear-gradient(90deg, #48d3d2 0%, #ff6a22 74%, #ffd08b 100%);
        animation: cli-feature-terminal-progress-fill 1.1s cubic-bezier(.22, 1, .36, 1) both;
        animation-delay: calc(var(--cli-feature-line-delay, 0ms) + .24s);
      }

      .cli-feature-terminal-progress-fill::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent 0%, rgb(255 255 255 / .64) 48%, transparent 100%);
        animation: cli-feature-terminal-progress-shine 1.35s ease-out both;
        animation-delay: calc(var(--cli-feature-line-delay, 0ms) + .58s);
      }

      .cli-feature-step-grid {
        position: relative;
      }

      .cli-feature-step-grid::before {
        content: "";
        position: absolute;
        inset: 50% 18% auto;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgb(var(--brand-primary-rgb) / .2), transparent);
        pointer-events: none;
      }

      .cli-feature-step-grid::after {
        content: "";
        position: absolute;
        inset: 18% auto 18% 50%;
        width: 1px;
        background: linear-gradient(180deg, transparent, rgb(var(--brand-primary-rgb) / .16), transparent);
        pointer-events: none;
      }

      .cli-feature-floating {
        animation: cli-feature-panel-float 7.4s ease-in-out infinite;
        animation-delay: inherit;
        will-change: transform;
      }

      html[data-theme="light"] .cli-feature-hero-terminal {
        box-shadow:
          0 26px 56px rgb(102 76 42 / .12),
          0 1px 0 rgb(255 255 255 / .06) inset,
          0 -12px 28px rgb(0 0 0 / .08) inset;
      }

      html[data-theme="light"] .cli-feature-command-detail-card::before,
      html[data-theme="light"] .cli-feature-step-card::before {
        background:
          radial-gradient(circle at 82% 18%, rgb(var(--brand-primary-rgb) / .06) 0%, transparent 24%),
          linear-gradient(180deg, rgb(255 255 255 / .02) 0%, transparent 18%, transparent 100%);
      }

      html[data-theme="light"] .cli-feature-shell-window {
        box-shadow:
          0 16px 30px rgb(79 58 34 / .12),
          0 1px 0 rgb(255 255 255 / .03) inset;
      }

      html[data-theme="light"] .cli-feature-shell-window-head {
        background: rgb(255 255 255 / .018);
      }

      html[data-theme="light"] .cli-feature-shell-window-title {
        color: rgb(255 255 255 / .76);
      }

      html[data-theme="light"] .cli-feature-shell-window-meta {
        color: rgb(255 255 255 / .52);
      }

      html[data-theme="dark"] .cli-feature-terminal-body::after {
        background: linear-gradient(
          180deg,
          rgb(13 13 16 / 0) 0%,
          rgb(13 13 16 / .12) 54%,
          rgb(13 13 16 / .84) 100%
        );
      }

      html[data-theme="light"] .cli-feature-terminal-body::after {
        background: linear-gradient(
          180deg,
          rgb(13 13 16 / 0) 0%,
          rgb(13 13 16 / .12) 54%,
          rgb(13 13 16 / .84) 100%
        );
      }

      @media (max-width: 980px) {
        .cli-feature-step-grid::before,
        .cli-feature-step-grid::after {
          display: none;
        }
      }

      @media (max-width: 640px) {
        .cli-feature-terminal-brand-shadow-back {
          inset: 4px auto auto 4px;
        }

        .cli-feature-terminal-brand-shadow-front {
          inset: 2px auto auto 2px;
        }

        .cli-feature-terminal-body::after {
          height: 18%;
        }

        .cli-feature-terminal-divider {
          width: min(100%, 210px);
        }

        .cli-feature-terminal-line {
          white-space: pre-wrap;
          word-break: break-word;
        }
      }

      @media (max-width: 820px) {
        .cli-feature-command-nav-item:hover,
        .cli-feature-step-card:hover,
        .cli-feature-command-nav-item.is-active {
          transform: none;
        }

        .cli-feature-floating {
          animation-duration: 8.2s;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .cli-feature-reveal,
        .cli-feature-orbit.is-spinning,
        .cli-feature-orbit-node,
        .cli-feature-floating,
        .cli-feature-command-content-swap,
        .cli-feature-terminal-cursor,
        .cli-feature-window-dot,
        .cli-feature-terminal-scan,
        .cli-feature-terminal-header [data-terminal-status="true"],
        .cli-feature-terminal-line-text,
        .cli-feature-terminal-line-reveal,
        .cli-feature-terminal-progress-fill,
        .cli-feature-terminal-progress-fill::after,
        .cli-feature-hero-terminal::after,
        .cli-feature-command-detail-card::after {
          animation: none !important;
          opacity: 1 !important;
          transform: none !important;
          filter: none !important;
        }

        .cli-feature-reveal {
          transition: none !important;
        }
      }
    `}</style>
  );
}
