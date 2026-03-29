export function HomeStyles() {
  return (
    <style>{`
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      html { scroll-behavior: smooth; }
      body { background: var(--app-background); color: var(--app-text); }
      ::-webkit-scrollbar { width: 6px; }
      ::-webkit-scrollbar-track { background: var(--app-background); }
      ::-webkit-scrollbar-thumb { background: linear-gradient(var(--brand-primary),var(--brand-secondary)); border-radius: 3px; }

      @keyframes pulse-dot     { 0%,100%{opacity:1} 50%{opacity:.3} }
      @keyframes logo-pulse    { 0%,100%{box-shadow:0 0 8px rgb(var(--brand-primary-rgb) / .22)} 50%{box-shadow:0 0 14px rgb(var(--brand-primary-rgb) / .34)} }
      @keyframes nav-drop      { from{opacity:0;transform:translateY(-14px)} to{opacity:1;transform:translateY(0)} }
      @keyframes orb-float-a   { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-35px) scale(1.06)} }
      @keyframes orb-float-b   { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(28px) scale(0.95)} }
      @keyframes particle-float{ 0%,100%{transform:translateY(0) translateX(0)} 33%{transform:translateY(-30px) translateX(12px)} 66%{transform:translateY(-15px) translateX(-10px)} }
      @keyframes marquee       { 0%{transform:translateX(0)} 100%{transform:translateX(-33.333%)} }
      @keyframes beam          { 0%{transform:translateX(-100%)} 100%{transform:translateX(200%)} }
      @keyframes shimmer       { 0%{transform:translateX(-100%)} 100%{transform:translateX(200%)} }
      @keyframes spin-slow     { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
      @keyframes fade-up       { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
      @keyframes feature-wave-drift { 0%,100%{transform:translate3d(0,0,0) scale(1)} 50%{transform:translate3d(28px,-10px,0) scale(1.015)} }
      @keyframes feature-wave-drift-reverse { 0%,100%{transform:translate3d(0,0,0) scale(1)} 50%{transform:translate3d(-20px,12px,0) scale(0.99)} }
      @keyframes hero-avatar-float { 0%,100%{transform:translateY(0) rotate(0deg)} 50%{transform:translateY(-8px) rotate(-1.5deg)} }
      @keyframes hero-bubble-pop { 0%{opacity:0;transform:translate3d(-8px, 10px, 0) scale(.82)} 100%{opacity:1;transform:translate3d(0, 0, 0) scale(1)} }
      @keyframes hero-bubble-talk { 0%,100%{transform:translate3d(0,0,0) scale(1)} 25%{transform:translate3d(0,-1px,0) scale(1.012,.992)} 50%{transform:translate3d(0,0,0) scale(.996,1.008)} 75%{transform:translate3d(0,-2px,0) scale(1.008,.994)} }
      @keyframes hero-bubble-dot { 0%,80%,100%{opacity:.3;transform:translateY(0) scale(.85)} 40%{opacity:1;transform:translateY(-2px) scale(1)} }
      @keyframes hero-eye-blink { 0%,44%,100%{transform:scaleY(1)} 46%,48%{transform:scaleY(.12)} }
      @keyframes hero-horn-glow { 0%,100%{transform:translateY(0) rotate(-8deg)} 50%{transform:translateY(-6px) rotate(-4deg)} }
      @keyframes hero-headline-push-in {
        0% { opacity:0; transform:translate3d(0, 34px, 0) scale(.9); filter:blur(12px); }
        58% { opacity:1; transform:translate3d(0, -5px, 0) scale(1.025); filter:blur(0); }
        100% { opacity:1; transform:translate3d(0, 0, 0) scale(1); filter:blur(0); }
      }
      @keyframes hero-headline-deploy-in {
        0% { opacity:0; transform:translate3d(-46px, 0, 0) scale(.95); filter:blur(12px); letter-spacing:.08em; }
        62% { opacity:1; transform:translate3d(5px, 0, 0) scale(1.012); filter:blur(0); letter-spacing:.015em; }
        100% { opacity:1; transform:translate3d(0, 0, 0) scale(1); filter:blur(0); letter-spacing:0; }
      }
      @keyframes hero-headline-deploy-streak {
        0% { opacity:0; transform:translate3d(-18%, 0, 0) scaleX(.5); }
        38% { opacity:.92; transform:translate3d(0, 0, 0) scaleX(1); }
        100% { opacity:.18; transform:translate3d(14%, 0, 0) scaleX(.88); }
      }
      @keyframes hero-headline-done-in {
        0% { opacity:0; transform:translate3d(0, 30px, 0) scale(.9); filter:blur(14px) saturate(.88); }
        64% { opacity:1; transform:translate3d(0, -3px, 0) scale(1.03); filter:blur(0) saturate(1.08); }
        100% { opacity:1; transform:translate3d(0, 0, 0) scale(1); filter:blur(0) saturate(1); }
      }
      @keyframes hero-headline-done-glow-in {
        0% { opacity:0; transform:scale(.7); }
        100% { opacity:1; transform:scale(1); }
      }
      @keyframes hero-headline-done-glow-breathe {
        0%,100% { opacity:.38; transform:scale(1); }
        50% { opacity:.7; transform:scale(1.04); }
      }
      @keyframes flow-stroke { 0%{stroke-dashoffset:260;opacity:.18} 18%{opacity:.92} 100%{stroke-dashoffset:0;opacity:.34} }
      @keyframes flow-orb-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
      @keyframes flow-halo { 0%,100%{opacity:.24;transform:scale(.985)} 50%{opacity:.48;transform:scale(1.018)} }

      .marquee-track { display:flex; gap:40px; width:max-content; animation:marquee 26s linear infinite; }
      .marquee-track:hover { animation-play-state:paused; }

      .reveal { opacity:0; transform:translateY(28px); transition:opacity .65s ease, transform .65s ease; }
      .reveal.visible { opacity:1; transform:translateY(0); }

      .home-page-reveal {
        opacity: 0;
        transform: translate3d(0, 20px, 0) scale(.992);
        filter: blur(7px);
        transition:
          opacity .54s cubic-bezier(.16, 1, .3, 1),
          transform .54s cubic-bezier(.16, 1, .3, 1),
          filter .54s cubic-bezier(.16, 1, .3, 1);
        transition-delay: var(--home-reveal-delay, 0ms);
        will-change: opacity, transform, filter;
      }

      .home-page-reveal.is-visible {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
        filter: blur(0);
      }

      .home-guide-stage { position:relative; max-width:1600px; margin:0 auto; overflow-x:clip; }
      .home-guide-float { position:fixed; top:0; left:50%; width:min(100vw, 1600px); height:0; transform:translateX(-50%); z-index:4; pointer-events:none; }
      .home-guide-float-track { --guide-left-px:0px; --guide-top-px:0px; position:absolute; left:var(--guide-left-px); top:var(--guide-top-px); width:max-content; transform:translate3d(-50%, -50%, 0); pointer-events:auto; }
      .home-guide-float-track[data-guide-side="left"] .hero-avatar-shell { --hero-horn-base-shift-x:10px; }
      .home-guide-float-track[data-guide-side="right"] .hero-avatar-shell { --hero-horn-base-shift-x:-14px; }
      .home-guide-float-track[data-guide-section="features"] .hero-avatar-shell { --hero-horn-base-shift-x:-20px; }
      .home-guide-content { min-width:0; overflow-x:clip; }
      .home-guide-anchor-wrap { position:relative; overflow-x:clip; }
      .home-guide-section-anchor { position:absolute; top:108px; width:220px; height:220px; pointer-events:none; }
      .home-guide-anchor-left .home-guide-section-anchor { left:-36px; }
      .home-guide-anchor-right .home-guide-section-anchor { right:-36px; }
      .home-guide-anchor-tech-stack .home-guide-section-anchor-tech-stack { top:-24px; left:-196px; }
      .guide-mascot-inline-mobile { display:none; margin-bottom:18px; }

      .hero-headline-block { width:min(100%, 760px); margin-bottom:24px; }
      .hero-headline-line { position:relative; display:block; width:fit-content; max-width:100%; overflow:visible; }
      .hero-headline-word { display:inline-block; opacity:0; will-change:transform, opacity, filter; }
      .hero-headline-line.is-visible .hero-headline-word { opacity:1; }
      .hero-headline-line-push.is-visible .hero-headline-word { animation:hero-headline-push-in .72s cubic-bezier(.2, 1, .3, 1) var(--hero-headline-delay, 0ms) both; }
      .hero-headline-line-deploy.is-visible .hero-headline-word { animation:hero-headline-deploy-in .82s cubic-bezier(.19, 1, .22, 1) var(--hero-headline-delay, 0ms) both; }
      .hero-headline-line-done.is-visible .hero-headline-word { animation:hero-headline-done-in .78s cubic-bezier(.2, 1, .3, 1) var(--hero-headline-delay, 0ms) both; }
      .hero-headline-line-deploy::before,
      .hero-headline-line-done::after { content:""; position:absolute; pointer-events:none; }
      .hero-headline-line-deploy::before {
        left:-.08em;
        right:.18em;
        top:56%;
        height:.14em;
        border-radius:999px;
        background:linear-gradient(90deg, transparent 0%, rgb(var(--brand-primary-rgb) / .28) 24%, rgb(var(--brand-secondary-rgb) / .22) 58%, transparent 100%);
        filter:blur(10px);
        opacity:0;
      }
      .hero-headline-line-deploy.is-visible::before {
        animation:hero-headline-deploy-streak .9s cubic-bezier(.19, 1, .22, 1) calc(var(--hero-headline-delay, 0ms) + 70ms) both;
      }
      .hero-headline-line-done::after {
        left:-.04em;
        right:-.08em;
        bottom:.02em;
        height:.22em;
        border-radius:999px;
        background:radial-gradient(circle at 50% 50%, rgb(var(--brand-primary-rgb) / .34) 0%, rgb(var(--brand-secondary-rgb) / .18) 42%, transparent 78%);
        filter:blur(16px);
        opacity:0;
        transform:scale(.72);
      }
      .hero-headline-line-done.is-visible::after {
        animation:
          hero-headline-done-glow-in .62s cubic-bezier(.2, 1, .3, 1) calc(var(--hero-headline-delay, 0ms) + 110ms) both,
          hero-headline-done-glow-breathe 4.8s ease-in-out calc(var(--hero-headline-delay, 0ms) + 900ms) infinite;
      }
      .hero-intro-row { position:relative; width:min(100%, 680px); min-height:232px; padding-left:212px; margin: 8px 0 16px; overflow-x:clip; }
      .hero-intro-copy { min-width:0; max-width:440px; }
      .guide-mascot-anchor { position:absolute; left:-136px; top:16px; width:220px; height:220px; pointer-events:none; }
      .hero-avatar-shell { --avatar-parallax-x:0px; --avatar-parallax-y:0px; --avatar-glow-x:0px; --avatar-glow-y:0px; --avatar-scroll-y:0px; --avatar-scroll-rotate:0deg; --hero-horn-base-shift-x:0px; --hero-horn-look-shift-x:0px; --hero-horn-look-rotate:0deg; --hero-horn-flip:1; --hero-horn-flip-offset-x:6px; --hero-horn-flip-offset-y:0px; --avatar-shell-size:200px; --avatar-orb-size:148px; --avatar-horn-top:-70px; --avatar-horn-left:38px; --avatar-horn-width:88px; --avatar-eye-top:57px; --avatar-eye-width:32px; --avatar-eye-height:42px; --avatar-eye-side:34px; --avatar-pupil-width:13px; --avatar-pupil-height:17px; position:relative; width:var(--avatar-shell-size); min-width:var(--avatar-shell-size); height:var(--avatar-shell-size); display:flex; align-items:center; justify-content:center; cursor:pointer; pointer-events:auto; outline:none; }
      .hero-avatar-shell:focus-visible { outline:2px solid rgb(var(--brand-primary-rgb) / .45); outline-offset:8px; border-radius:999px; }
      .hero-avatar-greeting { position:absolute; top:-8px; left:calc(100% - 12px); right:auto; width:max-content; max-width:min(220px, calc(100vw - 48px)); padding:10px 14px 10px 16px; border-radius:var(--radius-lg); background:rgb(var(--app-surface-rgb) / .92); border:1px solid rgb(var(--brand-primary-rgb) / .28); color:var(--app-text); font-size:14px; font-weight:var(--font-weight-bold); line-height:1.32; letter-spacing:.01em; box-shadow:0 8px 18px rgb(var(--app-shadow-rgb) / .12); backdrop-filter:blur(16px); white-space:normal; opacity:0; transform:translate3d(-8px, 10px, 0) scale(.82); transition:opacity .2s ease, transform .24s ease; pointer-events:none; z-index:4; transform-origin:left bottom; }
      .hero-avatar-greeting::after { content:""; position:absolute; left:16px; bottom:-6px; width:12px; height:12px; background:rgb(var(--app-surface-rgb) / .92); border-right:1px solid rgb(var(--brand-primary-rgb) / .28); border-bottom:1px solid rgb(var(--brand-primary-rgb) / .28); transform:rotate(45deg); border-bottom-right-radius:3px; }
      .hero-avatar-greeting-text { display:block; }
      .hero-avatar-greeting-dots { display:inline-flex; align-items:center; gap:4px; margin-top:8px; }
      .hero-avatar-greeting-dots span { width:5px; height:5px; border-radius:999px; background:rgb(var(--brand-primary-rgb) / .55); }
      .hero-avatar-greeting-dots .typing-dot-active { animation:hero-bubble-dot 1.15s ease-in-out infinite; }
      .hero-avatar-greeting-dots span:nth-child(2) { animation-delay:.15s; }
      .hero-avatar-greeting-dots span:nth-child(3) { animation-delay:.3s; }
      .hero-avatar-greeting-visible { opacity:1; transform:translate3d(0, 0, 0) scale(1); animation:hero-bubble-pop .34s cubic-bezier(.22, 1.2, .36, 1) both, hero-bubble-talk 1.8s ease-in-out .34s infinite; }
      .home-guide-float-track[data-guide-side="right"] .hero-avatar-greeting { right:calc(100% - 12px); left:auto; transform-origin:right bottom; }
      .home-guide-float-track[data-guide-side="right"] .hero-avatar-greeting::after { right:16px; left:auto; border-right:none; border-bottom:none; border-left:1px solid rgb(var(--brand-primary-rgb) / .28); border-top:1px solid rgb(var(--brand-primary-rgb) / .28); transform:rotate(45deg); border-bottom-right-radius:0; border-top-left-radius:3px; }
      .hero-avatar-drift { transform:translate3d(0, var(--avatar-scroll-y), 0) rotate(var(--avatar-scroll-rotate)); transition:transform .18s ease-out; will-change:transform; }
      .hero-avatar-orb { position:relative; width:var(--avatar-orb-size); height:var(--avatar-orb-size); border-radius:50%; background:linear-gradient(135deg,var(--primary),color-mix(in srgb, var(--secondary) 65%, var(--primary))); box-shadow:0 12px 24px rgb(var(--brand-primary-rgb) / .12), inset 0 0 0 1px rgb(255 255 255 / .1); animation:hero-avatar-float 6.8s ease-in-out infinite; }
      .hero-avatar-orb-track { position:relative; width:100%; height:100%; transform:translate3d(var(--avatar-parallax-x), var(--avatar-parallax-y), 0); transition:transform .16s ease-out; will-change:transform; }
      .hero-avatar-horn-wrap { position:absolute; top:var(--avatar-horn-top); left:var(--avatar-horn-left); width:var(--avatar-horn-width); transform:translateX(calc(var(--hero-horn-base-shift-x) + var(--hero-horn-flip-offset-x) + var(--hero-horn-look-shift-x))) translateY(var(--hero-horn-flip-offset-y)) rotate(var(--hero-horn-look-rotate)) scaleX(var(--hero-horn-flip)); transform-origin:bottom center; transition:transform .28s cubic-bezier(.34, 1.15, .64, 1); pointer-events:none; z-index:2; }
      .hero-avatar-horn { display:block; width:100%; height:auto; animation:hero-horn-glow 5.8s ease-in-out infinite; transform-origin:bottom center; filter:drop-shadow(0 6px 10px rgb(var(--brand-primary-rgb) / .12)); user-select:none; pointer-events:none; }
      .hero-avatar-horn-fallback { display:block; width:100%; height:auto; animation:hero-horn-glow 5.8s ease-in-out infinite; transform-origin:bottom center; filter:drop-shadow(0 6px 10px rgb(var(--brand-primary-rgb) / .12)); }
      .hero-avatar-eye { --pupil-x:0px; --pupil-y:0px; position:absolute; top:var(--avatar-eye-top); width:var(--avatar-eye-width); height:var(--avatar-eye-height); border-radius:999px; background:white; display:flex; align-items:center; justify-content:center; animation:hero-eye-blink 7s ease-in-out infinite; transform-origin:center; box-shadow:0 0 0 1px rgb(255 255 255 / .08); overflow:hidden; }
      .hero-avatar-eye-left { left:var(--avatar-eye-side); }
      .hero-avatar-eye-right { right:var(--avatar-eye-side); }
      .hero-avatar-pupil { width:var(--avatar-pupil-width); height:var(--avatar-pupil-height); border-radius:999px; background:linear-gradient(180deg,var(--primary),var(--secondary)); box-shadow:0 0 6px rgb(var(--brand-primary-rgb) / .12); transform:translate3d(var(--pupil-x), var(--pupil-y), 0); transition:transform .14s ease-out; will-change:transform; }

      .features-section { padding: 96px 80px 88px; position: relative; overflow: hidden; }
      .features-stage { position: relative; max-width: 1120px; margin: 0 auto; }
      .features-grid { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px; }
      .feature-card { position: relative; overflow: hidden; border-radius: var(--radius-xl); padding: 24px 20px 22px; backdrop-filter: blur(18px); }
      .features-wave { position: absolute; inset: 8px -240px -40px -240px; width: calc(100% + 480px); height: calc(100% + 40px); z-index: 0; pointer-events: none; overflow: visible; }
      .features-wave-main { animation: feature-wave-drift 18s ease-in-out infinite; transform-origin: center; }
      .features-wave-accent { animation: feature-wave-drift-reverse 22s ease-in-out infinite; transform-origin: center; filter: blur(6px); }

      @media (max-width: 1400px) {
        .hero-avatar-shell { --avatar-shell-size:188px; --avatar-orb-size:140px; --avatar-horn-top:-68px; --avatar-horn-left:35px; --avatar-horn-width:82px; --avatar-eye-top:54px; --avatar-eye-width:30px; --avatar-eye-height:39px; --avatar-eye-side:32px; --avatar-pupil-width:12px; --avatar-pupil-height:16px; }
      }

      @media (max-width: 1240px) {
        .hero-avatar-shell { --avatar-shell-size:176px; --avatar-orb-size:132px; --avatar-horn-top:-64px; --avatar-horn-left:32px; --avatar-horn-width:76px; --avatar-eye-top:50px; --avatar-eye-width:28px; --avatar-eye-height:36px; --avatar-eye-side:30px; --avatar-pupil-width:11px; --avatar-pupil-height:14px; }
      }

      @media (max-width: 1100px) {
        .home-guide-float { display:none; }
        .home-guide-section-anchor { display:none; }
        .guide-mascot-inline-mobile { display:flex; justify-content:flex-start; }
        .guide-mascot-anchor { display:none; }
        .hero-headline-block { width:100%; margin-bottom:24px; }
        .hero-intro-row { width:100%; min-height:0; padding-left:0; margin-top:0; }
        .hero-avatar-shell { --avatar-shell-size:172px; --avatar-orb-size:132px; --avatar-horn-top:-66px; --avatar-horn-left:32px; --avatar-horn-width:78px; --avatar-eye-top:50px; --avatar-eye-width:29px; --avatar-eye-height:38px; --avatar-eye-side:30px; --avatar-pupil-width:11px; --avatar-pupil-height:15px; }
        .hero-avatar-greeting { top:-6px; left:calc(100% - 10px); right:auto; max-width:min(200px, calc(100vw - 40px)); padding:9px 13px 9px 14px; font-size:13px; }
        .features-section { padding: 88px 40px 80px; }
        .features-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
        .feature-card { grid-column: auto !important; grid-row: auto !important; min-height: 168px !important; }
        .features-wave { inset: 36px -160px -20px -160px; width: calc(100% + 320px); height: calc(100% + 20px); }
      }

      @media (max-width: 720px) {
        .marquee-track { gap: 28px; }
        .hero-intro-row { margin-bottom: 14px; }
        .guide-mascot-inline-mobile { justify-content:center; margin-bottom:14px; }
        .hero-avatar-shell { --avatar-shell-size:150px; --avatar-orb-size:120px; --avatar-horn-top:-60px; --avatar-horn-left:28px; --avatar-horn-width:70px; --avatar-eye-top:46px; --avatar-eye-width:27px; --avatar-eye-height:34px; --avatar-eye-side:27px; --avatar-pupil-width:10px; --avatar-pupil-height:13px; }
        .hero-avatar-greeting { top:-16px; left:50%; right:auto; width:auto; max-width:min(176px, calc(100vw - 32px)); padding:8px 12px 8px 13px; font-size:12px; transform:translate3d(-50%, 10px, 0) scale(.82); }
        .hero-avatar-greeting::after { left:50%; right:auto; bottom:-6px; border-left:none; border-top:none; border-right:1px solid rgb(var(--brand-primary-rgb) / .28); border-bottom:1px solid rgb(var(--brand-primary-rgb) / .28); transform:translateX(-50%) rotate(45deg); }
        .home-guide-float-track[data-guide-side="right"] .hero-avatar-greeting { left:50%; right:auto; }
        .home-guide-float-track[data-guide-side="right"] .hero-avatar-greeting::after { left:50%; right:auto; border-left:none; border-top:none; border-right:1px solid rgb(var(--brand-primary-rgb) / .28); border-bottom:1px solid rgb(var(--brand-primary-rgb) / .28); transform:translateX(-50%) rotate(45deg); }
        .hero-avatar-drift { transform:none; }
        .features-section { padding: 72px 24px; }
        .features-grid { grid-template-columns: 1fr; }
        .feature-card { min-height: auto !important; padding: 22px 18px 20px; }
        .features-wave { inset: 48px -120px 10px -120px; width: calc(100% + 240px); opacity: .7; }
      }

      @media (max-width: 540px) {
        .hero-avatar-shell { --avatar-shell-size:132px; --avatar-orb-size:106px; --avatar-horn-top:-54px; --avatar-horn-left:24px; --avatar-horn-width:62px; --avatar-eye-top:40px; --avatar-eye-width:24px; --avatar-eye-height:31px; --avatar-eye-side:23px; --avatar-pupil-width:9px; --avatar-pupil-height:12px; }
        .hero-avatar-greeting { max-width:min(160px, calc(100vw - 24px)); padding:7px 11px; font-size:11px; }
      }

      @media (max-width: 420px) {
        .marquee-track { gap: 22px; }
        .guide-mascot-inline-mobile { margin-bottom:12px; }
        .hero-avatar-shell { --avatar-shell-size:118px; --avatar-orb-size:94px; --avatar-horn-top:-48px; --avatar-horn-left:20px; --avatar-horn-width:54px; --avatar-eye-top:35px; --avatar-eye-width:21px; --avatar-eye-height:28px; --avatar-eye-side:21px; --avatar-pupil-width:8px; --avatar-pupil-height:11px; }
        .hero-avatar-greeting { max-width:min(144px, calc(100vw - 20px)); padding:6px 10px; font-size:10px; }
        .hero-avatar-greeting::after { width:10px; height:10px; }
      }

      @media (prefers-reduced-motion: reduce) {
        .home-page-reveal {
          opacity: 1;
          transform: none;
          filter: none;
          transition: none;
        }
        .hero-headline-word,
        .hero-headline-line::before,
        .hero-headline-line::after {
          opacity: 1 !important;
          transform: none !important;
          filter: none !important;
          animation: none !important;
        }
      }
    `}</style>
  );
}
