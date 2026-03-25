"use client";

import { useState, useEffect, useRef } from "react";
import {
  FolderKanban, Rocket, ScrollText, BarChart2, BookOpen,
  UserCircle, Settings2, Moon, ChevronDown, ArrowRight,
  GitBranch, CheckCircle2, Globe, Zap, RefreshCw, Eye,
  Terminal, Lock, Bell, Database 
} from "lucide-react";

// ─── Brand SVG Logos ──────────────────────────────────────────────────────────
const SpringLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><circle cx="25" cy="25" r="24" fill="#6DB33F"/><path d="M36 14c-2 4-6 7-11 8-5 1-9-1-12-4 1 5 5 9 10 10 5 1 10-1 13-5z" fill="white"/><circle cx="35" cy="13" r="3" fill="white"/></svg>);
const DjangoLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#0C4B33"/><text x="25" y="34" textAnchor="middle" fill="white" fontSize="15" fontWeight="900" fontFamily="Georgia,serif">dj</text></svg>);
const NuxtLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#00DC82"/><path d="M13 35l9-16 4 7-4 9H13z" fill="#003B1F"/><path d="M22 35l10-18 10 18H22z" fill="white"/></svg>);
const PostgresLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#336791"/><text x="25" y="32" textAnchor="middle" fill="white" fontSize="12" fontWeight="900" fontFamily="sans-serif">PG</text><circle cx="25" cy="13" r="5" fill="none" stroke="white" strokeWidth="1.5"/></svg>);
const LaravelLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#FF2D20"/><path d="M36 16l-11 3-11-3 11-5 11 5z" fill="rgba(255,255,255,0.4)"/><path d="M14 18v14l11 5V23L14 18z" fill="rgba(255,255,255,0.7)"/><path d="M36 18v14l-11 5V23l11-5z" fill="white"/></svg>);
const VueLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#41B883"/><path d="M25 38L9 12h8l8 14 8-14h8L25 38z" fill="white"/><path d="M25 38l-8-14h5l3 6 3-6h5L25 38z" fill="#41B883"/></svg>);
const MongoLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#13AA52"/><path d="M25 8c0 0 8 8 8 18s-8 16-8 16-8-6-8-16S25 8 25 8z" fill="white"/><rect x="23" y="32" width="4" height="10" rx="2" fill="white"/></svg>);
const DockerLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#2496ED"/><rect x="8" y="22" width="6" height="5" rx="1" fill="white"/><rect x="16" y="22" width="6" height="5" rx="1" fill="white"/><rect x="24" y="22" width="6" height="5" rx="1" fill="white"/><rect x="16" y="15" width="6" height="5" rx="1" fill="white"/><rect x="24" y="15" width="6" height="5" rx="1" fill="white"/><path d="M36 24c1-1 3-1 4 0 0 4-3 8-8 8H14c-3 0-5-2-5-5h27z" fill="white"/></svg>);
const KubernetesLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><circle cx="25" cy="25" r="24" fill="#326CE5"/><path d="M25 10l14 8v14l-14 8-14-8V18z" fill="none" stroke="white" strokeWidth="1.5"/><circle cx="25" cy="25" r="5" fill="white"/><line x1="25" y1="10" x2="25" y2="20" stroke="white" strokeWidth="1.5"/><line x1="25" y1="30" x2="25" y2="40" stroke="white" strokeWidth="1.5"/><line x1="11" y1="18" x2="20" y2="23" stroke="white" strokeWidth="1.5"/><line x1="30" y1="27" x2="39" y2="32" stroke="white" strokeWidth="1.5"/><line x1="39" y1="18" x2="30" y2="23" stroke="white" strokeWidth="1.5"/><line x1="20" y1="27" x2="11" y2="32" stroke="white" strokeWidth="1.5"/></svg>);
const RedisLogo = () => (<svg viewBox="0 0 50 50" width="36" height="36"><rect width="50" height="50" rx="8" fill="#DC382D"/><ellipse cx="25" cy="22" rx="14" ry="6" fill="white"/><ellipse cx="25" cy="28" rx="14" ry="6" fill="rgba(255,255,255,0.7)"/><rect x="11" y="22" width="28" height="6" fill="rgba(255,255,255,0.85)"/></svg>);

const techStack = [
  { name: "Spring",     logo: <SpringLogo /> },
  { name: "Django",     logo: <DjangoLogo /> },
  { name: "Nuxt.js",    logo: <NuxtLogo /> },
  { name: "PostgreSQL", logo: <PostgresLogo /> },
  { name: "Laravel",    logo: <LaravelLogo /> },
  { name: "Vue",        logo: <VueLogo /> },
  { name: "MongoDB",    logo: <MongoLogo /> },
  { name: "Docker",     logo: <DockerLogo /> },
  { name: "Kubernetes", logo: <KubernetesLogo /> },
  { name: "Redis",      logo: <RedisLogo /> },
];

