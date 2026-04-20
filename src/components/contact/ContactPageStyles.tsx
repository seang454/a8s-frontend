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

      @keyframes contact-card-visual-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 18px, 0) scale(.9) rotate(-4deg);
          filter: blur(10px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1) rotate(0deg);
          filter: blur(0);
        }
      }

      @keyframes contact-title-accent-in {
        0% {
          opacity: 0;
          transform: translate3d(0, 18px, 0) scale(.94);
          filter: blur(10px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes hero-avatar-float {
        0%, 100% { transform: translateY(0) rotate(0deg); }
        50% { transform: translateY(-8px) rotate(-1.5deg); }
      }

      @keyframes hero-bubble-pop {
        0% { opacity: 0; transform: translate3d(-8px, 10px, 0) scale(.82); }
        100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
      }

      @keyframes hero-bubble-talk {
        0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
        25% { transform: translate3d(0, -1px, 0) scale(1.012, .992); }
        50% { transform: translate3d(0, 0, 0) scale(.996, 1.008); }
        75% { transform: translate3d(0, -2px, 0) scale(1.008, .994); }
      }

      @keyframes hero-bubble-dot {
        0%, 80%, 100% { opacity: .3; transform: translateY(0) scale(.85); }
        40% { opacity: 1; transform: translateY(-2px) scale(1); }
      }

      @keyframes hero-eye-blink {
        0%, 44%, 100% { transform: scaleY(1); }
        46%, 48% { transform: scaleY(.12); }
      }

      @keyframes hero-horn-glow {
        0%, 100% { transform: translateY(0) rotate(-8deg); }
        50% { transform: translateY(-6px) rotate(-4deg); }
      }

      .contact-page-shell {
        animation: contact-page-shell-in .36s ease-out both;
      }

      .contact-page-grid {
        animation: contact-page-grid-in .72s cubic-bezier(.16, 1, .3, 1) .03s both;
        transform-origin: center top;
      }

      .contact-page-orb {
        animation: contact-page-orb-in .78s cubic-bezier(.16, 1, .3, 1) both;
      }

      .contact-page-orb-primary {
        animation-delay: .06s;
      }

      .contact-page-orb-secondary {
        animation-delay: .16s;
      }

      .contact-page-stage {
        animation: contact-page-stage-in .72s cubic-bezier(.16, 1, .3, 1) .05s both;
        transform-origin: center top;
      }

      .contact-page-reveal {
        opacity: 0;
        transform: translate3d(0, 22px, 0) scale(.992);
        filter: blur(8px);
        transition:
          opacity .56s cubic-bezier(.16, 1, .3, 1),
          transform .56s cubic-bezier(.16, 1, .3, 1),
          filter .56s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--contact-reveal-delay, 0ms);
      }

      .contact-page-reveal.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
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

      .contact-hero-title {
        text-wrap: balance;
      }

      .contact-hero-title-line {
        display: block;
        line-height: var(--contact-title-line-height, 1.02);
        padding-block: var(--contact-title-line-padding, 0);
        overflow: visible;
      }

      .contact-hero-title-line + .contact-hero-title-line {
        margin-top: var(--contact-title-line-gap, .06em);
      }

      .contact-hero-title-accent {
        width: fit-content;
        margin-inline: auto;
        background-clip: text !important;
        -webkit-background-clip: text !important;
        color: transparent !important;
        -webkit-text-fill-color: transparent;
        filter: drop-shadow(0 10px 18px rgb(var(--brand-primary-rgb) / .14));
      }

      .contact-page-reveal.is-visible .contact-hero-title-accent {
        animation: contact-title-accent-in .54s cubic-bezier(.16, 1, .3, 1) calc(var(--contact-reveal-delay, 0ms) + 110ms) both;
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

      .contact-info-card::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          radial-gradient(circle at 16% 20%, rgb(var(--brand-primary-rgb) / .14) 0%, transparent 30%),
          radial-gradient(circle at 82% 86%, rgb(var(--brand-secondary-rgb) / .12) 0%, transparent 26%);
        opacity: 0;
        transition: opacity .32s ease;
        z-index: 0;
      }

      .contact-info-card {
        transition:
          transform .38s cubic-bezier(.22, 1, .36, 1),
          border-color .28s ease,
          box-shadow .28s ease,
          background .28s ease;
      }

      .contact-info-card-visual,
      .contact-info-card-body,
      .contact-info-card-detail {
        transition:
          transform .32s cubic-bezier(.22, 1, .36, 1),
          border-color .24s ease,
          color .24s ease,
          opacity .24s ease,
          filter .28s ease;
      }

      .contact-info-card:hover {
        transform: translateY(-8px);
        border-color: rgb(var(--brand-primary-rgb) / .4) !important;
        background: linear-gradient(180deg, rgb(var(--app-surface-strong-rgb) / .98) 0%, rgb(var(--app-surface-rgb) / .94) 100%) !important;
        box-shadow:
          0 28px 48px rgb(var(--app-shadow-rgb) / .18),
          0 0 0 1px rgb(var(--brand-primary-rgb) / .1);
      }

      .contact-info-card:hover::after {
        opacity: 1;
      }

      .contact-info-card:hover .contact-info-card-visual {
        transform: translate3d(0, -5px, 0) scale(1.05);
        filter:
          drop-shadow(0 14px 20px rgb(var(--app-shadow-rgb) / .16))
          drop-shadow(0 0 18px rgb(var(--brand-primary-rgb) / .14));
      }

      .contact-info-card:hover .contact-info-card-body {
        transform: translateY(-2px);
      }

      .contact-info-card:hover .contact-info-card-detail {
        transform: translateY(-2px);
        border-top-color: rgb(var(--brand-primary-rgb) / .18) !important;
        color: var(--app-text) !important;
      }

      .contact-info-card .contact-info-card-visual {
        opacity: 0;
      }

      .contact-info-card.is-visible .contact-info-card-visual {
        opacity: 1;
        animation: contact-card-visual-in .44s cubic-bezier(.16, 1, .3, 1) calc(var(--contact-reveal-delay, 0ms) + 70ms) both;
      }

      .contact-form-shell {
        transition:
          border-color .28s ease,
          box-shadow .28s ease,
          transform .42s cubic-bezier(.22, 1, .36, 1);
      }

      .contact-form-shell:hover {
        border-color: rgb(var(--brand-primary-rgb) / .18) !important;
        box-shadow: 0 22px 40px rgb(var(--app-shadow-rgb) / .11);
      }

      .contact-form-side-panel,
      .contact-form-main-panel,
      .contact-form-meta-chip {
        position: relative;
        min-width: 0;
      }

      .contact-form-shell::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          radial-gradient(circle at 0% 0%, rgb(var(--brand-secondary-rgb) / .1) 0%, transparent 26%),
          radial-gradient(circle at 100% 0%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 22%),
          linear-gradient(180deg, rgb(255 255 255 / .03) 0%, transparent 26%);
        opacity: .9;
      }

      .contact-form-meta-chip {
        transition:
          border-color .22s ease,
          background .22s ease,
          color .22s ease;
      }

      .contact-form-meta-chip::before {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        border-radius: inherit;
        background: linear-gradient(135deg, rgb(var(--brand-primary-rgb) / .05) 0%, transparent 62%);
        opacity: 0;
        transition: opacity .22s ease;
      }

      .contact-form-meta-chip:hover {
        border-color: rgb(var(--brand-primary-rgb) / .12) !important;
        background: rgb(var(--brand-primary-rgb) / .03) !important;
      }

      .contact-form-meta-chip:hover::before {
        opacity: 1;
      }

      .contact-form-meta-chip-icon {
        transition:
          transform .24s cubic-bezier(.22, 1, .36, 1),
          box-shadow .22s ease;
      }

      .contact-form-meta-chip:hover .contact-form-meta-chip-icon {
        transform: scale(1.04);
        box-shadow: 0 8px 18px rgb(var(--brand-primary-rgb) / .1);
      }

      .contact-form-note {
        max-width: 360px;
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

      .contact-faq-shell {
        overflow: visible;
      }

      .contact-faq-shell::before {
        display: none;
      }

      .contact-faq-desktop-layout {
        isolation: isolate;
      }

      .contact-faq-list-panel,
      .contact-faq-answer-panel {
        position: relative;
        isolation: isolate;
        backdrop-filter: blur(16px) saturate(1.04);
        -webkit-backdrop-filter: blur(16px) saturate(1.04);
      }

      .contact-faq-list-panel {
        z-index: 1;
        box-shadow:
          0 24px 44px rgb(var(--app-shadow-rgb) / .1),
          inset 0 1px 0 rgb(255 255 255 / .05);
      }

      .contact-faq-list-panel::after {
        content: "";
        position: absolute;
        inset: 0;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 22%),
          radial-gradient(circle at 14% 52%, rgb(var(--brand-primary-rgb) / .07) 0%, transparent 32%);
        pointer-events: none;
        z-index: 0;
      }

      .contact-faq-answer-panel {
        z-index: 2;
        box-shadow:
          0 28px 56px rgb(var(--app-shadow-rgb) / .12),
          inset 0 1px 0 rgb(255 255 255 / .06);
      }

      .contact-faq-answer-panel::after {
        content: "";
        position: absolute;
        inset: 0;
        background:
          linear-gradient(180deg, rgb(255 255 255 / .04) 0%, transparent 26%),
          radial-gradient(circle at 82% 12%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 22%),
          radial-gradient(circle at 18% 88%, rgb(var(--brand-secondary-rgb) / .05) 0%, transparent 28%);
        pointer-events: none;
        z-index: 0;
      }

      @keyframes contact-faq-answer-swap {
        0% {
          opacity: 0;
          transform: translate3d(0, 18px, 0) scale(.985);
          filter: blur(12px);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
          filter: blur(0);
        }
      }

      @keyframes contact-faq-answer-swap-item {
        0% {
          opacity: 0;
          transform: translate3d(0, 14px, 0);
        }
        100% {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }
      }

      .contact-faq-answer-copy {
        animation: contact-faq-answer-swap .42s cubic-bezier(.22, 1, .36, 1);
        transform-origin: center left;
      }

      .contact-faq-answer-copy > * {
        animation: contact-faq-answer-swap-item .34s cubic-bezier(.22, 1, .36, 1) both;
      }

      .contact-faq-answer-copy > *:nth-child(2) {
        animation-delay: .06s;
      }

      .contact-faq-trigger {
        position: relative;
        z-index: 1;
        transition:
          transform .24s cubic-bezier(.22, 1, .36, 1),
          border-color .22s ease,
          background .22s ease,
          box-shadow .22s ease,
          opacity .22s ease;
      }

      .contact-faq-trigger-copy {
        min-width: 0;
      }

      .contact-faq-dot {
        width: 13px;
        height: 13px;
        border-radius: 999px;
        flex: 0 0 auto;
        transition:
          transform .22s cubic-bezier(.22, 1, .36, 1),
          box-shadow .22s ease,
          filter .22s ease;
      }

      .contact-faq-trigger:hover {
        transform: translateX(4px);
      }

      .contact-faq-trigger:hover .contact-faq-dot {
        transform: scale(1.08);
      }

      .contact-faq-trigger.is-active {
        box-shadow: 0 10px 22px rgb(var(--app-shadow-rgb) / .05);
      }

      .contact-faq-trigger.is-active:hover {
        transform: translateX(0);
      }

      .contact-faq-trigger.is-active .contact-faq-dot {
        box-shadow: 0 0 0 7px rgb(var(--brand-primary-rgb) / .12);
        filter: saturate(1.05);
      }

      .contact-faq-chevron {
        transition: transform .22s cubic-bezier(.22, 1, .36, 1), color .22s ease;
      }

      .contact-faq-trigger:hover .contact-faq-chevron,
      .contact-faq-trigger.is-active .contact-faq-chevron {
        transform: translateX(4px);
      }

      .contact-form-mascot.hero-avatar-shell {
        --avatar-parallax-x: 0px;
        --avatar-parallax-y: 0px;
        --avatar-glow-x: 0px;
        --avatar-glow-y: 0px;
        --avatar-scroll-y: 0px;
        --avatar-scroll-rotate: 0deg;
        --hero-horn-base-shift-x: 10px;
        --hero-horn-look-shift-x: 0px;
        --hero-horn-look-rotate: 0deg;
        --hero-horn-flip: 1;
        --hero-horn-flip-offset-x: 6px;
        --hero-horn-flip-offset-y: 0px;
        position: relative;
        width: var(--avatar-shell-size);
        min-width: var(--avatar-shell-size);
        height: var(--avatar-shell-size);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        pointer-events: auto;
        outline: none;
        transition: transform .28s cubic-bezier(.22, 1, .36, 1);
      }

      .contact-form-mascot.hero-avatar-shell:focus-visible {
        outline: 2px solid rgb(var(--brand-primary-rgb) / .45);
        outline-offset: 8px;
        border-radius: 999px;
      }

      .contact-form-mascot .hero-avatar-greeting {
        position: absolute;
        top: -10px;
        left: calc(100% - 10px);
        right: auto;
        width: max-content;
        max-width: min(210px, calc(100vw - 48px));
        padding: 10px 14px 10px 16px;
        border-radius: var(--radius-lg);
        background: rgb(var(--app-surface-rgb) / .92);
        border: 1px solid rgb(var(--brand-primary-rgb) / .28);
        color: var(--app-text);
        font-size: 14px;
        font-weight: var(--font-weight-bold);
        line-height: 1.32;
        letter-spacing: .01em;
        box-shadow: 0 8px 18px rgb(var(--app-shadow-rgb) / .12);
        backdrop-filter: blur(12px);
        white-space: normal;
        opacity: 0;
        transform: translate3d(-8px, 10px, 0) scale(.82);
        transition: opacity .2s ease, transform .24s ease;
        pointer-events: none;
        z-index: 4;
        transform-origin: left bottom;
      }

      .contact-form-mascot .hero-avatar-greeting::after {
        content: "";
        position: absolute;
        left: 16px;
        bottom: -6px;
        width: 12px;
        height: 12px;
        background: rgb(var(--app-surface-rgb) / .92);
        border-right: 1px solid rgb(var(--brand-primary-rgb) / .28);
        border-bottom: 1px solid rgb(var(--brand-primary-rgb) / .28);
        transform: rotate(45deg);
        border-bottom-right-radius: 3px;
      }

      .contact-form-mascot .hero-avatar-greeting-text {
        display: block;
      }

      .contact-form-mascot .hero-avatar-greeting-dots {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 8px;
      }

      .contact-form-mascot .hero-avatar-greeting-dots span {
        width: 5px;
        height: 5px;
        border-radius: 999px;
        background: rgb(var(--brand-primary-rgb) / .55);
      }

      .contact-form-mascot .hero-avatar-greeting-dots .typing-dot-active {
        animation: hero-bubble-dot 1.15s ease-in-out infinite;
      }

      .contact-form-mascot .hero-avatar-greeting-dots span:nth-child(2) {
        animation-delay: .15s;
      }

      .contact-form-mascot .hero-avatar-greeting-dots span:nth-child(3) {
        animation-delay: .3s;
      }

      .contact-form-mascot .hero-avatar-greeting-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        animation:
          hero-bubble-pop .34s cubic-bezier(.22, 1.2, .36, 1) both,
          hero-bubble-talk 1.8s ease-in-out .34s infinite;
      }

      .contact-form-mascot .hero-avatar-drift {
        transform: translate3d(0, var(--avatar-scroll-y), 0) rotate(var(--avatar-scroll-rotate));
        transition: transform .18s ease-out;
      }

      .contact-form-mascot .hero-avatar-orb {
        position: relative;
        width: var(--avatar-orb-size);
        height: var(--avatar-orb-size);
        border-radius: 50%;
        background: linear-gradient(135deg, var(--primary), color-mix(in srgb, var(--secondary) 65%, var(--primary)));
        box-shadow:
          0 12px 24px rgb(var(--brand-primary-rgb) / .12),
          inset 0 0 0 1px rgb(255 255 255 / .1);
        animation: hero-avatar-float 6.8s ease-in-out infinite;
        transition:
          transform .26s cubic-bezier(.22, 1, .36, 1),
          box-shadow .26s ease,
          filter .26s ease;
      }

      .contact-form-mascot .hero-avatar-orb-track {
        position: relative;
        width: 100%;
        height: 100%;
        transform: translate3d(var(--avatar-parallax-x), var(--avatar-parallax-y), 0);
        transition: transform .16s ease-out;
      }

      .contact-form-mascot .hero-avatar-horn-wrap {
        position: absolute;
        top: var(--avatar-horn-top);
        left: var(--avatar-horn-left);
        width: var(--avatar-horn-width);
        transform:
          translateX(calc(var(--hero-horn-base-shift-x) + var(--hero-horn-flip-offset-x) + var(--hero-horn-look-shift-x)))
          translateY(var(--hero-horn-flip-offset-y))
          rotate(var(--hero-horn-look-rotate))
          scaleX(var(--hero-horn-flip));
        transform-origin: bottom center;
        transition: transform .28s cubic-bezier(.34, 1.15, .64, 1);
        pointer-events: none;
        z-index: 2;
      }

      .contact-form-mascot .hero-avatar-horn,
      .contact-form-mascot .hero-avatar-horn-fallback {
        display: block;
        width: 100%;
        height: auto;
        animation: hero-horn-glow 5.8s ease-in-out infinite;
        transform-origin: bottom center;
        filter: drop-shadow(0 6px 10px rgb(var(--brand-primary-rgb) / .12));
        user-select: none;
        pointer-events: none;
      }

      .contact-form-mascot .hero-avatar-eye {
        --pupil-x: 0px;
        --pupil-y: 0px;
        position: absolute;
        top: var(--avatar-eye-top);
        width: var(--avatar-eye-width);
        height: var(--avatar-eye-height);
        border-radius: 999px;
        background: white;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: hero-eye-blink 7s ease-in-out infinite;
        transform-origin: center;
        box-shadow: 0 0 0 1px rgb(255 255 255 / .08);
        overflow: hidden;
      }

      .contact-form-mascot .hero-avatar-eye-left {
        left: var(--avatar-eye-side);
      }

      .contact-form-mascot .hero-avatar-eye-right {
        right: var(--avatar-eye-side);
      }

      .contact-form-mascot .hero-avatar-pupil {
        width: var(--avatar-pupil-width);
        height: var(--avatar-pupil-height);
        border-radius: 999px;
        background: linear-gradient(180deg, var(--primary), var(--secondary));
        box-shadow: 0 0 6px rgb(var(--brand-primary-rgb) / .12);
        transform: translate3d(var(--pupil-x), var(--pupil-y), 0);
        transition: transform .14s ease-out;
      }

      .contact-form-mascot.hero-avatar-shell:hover,
      .contact-form-mascot.hero-avatar-shell:focus-visible {
        transform: translateY(-2px);
      }

      .contact-form-mascot.hero-avatar-shell:hover .hero-avatar-orb,
      .contact-form-mascot.hero-avatar-shell:focus-visible .hero-avatar-orb {
        transform: scale(1.03);
        box-shadow:
          0 16px 28px rgb(var(--brand-primary-rgb) / .16),
          0 0 22px rgb(var(--brand-primary-rgb) / .12),
          inset 0 0 0 1px rgb(255 255 255 / .12);
      }

      .contact-form-mascot.hero-avatar-shell:hover .hero-avatar-pupil,
      .contact-form-mascot.hero-avatar-shell:focus-visible .hero-avatar-pupil {
        transform: translate3d(var(--pupil-x), calc(var(--pupil-y) - 2px), 0) scale(.88);
        box-shadow: 0 0 10px rgb(var(--brand-primary-rgb) / .18);
      }

      .contact-form-mascot.hero-avatar-shell:hover .hero-avatar-eye,
      .contact-form-mascot.hero-avatar-shell:focus-visible .hero-avatar-eye {
        transform: translateY(-1px) scaleY(.95);
      }

      @media (max-width: 1100px) {
        .contact-hero-title-accent {
          margin-inline: auto;
        }

        .contact-form-mascot.hero-avatar-shell {
          --avatar-shell-size: 186px !important;
          --avatar-orb-size: 138px !important;
          --avatar-horn-top: -66px !important;
          --avatar-horn-left: 34px !important;
          --avatar-horn-width: 80px !important;
          --avatar-eye-top: 52px !important;
          --avatar-eye-width: 29px !important;
          --avatar-eye-height: 38px !important;
          --avatar-eye-side: 31px !important;
          --avatar-pupil-width: 11px !important;
          --avatar-pupil-height: 15px !important;
        }
      }

      @media (max-width: 720px) {
        .contact-form-mascot.hero-avatar-shell {
          --avatar-shell-size: 152px !important;
          --avatar-orb-size: 120px !important;
          --avatar-horn-top: -60px !important;
          --avatar-horn-left: 28px !important;
          --avatar-horn-width: 70px !important;
          --avatar-eye-top: 46px !important;
          --avatar-eye-width: 27px !important;
          --avatar-eye-height: 34px !important;
          --avatar-eye-side: 27px !important;
          --avatar-pupil-width: 10px !important;
          --avatar-pupil-height: 13px !important;
        }

        .contact-form-mascot .hero-avatar-greeting {
          top: -16px;
          left: 50%;
          right: auto;
          max-width: min(176px, calc(100vw - 32px));
          padding: 8px 12px 8px 13px;
          font-size: 12px;
          transform: translate3d(-50%, 10px, 0) scale(.82);
          transform-origin: center bottom;
        }

        .contact-form-mascot .hero-avatar-greeting::after {
          left: 50%;
          right: auto;
          border-left: none;
          border-top: none;
          border-right: 1px solid rgb(var(--brand-primary-rgb) / .28);
          border-bottom: 1px solid rgb(var(--brand-primary-rgb) / .28);
          transform: translateX(-50%) rotate(45deg);
        }

        .contact-form-mascot .hero-avatar-drift {
          transform: none;
        }
      }

      @media (max-width: 420px) {
        .contact-form-mascot.hero-avatar-shell {
          --avatar-shell-size: 122px !important;
          --avatar-orb-size: 96px !important;
          --avatar-horn-top: -48px !important;
          --avatar-horn-left: 20px !important;
          --avatar-horn-width: 56px !important;
          --avatar-eye-top: 36px !important;
          --avatar-eye-width: 21px !important;
          --avatar-eye-height: 28px !important;
          --avatar-eye-side: 21px !important;
          --avatar-pupil-width: 8px !important;
          --avatar-pupil-height: 11px !important;
        }

        .contact-form-mascot .hero-avatar-greeting {
          max-width: min(144px, calc(100vw - 20px));
          padding: 6px 10px;
          font-size: 10px;
        }
      }

      @media (max-width: 900px) {
        .contact-info-card:hover,
        .contact-form-shell:hover,
        .contact-faq-trigger:hover {
          transform: none;
        }

        .contact-form-meta-chip:hover {
          transform: none;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .contact-page-shell,
        .contact-page-grid,
        .contact-page-orb,
        .contact-page-stage,
        .contact-page-reveal,
        .contact-hero-title-accent,
        .contact-faq-answer-copy,
        .contact-faq-answer-copy > *,
        .contact-info-card .contact-info-card-visual,
        .contact-form-mascot .hero-avatar-drift,
        .contact-form-mascot .hero-avatar-orb,
        .contact-form-mascot .hero-avatar-horn,
        .contact-form-mascot .hero-avatar-horn-fallback,
        .contact-form-mascot .hero-avatar-eye,
        .contact-form-mascot .hero-avatar-greeting-visible,
        .contact-form-mascot .hero-avatar-greeting-dots .typing-dot-active {
          animation: none !important;
          opacity: 1 !important;
          transform: none !important;
          filter: none !important;
        }

        .contact-info-card .contact-info-card-visual {
          opacity: 1 !important;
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

      @media (pointer: coarse), (max-width: 960px) {
        .contact-form-mascot .hero-avatar-orb,
        .contact-form-mascot .hero-avatar-horn,
        .contact-form-mascot .hero-avatar-horn-fallback,
        .contact-form-mascot .hero-avatar-eye {
          animation: none !important;
        }
      }
    `}</style>
  );
}
