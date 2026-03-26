import { brandColors, withBrandOpacity } from "@/styles/colors";

export function AboutHeroStyles() {
  return (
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

      @keyframes about-editorial-spotlight-sheen {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }

      .about-editorial-badge {
        opacity: 0;
        animation: about-editorial-badge-in 0.62s cubic-bezier(0.22, 1, 0.36, 1) 0.08s forwards;
      }

      .about-editorial-title-word {
        display: inline-block;
        opacity: 0;
        animation: about-editorial-word-in 0.82s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      .about-editorial-sub,
      .about-editorial-count {
        opacity: 0;
        animation: about-editorial-sub-in 0.72s ease forwards;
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
        animation: about-editorial-card-in 0.86s cubic-bezier(0.22, 1, 0.36, 1) forwards;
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
          transform: scale(1.09);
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

      .about-editorial-spotlight-line {
        background-size: 200% 100%;
        animation: about-editorial-spotlight-sheen 3.8s linear infinite;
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

      @media (prefers-reduced-motion: reduce) {
        .about-editorial-badge,
        .about-editorial-title-word,
        .about-editorial-sub,
        .about-editorial-count,
        .about-editorial-card,
        .about-editorial-spotlight-panel {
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
  );
}
