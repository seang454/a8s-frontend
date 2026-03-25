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

      .marquee-track { display:flex; gap:40px; width:max-content; animation:marquee 26s linear infinite; }
      .marquee-track:hover { animation-play-state:paused; }

      .reveal { opacity:0; transform:translateY(28px); transition:opacity .65s ease, transform .65s ease; }
      .reveal.visible { opacity:1; transform:translateY(0); }
    `}</style>
  );
}
