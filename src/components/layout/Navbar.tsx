import { useEffect, useState } from "react";
import { ChevronDown, SunMoon } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { toggleTheme } = useTheme();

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
        background: scrolled
          ? withThemeOpacity("navBackground", 0.96)
          : withThemeOpacity("navBackground", 0.72),
        backdropFilter: "blur(20px)",
        borderBottom: scrolled
          ? `1px solid ${withBrandOpacity("primary", 0.18)}`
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
            background: brandGradients.diagonal,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 13,
            color: "white",
            boxShadow: `0 0 16px ${withBrandOpacity("primary", 0.45)}`,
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
              color: themeColors.textMuted,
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
              event.currentTarget.style.color = themeColors.text;
              event.currentTarget.style.background = withThemeOpacity(
                "text",
                0.05,
              );
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.color = themeColors.textMuted;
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
          aria-label="Toggle theme"
          onClick={toggleTheme}
          style={{
            background: "none",
            border: "none",
            color: themeColors.textMuted,
            cursor: "pointer",
            padding: 8,
            borderRadius: 8,
            transition: "color 0.2s, background 0.2s",
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.color = brandColors.primary;
            event.currentTarget.style.background = withBrandOpacity(
              "primary",
              0.08,
            );
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.color = themeColors.textMuted;
            event.currentTarget.style.background = "none";
          }}
        >
          <SunMoon size={16} />
        </button>
        <span style={{ color: themeColors.textSoft, fontSize: 13 }}>🇬🇧 EN</span>
        <button
          style={{
            background: "none",
            border: `1px solid ${withBrandOpacity("primary", 0.4)}`,
            color: brandColors.primary,
            padding: "7px 18px",
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.2s",
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.background = withBrandOpacity(
              "primary",
              0.1,
            );
            event.currentTarget.style.borderColor = withBrandOpacity(
              "primary",
              0.7,
            );
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.background = "none";
            event.currentTarget.style.borderColor = withBrandOpacity(
              "primary",
              0.4,
            );
          }}
        >
          Sign in
        </button>
        <button
          style={{
            background: brandGradients.diagonal,
            border: "none",
            color: "white",
            padding: "8px 20px",
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: `0 4px 16px ${withBrandOpacity("primary", 0.4)}`,
            transition: "transform 0.2s, box-shadow 0.2s",
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.transform = "translateY(-2px) scale(1.02)";
            event.currentTarget.style.boxShadow =
              `0 8px 24px ${withBrandOpacity("primary", 0.55)}`;
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.transform = "translateY(0) scale(1)";
            event.currentTarget.style.boxShadow =
              `0 4px 16px ${withBrandOpacity("primary", 0.4)}`;
          }}
        >
          Get Started
        </button>
      </div>
    </nav>
  );
}
