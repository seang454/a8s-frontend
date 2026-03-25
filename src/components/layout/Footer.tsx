import { useRef } from "react";
import { useInView } from "../../hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import {
  brandColors,
  brandGradients,
  themeColors,
  withThemeOpacity,
} from "@/styles/colors";

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const inView = useInView(footerRef, 0.1);
  const { theme } = useTheme();
  const footerGradient =
    theme === "dark"
      ? `linear-gradient(135deg, color-mix(in srgb, ${brandColors.primary} 88%, black), color-mix(in srgb, ${brandColors.secondary} 88%, black))`
      : brandGradients.diagonal;

  return (
    <footer
      ref={footerRef}
      style={{
        background: footerGradient,
        padding: "60px 80px 30px",
        position: "relative",
        overflow: "hidden",
        color: "#ffffff",
        transition: "background 0.3s ease, color 0.3s ease",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            `linear-gradient(110deg, transparent 30%, ${withThemeOpacity("text", 0.06)} 50%, transparent 70%)`,
          animation: "shimmer 4s ease infinite",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr 1fr",
          gap: 40,
          marginBottom: 48,
          position: "relative",
        }}
      >
        {[0, 1, 2, 3].map((column) => (
          <div
            key={column}
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? "translateY(0)" : "translateY(28px)",
              transition: `opacity 0.6s ease ${column * 0.1}s, transform 0.6s ease ${column * 0.1}s`,
            }}
          >
            {column === 0 && (
              <>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: withThemeOpacity("text", 0.14),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 900,
                      fontSize: 14,
                      color: "#ffffff",
                    }}
                  >
                    A8S
                  </div>
                </div>
                <p
                  style={{
                    color: "rgba(255,255,255,0.85)",
                    fontSize: 14,
                    lineHeight: 1.75,
                    margin: 0,
                  }}
                >
                  From code to production in one click.
                </p>
              </>
            )}
            {column === 1 && (
              <>
                <h4
                  style={{
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 15,
                    margin: "0 0 16px",
                  }}
                >
                  Explore
                </h4>
                {["Home", "Features", "Doc", "About Us", "Contact"].map(
                  (link) => (
                    <div key={link} style={{ marginBottom: 10 }}>
                      <a
                        style={{
                          color: "rgba(255,255,255,0.75)",
                          fontSize: 14,
                          textDecoration: "none",
                          cursor: "pointer",
                          transition: "color 0.2s",
                        }}
                        onMouseEnter={(event) =>
                          (event.currentTarget.style.color = "#ffffff")
                        }
                        onMouseLeave={(event) =>
                          (event.currentTarget.style.color =
                            "rgba(255,255,255,0.75)")
                        }
                      >
                        {link}
                      </a>
                    </div>
                  ),
                )}
              </>
            )}
            {column === 2 && (
              <>
                <h4
                  style={{
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 15,
                    margin: "0 0 16px",
                  }}
                >
                  Contact
                </h4>
                <p
                  style={{
                    color: "rgba(255,255,255,0.85)",
                    fontSize: 13,
                    lineHeight: 1.8,
                    margin: "0 0 8px",
                  }}
                >
                  Village 13, House No. 40, Street 273,
                  <br />
                  Phnom Penh 12151, Cambodia
                </p>
                <p
                  style={{
                    color: "rgba(255,255,255,0.85)",
                    fontSize: 13,
                    margin: "0 0 4px",
                  }}
                >
                  info.istad@gmail.com
                </p>
                <p
                  style={{
                    color: "rgba(255,255,255,0.85)",
                    fontSize: 13,
                    margin: 0,
                  }}
                >
                  (+855) 95-990-910
                </p>
              </>
            )}
            {column === 3 && (
              <>
                <h4
                  style={{
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 15,
                    margin: "0 0 16px",
                  }}
                >
                  Address
                </h4>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    background: withThemeOpacity("text", 0.12),
                    padding: "10px 16px",
                    borderRadius: 10,
                    marginBottom: 16,
                    backdropFilter: "blur(4px)",
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      background: themeColors.text,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                    }}
                  >
                    🏛️
                  </div>
                  <span
                    style={{
                      color: "#ffffff",
                      fontWeight: 800,
                      fontSize: 16,
                    }}
                  >
                    ISTAD
                  </span>
                </div>
                <p
                  style={{
                    color: "rgba(255,255,255,0.85)",
                    fontSize: 12,
                    lineHeight: 1.75,
                    margin: 0,
                  }}
                >
                  Village 13, House No. 40, Street 273,
                  <br />
                  Phnom Penh 12151, Cambodia
                </p>
              </>
            )}
          </div>
        ))}
      </div>

      <div
        style={{
          borderTop: `1px solid ${themeColors.borderStrong}`,
          paddingTop: 24,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          position: "relative",
        }}
      >
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: 0 }}>
          © 2025 A8S. All rights reserved.
        </p>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: 0 }}>
          Built by student · Sponsored by ISTAD Cambodia
        </p>
      </div>
    </footer>
  );
}
