import { GuideMascotStyles } from "@/components/GuideMascotStyles";
import { brandColors, withBrandOpacity } from "@/styles/colors";

export function AboutHeroStyles() {
  return (
    <>
      <GuideMascotStyles />
      <style>{`
      @keyframes about-editorial-badge-in {
        0% { opacity: 0; transform: translateY(10px) scale(0.96); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }

      @keyframes about-editorial-word-in {
        0% { opacity: 0; transform: translateY(24px); }
        100% { opacity: 1; transform: translateY(0); }
      }

      @keyframes about-editorial-sub-in {
        0% { opacity: 0; transform: translateY(12px); }
        100% { opacity: 1; transform: translateY(0); }
      }

      @keyframes about-editorial-card-in {
        0% {
          opacity: 0;
          transform: translateY(calc(var(--about-editorial-shift, 0px) + 28px)) scale(0.96);
        }
        100% {
          opacity: 1;
          transform: translateY(var(--about-editorial-shift, 0px)) scale(1);
        }
      }

      @keyframes about-editorial-spotlight-in {
        0% {
          opacity: 0;
          transform: translateY(18px) scale(0.985);
          filter: blur(12px);
        }
        100% {
          opacity: 1;
          transform: translateY(0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes about-editorial-spotlight-out {
        0% {
          opacity: 1;
          transform: translateY(0) scale(1);
          filter: blur(0);
        }
        100% {
          opacity: 0;
          transform: translateY(22px) scale(.985);
          filter: blur(12px);
        }
      }

      @keyframes about-editorial-backdrop-in {
        0% {
          opacity: 0;
          backdrop-filter: blur(0px) saturate(100%);
          -webkit-backdrop-filter: blur(0px) saturate(100%);
        }
        100% {
          opacity: 1;
          backdrop-filter: blur(14px) saturate(130%);
          -webkit-backdrop-filter: blur(14px) saturate(130%);
        }
      }

      @keyframes about-editorial-backdrop-out {
        0% {
          opacity: 1;
          backdrop-filter: blur(14px) saturate(130%);
          -webkit-backdrop-filter: blur(14px) saturate(130%);
        }
        100% {
          opacity: 0;
          backdrop-filter: blur(0px) saturate(100%);
          -webkit-backdrop-filter: blur(0px) saturate(100%);
        }
      }

      @keyframes about-editorial-spotlight-sheen {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }

      @keyframes about-editorial-mascot-bubble-pop {
        0% { opacity: 0; transform: translate3d(-50%, 10px, 0) scale(.82); }
        100% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1); }
      }

      @keyframes about-editorial-mascot-bubble-talk {
        0%,100% { transform: translate3d(-50%, 0, 0) scale(1); }
        25% { transform: translate3d(-50%, -1px, 0) scale(1.012, .992); }
        50% { transform: translate3d(-50%, 0, 0) scale(.996, 1.008); }
        75% { transform: translate3d(-50%, -2px, 0) scale(1.008, .994); }
      }

      @keyframes about-editorial-mascot-pop-in {
        0% {
          opacity: 0;
          transform: translate3d(0, -18px, 0) scale(.64) rotate(-7deg);
        }
        58% {
          opacity: 1;
          transform: translate3d(0, 8px, 0) scale(1.05) rotate(1.5deg);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1) rotate(0deg);
        }
      }

      @keyframes about-editorial-mascot-smoke-rise {
        0% {
          opacity: 0;
          transform: translate3d(0, 18px, 0) scale(.24);
          filter: blur(2px);
        }
        18% {
          opacity: .88;
        }
        100% {
          opacity: 0;
          transform: translate3d(var(--smoke-drift-x, 0px), -48px, 0) scale(1.9);
          filter: blur(22px);
        }
      }

      @keyframes about-editorial-mascot-bomb-core {
        0% {
          opacity: 0;
          transform: translate3d(-50%, 12px, 0) scale(.16);
          filter: blur(2px);
        }
        18% {
          opacity: .95;
          transform: translate3d(-50%, 0, 0) scale(.8);
          filter: blur(4px);
        }
        100% {
          opacity: 0;
          transform: translate3d(-50%, -8px, 0) scale(2.8);
          filter: blur(26px);
        }
      }

      @keyframes about-editorial-mascot-ring-burst {
        0% {
          opacity: 0;
          transform: translate3d(-50%, 0, 0) scale(.28);
        }
        24% {
          opacity: .46;
        }
        100% {
          opacity: 0;
          transform: translate3d(-50%, -8px, 0) scale(1.55);
        }
      }

      .about-editorial-badge {
        opacity: 0;
        animation: about-editorial-badge-in 0.44s cubic-bezier(.16, 1, .3, 1) 0.04s forwards;
      }

      .about-editorial-title-word {
        display: inline-block;
        opacity: 0;
        animation: about-editorial-word-in 0.56s cubic-bezier(.16, 1, .3, 1) forwards;
      }

      .about-editorial-sub,
      .about-editorial-count {
        opacity: 0;
        animation: about-editorial-sub-in 0.48s cubic-bezier(.16, 1, .3, 1) forwards;
      }

      .about-editorial-card,
      .about-editorial-image,
      .about-editorial-overlay,
      .about-editorial-bottom-glow,
      .about-editorial-accent,
      .about-editorial-copy,
      .about-editorial-index {
        transition:
          transform 0.48s cubic-bezier(0.22, 1, 0.36, 1),
          opacity 0.34s ease,
          filter 0.42s ease,
          box-shadow 0.42s ease;
      }

      .about-editorial-card {
        opacity: 0;
        animation: about-editorial-card-in 0.62s cubic-bezier(.16, 1, .3, 1) forwards;
        box-shadow: 0 12px 24px rgb(0 0 0 / 0.08);
        outline: none;
      }

      .about-editorial-strip {
        scrollbar-width: none;
      }

      .about-editorial-strip::-webkit-scrollbar {
        display: none;
      }

      @media (hover: hover) and (pointer: fine) {
        .about-editorial-card:hover,
        .about-editorial-card.is-active {
          z-index: 2;
          transform: translateY(calc(var(--about-editorial-shift, 0px) - 12px)) scale(1.022);
          box-shadow: 0 18px 30px rgb(0 0 0 / 0.14);
        }

        .about-editorial-card:hover .about-editorial-image,
        .about-editorial-card.is-active .about-editorial-image {
          transform: scale(var(--about-editorial-image-hover-scale, 1.09));
          filter: saturate(1.02) brightness(0.88) contrast(1.06);
        }

        .about-editorial-card:hover .about-editorial-overlay,
        .about-editorial-card.is-active .about-editorial-overlay {
          opacity: 0.68;
        }

        .about-editorial-card:hover .about-editorial-bottom-glow,
        .about-editorial-card.is-active .about-editorial-bottom-glow {
          opacity: 0.9;
        }

        .about-editorial-card:hover .about-editorial-accent,
        .about-editorial-card:hover .about-editorial-copy,
        .about-editorial-card.is-active .about-editorial-accent,
        .about-editorial-card.is-active .about-editorial-copy {
          opacity: 1;
        }

        .about-editorial-card:hover .about-editorial-copy,
        .about-editorial-card.is-active .about-editorial-copy {
          transform: translateY(0);
        }

        .about-editorial-card:hover .about-editorial-index,
        .about-editorial-card.is-active .about-editorial-index {
          opacity: 0;
          transform: translateY(-6px);
        }
      }

      @media (hover: none), (pointer: coarse) {
        .about-editorial-copy,
        .about-editorial-accent {
          opacity: 1;
        }

        .about-editorial-copy {
          transform: translateY(0);
        }

        .about-editorial-bottom-glow {
          opacity: 0.78;
        }
      }

      .about-editorial-card:focus-visible {
        box-shadow:
          0 0 0 2px ${withBrandOpacity("primary", 0.72)},
          0 16px 28px rgb(0 0 0 / 0.12);
      }

      .about-editorial-spotlight-panel {
        animation: about-editorial-spotlight-in 0.5s cubic-bezier(0.22, 1, 0.36, 1);
        transform-origin: top center;
        will-change: transform, opacity, filter;
      }

      .about-editorial-spotlight-wrap {
        transform-origin: top center;
      }

      .about-editorial-spotlight-wrap.is-exiting .about-editorial-spotlight-panel {
        animation: about-editorial-spotlight-out 0.3s ease forwards;
      }

      .about-editorial-spotlight-backdrop {
        background: rgb(4 4 10 / 0.18);
        backdrop-filter: blur(14px) saturate(130%);
        -webkit-backdrop-filter: blur(14px) saturate(130%);
        animation: about-editorial-backdrop-in 0.26s ease forwards;
      }

      .about-editorial-spotlight-backdrop.is-exiting {
        animation: about-editorial-backdrop-out 0.26s ease forwards;
      }

      .about-editorial-spotlight-line {
        background-size: 200% 100%;
        animation: about-editorial-spotlight-sheen 3.8s linear infinite;
      }

      .about-editorial-mascot-card {
        position: relative;
        overflow: hidden;
      }

      .about-editorial-mascot-card::before {
        content: "";
        position: absolute;
        inset: auto 18px -34px;
        height: 110px;
        border-radius: 999px;
        background: radial-gradient(circle, rgb(var(--brand-primary-rgb) / 0.16) 0%, transparent 70%);
        filter: blur(18px);
        pointer-events: none;
      }

      .about-editorial-mascot-stage {
        position: relative;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        min-height: 168px;
        padding: 28px 0 10px;
        overflow: visible;
      }

      .about-editorial-mascot-pop-wrap {
        position: relative;
        display: inline-flex;
        align-items: flex-end;
        justify-content: center;
        animation: about-editorial-mascot-pop-in .78s cubic-bezier(.22, 1.18, .36, 1) .16s both;
        will-change: transform, opacity;
      }

      .about-editorial-mascot-bomb {
        position: absolute;
        left: 50%;
        bottom: 18px;
        width: 160px;
        height: 112px;
        transform: translateX(-50%);
        pointer-events: none;
      }

      .about-editorial-mascot-bomb-core,
      .about-editorial-mascot-ring,
      .about-editorial-mascot-smoke {
        position: absolute;
        border-radius: 999px;
        pointer-events: none;
      }

      .about-editorial-mascot-bomb-core {
        left: 50%;
        bottom: 16px;
        width: 62px;
        height: 62px;
        background:
          radial-gradient(circle at 45% 45%, rgb(255 255 255 / .46) 0%, rgb(var(--brand-primary-rgb) / .44) 34%, rgb(var(--brand-secondary-rgb) / .24) 60%, transparent 78%);
        animation: about-editorial-mascot-bomb-core .7s ease-out both;
      }

      .about-editorial-mascot-ring {
        left: 50%;
        bottom: 26px;
        width: 74px;
        height: 28px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .32);
        box-shadow: 0 0 12px rgb(var(--brand-primary-rgb) / .12);
        animation: about-editorial-mascot-ring-burst .76s ease-out .04s both;
      }

      .about-editorial-mascot-smoke {
        position: absolute;
        bottom: 20px;
        width: 38px;
        height: 38px;
        border-radius: 999px;
        background:
          radial-gradient(circle at 40% 40%, rgb(255 255 255 / .24) 0%, rgb(var(--brand-primary-rgb) / .18) 36%, rgb(var(--brand-secondary-rgb) / .12) 56%, transparent 82%);
        pointer-events: none;
        opacity: 0;
        mix-blend-mode: screen;
        animation: about-editorial-mascot-smoke-rise 1.02s ease-out .02s both;
      }

      .about-editorial-mascot-smoke-left {
        left: 18px;
        bottom: 26px;
        --smoke-drift-x: -30px;
      }

      .about-editorial-mascot-smoke-center {
        left: 50%;
        bottom: 14px;
        width: 48px;
        height: 48px;
        transform: translateX(-50%);
        --smoke-drift-x: 0px;
        animation-delay: .06s;
      }

      .about-editorial-mascot-smoke-right {
        right: 18px;
        bottom: 24px;
        --smoke-drift-x: 30px;
        animation-delay: .1s;
      }

      .about-editorial-mascot-smoke-far-left {
        left: 2px;
        bottom: 16px;
        width: 30px;
        height: 30px;
        --smoke-drift-x: -46px;
        animation-delay: .12s;
      }

      .about-editorial-mascot-smoke-far-right {
        right: 2px;
        bottom: 14px;
        width: 30px;
        height: 30px;
        --smoke-drift-x: 46px;
        animation-delay: .16s;
      }

      .about-spotlight-mascot {
        --avatar-shell-size: 142px;
        --avatar-orb-size: 108px;
        --avatar-horn-top: -56px;
        --avatar-horn-left: 26px;
        --avatar-horn-width: 64px;
        --avatar-eye-top: 42px;
        --avatar-eye-width: 24px;
        --avatar-eye-height: 31px;
        --avatar-eye-side: 23px;
        --avatar-pupil-width: 9px;
        --avatar-pupil-height: 12px;
      }

      .about-spotlight-mascot .hero-avatar-greeting {
        top: -10px;
        left: 50%;
        right: auto;
        max-width: min(168px, calc(100vw - 104px));
        padding: 8px 11px 8px 12px;
        font-size: 11px;
        line-height: 1.24;
        transform: translate3d(-50%, 10px, 0) scale(.82);
        transform-origin: center bottom;
      }

      .about-spotlight-mascot .hero-avatar-greeting::after {
        left: 50%;
        right: auto;
        border-left: none;
        border-top: none;
        border-right: 1px solid rgb(var(--brand-primary-rgb) / .28);
        border-bottom: 1px solid rgb(var(--brand-primary-rgb) / .28);
        transform: translateX(-50%) rotate(45deg);
      }

      .about-spotlight-mascot .hero-avatar-greeting-visible {
        transform: translate3d(-50%, 0, 0) scale(1);
        animation: about-editorial-mascot-bubble-pop .34s cubic-bezier(.22, 1.2, .36, 1) both, about-editorial-mascot-bubble-talk 1.8s ease-in-out .34s infinite;
      }

      .about-spotlight-mascot .hero-avatar-greeting-dots {
        margin-top: 6px;
        gap: 3px;
      }

      .about-spotlight-mascot .hero-avatar-greeting-dots span {
        width: 4px;
        height: 4px;
      }

      .about-editorial-mascot-pop-wrap .hero-avatar-shell {
        --hero-horn-base-shift-x: 4px;
      }

      .about-editorial-close {
        transition:
          transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
          background-color 0.28s ease,
          border-color 0.28s ease,
          color 0.28s ease,
          box-shadow 0.28s ease;
      }

      .about-editorial-close:hover {
        transform: translateY(-2px) rotate(90deg);
        background: ${withBrandOpacity("primary", 0.14)};
        border-color: ${withBrandOpacity("primary", 0.32)};
        color: ${brandColors.primary};
        box-shadow: 0 10px 20px rgb(0 0 0 / 0.08);
      }

      @media (max-width: 720px) {
        .about-spotlight-mascot .hero-avatar-greeting {
          max-width: min(152px, calc(100vw - 72px));
          padding: 7px 10px;
          font-size: 10px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .about-editorial-badge,
        .about-editorial-title-word,
        .about-editorial-sub,
        .about-editorial-count,
        .about-editorial-card,
        .about-editorial-spotlight-panel,
        .about-editorial-mascot-pop-wrap,
        .about-editorial-mascot-bomb-core,
        .about-editorial-mascot-ring,
        .about-editorial-mascot-smoke {
          animation: none !important;
          opacity: 1 !important;
          transform: none !important;
        }

        .about-editorial-card,
        .about-editorial-image,
        .about-editorial-overlay,
        .about-editorial-bottom-glow,
        .about-editorial-accent,
        .about-editorial-copy,
        .about-editorial-index {
          transition: none !important;
        }
      }
    `}</style>
    </>
  );
}
