export function ContactPageStyles() {
  return (
    <style>{`
      @keyframes contact-page-shell-in {
        0% { opacity: 0; }
        100% { opacity: 1; }
      }

      @keyframes contact-page-grid-in {
        0% {
          opacity: 0;
          transform: scale(1.035);
          filter: blur(12px);
        }
        100% {
          opacity: 1;
          transform: scale(1);
          filter: blur(0);
        }
      }

      @keyframes contact-page-orb-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 34px, 0) scale(.88);
          filter: blur(30px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(18px);
        }
      }

      @keyframes contact-page-stage-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 42px, 0) scale(.986);
          filter: blur(18px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes contact-page-reveal {
        0% {
          opacity: 0;
          transform: translate3d(0, 26px, 0) scale(.988);
          filter: blur(12px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes contact-mascot-bob {
        0%, 100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-8px);
        }
      }

      @keyframes contact-mascot-glow {
        0%, 100% {
          opacity: .76;
          transform: scale(1);
        }
        50% {
          opacity: 1;
          transform: scale(1.06);
        }
      }

      .contact-page-shell {
        animation: contact-page-shell-in .36s ease-out both;
      }

      .contact-page-grid {
        animation: contact-page-grid-in .9s cubic-bezier(.22, 1, .36, 1) .04s both;
        transform-origin: center top;
        will-change: opacity, transform, filter;
      }

      .contact-page-orb {
        animation: contact-page-orb-in 1s cubic-bezier(.22, 1, .36, 1) both;
        will-change: opacity, transform, filter;
      }

      .contact-page-orb-primary {
        animation-delay: .06s;
      }

      .contact-page-orb-secondary {
        animation-delay: .16s;
      }

      .contact-page-stage {
        animation: contact-page-stage-in .94s cubic-bezier(.22, 1, .36, 1) .08s both;
        transform-origin: center top;
        will-change: opacity, transform, filter;
      }

      .contact-page-reveal {
        animation: contact-page-reveal .78s cubic-bezier(.22, 1, .36, 1) both;
        animation-delay: var(--contact-reveal-delay, 0ms);
        will-change: opacity, transform, filter;
      }

      .contact-hero-stars {
        background-image:
          radial-gradient(circle at 8% 18%, rgb(255 255 255 / .28) 0 1.4px, transparent 1.7px),
          radial-gradient(circle at 22% 82%, rgb(255 255 255 / .2) 0 1.2px, transparent 1.5px),
          radial-gradient(circle at 34% 28%, rgb(255 255 255 / .18) 0 1px, transparent 1.3px),
          radial-gradient(circle at 48% 40%, rgb(255 255 255 / .18) 0 1.2px, transparent 1.5px),
          radial-gradient(circle at 62% 12%, rgb(255 255 255 / .16) 0 1px, transparent 1.3px),
          radial-gradient(circle at 74% 64%, rgb(255 255 255 / .16) 0 1.2px, transparent 1.5px),
          radial-gradient(circle at 88% 30%, rgb(255 255 255 / .14) 0 1px, transparent 1.3px),
          radial-gradient(circle at 94% 82%, rgb(255 255 255 / .18) 0 1.2px, transparent 1.5px);
        opacity: .9;
      }

      .contact-info-card,
      .contact-form-shell,
      .contact-faq-shell,
      .contact-faq-answer-panel {
        position: relative;
        isolation: isolate;
        overflow: hidden;
      }

      .contact-info-card::before,
      .contact-form-shell::before,
      .contact-faq-shell::before,
      .contact-faq-answer-panel::before {
        content: "";
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 84% 18%, rgb(var(--brand-primary-rgb) / .1) 0%, transparent 28%),
          linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 24%, transparent 100%);
        pointer-events: none;
        z-index: 0;
      }

      .contact-info-card {
        transition:
          transform .38s cubic-bezier(.22, 1, .36, 1),
          border-color .28s ease,
          box-shadow .28s ease,
          background .28s ease;
      }

      .contact-info-card:hover {
        transform: translateY(-6px);
        border-color: rgb(var(--brand-primary-rgb) / .32) !important;
        box-shadow:
          0 24px 44px rgb(var(--app-shadow-rgb) / .18),
          0 0 0 1px rgb(var(--brand-primary-rgb) / .08);
      }

      .contact-form-shell {
        transition:
          border-color .28s ease,
          box-shadow .28s ease,
          transform .42s cubic-bezier(.22, 1, .36, 1);
      }

      .contact-form-shell:hover {
        border-color: rgb(var(--brand-primary-rgb) / .28) !important;
        box-shadow: 0 22px 42px rgb(var(--app-shadow-rgb) / .12);
      }

      .contact-form-input,
      .contact-form-textarea {
        width: 100%;
        border-radius: 14px;
        border: 1px solid rgb(var(--brand-primary-rgb) / .2);
        background: linear-gradient(180deg, rgb(var(--app-surface-rgb) / .86) 0%, rgb(var(--app-surface-strong-rgb) / .74) 100%);
        color: var(--app-text);
        transition:
          border-color .22s ease,
          box-shadow .22s ease,
          background-color .22s ease,
          transform .22s ease;
      }

      .contact-form-input::placeholder,
      .contact-form-textarea::placeholder {
        color: rgb(var(--app-text-muted-rgb) / .68);
      }

      .contact-form-input:focus,
      .contact-form-textarea:focus {
        outline: none;
        border-color: rgb(var(--brand-primary-rgb) / .46);
        box-shadow:
          0 0 0 4px rgb(var(--brand-primary-rgb) / .12),
          0 14px 28px rgb(var(--app-shadow-rgb) / .12);
        transform: translateY(-1px);
      }

      .contact-submit-button {
        transition:
          transform .24s cubic-bezier(.22, 1, .36, 1),
          box-shadow .24s ease,
          filter .24s ease;
      }

      .contact-submit-button:hover {
        transform: translateY(-2px);
        box-shadow: 0 16px 28px rgb(var(--brand-primary-rgb) / .24);
        filter: saturate(1.05);
      }

      .contact-faq-trigger {
        transition:
          transform .22s cubic-bezier(.22, 1, .36, 1),
          border-color .22s ease,
          background .22s ease,
          box-shadow .22s ease;
      }

      .contact-faq-trigger:hover {
        transform: translateX(4px);
        border-color: rgb(var(--brand-primary-rgb) / .24) !important;
      }

      .contact-faq-trigger.is-active {
        border-color: rgb(var(--brand-primary-rgb) / .3) !important;
        background: linear-gradient(135deg, rgb(var(--brand-primary-rgb) / .12) 0%, rgb(var(--app-surface-rgb) / .92) 52%, rgb(var(--brand-secondary-rgb) / .08) 100%) !important;
        box-shadow: 0 14px 28px rgb(var(--app-shadow-rgb) / .1);
      }

      .contact-faq-chevron {
        transition: transform .22s cubic-bezier(.22, 1, .36, 1), color .22s ease;
      }

      .contact-faq-trigger.is-active .contact-faq-chevron {
        transform: translateX(4px);
      }

      .contact-mascot-mark {
        position: relative;
        width: min(100%, 280px);
        aspect-ratio: 1 / 1;
        display: grid;
        place-items: center;
        animation: contact-mascot-bob 6.6s ease-in-out infinite;
      }

      .contact-mascot-mark::before {
        content: "";
        position: absolute;
        inset: 20% 12% 0;
        border-radius: 50%;
        background: radial-gradient(circle, rgb(var(--brand-primary-rgb) / .26) 0%, transparent 68%);
        filter: blur(22px);
        animation: contact-mascot-glow 5.2s ease-in-out infinite;
      }

      .contact-mascot-back-orb,
      .contact-mascot-front-orb,
      .contact-mascot-core {
        position: absolute;
        border-radius: 50%;
      }

      .contact-mascot-back-orb {
        left: 12%;
        bottom: 16%;
        width: 34%;
        height: 34%;
        background: linear-gradient(145deg, rgb(var(--brand-primary-rgb) / .82) 0%, rgb(var(--brand-secondary-rgb) / .7) 100%);
        filter: saturate(1.06);
      }

      .contact-mascot-front-orb {
        right: 10%;
        bottom: 10%;
        width: 58%;
        height: 58%;
        background: linear-gradient(145deg, rgb(var(--brand-secondary-rgb) / .98) 0%, rgb(var(--brand-primary-rgb) / .92) 100%);
        box-shadow:
          inset 0 1px 0 rgb(255 255 255 / .16),
          0 20px 34px rgb(var(--app-shadow-rgb) / .18);
      }

      .contact-mascot-core {
        right: 24%;
        bottom: 24%;
        width: 18%;
        height: 18%;
        background: rgb(255 255 255 / .94);
        box-shadow: 0 0 0 8px rgb(var(--brand-primary-rgb) / .12);
      }

      .contact-mascot-eye {
        position: absolute;
        bottom: 31%;
        width: 10%;
        height: 14%;
        border-radius: 999px;
        background: rgb(255 255 255 / .94);
        display: grid;
        place-items: center;
      }

      .contact-mascot-eye-left {
        left: 49%;
      }

      .contact-mascot-eye-right {
        right: 19%;
      }

      .contact-mascot-pupil {
        width: 42%;
        height: 42%;
        border-radius: 999px;
        background: linear-gradient(180deg, var(--secondary) 0%, var(--primary) 100%);
      }

      .contact-mascot-horn {
        position: absolute;
        right: 20%;
        top: 8%;
        width: 30%;
        height: auto;
        filter: drop-shadow(0 10px 14px rgb(var(--brand-primary-rgb) / .18));
      }

      @media (max-width: 900px) {
        .contact-info-card:hover,
        .contact-form-shell:hover,
        .contact-faq-trigger:hover {
          transform: none;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .contact-page-shell,
        .contact-page-grid,
        .contact-page-orb,
        .contact-page-stage,
        .contact-page-reveal,
        .contact-mascot-mark,
        .contact-mascot-mark::before {
          animation: none !important;
          opacity: 1 !important;
          transform: none !important;
          filter: none !important;
        }

        .contact-info-card,
        .contact-form-shell,
        .contact-faq-trigger,
        .contact-submit-button,
        .contact-form-input,
        .contact-form-textarea {
          transition: none !important;
        }
      }
    `}</style>
  );
}
