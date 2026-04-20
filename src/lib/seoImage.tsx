import { ImageResponse } from "next/og";
import { SITE_URL } from "@/lib/seo";

const SEO_IMAGE_SIZE = {
  width: 1200,
  height: 630,
} as const;

function createSeoImage({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string,
  title: string,
  description: string,
}) {
  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          display: "flex",
          width: "100%",
          height: "100%",
          overflow: "hidden",
          background: "#110c0b",
          color: "#fff7f0",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(rgba(255,110,37,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(255,110,37,0.09) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            opacity: 0.32,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -120,
            right: -80,
            width: 440,
            height: 440,
            borderRadius: "9999px",
            background:
              "radial-gradient(circle, rgba(255,110,37,0.42) 0%, rgba(255,110,37,0.14) 36%, transparent 72%)",
            filter: "blur(12px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 60,
            bottom: -180,
            width: 380,
            height: 380,
            borderRadius: "9999px",
            background:
              "radial-gradient(circle, rgba(255,94,31,0.34) 0%, rgba(255,94,31,0.12) 38%, transparent 74%)",
            filter: "blur(14px)",
          }}
        />

        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            padding: "64px 72px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 26,
                height: 26,
                borderRadius: "9999px",
                background: "linear-gradient(135deg, #ff8a3d 0%, #ff5d1f 100%)",
                boxShadow: "0 0 0 10px rgba(255,110,37,0.14)",
              }}
            />
            <div
              style={{
                display: "flex",
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "rgba(255,247,240,0.84)",
              }}
            >
              {eyebrow}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 860,
              gap: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: 86,
                fontWeight: 800,
                lineHeight: 0.98,
                letterSpacing: "-0.06em",
              }}
            >
              {title}
            </div>
            <div
              style={{
                display: "flex",
                maxWidth: 760,
                fontSize: 32,
                lineHeight: 1.35,
                color: "rgba(255,247,240,0.78)",
              }}
            >
              {description}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "18px 24px",
                borderRadius: 9999,
                background:
                  "linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: 28,
                  fontWeight: 700,
                  color: "#ffffff",
                }}
              >
                A8S
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 26,
                  color: "rgba(255,247,240,0.72)",
                }}
              >
                Push. Deploy. Done.
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 26,
                color: "#ff7e33",
                fontWeight: 700,
                letterSpacing: "-0.03em",
              }}
            >
              {SITE_URL.host}
            </div>
          </div>
        </div>
      </div>
    ),
    SEO_IMAGE_SIZE,
  );
}

export { createSeoImage, SEO_IMAGE_SIZE };
