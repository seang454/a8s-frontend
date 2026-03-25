export function HomeStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700;800;900&display=swap');
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      html { scroll-behavior: smooth; }
      body { background: var(--app-background); color: var(--app-text); }
      ::-webkit-scrollbar { width: 6px; }
      ::-webkit-scrollbar-track { background: var(--app-background); }
      ::-webkit-scrollbar-thumb { background: linear-gradient(var(--brand-primary),var(--brand-secondary)); border-radius: 3px; }

      @keyframes pulse-dot     { 0%,100%{opacity:1} 50%{opacity:.3} }
      @keyframes logo-pulse    { 0%,100%{box-shadow:0 0 16px rgb(var(--brand-primary-rgb) / .45)} 50%{box-shadow:0 0 28px rgb(var(--brand-primary-rgb) / .75)} }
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
      @keyframes hero-eye-blink { 0%,44%,100%{transform:scaleY(1)} 46%,48%{transform:scaleY(.12)} }
      @keyframes hero-horn-glow { 0%,100%{transform:translateY(0) rotate(-8deg)} 50%{transform:translateY(-6px) rotate(-4deg)} }

      .marquee-track { display:flex; gap:40px; width:max-content; animation:marquee 26s linear infinite; }
      .marquee-track:hover { animation-play-state:paused; }

      .reveal { opacity:0; transform:translateY(28px); transition:opacity .65s ease, transform .65s ease; }
      .reveal.visible { opacity:1; transform:translateY(0); }

      .home-guide-stage { position:relative; max-width:1600px; margin:0 auto; }
      .home-guide-float { position:fixed; top:0; left:50%; width:min(100vw, 1600px); height:0; transform:translateX(-50%); z-index:4; pointer-events:none; }
      .home-guide-float-track { --guide-left-px:0px; --guide-top-px:0px; position:absolute; left:var(--guide-left-px); top:var(--guide-top-px); width:0; transform:translate3d(-50%, -50%, 0); }
      .home-guide-content { min-width:0; }
      .home-guide-anchor-wrap { position:relative; }
      .home-guide-section-anchor { position:absolute; top:108px; width:220px; height:220px; pointer-events:none; }
      .home-guide-anchor-left .home-guide-section-anchor { left:-36px; }
      .home-guide-anchor-right .home-guide-section-anchor { right:-36px; }
      .guide-mascot-inline-mobile { display:none; }

      .hero-intro-row { position:relative; min-height:220px; padding-left:136px; margin: 10px 0 36px; }
      .hero-intro-copy { min-width:0; max-width:640px; }
      .guide-mascot-anchor { position:absolute; left:-14px; top:18px; width:220px; height:220px; pointer-events:none; }
      .hero-avatar-shell { --avatar-parallax-x:0px; --avatar-parallax-y:0px; --avatar-glow-x:0px; --avatar-glow-y:0px; --avatar-scroll-y:0px; --avatar-scroll-rotate:0deg; position:relative; width:220px; min-width:220px; height:220px; display:flex; align-items:center; justify-content:center; }
      .hero-avatar-drift { transform:translate3d(0, var(--avatar-scroll-y), 0) rotate(var(--avatar-scroll-rotate)); transition:transform .18s ease-out; will-change:transform; }
      .hero-avatar-orb { position:relative; width:160px; height:160px; border-radius:50%; background:linear-gradient(135deg,var(--primary),color-mix(in srgb, var(--secondary) 65%, var(--primary))); box-shadow:0 24px 50px rgb(var(--brand-primary-rgb) / .22), inset 0 0 0 1px rgb(255 255 255 / .1); animation:hero-avatar-float 6.8s ease-in-out infinite; }
      .hero-avatar-orb-track { position:relative; width:100%; height:100%; transform:translate3d(var(--avatar-parallax-x), var(--avatar-parallax-y), 0); transition:transform .16s ease-out; will-change:transform; }
      .hero-avatar-horn-socket { position:absolute; top:-6px; left:48px; width:64px; height:30px; border-radius:999px; background:linear-gradient(180deg, color-mix(in srgb, var(--secondary) 62%, #1b0904) 0%, color-mix(in srgb, var(--primary) 50%, #2c0e06) 100%); box-shadow:0 10px 22px rgb(0 0 0 / .2), inset 0 1px 0 rgb(255 255 255 / .16); z-index:1; }
      .hero-avatar-horn-socket::after { content:""; position:absolute; inset:6px 10px auto; height:10px; border-radius:999px; background:rgb(255 255 255 / .12); filter:blur(1px); }
      .hero-avatar-horn { position:absolute; top:-94px; left:34px; width:96px; height:auto; animation:hero-horn-glow 5.8s ease-in-out infinite; transform-origin:bottom center; filter:drop-shadow(0 12px 18px rgb(var(--brand-primary-rgb) / .18)); user-select:none; pointer-events:none; z-index:2; }
      .hero-avatar-horn-fallback { position:absolute; top:-102px; left:30px; width:102px; height:auto; animation:hero-horn-glow 5.8s ease-in-out infinite; transform-origin:bottom center; filter:drop-shadow(0 12px 18px rgb(var(--brand-primary-rgb) / .2)); z-index:2; }
      .hero-avatar-eye { --pupil-x:0px; --pupil-y:0px; position:absolute; top:62px; width:34px; height:46px; border-radius:999px; background:white; display:flex; align-items:center; justify-content:center; animation:hero-eye-blink 7s ease-in-out infinite; transform-origin:center; box-shadow:0 0 0 1px rgb(255 255 255 / .08); overflow:hidden; }
      .hero-avatar-eye-left { left:36px; }
      .hero-avatar-eye-right { right:36px; }
      .hero-avatar-pupil { width:14px; height:18px; border-radius:999px; background:linear-gradient(180deg,var(--primary),var(--secondary)); box-shadow:0 0 12px rgb(var(--brand-primary-rgb) / .2); transform:translate3d(var(--pupil-x), var(--pupil-y), 0); transition:transform .14s ease-out; will-change:transform; }

      .features-section { padding: 96px 80px 88px; position: relative; overflow: hidden; }
      .features-stage { position: relative; max-width: 1120px; margin: 0 auto; }
      .features-grid { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px; }
      .feature-card { position: relative; overflow: hidden; border-radius: 22px; padding: 24px 20px 22px; backdrop-filter: blur(18px); }
      .features-wave { position: absolute; inset: 8px -240px -40px -240px; width: calc(100% + 480px); height: calc(100% + 40px); z-index: 0; pointer-events: none; overflow: visible; }
      .features-wave-main { animation: feature-wave-drift 18s ease-in-out infinite; transform-origin: center; }
      .features-wave-accent { animation: feature-wave-drift-reverse 22s ease-in-out infinite; transform-origin: center; filter: blur(6px); }

      @media (max-width: 1100px) {
        .home-guide-float { display:none; }
        .home-guide-section-anchor { display:none; }
        .guide-mascot-inline-mobile { display:block; }
        .guide-mascot-anchor { display:none; }
        .hero-intro-row { min-height:0; padding-left:0; margin-top:0; }
        .hero-avatar-shell { width: 190px; min-width: 190px; height: 190px; }
        .hero-avatar-orb { width: 144px; height: 144px; }
        .hero-avatar-horn-socket { top: -4px; left: 42px; width: 58px; height: 26px; }
        .hero-avatar-horn { top: -88px; left: 30px; width: 86px; }
        .hero-avatar-horn-fallback { top: -94px; left: 26px; width: 92px; }
        .features-section { padding: 88px 40px 80px; }
        .features-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
        .feature-card { grid-column: auto !important; grid-row: auto !important; min-height: 168px !important; }
        .features-wave { inset: 36px -160px -20px -160px; width: calc(100% + 320px); height: calc(100% + 20px); }
      }

      @media (max-width: 720px) {
        .hero-intro-row { margin-bottom: 28px; }
        .hero-avatar-shell { width: 170px; min-width: 170px; height: 170px; }
        .hero-avatar-orb { width: 136px; height: 136px; }
        .hero-avatar-drift { transform:none; }
        .hero-avatar-horn-socket { top: -2px; left: 38px; width: 54px; height: 24px; }
        .hero-avatar-horn { top: -82px; left: 26px; width: 78px; }
        .hero-avatar-horn-fallback { top: -88px; left: 22px; width: 84px; }
        .hero-avatar-eye { top: 52px; width: 30px; height: 40px; }
        .hero-avatar-eye-left { left: 30px; }
        .hero-avatar-eye-right { right: 30px; }
        .hero-avatar-pupil { width: 12px; height: 16px; }
        .features-section { padding: 72px 24px; }
        .features-grid { grid-template-columns: 1fr; }
        .feature-card { min-height: auto !important; padding: 22px 18px 20px; }
        .features-wave { inset: 48px -120px 10px -120px; width: calc(100% + 240px); opacity: .7; }
      }
    `}</style>
  );
}
