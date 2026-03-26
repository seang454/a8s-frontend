export function GuideMascotStyles() {
  return (
    <style>{`
      @keyframes hero-avatar-float { 0%,100%{transform:translateY(0) rotate(0deg)} 50%{transform:translateY(-8px) rotate(-1.5deg)} }
      @keyframes hero-bubble-pop { 0%{opacity:0;transform:translate3d(-8px, 10px, 0) scale(.82)} 100%{opacity:1;transform:translate3d(0, 0, 0) scale(1)} }
      @keyframes hero-bubble-talk { 0%,100%{transform:translate3d(0,0,0) scale(1)} 25%{transform:translate3d(0,-1px,0) scale(1.012,.992)} 50%{transform:translate3d(0,0,0) scale(.996,1.008)} 75%{transform:translate3d(0,-2px,0) scale(1.008,.994)} }
      @keyframes hero-bubble-dot { 0%,80%,100%{opacity:.3;transform:translateY(0) scale(.85)} 40%{opacity:1;transform:translateY(-2px) scale(1)} }
      @keyframes hero-eye-blink { 0%,44%,100%{transform:scaleY(1)} 46%,48%{transform:scaleY(.12)} }
      @keyframes hero-horn-glow { 0%,100%{transform:translateY(0) rotate(-8deg)} 50%{transform:translateY(-6px) rotate(-4deg)} }

      .hero-avatar-shell { --avatar-parallax-x:0px; --avatar-parallax-y:0px; --avatar-glow-x:0px; --avatar-glow-y:0px; --avatar-scroll-y:0px; --avatar-scroll-rotate:0deg; --hero-horn-base-shift-x:0px; --hero-horn-look-shift-x:0px; --hero-horn-look-rotate:0deg; --hero-horn-flip:1; --hero-horn-flip-offset-x:6px; --hero-horn-flip-offset-y:0px; --avatar-shell-size:200px; --avatar-orb-size:148px; --avatar-horn-top:-70px; --avatar-horn-left:38px; --avatar-horn-width:88px; --avatar-eye-top:57px; --avatar-eye-width:32px; --avatar-eye-height:42px; --avatar-eye-side:34px; --avatar-pupil-width:13px; --avatar-pupil-height:17px; position:relative; width:var(--avatar-shell-size); min-width:var(--avatar-shell-size); height:var(--avatar-shell-size); display:flex; align-items:center; justify-content:center; cursor:pointer; pointer-events:auto; outline:none; }
      .hero-avatar-shell:focus-visible { outline:2px solid rgb(var(--brand-primary-rgb) / .45); outline-offset:8px; border-radius:999px; }
      .hero-avatar-greeting { position:absolute; top:-8px; left:calc(100% - 12px); right:auto; width:max-content; max-width:min(220px, calc(100vw - 48px)); padding:10px 14px 10px 16px; border-radius:var(--radius-lg); background:rgb(var(--app-surface-rgb) / .92); border:1px solid rgb(var(--brand-primary-rgb) / .28); color:var(--app-text); font-size:14px; font-weight:var(--font-weight-bold); line-height:1.32; letter-spacing:.01em; box-shadow:0 8px 18px rgb(var(--app-shadow-rgb) / .12); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); white-space:normal; opacity:0; transform:translate3d(-8px, 10px, 0) scale(.82); transition:opacity .2s ease, transform .24s ease; pointer-events:none; z-index:4; transform-origin:left bottom; }
      .hero-avatar-greeting::after { content:""; position:absolute; left:16px; bottom:-6px; width:12px; height:12px; background:rgb(var(--app-surface-rgb) / .92); border-right:1px solid rgb(var(--brand-primary-rgb) / .28); border-bottom:1px solid rgb(var(--brand-primary-rgb) / .28); transform:rotate(45deg); border-bottom-right-radius:3px; }
      .hero-avatar-greeting-text { display:block; }
      .hero-avatar-greeting-dots { display:inline-flex; align-items:center; gap:4px; margin-top:8px; }
      .hero-avatar-greeting-dots span { width:5px; height:5px; border-radius:999px; background:rgb(var(--brand-primary-rgb) / .55); }
      .hero-avatar-greeting-dots .typing-dot-active { animation:hero-bubble-dot 1.15s ease-in-out infinite; }
      .hero-avatar-greeting-dots span:nth-child(2) { animation-delay:.15s; }
      .hero-avatar-greeting-dots span:nth-child(3) { animation-delay:.3s; }
      .hero-avatar-greeting-visible { opacity:1; transform:translate3d(0, 0, 0) scale(1); animation:hero-bubble-pop .34s cubic-bezier(.22, 1.2, .36, 1) both, hero-bubble-talk 1.8s ease-in-out .34s infinite; }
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

      @media (max-width: 1400px) {
        .hero-avatar-shell { --avatar-shell-size:188px; --avatar-orb-size:140px; --avatar-horn-top:-68px; --avatar-horn-left:35px; --avatar-horn-width:82px; --avatar-eye-top:54px; --avatar-eye-width:30px; --avatar-eye-height:39px; --avatar-eye-side:32px; --avatar-pupil-width:12px; --avatar-pupil-height:16px; }
      }

      @media (max-width: 1240px) {
        .hero-avatar-shell { --avatar-shell-size:176px; --avatar-orb-size:132px; --avatar-horn-top:-64px; --avatar-horn-left:32px; --avatar-horn-width:76px; --avatar-eye-top:50px; --avatar-eye-width:28px; --avatar-eye-height:36px; --avatar-eye-side:30px; --avatar-pupil-width:11px; --avatar-pupil-height:14px; }
      }

      @media (max-width: 1100px) {
        .hero-avatar-shell { --avatar-shell-size:172px; --avatar-orb-size:132px; --avatar-horn-top:-66px; --avatar-horn-left:32px; --avatar-horn-width:78px; --avatar-eye-top:50px; --avatar-eye-width:29px; --avatar-eye-height:38px; --avatar-eye-side:30px; --avatar-pupil-width:11px; --avatar-pupil-height:15px; }
        .hero-avatar-greeting { top:-6px; left:calc(100% - 10px); right:auto; max-width:min(200px, calc(100vw - 40px)); padding:9px 13px 9px 14px; font-size:13px; }
      }

      @media (max-width: 720px) {
        .hero-avatar-shell { --avatar-shell-size:150px; --avatar-orb-size:120px; --avatar-horn-top:-60px; --avatar-horn-left:28px; --avatar-horn-width:70px; --avatar-eye-top:46px; --avatar-eye-width:27px; --avatar-eye-height:34px; --avatar-eye-side:27px; --avatar-pupil-width:10px; --avatar-pupil-height:13px; }
        .hero-avatar-greeting { top:-16px; left:50%; right:auto; width:auto; max-width:min(176px, calc(100vw - 32px)); padding:8px 12px 8px 13px; font-size:12px; transform:translate3d(-50%, 10px, 0) scale(.82); }
        .hero-avatar-greeting::after { left:50%; right:auto; bottom:-6px; border-left:none; border-top:none; border-right:1px solid rgb(var(--brand-primary-rgb) / .28); border-bottom:1px solid rgb(var(--brand-primary-rgb) / .28); transform:translateX(-50%) rotate(45deg); }
        .hero-avatar-drift { transform:none; }
      }

      @media (max-width: 540px) {
        .hero-avatar-shell { --avatar-shell-size:132px; --avatar-orb-size:106px; --avatar-horn-top:-54px; --avatar-horn-left:24px; --avatar-horn-width:62px; --avatar-eye-top:40px; --avatar-eye-width:24px; --avatar-eye-height:31px; --avatar-eye-side:23px; --avatar-pupil-width:9px; --avatar-pupil-height:12px; }
        .hero-avatar-greeting { max-width:min(160px, calc(100vw - 24px)); padding:7px 11px; font-size:11px; }
      }

      @media (max-width: 420px) {
        .hero-avatar-shell { --avatar-shell-size:118px; --avatar-orb-size:94px; --avatar-horn-top:-48px; --avatar-horn-left:20px; --avatar-horn-width:54px; --avatar-eye-top:35px; --avatar-eye-width:21px; --avatar-eye-height:28px; --avatar-eye-side:21px; --avatar-pupil-width:8px; --avatar-pupil-height:11px; }
        .hero-avatar-greeting { max-width:min(144px, calc(100vw - 20px)); padding:6px 10px; font-size:10px; }
        .hero-avatar-greeting::after { width:10px; height:10px; }
      }

      @media (prefers-reduced-motion: reduce) {
        .hero-avatar-orb,
        .hero-avatar-horn,
        .hero-avatar-horn-fallback,
        .hero-avatar-eye,
        .hero-avatar-greeting-visible,
        .hero-avatar-greeting-dots .typing-dot-active {
          animation: none !important;
        }
      }
    `}</style>
  );
}
