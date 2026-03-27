export function AboutPageStyles() {
  return (
    <style>{`
      .about-page-reveal {
        opacity: 0;
        transform: translate3d(0, 30px, 0) scale(.985);
        filter: blur(10px);
        transition:
          opacity .78s cubic-bezier(.22, 1, .36, 1),
          transform .78s cubic-bezier(.22, 1, .36, 1),
          filter .78s cubic-bezier(.22, 1, .36, 1);
        transition-delay: var(--about-reveal-delay, 0ms);
        will-change: opacity, transform, filter;
      }

      .about-page-reveal.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .about-stat-card {
        position: relative;
        overflow: hidden;
        isolation: isolate;
        transition:
          transform .42s cubic-bezier(.22, 1, .36, 1),
          border-color .32s ease,
          box-shadow .32s ease,
          background .32s ease;
      }

      .about-stat-card::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 82% 18%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 24%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .about-stat-card-sheen {
        position: absolute;
        inset: -34% -18%;
        background: linear-gradient(112deg, transparent 30%, rgb(255 255 255 / .11) 48%, transparent 64%);
        opacity: .28;
        transform: translate3d(-120%, 0, 0) rotate(10deg);
        transform-origin: center;
        transition:
          transform .82s cubic-bezier(.22, 1, .36, 1),
          opacity .32s ease;
        pointer-events: none;
        z-index: 0;
        mix-blend-mode: screen;
      }

      .about-stat-card::after {
        content: "";
        position: absolute;
        left: 18px;
        right: 18px;
        bottom: -18px;
        height: 72px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgb(var(--brand-secondary-rgb) / .10) 0%, rgb(var(--brand-primary-rgb) / .18) 52%, rgb(var(--brand-secondary-rgb) / .10) 100%);
        filter: blur(18px);
        opacity: .78;
        pointer-events: none;
        z-index: 0;
        transition: opacity .32s ease, transform .42s cubic-bezier(.22, 1, .36, 1);
      }

      .about-stat-card-orbit {
        position: absolute;
        top: -22px;
        right: -18px;
        width: 110px;
        height: 110px;
        border-radius: 999px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .14);
        background:
          radial-gradient(circle at 34% 34%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 58%);
        opacity: .82;
        z-index: 0;
        pointer-events: none;
      }

      .about-stat-card-orbit::after {
        content: "";
        position: absolute;
        inset: 18px;
        border-radius: inherit;
        border: 1px solid rgb(var(--brand-secondary-rgb) / .12);
      }

      .about-stat-card-stripe {
        position: relative;
        z-index: 1;
        width: 54px;
        height: 4px;
        border-radius: 999px;
        background: linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%);
        box-shadow: 0 0 14px rgb(var(--brand-primary-rgb) / .2);
      }

      .about-stat-card-badge {
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 999px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .18);
        background: linear-gradient(135deg, rgb(var(--brand-primary-rgb) / .12) 0%, rgb(var(--brand-secondary-rgb) / .08) 100%);
        color: rgb(var(--brand-primary-rgb) / .92);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
      }

      .about-stat-card-index {
        position: relative;
        z-index: 1;
        color: rgb(var(--app-text-rgb) / .24);
        font-size: 12px;
        line-height: 1;
        letter-spacing: .18em;
        text-transform: uppercase;
      }

      .about-stat-card-top {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 14px;
        margin-bottom: 12px;
      }

      .about-stat-card-value-wrap {
        position: relative;
        z-index: 1;
        display: grid;
        justify-items: center;
        transition: transform .42s cubic-bezier(.22, 1, .36, 1);
      }

      .about-stat-card-value {
        position: relative;
        z-index: 1;
        background: linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--secondary) 56%, var(--primary)) 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        transition:
          transform .42s cubic-bezier(.22, 1, .36, 1),
          filter .42s ease;
      }

      .about-stat-card-label {
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        transition:
          transform .42s cubic-bezier(.22, 1, .36, 1),
          color .32s ease;
      }

      .about-story-card {
        position: relative;
        isolation: isolate;
        will-change: transform;
        transition:
          transform .5s cubic-bezier(.22, 1, .36, 1),
          border-color .36s ease,
          box-shadow .36s ease,
          background .36s ease;
      }

      .about-story-card::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 84% 16%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 24%),
          linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 24%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .about-story-feature::after {
        content: "";
        position: absolute;
        inset: auto 7% -18% 7%;
        height: 160px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgb(var(--brand-secondary-rgb) / .06) 0%, rgb(var(--brand-primary-rgb) / .16) 50%, rgb(var(--brand-secondary-rgb) / .06) 100%);
        filter: blur(26px);
        opacity: .9;
        pointer-events: none;
        z-index: 0;
      }

      .about-story-feature-visual {
        will-change: transform;
        transition:
          transform .58s cubic-bezier(.22, 1, .36, 1),
          border-color .36s ease,
          box-shadow .44s ease;
      }

      .about-story-feature-window,
      .about-story-feature-console,
      .about-story-feature-orb,
      .about-story-feature-chip,
      .about-story-feature-content {
        transition:
          transform .52s cubic-bezier(.22, 1, .36, 1),
          box-shadow .42s ease,
          border-color .32s ease,
          opacity .32s ease;
      }

      .about-story-feature-chip {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 14px;
        border-radius: 999px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .16);
        background: rgb(var(--app-surface-strong-rgb) / .74);
        color: rgb(var(--app-text-rgb) / .72);
        font-size: 12px;
        line-height: 1;
        letter-spacing: .08em;
        text-transform: uppercase;
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
      }

      .about-story-feature-chip::before {
        content: "";
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
        box-shadow: 0 0 0 4px rgb(var(--brand-primary-rgb) / .10);
      }

      @keyframes about-story-feature-float {
        0%, 100% { transform: translate3d(0, 0, 0); }
        50% { transform: translate3d(0, -10px, 0); }
      }

      @keyframes about-story-feature-orbit {
        0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
        50% { transform: translate3d(0, -8px, 0) rotate(6deg); }
      }

      .about-story-feature-window {
        animation: about-story-feature-float 7.8s ease-in-out infinite;
      }

      .about-story-feature-orb {
        animation: about-story-feature-orbit 6.8s ease-in-out infinite;
      }

      .about-story-support::after {
        content: "";
        position: absolute;
        left: 22px;
        right: 22px;
        bottom: -10px;
        height: 68px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgb(var(--brand-secondary-rgb) / .04) 0%, rgb(var(--brand-primary-rgb) / .12) 50%, rgb(var(--brand-secondary-rgb) / .04) 100%);
        filter: blur(20px);
        opacity: .74;
        pointer-events: none;
        z-index: 0;
        transition: opacity .32s ease, transform .42s cubic-bezier(.22, 1, .36, 1);
      }

      .about-story-support-visual,
      .about-story-support-content,
      .about-story-support-icon,
      .about-story-support-tag,
      .about-story-support-line,
      .about-story-support-sheen {
        transition:
          transform .52s cubic-bezier(.22, 1, .36, 1),
          box-shadow .36s ease,
          border-color .36s ease,
          background .36s ease,
          opacity .36s ease;
      }

      .about-story-support-visual::before {
        content: "";
        position: absolute;
        inset: 16px;
        border-radius: calc(var(--radius-2xl) - 10px);
        border: 1px solid rgb(var(--app-text-rgb) / .06);
        background:
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 26%, transparent 100%),
          radial-gradient(circle at 18% 18%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 26%);
        pointer-events: none;
        z-index: 0;
      }

      .about-story-support-visual::after {
        content: "";
        position: absolute;
        top: -22px;
        right: -18px;
        width: 118px;
        height: 118px;
        border-radius: 999px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .14);
        background: radial-gradient(circle at 34% 34%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 58%);
        opacity: .8;
        pointer-events: none;
        z-index: 0;
      }

      .about-story-support-content {
        display: grid;
        align-content: center;
        will-change: transform;
      }

      .about-story-support-sheen {
        position: absolute;
        inset: -22% -16%;
        background: linear-gradient(112deg, transparent 28%, rgb(255 255 255 / .08) 48%, transparent 68%);
        opacity: .22;
        transform: translate3d(-110%, 0, 0) rotate(8deg);
        pointer-events: none;
        z-index: 0;
        mix-blend-mode: screen;
      }

      .about-story-support-tag {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
      }

      .about-story-support-tag::before {
        content: "";
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
        box-shadow: 0 0 0 4px rgb(var(--brand-primary-rgb) / .10);
      }

      .about-mentor-card {
        transition:
          transform .48s cubic-bezier(.22, 1, .36, 1),
          border-color .34s ease,
          box-shadow .34s ease,
          background .34s ease;
      }

      .about-mentor-card.is-active {
        border-color: rgb(var(--brand-primary-rgb) / .18) !important;
        box-shadow: 0 20px 42px rgb(var(--app-shadow-rgb) / .1);
        background: linear-gradient(145deg, rgb(var(--app-surface-strong-rgb) / .99) 0%, rgb(var(--app-surface-rgb) / .95) 58%, rgb(var(--brand-primary-rgb) / .08) 100%) !important;
      }

      .about-mentor-card::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 84% 14%, rgb(var(--brand-primary-rgb) / .14) 0%, transparent 28%),
          radial-gradient(circle at 0% 100%, rgb(var(--brand-secondary-rgb) / .1) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 28%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .about-mentor-card::after {
        content: "";
        position: absolute;
        left: 28px;
        right: 28px;
        bottom: -18px;
        height: 84px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgb(var(--brand-secondary-rgb) / .08) 0%, rgb(var(--brand-primary-rgb) / .18) 50%, rgb(var(--brand-secondary-rgb) / .08) 100%);
        filter: blur(18px);
        opacity: .78;
        pointer-events: none;
        z-index: 0;
        transition: opacity .34s ease, transform .48s cubic-bezier(.22, 1, .36, 1);
      }

      .about-mentor-card-sheen,
      .about-mentor-card-media,
      .about-mentor-card-content,
      .about-mentor-card-tag,
      .about-mentor-card-chip,
      .about-mentor-card-accent-line,
      .about-mentor-card-index,
      .about-mentor-card-media-glow,
      .about-mentor-card-image {
        transition:
          transform .56s cubic-bezier(.22, 1, .36, 1),
          opacity .34s ease,
          border-color .34s ease,
          filter .34s ease,
          background .34s ease,
          box-shadow .34s ease;
      }

      .about-mentor-card-sheen {
        position: absolute;
        inset: -24% -14%;
        background: linear-gradient(112deg, transparent 30%, rgb(255 255 255 / .11) 48%, transparent 64%);
        opacity: .24;
        transform: translate3d(-112%, 0, 0) rotate(10deg);
        pointer-events: none;
        z-index: 0;
        mix-blend-mode: screen;
      }

      .about-team-card {
        transition:
          transform .46s cubic-bezier(.22, 1, .36, 1),
          border-color .34s ease,
          box-shadow .34s ease,
          background .34s ease;
      }

      .about-team-card::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 84% 14%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 28%),
          radial-gradient(circle at 12% 100%, rgb(var(--brand-secondary-rgb) / .08) 0%, transparent 26%),
          linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 28%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .about-team-card::after {
        content: "";
        position: absolute;
        left: 22px;
        right: 22px;
        bottom: -16px;
        height: 74px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgb(var(--brand-secondary-rgb) / .06) 0%, rgb(var(--brand-primary-rgb) / .14) 50%, rgb(var(--brand-secondary-rgb) / .06) 100%);
        filter: blur(18px);
        opacity: .74;
        pointer-events: none;
        z-index: 0;
        transition: opacity .34s ease, transform .46s cubic-bezier(.22, 1, .36, 1);
      }

      .about-team-card-sheen,
      .about-team-card-image,
      .about-team-card-copy,
      .about-team-card-tag,
      .about-team-card-line,
      .about-team-card-ghost,
      .about-team-card-accent,
      .about-team-card-socials a {
        transition:
          transform .52s cubic-bezier(.22, 1, .36, 1),
          opacity .34s ease,
          border-color .34s ease,
          filter .34s ease,
          background .34s ease,
          box-shadow .34s ease;
      }

      .about-team-card-sheen {
        position: absolute;
        inset: -24% -14%;
        background: linear-gradient(112deg, transparent 28%, rgb(255 255 255 / .11) 48%, transparent 66%);
        opacity: .22;
        transform: translate3d(-112%, 0, 0) rotate(10deg);
        pointer-events: none;
        z-index: 0;
        mix-blend-mode: screen;
      }

      .about-team-card-socials a {
        transition:
          transform .42s cubic-bezier(.22, 1, .36, 1),
          border-color .32s ease,
          background .32s ease,
          box-shadow .32s ease,
          color .32s ease;
      }

      @keyframes about-mentor-spotlight-in {
        0% {
          opacity: 0;
          transform: translateY(18px) scale(.985);
          filter: blur(12px);
        }
        100% {
          opacity: 1;
          transform: translateY(0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes about-mentor-spotlight-sheen {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }

      .about-mentor-spotlight-panel {
        animation: about-mentor-spotlight-in .46s cubic-bezier(.22, 1, .36, 1);
        transform-origin: top center;
        will-change: transform, opacity, filter;
      }

      .about-mentor-spotlight-wrap {
        transform-origin: top center;
      }

      .about-mentor-spotlight-wrap.is-exiting .about-mentor-spotlight-panel {
        animation: about-editorial-spotlight-out 0.3s ease forwards;
      }

      .about-mentor-spotlight-backdrop {
        background: rgb(4 4 10 / 0.18);
        backdrop-filter: blur(14px) saturate(130%);
        -webkit-backdrop-filter: blur(14px) saturate(130%);
        animation: about-editorial-backdrop-in 0.26s ease forwards;
      }

      .about-mentor-spotlight-backdrop.is-exiting {
        animation: about-editorial-backdrop-out 0.26s ease forwards;
      }

      .about-mentor-spotlight-line {
        background-size: 200% 100%;
        animation: about-mentor-spotlight-sheen 3.8s linear infinite;
      }

      .about-mentor-spotlight-mascot .hero-avatar-greeting {
        top: -68px;
        left: 50%;
        right: auto;
        max-width: min(220px, calc(100vw - 96px));
        transform: translate3d(-50%, 10px, 0) scale(.82);
        transform-origin: center bottom;
      }

      .about-mentor-spotlight-mascot .hero-avatar-greeting::after {
        left: 50%;
        right: auto;
        bottom: -6px;
        transform: translateX(-50%) rotate(45deg);
      }

      .about-mentor-spotlight-mascot .hero-avatar-greeting-visible {
        transform: translate3d(-50%, 0, 0) scale(1);
      }

      @media (hover: hover) and (pointer: fine) {
        .about-team-card:hover {
          transform: translateY(-8px);
          border-color: rgb(var(--brand-primary-rgb) / .2) !important;
          box-shadow: 0 22px 42px rgb(var(--app-shadow-rgb) / .12);
          background: linear-gradient(155deg, rgb(var(--app-surface-strong-rgb) / .99) 0%, rgb(var(--app-surface-rgb) / .94) 64%, rgb(var(--brand-primary-rgb) / .08) 100%) !important;
        }

        .about-team-card:hover::after {
          opacity: .95;
          transform: scale(1.04) translateY(-6px);
        }

        .about-team-card:hover .about-team-card-sheen {
          opacity: .54;
          transform: translate3d(96%, 0, 0) rotate(10deg);
        }

        .about-team-card:hover .about-team-card-image {
          transform: scale(1.05);
          filter: saturate(.98) brightness(.88) contrast(1.05) !important;
        }

        .about-team-card:hover .about-team-card-copy {
          transform: translateY(-2px);
        }

        .about-team-card:hover .about-team-card-tag {
          border-color: rgb(var(--brand-primary-rgb) / .2);
          background: rgb(var(--app-surface-strong-rgb) / .62);
        }

        .about-team-card:hover .about-team-card-line {
          transform: scale(1.12);
          box-shadow: 0 0 14px rgb(var(--brand-primary-rgb) / .22);
        }

        .about-team-card:hover .about-team-card-accent {
          transform: scaleX(1.04);
          box-shadow: 0 0 18px rgb(var(--brand-primary-rgb) / .28);
        }

        .about-team-card:hover .about-team-card-socials a {
          transform: translateY(-2px);
          border-color: rgb(var(--brand-primary-rgb) / .18);
          background: rgb(var(--app-surface-strong-rgb) / .64);
          box-shadow: 0 14px 24px rgb(var(--app-shadow-rgb) / .12);
        }

        .about-team-card:hover .about-team-card-ghost {
          transform: translateY(-4px);
          color: rgb(var(--app-text-rgb) / .08) !important;
        }

        .about-mentor-card:hover,
        .about-mentor-card.is-active {
          transform: translateY(-8px);
          border-color: rgb(var(--brand-primary-rgb) / .2) !important;
          box-shadow: 0 22px 46px rgb(var(--app-shadow-rgb) / .12);
          background: linear-gradient(145deg, rgb(var(--app-surface-strong-rgb) / .99) 0%, rgb(var(--app-surface-rgb) / .95) 58%, rgb(var(--brand-primary-rgb) / .08) 100%) !important;
        }

        .about-mentor-card:hover::after,
        .about-mentor-card.is-active::after {
          opacity: .98;
          transform: scale(1.04) translateY(-6px);
        }

        .about-mentor-card:hover .about-mentor-card-sheen,
        .about-mentor-card.is-active .about-mentor-card-sheen {
          opacity: .54;
          transform: translate3d(96%, 0, 0) rotate(10deg);
        }

        .about-mentor-card:hover .about-mentor-card-media,
        .about-mentor-card.is-active .about-mentor-card-media {
          transform: translateY(-2px);
          border-color: rgb(var(--brand-primary-rgb) / .16);
        }

        .about-mentor-card:hover .about-mentor-card-image,
        .about-mentor-card.is-active .about-mentor-card-image {
          transform: scale(1.05);
          filter: saturate(1.04) brightness(1.04);
        }

        .about-mentor-card:hover .about-mentor-card-media-glow,
        .about-mentor-card.is-active .about-mentor-card-media-glow {
          transform: scale(1.06) translateY(-2px);
          opacity: 1;
        }

        .about-mentor-card:hover .about-mentor-card-content,
        .about-mentor-card.is-active .about-mentor-card-content {
          transform: translateY(-2px);
        }

        .about-mentor-card:hover .about-mentor-card-tag,
        .about-mentor-card:hover .about-mentor-card-chip,
        .about-mentor-card.is-active .about-mentor-card-tag,
        .about-mentor-card.is-active .about-mentor-card-chip {
          border-color: rgb(var(--brand-primary-rgb) / .2);
          background: rgb(var(--app-surface-strong-rgb) / .62);
        }

        .about-mentor-card:hover .about-mentor-card-accent-line,
        .about-mentor-card.is-active .about-mentor-card-accent-line {
          width: 64px !important;
          box-shadow: 0 0 16px rgb(var(--brand-primary-rgb) / .24);
        }

        .about-mentor-card:hover .about-mentor-card-index,
        .about-mentor-card.is-active .about-mentor-card-index {
          transform: translateY(-2px);
          color: rgb(var(--app-text-rgb) / .44) !important;
        }
      }

      @media (hover: hover) and (pointer: fine) {
        .about-stat-card:hover {
          transform: translateY(-8px) scale(1.01);
          border-color: rgb(var(--brand-primary-rgb) / .26) !important;
          box-shadow: 0 16px 30px rgb(var(--app-shadow-rgb) / .11);
          background: linear-gradient(180deg, rgb(var(--app-surface-strong-rgb) / .98) 0%, rgb(var(--app-surface-rgb) / .94) 100%) !important;
        }

        .about-stat-card:hover::before {
          background:
            radial-gradient(circle at 82% 18%, rgb(var(--brand-primary-rgb) / .22) 0%, transparent 34%),
            radial-gradient(circle at 18% 100%, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 32%),
            linear-gradient(180deg, rgb(255 255 255 / .05) 0%, transparent 24%, transparent 100%);
        }

        .about-stat-card:hover::after {
          opacity: 1;
          transform: scale(1.08) translateY(-4px);
        }

        .about-stat-card:hover .about-stat-card-orbit {
          transform: translateY(-6px) scale(1.05) rotate(8deg);
          border-color: rgb(var(--brand-primary-rgb) / .22);
        }

        .about-stat-card:hover .about-stat-card-sheen {
          opacity: .56;
          transform: translate3d(96%, 0, 0) rotate(10deg);
        }

        .about-stat-card:hover .about-stat-card-value-wrap {
          transform: translateY(-3px);
        }

        .about-stat-card:hover .about-stat-card-stripe {
          width: 72px;
          box-shadow: 0 0 18px rgb(var(--brand-primary-rgb) / .24);
        }

        .about-stat-card:hover .about-stat-card-value {
          transform: scale(1.03);
          filter: drop-shadow(0 8px 16px rgb(var(--brand-primary-rgb) / .12));
        }

        .about-stat-card:hover .about-stat-card-badge {
          transform: translateY(-2px) rotate(8deg);
          border-color: rgb(var(--brand-primary-rgb) / .28);
          background: linear-gradient(135deg, rgb(var(--brand-primary-rgb) / .18) 0%, rgb(var(--brand-secondary-rgb) / .14) 100%);
          color: rgb(var(--brand-primary-rgb) / 1);
        }

        .about-stat-card:hover .about-stat-card-label {
          transform: translateY(-2px);
          color: rgb(var(--app-text-rgb) / .86) !important;
        }

        .about-story-card:hover {
          transform: translateY(-4px);
          border-color: rgb(var(--brand-primary-rgb) / .22) !important;
          box-shadow: 0 18px 36px rgb(var(--app-shadow-rgb) / .10);
        }

        .about-story-card:hover::before {
          background:
            radial-gradient(circle at 84% 16%, rgb(var(--brand-primary-rgb) / .12) 0%, transparent 28%),
            radial-gradient(circle at 12% 100%, rgb(var(--brand-secondary-rgb) / .08) 0%, transparent 26%),
            linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 24%, transparent 100%);
        }

        .about-story-card:hover .about-story-feature-visual {
          transform: translateY(-2px);
          box-shadow: 0 20px 42px rgb(var(--app-shadow-rgb) / .11);
        }

        .about-story-card:hover .about-story-feature-content {
          transform: translateY(-2px);
        }

        .about-story-card:hover .about-story-feature-window {
          box-shadow: 0 20px 40px rgb(var(--app-shadow-rgb) / .12);
        }

        .about-story-card:hover .about-story-feature-console {
          transform: translate3d(0, -2px, 0);
        }

        .about-story-card:hover .about-story-feature-orb {
          box-shadow: 0 0 0 20px rgb(var(--brand-primary-rgb) / .07), 0 22px 44px rgb(var(--app-shadow-rgb) / .12);
        }

        .about-story-card:hover .about-story-feature-chip {
          transform: translateY(-1px);
          border-color: rgb(var(--brand-primary-rgb) / .24);
          background: rgb(var(--app-surface-strong-rgb) / .84);
          color: rgb(var(--app-text-rgb) / .82);
        }

        .about-story-card:hover .about-story-support-visual {
          transform: translateY(-2px);
          box-shadow: 0 20px 44px rgb(var(--app-shadow-rgb) / .11);
        }

        .about-story-card:hover .about-story-support-visual::after {
          border-color: rgb(var(--brand-primary-rgb) / .22);
        }

        .about-story-card:hover .about-story-support-sheen {
          opacity: .54;
          transform: translate3d(92%, 0, 0) rotate(8deg);
        }

        .about-story-stack-item:hover .about-story-card {
          transform: none;
          box-shadow: 0 16px 30px rgb(var(--app-shadow-rgb) / .09);
        }

        .about-story-stack-item:hover .about-story-feature-visual,
        .about-story-stack-item:hover .about-story-feature-content,
        .about-story-stack-item:hover .about-story-feature-console,
        .about-story-stack-item:hover .about-story-feature-chip,
        .about-story-stack-item:hover .about-story-support-visual {
          transform: none;
        }

        .about-story-stack-item:hover .about-story-feature-window {
          box-shadow: 0 18px 34px rgb(var(--app-shadow-rgb) / .11);
        }

        .about-story-stack-item:hover .about-story-feature-orb {
          box-shadow: 0 0 0 18px rgb(var(--brand-primary-rgb) / .06), 0 20px 38px rgb(var(--app-shadow-rgb) / .11);
        }

        .about-story-stack-item:hover .about-story-support-sheen {
          opacity: .42;
          transform: translate3d(78%, 0, 0) rotate(8deg);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .about-page-reveal {
          opacity: 1 !important;
          transform: none !important;
          filter: none !important;
          transition: none !important;
        }

        .about-stat-card {
          transition: none !important;
        }

        .about-mentor-card,
        .about-team-card,
        .about-team-card-sheen,
        .about-team-card-image,
        .about-team-card-copy,
        .about-team-card-tag,
        .about-team-card-line,
        .about-team-card-ghost,
        .about-team-card-accent,
        .about-team-card-socials a,
        .about-mentor-card-sheen,
        .about-mentor-card-media,
        .about-mentor-card-content,
        .about-mentor-card-tag,
        .about-mentor-card-chip,
        .about-mentor-card-accent-line,
        .about-mentor-card-index,
        .about-mentor-card-media-glow,
        .about-mentor-card-image,
        .about-mentor-spotlight-wrap,
        .about-mentor-spotlight-backdrop,
        .about-mentor-spotlight-panel,
        .about-mentor-spotlight-line {
          transition: none !important;
          animation: none !important;
        }

        .about-stat-card-sheen,
        .about-stat-card-value-wrap,
        .about-stat-card-value,
        .about-stat-card-label,
        .about-story-feature-visual,
        .about-story-feature-window,
        .about-story-feature-console,
        .about-story-feature-orb,
        .about-story-feature-chip,
        .about-story-feature-content,
        .about-story-support-visual,
        .about-story-support-content,
        .about-story-support-icon,
        .about-story-support-tag,
        .about-story-support-line,
        .about-story-support-sheen {
          transition: none !important;
        }

        .about-story-feature-window,
        .about-story-feature-orb {
          animation: none !important;
        }
      }

      @media (max-width: 720px) {
        .about-mentor-spotlight-mascot .hero-avatar-greeting {
          top: -58px;
          max-width: min(168px, calc(100vw - 56px));
          padding: 8px 12px 8px 13px;
          font-size: 11px;
        }
      }
    `}</style>
  );
}