// ─── Hero Cards Data ──────────────────────────────────────────────────────────
const heroCards = [
  {
    id: 1, title: "Project Dashboard", badge: "Live", badgeColor: "#22c55e",
    icon: <FolderKanban size={18} color="#f97316" />,
    rows: [
      { icon: <GitBranch size={13} color="#6b7280" />,    label: "main",      value: "deployed",    valueColor: "#22c55e" },
      { icon: <CheckCircle2 size={13} color="#6b7280" />, label: "build",     value: "passed",      valueColor: "#22c55e" },
      { icon: <RefreshCw size={13} color="#6b7280" />,    label: "last push", value: "2m ago",      valueColor: "#9ca3af" },
      { icon: <Globe size={13} color="#6b7280" />,        label: "domain",    value: "myapp.a8s.io",valueColor: "#60a5fa" },
    ],
  },
  {
    id: 2, title: "Deployment Logs", badge: "Building", badgeColor: "#f97316",
    icon: <Terminal size={18} color="#22c55e" />,
    rows: [
      { icon: <Zap size={13} color="#22c55e" />,         label: "npm install",   value: "done",    valueColor: "#22c55e" },
      { icon: <Zap size={13} color="#22c55e" />,         label: "npm run build", value: "done",    valueColor: "#22c55e" },
      { icon: <RefreshCw size={13} color="#f97316" />,   label: "deploying",     value: "78%",     valueColor: "#f97316" },
      { icon: <Lock size={13} color="#6b7280" />,        label: "ssl cert",      value: "pending", valueColor: "#9ca3af" },
    ],
  },
  {
    id: 3, title: "Monitoring", badge: "Healthy", badgeColor: "#22c55e",
    icon: <BarChart2 size={18} color="#3b82f6" />,
    rows: [
      { icon: <Eye size={13} color="#6b7280" />,      label: "uptime",   value: "99.98%",  valueColor: "#22c55e" },
      { icon: <Bell size={13} color="#6b7280" />,     label: "alerts",   value: "0 active",valueColor: "#9ca3af" },
      { icon: <Database size={13} color="#6b7280" />, label: "memory",   value: "312 MB",  valueColor: "#60a5fa" },
      { icon: <Zap size={13} color="#6b7280" />,      label: "response", value: "42 ms",   valueColor: "#22c55e" },
    ],
  },
];

const features = [
  { Icon: FolderKanban, title: "Project management", desc: "Create, list, and filter projects. Access Rollback, Redeploy, View Logs, Deploy Version, Repository, and Environment/Domain setup.", color: "#f97316" },
  { Icon: Rocket,       title: "Deployment",         desc: "List and search/filter all active deployments, including failed ones.",                                                              color: "#ef4444" },
  { Icon: ScrollText,   title: "Logs",               desc: "View, search, and filter logs across all projects.",                                                                                color: "#f97316" },
  { Icon: BarChart2,    title: "Monitoring",          desc: "Visualize project usage and display alerts.",                                                                                       color: "#22c55e" },
  { Icon: BookOpen,     title: "Guide Page",          desc: "Step-by-step guides for setting up Domain, Environment, Alerts, and more.",                                                        color: "#3b82f6" },
  { Icon: UserCircle,   title: "User Profile",        desc: "Click to edit and update personal account information.",                                                                            color: "#f97316" },
  { Icon: Settings2,    title: "Settings",            desc: "Configure alert channels (Telegram, Gmail), themes, and language.",                                                                 color: "#8b5cf6" },
];

const steps = [
  { num: 1, title: "Connect your repo",  desc: "Link GitHub or GitLab. A8S reads your project structure automatically." },
  { num: 2, title: "Configuration",      desc: "Set your environment, secrets, and deploy targets. Most frameworks need zero config." },
  { num: 3, title: "Push and deploy",    desc: "Every git push triggers a pipeline. Watch it build, test, and deploy in real time." },
  { num: 4, title: "Go live",            desc: "Your app is live on a global edge network with a custom domain, SSL, and CDN included." },
];

// ─── useInView hook ───────────────────────────────────────────────────────────
function useInView(ref: React.RefObject<HTMLElement>, threshold = 0.15) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ref, threshold]);
  return inView;
}

// ─── Cursor glow ─────────────────────────────────────────────────────────────
function CursorGlow() {
  const [pos, setPos] = useState({ x: -200, y: -200 });
  useEffect(() => {
    const h = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", h);
    return () => window.removeEventListener("mousemove", h);
  }, []);
  return (
    <div style={{
      position: "fixed", pointerEvents: "none", zIndex: 0,
      left: pos.x - 300, top: pos.y - 300,
      width: 600, height: 600, borderRadius: "50%",
      background: "radial-gradient(circle, rgba(249,115,22,0.06) 0%, transparent 65%)",
      transition: "left 0.12s ease, top 0.12s ease",
    }} />
  );
}

