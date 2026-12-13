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

const BRAND_LOGO_SRC = "/logo/a8s-cloud-logo.png";
const BRAND_LOGO_FALLBACK = "/logo/a8s-cloud-logo.png";
const SCHOOL_LOGO_SRC = "/logo/Istad-Logo.svg";
const BRAND_LOGO_RATIO = 1;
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
  const brandLogoWidth = isMobile ? 70 : 82;
  const brandLogoHeight = Math.round(brandLogoWidth / BRAND_LOGO_RATIO);
  const schoolLogoWidth = isMobile ? 136 : isTablet ? 156 : 176;
  const schoolLogoHeight = Math.round(schoolLogoWidth / SCHOOL_LOGO_RATIO);
  const brandBlockGap = isMobile ? 18 : 22;
  const brandColumnWidth = isMobile ? "100%" : isTablet ? "280px" : "240px";
  const exploreColumnWidth = isMobile ? "100%" : isTablet ? "280px" : "180px";
  const contactColumnWidth = isMobile ? "100%" : isTablet ? "280px" : "320px";
  const addressColumnWidth = isMobile ? "100%" : isTablet ? "280px" : "240px";
  const footerGridColumns = isMobile
    ? "minmax(0, 1fr)"
    : isTablet
      ? `${brandColumnWidth} ${exploreColumnWidth}`
      : `${brandColumnWidth} ${exploreColumnWidth} ${contactColumnWidth} ${addressColumnWidth}`;
  const footerContentWidth = "80%";
  const footerGridWidth = "100%";

  const columnTransition = (index: number) => ({
    opacity: inView ? 1 : 0,
    transform: inView ? "translateY(0)" : "translateY(28px)",
    transition: `opacity 0.65s ease ${index * 0.1}s, transform 0.65s ease ${index * 0.1}s`,
  });

  return (
    <footer className="relative overflow-hidden"
      id="contact"
      ref={footerRef}
      style={{
        padding: footerPadding,
        color: "#eff1f2",
        background: "linear-gradient(135deg, #1b3751 0%, #203d57 52%, #294964 100%)",
        borderTop: "1px solid rgb(169 189 201 / 0.18)",
      }}
    >
      <div className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 16% 18%, rgba(255,255,255,0.08) 0%, transparent 30%), radial-gradient(circle at 82% 76%, rgba(255,255,255,0.08) 0%, transparent 34%)",
        }}
      />

      <div className="relative flex w-full justify-center"
        style={{
          maxWidth: "100%",
        }}
      >
        <div
          style={{
            width: footerContentWidth,
            maxWidth: "100%",
            display: "flex",
            flexDirection: "column",
          }}
        >
        <div className="grid items-start"
          style={{
            gridTemplateColumns: footerGridColumns,
            width: footerGridWidth,
            maxWidth: "100%",
            gap: isMobile ? 28 : 36,
            justifyItems: "stretch",
            justifyContent: "center",
          }}
        >
          <div className="max-w-70" style={{
            ...columnTransition(0),
            width: brandColumnWidth,
            textAlign: "left",
          }}>
            <div
              style={{
                marginBottom: brandBlockGap,
              }}
            >
              <Image className="object-contain"
                src={getPublicAssetUrl(brandLogoSrc)}
                alt="A8S logo"
                width={brandLogoWidth}
                height={brandLogoHeight}
                sizes={`${brandLogoWidth}px`}
                loading="eager"
                unoptimized
                style={{
                  objectPosition: "left center",
                }}
                onError={() => {
                  if (brandLogoSrc !== BRAND_LOGO_FALLBACK) {
                    setBrandLogoSrc(BRAND_LOGO_FALLBACK);
                  }
                }}
              />
            </div>

            <p className="m-0 max-w-62.5 type-body-strong weight-bold"
              style={{
                color: "#ffffff",
                fontSize: isMobile ? 16 : 18,
                lineHeight: 1.45,
              }}
            >
              <LocalizedText text={messages.footer.tagline} />
            </p>
          </div>

          <div style={{
            ...columnTransition(1),
            width: exploreColumnWidth,
            textAlign: "left",
          }}>
            <h4 className="type-body-strong weight-bold"
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                fontSize: 16,
              }}
            >
              <LocalizedText text={messages.footer.explore} />
            </h4>

            <ul className="list-none m-0 p-0 grid gap-4">
              {navigation.footer.map((item) => (
                <li key={item.label}>
                  <Link className="inline-flex items-center no-underline type-body weight-medium"
                    href={item.href}
                    {...('external' in item && item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    style={{
                      color: "rgba(255,255,255,0.94)",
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

          <div className="max-w-97.5" style={{
            ...columnTransition(2),
            width: contactColumnWidth,
            textAlign: "left",
          }}>
            <h4 className="type-body-strong weight-bold"
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                fontSize: 16,
              }}
            >
              <LocalizedText text={messages.footer.contact} />
            </h4>

            <p className="type-body weight-medium"
              style={{
                margin: "0 0 18px",
                color: "rgba(255,255,255,0.96)",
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

            <a className="inline-block no-underline type-body weight-medium"
              href={`mailto:${CONTACT_EMAIL}`}
              style={{
                margin: "0 0 18px",
                color: "rgba(255,255,255,0.96)",
                fontSize: isMobile ? 14 : undefined,
              }}
            >
              <LocalizedText text={CONTACT_EMAIL} />
            </a>

            <a className="inline-block m-0 no-underline type-body weight-medium"
              href={`tel:${CONTACT_PHONE_HREF}`}
              style={{
                color: "rgba(255,255,255,0.96)",
                fontSize: isMobile ? 14 : undefined,
              }}
            >
              <LocalizedText text={CONTACT_PHONE_DISPLAY} />
            </a>
          </div>

          <div className="max-w-90" style={{
            ...columnTransition(3),
            width: addressColumnWidth,
            textAlign: "left",
          }}>
            <h4 className="type-body-strong weight-bold"
              style={{
                margin: "0 0 18px",
                color: "#ffffff",
                fontSize: 16,
              }}
            >
              <LocalizedText text={messages.footer.address} />
            </h4>

            {showSchoolLogo ? (
              <div className="mb-4">
                <Image className="object-contain"
                  src={getPublicAssetUrl(SCHOOL_LOGO_SRC)}
                  alt="ISTAD logo"
                  width={schoolLogoWidth}
                  height={schoolLogoHeight}
                  sizes={`${schoolLogoWidth}px`}
                  style={{
                    objectPosition: "left center",
                  }}
                  onError={() => setShowSchoolLogo(false)}
                />
              </div>
            ) : null}

            <p className="m-0 type-body weight-medium"
              style={{
                color: "rgba(255,255,255,0.96)",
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

        <div className="h-px"
          style={{
            width: "100%",
            maxWidth: "100%",
            margin: isMobile ? "34px auto 18px" : "50px auto 20px",
            background: "rgba(255,255,255,0.56)",
          }}
        />

        <div className="text-center type-body weight-medium"
          style={{
            width: "100%",
            maxWidth: "100%",
            color: "rgba(255,255,255,0.96)",
            fontSize: isMobile ? 13 : undefined,
          }}
        >
          <p style={{ margin: "0 0 6px" }}>
            © {currentYear} A8S. <LocalizedText text={messages.footer.rightsReserved} />
          </p>
          <p className="m-0">
            <LocalizedText text={messages.footer.builtBy} />
          </p>
        </div>
        </div>
      </div>
    </footer>
  );
}
