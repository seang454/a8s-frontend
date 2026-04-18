import { withBrandOpacity } from "@/styles/colors";

export function ContactPageBackground({
  isPhone,
  isMobile,
  isTablet,
}: {
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
}) {
  return (
    <>
      <div
        className="contact-page-grid pointer-events-none absolute inset-0 opacity-7"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "28px 28px"
            : isMobile
              ? "38px 38px"
              : isTablet
                ? "48px 48px"
                : "60px 60px",
        }}
      />
      <div
        className="contact-page-orb contact-page-orb-primary pointer-events-none absolute rounded-full blur-[18px]"
        aria-hidden="true"
        style={{
          top: -160,
          left: isMobile ? -80 : -40,
          width: isPhone ? 220 : isMobile ? 280 : isTablet ? 420 : 540,
          height: isPhone ? 220 : isMobile ? 280 : isTablet ? 420 : 540,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.24)} 0%, transparent 66%)`,
        }}
      />
      <div
        className="contact-page-orb contact-page-orb-secondary pointer-events-none absolute rounded-full blur-[16px] bottom-45"
        aria-hidden="true"
        style={{
          right: isPhone ? -80 : isMobile ? -60 : -20,
          width: isPhone ? 180 : isMobile ? 220 : isTablet ? 300 : 380,
          height: isPhone ? 180 : isMobile ? 220 : isTablet ? 300 : 380,
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.2)} 0%, transparent 70%)`,
        }}
      />
    </>
  );
}
