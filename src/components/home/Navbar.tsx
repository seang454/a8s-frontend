import { useEffect, useState } from "react";
import { ChevronDown, Moon } from "lucide-react";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 200,
        padding: "0 40px",
        height: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: scrolled ? "rgba(8,8,8,0.96)" : "rgba(8,8,8,0.5)",
        backdropFilter: "blur(20px)",
        borderBottom: scrolled
          ? "1px solid rgba(249,115,22,0.18)"
          : "1px solid transparent",
        transition: "all 0.4s ease",
        animation: "nav-drop 0.5s ease both",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #f97316, #dc2626)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 13,
            color: "white",
            boxShadow: "0 0 16px rgba(249,115,22,0.45)",
            animation: "logo-pulse 3s ease-in-out infinite",
          }}
        >
          A8S
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {["Docs", "Features", "About", "Contact"].map((item, index) => (
          <button
            key={item}
            style={{
              background: "none",
              border: "none",
              color: "#9ca3af",
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
              padding: "8px 16px",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              gap: 4,
              transition: "color 0.2s, background 0.2s",
              animation: `nav-drop 0.5s ease ${0.1 + index * 0.07}s both`,
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.color = "#fff";
              event.currentTarget.style.background = "rgba(255,255,255,0.05)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.color = "#9ca3af";
              event.currentTarget.style.background = "none";
            }}
          >
            {item}
            {item === "Features" && <ChevronDown size={13} />}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button
          style={{
            background: "none",
            border: "none",
            color: "#9ca3af",
            cursor: "pointer",
            padding: 8,
            borderRadius: 8,
            transition: "color 0.2s, background 0.2s",
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.color = "#f97316";
            event.currentTarget.style.background = "rgba(249,115,22,0.08)";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.color = "#9ca3af";
            event.currentTarget.style.background = "none";
          }}
        >
          <Moon size={16} />
        </button>
        <span style={{ color: "#6b7280", fontSize: 13 }}>🇬🇧 EN</span>
        <button
          style={{
            background: "none",
            border: "1px solid rgba(249,115,22,0.4)",
            color: "#f97316",
            padding: "7px 18px",
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.2s",
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.background = "rgba(249,115,22,0.1)";
            event.currentTarget.style.borderColor = "rgba(249,115,22,0.7)";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.background = "none";
            event.currentTarget.style.borderColor = "rgba(249,115,22,0.4)";
          }}
        >
          Sign in
        </button>
        <button
          style={{
            background: "linear-gradient(135deg, #f97316, #dc2626)",
            border: "none",
            color: "white",
            padding: "8px 20px",
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 4px 16px rgba(249,115,22,0.4)",
            transition: "transform 0.2s, box-shadow 0.2s",
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.transform = "translateY(-2px) scale(1.02)";
            event.currentTarget.style.boxShadow =
              "0 8px 24px rgba(249,115,22,0.55)";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.transform = "translateY(0) scale(1)";
            event.currentTarget.style.boxShadow =
              "0 4px 16px rgba(249,115,22,0.4)";
          }}
        >
          Get Started
        </button>
      </div>
    </nav>
  );
}
