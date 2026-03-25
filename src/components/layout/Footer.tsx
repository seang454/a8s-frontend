"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { siteNavigation } from "@/data/siteNavigation";
import { useInView } from "@/hooks/useInView";
import { fontWeights, typography } from "@/styles/typography";

const BRAND_LOGO_SRC = "/logo/Logo.svg";
const BRAND_LOGO_FALLBACK = "/logo/Logo.svg";
const SCHOOL_LOGO_SRC = "/logo/Istad-Logo.svg";

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const inView = useInView(footerRef, 0.1);
  const [brandLogoSrc, setBrandLogoSrc] = useState(BRAND_LOGO_SRC);
  const [showSchoolLogo, setShowSchoolLogo] = useState(true);
  const currentYear = new Date().getFullYear();

  const columnTransition = (index: number) => ({
    opacity: inView ? 1 : 0,
    transform: inView ? "translateY(0)" : "translateY(28px)",
    transition: `opacity 0.65s ease ${index * 0.1}s, transform 0.65s ease ${index * 0.1}s`,
  });

  return (
    <footer
      id="contact"
      ref={footerRef}
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "56px 36px 28px",
        color: "#ffffff",
        background:
          "linear-gradient(110deg, #b30c00 0%, #ec2007 44%, #ff6d1b 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 16% 18%, rgba(255,255,255,0.08) 0%, transparent 30%), radial-gradient(circle at 82% 76%, rgba(255,255,255,0.08) 0%, transparent 34%)",
        }}
      />

      <div
        style={{
          position: "relative",
          maxWidth: 1320,
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 36,
            alignItems: "start",
          }}
        >
          <div style={{ ...columnTransition(0), maxWidth: 280 }}>
            <div style={{ marginBottom: 18 }}>
              <Image
                src={brandLogoSrc}
                alt="A8S logo"
                width={112}
                height={48}
                sizes="112px"
                style={{
                  width: 112,
                  height: "auto",
                  objectFit: "contain",
                  objectPosition: "left center",
                }}
                onError={() => {
                  if (brandLogoSrc !== BRAND_LOGO_FALLBACK) {
                    setBrandLogoSrc(BRAND_LOGO_FALLBACK);
                  }
                }}
              />
            </div>

            <p
              style={{
                margin: 0,
                maxWidth: 250,
                color: "#ffffff",
                ...typography.bodyStrong,
                fontSize: 18,
                lineHeight: 1.45,
                fontWeight: fontWeights.bold,
              }}
            >
              From code to production in one click.
            </p>
          </div>

          <div style={columnTransition(1)}>
            <h4
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontSize: 16,
                fontWeight: fontWeights.bold,
              }}
            >
              Explore
            </h4>

            <ul
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "grid",
                gap: 16,
              }}
            >
              {siteNavigation.footer.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      color: "rgba(255,255,255,0.94)",
                      textDecoration: "none",
                      ...typography.body,
                      fontWeight: fontWeights.medium,
                      transition: "transform 0.2s ease, color 0.2s ease, opacity 0.2s ease",
                    }}
                    onMouseEnter={(event) => {
                      event.currentTarget.style.color = "#ffffff";
                      event.currentTarget.style.opacity = "1";
                      event.currentTarget.style.transform = "translateX(4px)";
                    }}
                    onMouseLeave={(event) => {
                      event.currentTarget.style.color = "rgba(255,255,255,0.94)";
                      event.currentTarget.style.opacity = "1";
                      event.currentTarget.style.transform = "translateX(0)";
                    }}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ ...columnTransition(2), maxWidth: 390 }}>
            <h4
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontSize: 16,
                fontWeight: fontWeights.bold,
              }}
            >
              Contact
            </h4>

            <p
              style={{
                margin: "0 0 18px",
                color: "rgba(255,255,255,0.96)",
                ...typography.body,
                fontWeight: fontWeights.medium,
              }}
            >
              Village 13, House No. 40, Street 273,
              <br />
              Phnom Penh 12151, Cambodia
            </p>

            <a
              href="mailto:info.istad@gmail.com"
              style={{
                display: "inline-block",
                margin: "0 0 18px",
                color: "rgba(255,255,255,0.96)",
                textDecoration: "none",
                ...typography.body,
                fontWeight: fontWeights.medium,
              }}
            >
              info.istad@gmail.com
            </a>

            <a
              href="tel:+85595990910"
              style={{
                display: "inline-block",
                margin: 0,
                color: "rgba(255,255,255,0.96)",
                textDecoration: "none",
                ...typography.body,
                fontWeight: fontWeights.medium,
              }}
            >
              (+855) 95-990-910
            </a>
          </div>

          <div style={{ ...columnTransition(3), maxWidth: 360 }}>
            <h4
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontSize: 16,
                fontWeight: fontWeights.bold,
              }}
            >
              Address
            </h4>

            {showSchoolLogo ? (
              <div style={{ marginBottom: 16 }}>
                <Image
                  src={SCHOOL_LOGO_SRC}
                  alt="ISTAD logo"
                  width={176}
                  height={68}
                  sizes="176px"
                  style={{
                    width: 176,
                    height: "auto",
                    objectFit: "contain",
                    objectPosition: "left center",
                  }}
                  onError={() => setShowSchoolLogo(false)}
                />
              </div>
            ) : null}

            <p
              style={{
                margin: 0,
                color: "rgba(255,255,255,0.96)",
                ...typography.body,
                fontWeight: fontWeights.medium,
              }}
            >
              Village 13, House No. 40, Street 273,
              <br />
              Phnom Penh 12151, Cambodia
            </p>
          </div>
        </div>

        <div
          style={{
            width: "min(100%, 1068px)",
            height: 1,
            margin: "50px auto 20px",
            background: "rgba(255,255,255,0.56)",
          }}
        />

        <div
          style={{
            textAlign: "center",
            color: "rgba(255,255,255,0.96)",
            ...typography.body,
            fontWeight: fontWeights.medium,
          }}
        >
          <p style={{ margin: "0 0 6px" }}>
            © {currentYear} A8S. All rights reserved.
          </p>
          <p style={{ margin: 0 }}>
            Built by student · Sponsored by ISTAD Cambodia
          </p>
        </div>
      </div>
    </footer>
  );
}