// ─── Floating particles ───────────────────────────────────────────────────────
function Particles() {
  const particles = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    dur: Math.random() * 12 + 8,
    delay: Math.random() * 6,
    opacity: Math.random() * 0.35 + 0.08,
  }));
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
      {particles.map(p => (
        <div key={p.id} style={{
          position: "absolute",
          left: `${p.x}%`, top: `${p.y}%`,
          width: p.size, height: p.size,
          borderRadius: "50%",
          background: "#f97316",
          opacity: p.opacity,
          animation: `particle-float ${p.dur}s ease-in-out ${p.delay}s infinite`,
        }} />
      ))}
    </div>
  );
}

// ─── Animated section heading ─────────────────────────────────────────────────
function SectionLabel({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null!);
  const inView = useInView(ref);
  return (
    <div ref={ref} style={{
      display: "inline-flex", alignItems: "center", gap: 8,
      opacity: inView ? 1 : 0,
      transform: inView ? "translateY(0)" : "translateY(16px)",
      transition: "opacity 0.6s ease, transform 0.6s ease",
    }}>
      <span style={{
        color: "#f97316", fontSize: 13, fontWeight: 700,
        letterSpacing: 2.5, textTransform: "uppercase",
      }}>{text}</span>
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 200,
      padding: "0 40px", height: 64,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: scrolled ? "rgba(8,8,8,0.96)" : "rgba(8,8,8,0.5)",
      backdropFilter: "blur(20px)",
      borderBottom: scrolled ? "1px solid rgba(249,115,22,0.18)" : "1px solid transparent",
      transition: "all 0.4s ease",
      opacity: mounted ? 1 : 0,
      transform: mounted ? "translateY(0)" : "translateY(-20px)",
    }}>
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          background: "linear-gradient(135deg, #f97316, #dc2626)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 900, fontSize: 13, color: "white",
          boxShadow: "0 0 16px rgba(249,115,22,0.45)",
          animation: "logo-pulse 3s ease-in-out infinite",
        }}>A8S</div>
      </div>

      {/* Nav links */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {["Docs", "Features", "About", "Contact"].map((item, i) => (
          <button key={item} style={{
            background: "none", border: "none", color: "#9ca3af",
            fontSize: 14, fontWeight: 500, cursor: "pointer",
            padding: "8px 16px", borderRadius: 8,
            display: "flex", alignItems: "center", gap: 4,
            transition: "color 0.2s, background 0.2s",
            opacity: mounted ? 1 : 0,
            animation: mounted ? `nav-drop 0.5s ease ${0.1 + i * 0.07}s both` : "none",
          }}
            onMouseEnter={e => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "#9ca3af"; e.currentTarget.style.background = "none"; }}
          >
            {item}{item === "Features" && <ChevronDown size={13} />}
          </button>
        ))}
      </div>

      {/* Right */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button style={{ background: "none", border: "none", color: "#9ca3af", cursor: "pointer", padding: 8, borderRadius: 8, transition: "color 0.2s, background 0.2s" }}
          onMouseEnter={e => { e.currentTarget.style.color = "#f97316"; e.currentTarget.style.background = "rgba(249,115,22,0.08)"; }}
          onMouseLeave={e => { e.currentTarget.style.color = "#9ca3af"; e.currentTarget.style.background = "none"; }}
        ><Moon size={16} /></button>
        <span style={{ color: "#6b7280", fontSize: 13 }}>🇬🇧 EN</span>
        <button style={{
          background: "none", border: "1px solid rgba(249,115,22,0.4)",
          color: "#f97316", padding: "7px 18px", borderRadius: 8,
          fontSize: 14, fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
        }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(249,115,22,0.1)"; e.currentTarget.style.borderColor = "rgba(249,115,22,0.7)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.borderColor = "rgba(249,115,22,0.4)"; }}
        >Sign in</button>
        <button style={{
          background: "linear-gradient(135deg, #f97316, #dc2626)",
          border: "none", color: "white", padding: "8px 20px", borderRadius: 8,
          fontSize: 14, fontWeight: 700, cursor: "pointer",
          boxShadow: "0 4px 16px rgba(249,115,22,0.4)", transition: "transform 0.2s, box-shadow 0.2s",
        }}
          onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px) scale(1.02)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(249,115,22,0.55)"; }}
          onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0) scale(1)"; e.currentTarget.style.boxShadow = "0 4px 16px rgba(249,115,22,0.4)"; }}
        >Get Started</button>
      </div>
    </nav>
  );
}

