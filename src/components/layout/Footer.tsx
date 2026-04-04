"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
} from "@/data/contactDetails";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { useInView } from "@/hooks/useInView";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { getPublicAssetUrl } from "@/lib/assets";
import { fontWeights, typography } from "@/styles/typography";

const BRAND_LOGO_SRC = "/logo/Logo.svg";
const BRAND_LOGO_FALLBACK = "/logo/Logo.svg";
const SCHOOL_LOGO_SRC = "/logo/Istad-Logo.svg";
const BRAND_LOGO_RATIO = 1375 / 654;
const SCHOOL_LOGO_RATIO = 191 / 66;

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const inView = useInView(footerRef, 0.1);
  const viewportWidth = useViewportWidth();
  const { messages, navigation } = useSiteI18n();
  const [brandLogoSrc, setBrandLogoSrc] = useState(BRAND_LOGO_SRC);
  const [showSchoolLogo, setShowSchoolLogo] = useState(true);
  const currentYear = new Date().getFullYear();
  const isTablet = viewportWidth < 960;
  const isMobile = viewportWidth < 640;
  const footerPadding = isMobile
    ? "44px 20px 22px"
    : isTablet
      ? "52px 28px 26px"
      : "56px 36px 28px";
  const footerGridColumns = isMobile
    ? "1fr"
    : isTablet
      ? "repeat(2, minmax(0, 1fr))"
      : "repeat(4, minmax(0, 1fr))";
  const brandLogoWidth = isMobile ? 92 : 112;
  const brandLogoHeight = Math.round(brandLogoWidth / BRAND_LOGO_RATIO);
  const schoolLogoWidth = isMobile ? 136 : isTablet ? 156 : 176;
  const schoolLogoHeight = Math.round(schoolLogoWidth / SCHOOL_LOGO_RATIO);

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
        padding: footerPadding,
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
            gridTemplateColumns: footerGridColumns,
            gap: isMobile ? 28 : 36,
            alignItems: "start",
            justifyItems: isMobile ? "center" : "stretch",
          }}
        >
          <div style={{ ...columnTransition(0), maxWidth: 280, textAlign: isMobile ? "center" : "left" }}>
            <div style={{ marginBottom: 18 }}>
              <Image
                src={getPublicAssetUrl(brandLogoSrc)}
                alt="A8S logo"
                width={brandLogoWidth}
                height={brandLogoHeight}
                sizes={`${brandLogoWidth}px`}
                loading="eager"
                style={{
                  objectFit: "contain",
                  objectPosition: isMobile ? "center center" : "left center",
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
                fontSize: isMobile ? 16 : 18,
                lineHeight: 1.45,
                fontWeight: fontWeights.bold,
              }}
            >
              <LocalizedText text={messages.footer.tagline} />
            </p>
          </div>

          <div style={{ ...columnTransition(1), textAlign: isMobile ? "center" : "left" }}>
            <h4
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontSize: 16,
                fontWeight: fontWeights.bold,
              }}
            >
              <LocalizedText text={messages.footer.explore} />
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
              {navigation.footer.map((item) => (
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
                    <LocalizedText text={item.label} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ ...columnTransition(2), maxWidth: 390, textAlign: isMobile ? "center" : "left" }}>
            <h4
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontSize: 16,
                fontWeight: fontWeights.bold,
              }}
            >
              <LocalizedText text={messages.footer.contact} />
            </h4>

            <p
              style={{
                margin: "0 0 18px",
                color: "rgba(255,255,255,0.96)",
                ...typography.body,
                fontWeight: fontWeights.medium,
                fontSize: isMobile ? 14 : undefined,
              }}
            >
              {messages.footer.contactAddressLines
                .filter(Boolean)
                .map((line, index) => (
                  <span key={`${line}-${index}`}>
                    {index > 0 ? <br /> : null}
                    <LocalizedText text={line} />
                  </span>
                ))}
            </p>

            <a
              href={`mailto:${CONTACT_EMAIL}`}
              style={{
                display: "inline-block",
                margin: "0 0 18px",
                color: "rgba(255,255,255,0.96)",
                textDecoration: "none",
                ...typography.body,
                fontWeight: fontWeights.medium,
                fontSize: isMobile ? 14 : undefined,
              }}
            >
              {CONTACT_EMAIL}
            </a>

            <a
              href={`tel:${CONTACT_PHONE_HREF}`}
              style={{
                display: "inline-block",
                margin: 0,
                color: "rgba(255,255,255,0.96)",
                textDecoration: "none",
                ...typography.body,
                fontWeight: fontWeights.medium,
                fontSize: isMobile ? 14 : undefined,
              }}
            >
              {CONTACT_PHONE_DISPLAY}
            </a>
          </div>

          <div style={{ ...columnTransition(3), maxWidth: 360, textAlign: isMobile ? "center" : "left" }}>
            <h4
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontSize: 16,
                fontWeight: fontWeights.bold,
              }}
            >
              <LocalizedText text={messages.footer.address} />
            </h4>

            {showSchoolLogo ? (
              <div style={{ marginBottom: 16 }}>
                <Image
                  src={getPublicAssetUrl(SCHOOL_LOGO_SRC)}
                  alt="ISTAD logo"
                  width={schoolLogoWidth}
                  height={schoolLogoHeight}
                  sizes={`${schoolLogoWidth}px`}
                  style={{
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
                fontSize: isMobile ? 14 : undefined,
              }}
            >
              {messages.footer.schoolAddressLines
                .filter(Boolean)
                .map((line, index) => (
                  <span key={`${line}-${index}`}>
                    {index > 0 ? <br /> : null}
                    <LocalizedText text={line} />
                  </span>
                ))}
            </p>
          </div>
        </div>

        <div
          style={{
            width: "min(100%, 1068px)",
            height: 1,
            margin: isMobile ? "34px auto 18px" : "50px auto 20px",
            background: "rgba(255,255,255,0.56)",
          }}
        />

        <div
          style={{
            textAlign: "center",
            color: "rgba(255,255,255,0.96)",
            ...typography.body,
            fontWeight: fontWeights.medium,
            fontSize: isMobile ? 13 : undefined,
          }}
        >
          <p style={{ margin: "0 0 6px" }}>
            © {currentYear} A8S. <LocalizedText text={messages.footer.rightsReserved} />
          </p>
          <p style={{ margin: 0 }}>
            <LocalizedText text={messages.footer.builtBy} />
          </p>
        </div>
      </div>
    </footer>
  );
}
