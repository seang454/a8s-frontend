import type { ReactNode } from "react";
import { borderRadius } from "@/styles/border";
import { withBrandOpacity, withThemeOpacity } from "@/styles/colors";

function SkeletonBlock({
  height,
  width = "100%",
  radius = borderRadius.lg,
}: {
  height: number | string;
  width?: number | string;
  radius?: number | string;
}) {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse"
      style={{
        width,
        height,
        borderRadius: radius,
        background:
          `linear-gradient(135deg, ${withThemeOpacity("surfaceStrong", 0.92)} 0%, ${withThemeOpacity("surface", 0.74)} 56%, ${withBrandOpacity("primary", 0.12)} 100%)`,
        border: `1px solid ${withThemeOpacity("textSoft", 0.08)}`,
      }}
    />
  );
}

function SkeletonCard({
  children,
  minHeight,
}: {
  children: ReactNode;
  minHeight?: number;
}) {
  return (
    <div
      style={{
        display: "grid",
        gap: 18,
        minHeight,
        padding: "clamp(20px, 2.5vw, 28px)",
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 20px 42px var(--dashboard-shadow)",
      }}
    >
      {children}
    </div>
  );
}

export function MarketingPageSkeleton({
  variant = "default",
}: {
  variant?: "default" | "feature";
}) {
  return (
    <main
      style={{
        width: "min(1240px, calc(100% - 32px))",
        margin: "0 auto",
        padding: variant === "feature" ? "144px 0 96px" : "156px 0 96px",
        display: "grid",
        gap: 24,
      }}
    >
      <SkeletonCard minHeight={variant === "feature" ? 420 : 520}>
        <div style={{ display: "grid", gap: 12, maxWidth: 720 }}>
          <SkeletonBlock height={18} width={160} radius={999} />
          <SkeletonBlock height={48} width="78%" radius={24} />
          <SkeletonBlock height={22} width="92%" />
          <SkeletonBlock height={22} width="76%" />
        </div>

        <div
          style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns:
              variant === "feature"
                ? "repeat(auto-fit, minmax(min(100%, 240px), 1fr))"
                : "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
          }}
        >
          {Array.from({ length: variant === "feature" ? 4 : 3 }).map(
            (_, index) => (
              <div
                key={index}
                style={{
                  display: "grid",
                  gap: 14,
                  padding: 18,
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border-soft)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 100%)",
                }}
              >
                <SkeletonBlock height={44} width={44} radius={14} />
                <SkeletonBlock height={18} width="58%" />
                <SkeletonBlock height={14} width="92%" />
                <SkeletonBlock height={14} width="72%" />
              </div>
            ),
          )}
        </div>
      </SkeletonCard>
    </main>
  );
}