// ─── Hero Card ────────────────────────────────────────────────────────────────
function HeroCard({ card, index, activeIndex, total, onClick }: {
  card: typeof heroCards[0]; index: number; activeIndex: number; total: number; onClick: () => void;
}) {
  const offset = (index - activeIndex + total) % total;
  const isActive = offset === 0;
  const isMid    = offset === 1;
  const zIndex     = isActive ? 3 : isMid ? 2 : 1;
  const translateY = isActive ? 0 : isMid ? -52 : -96;
  const translateX = isActive ? 0 : isMid ? 22 : 40;
  const scale      = isActive ? 1 : isMid ? 0.93 : 0.86;
  const opacity    = isActive ? 1 : isMid ? 0.5 : 0.25;

  return (
    <div onClick={onClick} style={{
      position: "absolute", width: 360,
      background: "rgba(14,14,14,0.97)",
      border: isActive ? "1px solid rgba(249,115,22,0.55)" : "1px solid rgba(255,255,255,0.06)",
      borderRadius: 20, padding: "22px 24px",
      cursor: "pointer", zIndex, opacity,
      transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale})`,
      transformOrigin: "top center",
      backdropFilter: "blur(20px)",
      boxShadow: isActive
        ? "0 28px 70px rgba(0,0,0,0.75), 0 0 0 1px rgba(249,115,22,0.1), inset 0 1px 0 rgba(255,255,255,0.04)"
        : "0 8px 32px rgba(0,0,0,0.5)",
      transition: "all 0.55s cubic-bezier(0.34,1.15,0.64,1)",
      userSelect: "none",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", display: "flex", alignItems: "center", justifyContent: "center" }}>{card.icon}</div>
          <span style={{ color: "#e5e7eb", fontSize: 14, fontWeight: 700 }}>{card.title}</span>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: `${card.badgeColor}18`, color: card.badgeColor, border: `1px solid ${card.badgeColor}40`, display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: card.badgeColor, display: "inline-block", boxShadow: `0 0 6px ${card.badgeColor}`, animation: "pulse-dot 2s ease infinite" }} />
          {card.badge}
        </span>
      </div>
      <div style={{ height: 1, background: "rgba(255,255,255,0.05)", marginBottom: 14 }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {card.rows.map((row, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{row.icon}<span style={{ color: "#6b7280", fontSize: 13 }}>{row.label}</span></div>
            <span style={{ color: row.valueColor, fontSize: 13, fontWeight: 600 }}>{row.value}</span>
          </div>
        ))}
      </div>
      {isActive && (
        <div style={{ marginTop: 16, paddingTop: 13, borderTop: "1px solid rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, color: "#374151", fontSize: 12 }}>
          <span>Click cards to cycle</span><ArrowRight size={11} />
        </div>
      )}
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function Hero() {
  const [activeCard, setActiveCard] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setActiveCard(p => (p + 1) % heroCards.length), 3200);
    return () => clearInterval(id);
  }, []);

  return (
    <section style={{ minHeight: "100vh", display: "flex", alignItems: "center", padding: "80px 80px 60px", position: "relative", overflow: "hidden" }}>
      {/* Animated bg orbs */}
      <div style={{ position: "absolute", top: -100, right: -100, width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(249,115,22,0.2) 0%, transparent 68%)", animation: "orb-float-a 9s ease-in-out infinite", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: -50, left: "20%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(220,38,38,0.13) 0%, transparent 70%)", animation: "orb-float-b 12s ease-in-out infinite", pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: "40%", left: "10%", width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(249,115,22,0.07) 0%, transparent 70%)", animation: "orb-float-a 15s ease-in-out 2s infinite", pointerEvents: "none" }} />

      {/* Grid overlay */}
      <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(249,115,22,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(249,115,22,0.03) 1px, transparent 1px)", backgroundSize: "60px 60px", pointerEvents: "none" }} />

      {/* Left content */}
      <div style={{ flex: 1, maxWidth: 560, zIndex: 1 }}>
        {/* Badge */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "rgba(249,115,22,0.1)", border: "1px solid rgba(249,115,22,0.25)",
          borderRadius: 20, padding: "5px 14px", marginBottom: 28,
          fontSize: 13, color: "#f97316", fontWeight: 600,
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 0.7s ease 0.1s, transform 0.7s ease 0.1s",
        }}>
          <Zap size={13} fill="#f97316" /> Zero-config deployment platform
        </div>

        {/* Headline */}
        {["Push.", "Deploy.", "Done."].map((word, i) => (
          <div key={word} style={{
            fontFamily: "'Bebas Neue','Arial Black',sans-serif",
            fontSize: "clamp(72px,8vw,112px)",
            lineHeight: 0.95, letterSpacing: "-1px",
            display: "block",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateX(0)" : "translateX(-40px)",
            transition: `opacity 0.7s ease ${0.2 + i * 0.12}s, transform 0.7s ease ${0.2 + i * 0.12}s`,
            ...(i < 2 ? { color: "#fff" } : {
              background: "linear-gradient(90deg, #f97316, #dc2626)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }),
            marginBottom: i === 2 ? 28 : 0,
          }}>{word}</div>
        ))}

        <p style={{
          color: "#9ca3af", fontSize: 16, lineHeight: 1.75, margin: "0 0 36px", maxWidth: 440,
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 0.7s ease 0.6s, transform 0.7s ease 0.6s",
        }}>
          <strong style={{ color: "#f97316" }}>A8S</strong> automates your entire pipeline — from git
          push to production in under 20 seconds. Zero config, intelligent rollback. Built for teams who ship.
        </p>

        <div style={{
          display: "flex", gap: 12,
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 0.7s ease 0.75s, transform 0.7s ease 0.75s",
        }}>
          <button style={{
            background: "linear-gradient(135deg, #f97316, #dc2626)",
            border: "none", color: "white", padding: "14px 28px",
            borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 10,
            boxShadow: "0 6px 24px rgba(249,115,22,0.45)", transition: "transform 0.2s, box-shadow 0.2s",
            position: "relative", overflow: "hidden",
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px) scale(1.02)"; e.currentTarget.style.boxShadow = "0 14px 36px rgba(249,115,22,0.6)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0) scale(1)"; e.currentTarget.style.boxShadow = "0 6px 24px rgba(249,115,22,0.45)"; }}
          >
            Get Started <ArrowRight size={16} />
          </button>
          <button style={{
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)",
            color: "#e5e7eb", padding: "14px 28px", borderRadius: 10,
            fontSize: 15, fontWeight: 600, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 8, transition: "all 0.2s",
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(249,115,22,0.4)"; e.currentTarget.style.background = "rgba(249,115,22,0.06)"; e.currentTarget.style.color = "#f97316"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = "#e5e7eb"; }}
          >
            <BookOpen size={16} /> View Docs
          </button>
        </div>
      </div>

      {/* Right: card stack */}
      <div style={{
        flex: 1, display: "flex", justifyContent: "center", alignItems: "center",
        position: "relative", zIndex: 1, minHeight: 460,
        opacity: mounted ? 1 : 0,
        transform: mounted ? "translateX(0)" : "translateX(60px)",
        transition: "opacity 0.9s ease 0.4s, transform 0.9s ease 0.4s",
      }}>
        <div style={{ position: "relative", width: 360, height: 360 }}>
          {heroCards.map((card, i) => (
            <HeroCard key={card.id} card={card} index={i} activeIndex={activeCard} total={heroCards.length} onClick={() => setActiveCard(i)} />
          ))}
        </div>
        {/* Dots */}
        <div style={{ position: "absolute", bottom: -10, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 8 }}>
          {heroCards.map((_, i) => (
            <button key={i} onClick={() => setActiveCard(i)} style={{
              width: i === activeCard ? 26 : 8, height: 8, borderRadius: 4,
              background: i === activeCard ? "#f97316" : "rgba(255,255,255,0.15)",
              border: "none", cursor: "pointer", padding: 0, transition: "all 0.4s ease",
            }} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── TechStack marquee ────────────────────────────────────────────────────────
function TechStack() {
  const ref = useRef<HTMLDivElement>(null!);
  const inView = useInView(ref);
  const items = [...techStack, ...techStack, ...techStack];

  return (
    <section ref={ref} style={{ padding: "80px 0", textAlign: "center", overflow: "hidden" }}>
      <div style={{ padding: "0 80px", marginBottom: 48 }}>
        <div style={{ opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(20px)", transition: "opacity 0.6s ease, transform 0.6s ease" }}>
          <p style={{ color: "#f97316", fontSize: 13, fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase", marginBottom: 8 }}>The Technology</p>
          <h2 style={{ color: "#fff", fontSize: 30, fontWeight: 700, margin: 0 }}>Support to Deploy</h2>
        </div>
      </div>

      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 160, zIndex: 2, background: "linear-gradient(90deg,#0a0a0a,transparent)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 160, zIndex: 2, background: "linear-gradient(270deg,#0a0a0a,transparent)", pointerEvents: "none" }} />
        <div className="marquee-track">
          {items.map((t, i) => (
            <div key={`${t.name}-${i}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, cursor: "pointer", flexShrink: 0 }}>
              <div className="tech-icon" style={{ padding: 14, borderRadius: 16, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", transition: "transform 0.25s, box-shadow 0.25s, border-color 0.25s" }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-8px) scale(1.1)"; e.currentTarget.style.boxShadow = "0 14px 32px rgba(249,115,22,0.3)"; e.currentTarget.style.borderColor = "rgba(249,115,22,0.5)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0) scale(1)"; e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
              >{t.logo}</div>
              <span style={{ fontSize: 12, color: "#6b7280", fontWeight: 500 }}>{t.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Features ─────────────────────────────────────────────────────────────────
function Features() {
  const ref = useRef<HTMLDivElement>(null!);
  const inView = useInView(ref);
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <section ref={ref} style={{ padding: "80px 80px" }}>
      <div style={{ textAlign: "center", marginBottom: 52 }}>
        <p style={{ color: "#f97316", fontSize: 13, fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase", marginBottom: 8, opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(16px)", transition: "opacity 0.6s, transform 0.6s" }}>Features</p>
        <h2 style={{ color: "#fff", fontSize: 32, fontWeight: 700, margin: 0, opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(20px)", transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s" }}>Everything you need to ship</h2>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 20 }}>
        {features.map(({ Icon, title, desc, color }, i) => (
          <div key={title}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            style={{
              background: hovered === i ? `rgba(20,20,20,0.95)` : "rgba(16,16,16,0.8)",
              border: `1px solid ${hovered === i ? color + "55" : "rgba(255,255,255,0.07)"}`,
              borderRadius: 18, padding: "26px",
              opacity: inView ? 1 : 0,
              transform: inView
                ? hovered === i ? "translateY(-6px) scale(1.01)" : "translateY(0)"
                : "translateY(36px)",
              transition: `opacity 0.55s ease ${i * 0.08}s, transform 0.35s ease, border-color 0.25s, box-shadow 0.3s`,
              boxShadow: hovered === i ? `0 20px 48px rgba(0,0,0,0.5), 0 0 0 1px ${color}22` : "none",
              cursor: "default",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: `${color}18`, border: `1px solid ${color}35`,
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "transform 0.3s, box-shadow 0.3s",
                transform: hovered === i ? "rotate(-4deg) scale(1.1)" : "rotate(0deg) scale(1)",
                boxShadow: hovered === i ? `0 0 20px ${color}40` : "none",
              }}>
                <Icon size={21} color={color} />
              </div>
              <h3 style={{ color: "#f0f0f0", fontSize: 16, fontWeight: 700, margin: 0 }}>{title}</h3>
            </div>
            <p style={{ color: "#6b7280", fontSize: 13, lineHeight: 1.75, margin: 0 }}>{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── How it works — animated pipeline ────────────────────────────────────────
function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null!);
  const inView = useInView(ref, 0.2);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const id = setInterval(() => setStep(s => (s + 1) % 4), 1200);
    return () => clearInterval(id);
  }, [inView]);

  const nodes = [
    { label: "Your Repository", color: "#3b82f6" },
    { label: "A8S",             color: "#f97316" },
    { label: "Deploy",          color: "#f97316" },
  ];

  const versions = ["Public:v2", "Public:v1", "Public:v3"];

  return (
    <section ref={ref} style={{ padding: "80px 80px", textAlign: "center" }}>
      <p style={{ color: "#f97316", fontSize: 13, fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase", marginBottom: 8, opacity: inView ? 1 : 0, transition: "opacity 0.6s" }}>Architecture</p>
      <h2 style={{ color: "#fff", fontSize: 32, fontWeight: 700, margin: "0 0 48px", opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(20px)", transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s" }}>How A8S work?</h2>

      <div style={{
        background: "rgba(12,12,12,0.95)", border: "1px solid rgba(249,115,22,0.15)",
        borderRadius: 24, padding: "60px 40px", position: "relative", overflow: "hidden",
        opacity: inView ? 1 : 0, transform: inView ? "scale(1)" : "scale(0.97)",
        transition: "opacity 0.7s 0.2s, transform 0.7s 0.2s",
      }}>
        {/* bg glow */}
        <div style={{ position: "absolute", bottom: -80, right: "25%", width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(circle,rgba(249,115,22,0.1) 0%,transparent 70%)", pointerEvents: "none", animation: "orb-float-b 8s ease-in-out infinite" }} />

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0, position: "relative", zIndex: 1 }}>
          {nodes.map((node, i) => (
            <div key={node.label} style={{ display: "flex", alignItems: "center" }}>
              <div style={{
                padding: i === 0 ? "12px 24px" : "10px 20px",
                borderRadius: 12, background: `${node.color}18`,
                border: `2px solid ${step >= i ? node.color : node.color + "44"}`,
                color: step >= i ? node.color : node.color + "88",
                fontSize: i === 0 ? 15 : 14, fontWeight: 700, whiteSpace: "nowrap",
                boxShadow: step >= i ? `0 0 24px ${node.color}40` : "none",
                transition: "all 0.5s ease",
                transform: step === i ? "scale(1.05)" : "scale(1)",
              }}>{node.label}</div>
              {i < nodes.length - 1 && (
                <div style={{ display: "flex", alignItems: "center", padding: "0 8px" }}>
                  <div style={{ width: 40, height: 2, background: step > i ? "#f97316" : "rgba(249,115,22,0.2)", transition: "background 0.5s ease", position: "relative", overflow: "hidden" }}>
                    {step > i && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, transparent, #f97316, transparent)", animation: "beam 1.2s ease infinite" }} />}
                  </div>
                  <div style={{ borderLeft: "8px solid", borderTop: "5px solid transparent", borderBottom: "5px solid transparent", borderLeftColor: step > i ? "rgba(249,115,22,0.8)" : "rgba(249,115,22,0.2)", transition: "border-left-color 0.5s" }} />
                </div>
              )}
            </div>
          ))}
          {/* Arrow to versions */}
          <div style={{ display: "flex", alignItems: "center", padding: "0 8px" }}>
            <div style={{ width: 40, height: 2, background: step >= 3 ? "#f97316" : "rgba(249,115,22,0.2)", transition: "background 0.5s ease" }} />
            <div style={{ borderLeft: "8px solid", borderTop: "5px solid transparent", borderBottom: "5px solid transparent", borderLeftColor: step >= 3 ? "rgba(249,115,22,0.8)" : "rgba(249,115,22,0.2)", transition: "border-left-color 0.5s" }} />
          </div>
          {/* Version outputs */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {versions.map((v, i) => (
              <div key={v} style={{
                padding: "8px 18px", borderRadius: 9,
                background: i === 0 ? "linear-gradient(135deg,#f97316,#dc2626)" : "rgba(249,115,22,0.12)",
                border: "1px solid rgba(249,115,22,0.4)",
                color: i === 0 ? "#fff" : "#f97316",
                fontSize: 13, fontWeight: 700,
                boxShadow: i === 0 && step >= 3 ? "0 6px 20px rgba(249,115,22,0.5)" : "none",
                transition: "all 0.4s ease",
                opacity: step >= 3 ? 1 : 0.3,
                transform: step >= 3 ? "translateX(0)" : "translateX(20px)",
              }}>{v}</div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Steps ────────────────────────────────────────────────────────────────────
function Steps() {
  const ref = useRef<HTMLDivElement>(null!);
  const inView = useInView(ref);
  const [activeStep, setActiveStep] = useState<number | null>(null);

  return (
    <section ref={ref} style={{ padding: "80px 80px" }}>
      <h2 style={{
        color: "#fff", fontSize: 36, fontWeight: 800, margin: "0 0 60px", maxWidth: 380,
        opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(24px)",
        transition: "opacity 0.6s, transform 0.6s",
      }}>
        From push to production{" "}
        <span style={{ background: "linear-gradient(90deg,#f97316,#dc2626)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          in four steps
        </span>
      </h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 28, position: "relative" }}>
        {/* Animated center line */}
        <div style={{
          position: "absolute", left: "50%", top: 0, bottom: 0,
          width: 1, transform: "translateX(-50%)",
          background: "linear-gradient(180deg, transparent, rgba(249,115,22,0.3) 20%, rgba(249,115,22,0.3) 80%, transparent)",
          opacity: inView ? 1 : 0, transition: "opacity 0.8s 0.3s",
        }} />

        {steps.map((s, i) => (
          <div key={s.num}
            onMouseEnter={() => setActiveStep(i)}
            onMouseLeave={() => setActiveStep(null)}
            style={{
              display: "flex", alignItems: "flex-start", gap: 16,
              padding: i % 2 === 0 ? "20px 44px 20px 20px" : "20px 20px 20px 44px",
              borderRadius: 16,
              background: activeStep === i ? "rgba(20,20,20,0.8)" : "transparent",
              border: `1px solid ${activeStep === i ? "rgba(249,115,22,0.3)" : "transparent"}`,
              opacity: inView ? 1 : 0,
              transform: inView
                ? activeStep === i ? "translateY(-3px)" : "translateX(0)"
                : `translateX(${i % 2 === 0 ? -40 : 40}px)`,
              transition: `opacity 0.65s ease ${i * 0.13}s, transform 0.35s ease, background 0.3s, border-color 0.3s`,
              cursor: "default",
            }}
          >
            <div style={{
              width: 44, height: 44, borderRadius: "50%",
              background: activeStep === i ? "linear-gradient(135deg,#f97316,#dc2626)" : "rgba(249,115,22,0.15)",
              border: `2px solid ${activeStep === i ? "transparent" : "rgba(249,115,22,0.4)"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16, fontWeight: 900, color: activeStep === i ? "white" : "#f97316",
              flexShrink: 0, transition: "all 0.3s ease",
              boxShadow: activeStep === i ? "0 6px 20px rgba(249,115,22,0.45)" : "none",
            }}>{s.num}</div>
            <div>
              <h3 style={{ color: activeStep === i ? "#fff" : "#d1d5db", fontSize: 16, fontWeight: 700, margin: "0 0 8px", transition: "color 0.2s" }}>{s.title}</h3>
              <p style={{ color: "#6b7280", fontSize: 14, lineHeight: 1.75, margin: 0 }}>{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer() {
  const ref = useRef<HTMLDivElement>(null!);
  const inView = useInView(ref, 0.1);

  return (
    <footer ref={ref} style={{ background: "linear-gradient(135deg,#dc2626 0%,#f97316 50%,#dc2626 100%)", padding: "60px 80px 30px", position: "relative", overflow: "hidden" }}>
      {/* animated shimmer */}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.06) 50%, transparent 70%)", animation: "shimmer 4s ease infinite", pointerEvents: "none" }} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 40, marginBottom: 48, position: "relative" }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{ opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(28px)", transition: `opacity 0.6s ease ${i * 0.1}s, transform 0.6s ease ${i * 0.1}s` }}>
            {i === 0 && (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                  <div style={{ width: 38, height: 38, borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 14, color: "white" }}>A8S</div>
                </div>
                <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 14, lineHeight: 1.75, margin: 0 }}>From code to production in one click.</p>
              </>
            )}
            {i === 1 && (
              <>
                <h4 style={{ color: "white", fontWeight: 700, fontSize: 15, margin: "0 0 16px" }}>Explore</h4>
                {["Home","Features","Doc","About Us","Contact"].map(l => (
                  <div key={l} style={{ marginBottom: 10 }}>
                    <a style={{ color: "rgba(255,255,255,0.75)", fontSize: 14, textDecoration: "none", cursor: "pointer", transition: "color 0.2s" }}
                      onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                      onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.75)")}
                    >{l}</a>
                  </div>
                ))}
              </>
            )}
            {i === 2 && (
              <>
                <h4 style={{ color: "white", fontWeight: 700, fontSize: 15, margin: "0 0 16px" }}>Contact</h4>
                <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 13, lineHeight: 1.8, margin: "0 0 8px" }}>Village 13, House No. 40, Street 273,<br/>Phnom Penh 12151, Cambodia</p>
                <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 13, margin: "0 0 4px" }}>info.istad@gmail.com</p>
                <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 13, margin: 0 }}>(+855) 95-990-910</p>
              </>
            )}
            {i === 3 && (
              <>
                <h4 style={{ color: "white", fontWeight: 700, fontSize: 15, margin: "0 0 16px" }}>Address</h4>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.18)", padding: "10px 16px", borderRadius: 10, marginBottom: 16, backdropFilter: "blur(4px)" }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏛️</div>
                  <span style={{ color: "white", fontWeight: 800, fontSize: 16 }}>ISTAD</span>
                </div>
                <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 12, lineHeight: 1.75, margin: 0 }}>Village 13, House No. 40, Street 273,<br/>Phnom Penh 12151, Cambodia</p>
              </>
            )}
          </div>
        ))}
      </div>

      <div style={{ borderTop: "1px solid rgba(255,255,255,0.25)", paddingTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, position: "relative" }}>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: 0 }}>© 2025 A8S. All rights reserved.</p>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: 0 }}>Built by student · Sponsored by ISTAD Cambodia</p>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Home() {
  return (
    <main style={{ background: "#0a0a0a", minHeight: "100vh", fontFamily: "'Inter','Segoe UI',sans-serif", color: "#fff", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700;800;900&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body { background: #0a0a0a; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0a0a0a; }
        ::-webkit-scrollbar-thumb { background: linear-gradient(#f97316,#dc2626); border-radius: 3px; }

        /* ── Global keyframes ─────────────────────────────────── */
        @keyframes pulse-dot     { 0%,100%{opacity:1} 50%{opacity:.3} }
        @keyframes logo-pulse    { 0%,100%{box-shadow:0 0 16px rgba(249,115,22,.45)} 50%{box-shadow:0 0 28px rgba(249,115,22,.75)} }
        @keyframes nav-drop      { from{opacity:0;transform:translateY(-14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes orb-float-a   { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-35px) scale(1.06)} }
        @keyframes orb-float-b   { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(28px) scale(0.95)} }
        @keyframes particle-float{ 0%,100%{transform:translateY(0) translateX(0)} 33%{transform:translateY(-30px) translateX(12px)} 66%{transform:translateY(-15px) translateX(-10px)} }
        @keyframes marquee       { 0%{transform:translateX(0)} 100%{transform:translateX(-33.333%)} }
        @keyframes beam          { 0%{transform:translateX(-100%)} 100%{transform:translateX(200%)} }
        @keyframes shimmer       { 0%{transform:translateX(-100%)} 100%{transform:translateX(200%)} }
        @keyframes spin-slow     { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes fade-up       { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }

        /* ── Marquee ──────────────────────────────────────────── */
        .marquee-track { display:flex; gap:40px; width:max-content; animation:marquee 26s linear infinite; }
        .marquee-track:hover { animation-play-state:paused; }

        /* ── Scroll reveal utility ────────────────────────────── */
        .reveal { opacity:0; transform:translateY(28px); transition:opacity .65s ease, transform .65s ease; }
        .reveal.visible { opacity:1; transform:translateY(0); }
      `}</style>

      <CursorGlow />
      <Particles />
      <Navbar />
      <Hero />

      <div style={{ height: 1, background: "linear-gradient(90deg,transparent,rgba(249,115,22,.35),transparent)", margin: "0 80px" }} />
      <TechStack />

      <div style={{ height: 1, background: "linear-gradient(90deg,transparent,rgba(249,115,22,.2),transparent)", margin: "0 80px" }} />
      <Features />

      <div style={{ height: 1, background: "linear-gradient(90deg,transparent,rgba(249,115,22,.2),transparent)", margin: "0 80px" }} />
      <HowItWorks />

      <div style={{ height: 1, background: "linear-gradient(90deg,transparent,rgba(249,115,22,.2),transparent)", margin: "0 80px" }} />
      <Steps />

      <Footer />
    </main>
  );
}