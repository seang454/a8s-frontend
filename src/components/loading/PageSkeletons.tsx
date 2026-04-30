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

export function DashboardPageSkeleton() {
  return (
    <section style={{ display: "grid", gap: 20, width: "100%" }}>
      <div style={{ display: "grid", gap: 12 }}>
        <SkeletonBlock height={38} width="min(440px, 68%)" radius={22} />
        <SkeletonBlock height={18} width="min(680px, 88%)" />
      </div>

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
        }}
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <SkeletonCard key={index} minHeight={128}>
            <SkeletonBlock height={14} width="42%" />
            <SkeletonBlock height={30} width="56%" radius={18} />
            <SkeletonBlock height={12} width="68%" />
          </SkeletonCard>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gap: 18,
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
        }}
      >
        <SkeletonCard minHeight={360}>
          <SkeletonBlock height={18} width="26%" />
          <SkeletonBlock height={16} width="58%" />
          <SkeletonBlock height={220} width="100%" radius={24} />
        </SkeletonCard>
        <SkeletonCard minHeight={360}>
          <SkeletonBlock height={18} width="40%" />
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              style={{
                display: "grid",
                gap: 10,
                paddingBottom: 14,
                borderBottom:
                  index < 4 ? "1px solid var(--dashboard-border-soft)" : "none",
              }}
            >
              <SkeletonBlock height={14} width={`${70 - index * 6}%`} />
              <SkeletonBlock height={12} width={`${48 + index * 6}%`} />
            </div>
          ))}
        </SkeletonCard>
      </div>
    </section>
  );
}

export function WorkspaceCollectionSkeleton({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section
      aria-busy="true"
      aria-label={`Loading ${title}. ${description}`}
      style={{ display: "grid", gap: 20, width: "100%" }}
    >
      <SkeletonCard minHeight={212}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 18,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: 12, maxWidth: 760, flex: 1 }}>
            <SkeletonBlock height={12} width={138} radius={999} />
            <SkeletonBlock height={36} width="min(380px, 62%)" radius={22} />
            <SkeletonBlock height={16} width="min(680px, 92%)" />
            <SkeletonBlock height={16} width="min(560px, 76%)" />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
              justifyContent: "flex-end",
            }}
          >
            <SkeletonBlock height={34} width={118} radius={999} />
            <SkeletonBlock height={34} width={132} radius={999} />
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gap: 14,
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
          }}
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              style={{
                display: "grid",
                gap: 10,
                padding: 16,
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border-soft)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 100%)",
              }}
            >
              <SkeletonBlock height={12} width={`${32 + index * 6}%`} />
              <SkeletonBlock height={24} width={`${48 + index * 8}%`} radius={16} />
            </div>
          ))}
        </div>
      </SkeletonCard>

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
        }}
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonCard key={index} minHeight={index === 0 ? 220 : 198}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", gap: 12, minWidth: 0, flex: 1 }}>
                <SkeletonBlock height={38} width={38} radius={14} />
                <div style={{ display: "grid", gap: 10, flex: 1, minWidth: 0 }}>
                  <SkeletonBlock height={18} width={`${58 + (index % 2) * 10}%`} />
                  <SkeletonBlock height={14} width={`${68 + ((index + 1) % 2) * 14}%`} />
                </div>
              </div>
              <SkeletonBlock height={28} width={90} radius={999} />
            </div>

            <div
              style={{
                display: "grid",
                gap: 12,
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 120px), 1fr))",
              }}
            >
              <SkeletonBlock height={56} width="100%" radius={16} />
              <SkeletonBlock height={56} width="100%" radius={16} />
              <SkeletonBlock height={56} width="100%" radius={16} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <SkeletonBlock height={38} width={118} radius={16} />
              <SkeletonBlock height={38} width={92} radius={16} />
            </div>
          </SkeletonCard>
        ))}
      </div>
    </section>
  );
}

export function ProfilePageSkeleton() {
  return (
    <section
      style={{
        display: "grid",
        gap: 20,
        width: "100%",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
      }}
    >
      <SkeletonCard minHeight={520}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <SkeletonBlock height={104} width={104} radius={999} />
          <div style={{ display: "grid", gap: 10, flex: 1 }}>
            <SkeletonBlock height={28} width="42%" radius={18} />
            <SkeletonBlock height={15} width="58%" />
            <SkeletonBlock height={14} width="34%" />
          </div>
        </div>

        <div style={{ display: "grid", gap: 16 }}>
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} style={{ display: "grid", gap: 10 }}>
              <SkeletonBlock height={12} width={`${20 + index * 4}%`} />
              <SkeletonBlock height={52} width="100%" radius={18} />
            </div>
          ))}
        </div>
      </SkeletonCard>

      <SkeletonCard minHeight={520}>
        <SkeletonBlock height={22} width="52%" />
        <SkeletonBlock height={14} width="88%" />
        <SkeletonBlock height={14} width="72%" />
        <SkeletonBlock height={180} width="100%" radius={24} />
        <SkeletonBlock height={48} width="100%" radius={16} />
      </SkeletonCard>
    </section>
  );
}

export function ProjectSetupPageSkeleton() {
  return (
    <section style={{ display: "grid", gap: 20, width: "100%" }}>
      <SkeletonCard minHeight={180}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <SkeletonBlock height={38} width={38} radius={14} />
          <SkeletonBlock height={34} width="min(320px, 46%)" radius={20} />
        </div>
        <SkeletonBlock height={16} width="min(620px, 82%)" />
        <SkeletonBlock height={16} width="min(520px, 68%)" />
      </SkeletonCard>

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
        }}
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <SkeletonCard key={index} minHeight={240}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <SkeletonBlock height={56} width={56} radius={18} />
              <SkeletonBlock height={28} width={92} radius={999} />
            </div>
            <SkeletonBlock height={20} width="56%" />
            <SkeletonBlock height={14} width="32%" />
            <SkeletonBlock height={14} width="92%" />
            <SkeletonBlock height={14} width="76%" />
          </SkeletonCard>
        ))}
      </div>
    </section>
  );
}

export function ProjectWorkspaceSkeleton() {
  return (
    <section style={{ display: "grid", gap: 20, width: "100%" }}>
      <SkeletonCard minHeight={180}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "grid", gap: 12, flex: 1, minWidth: 260 }}>
            <SkeletonBlock height={38} width="min(380px, 54%)" radius={20} />
            <SkeletonBlock height={16} width="min(640px, 86%)" />
            <SkeletonBlock height={16} width="min(520px, 70%)" />
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <SkeletonBlock height={42} width={128} radius={16} />
            <SkeletonBlock height={42} width={42} radius={16} />
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gap: 14,
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
          }}
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              style={{
                display: "grid",
                gap: 10,
                padding: 16,
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border-soft)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 100%)",
              }}
            >
              <SkeletonBlock height={12} width="36%" />
              <SkeletonBlock height={24} width="48%" radius={14} />
            </div>
          ))}
        </div>
      </SkeletonCard>

      <div
        style={{
          display: "grid",
          gap: 18,
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
        }}
      >
        <SkeletonCard minHeight={420}>
          <SkeletonBlock height={18} width="22%" />
          <SkeletonBlock height={16} width="50%" />
          <SkeletonBlock height={280} width="100%" radius={24} />
        </SkeletonCard>
        <SkeletonCard minHeight={420}>
          <SkeletonBlock height={18} width="46%" />
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} style={{ display: "grid", gap: 10 }}>
              <SkeletonBlock height={14} width={`${44 + index * 8}%`} />
              <SkeletonBlock height={48} width="100%" radius={16} />
            </div>
          ))}
        </SkeletonCard>
      </div>
    </section>
  );
}

export function DatabaseConsoleSkeleton() {
  return (
    <section style={{ display: "grid", gap: 20, width: "100%" }}>
      <SkeletonCard minHeight={150}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <SkeletonBlock height={40} width={40} radius={14} />
          <div style={{ display: "grid", gap: 10, flex: 1 }}>
            <SkeletonBlock height={32} width="min(340px, 52%)" radius={18} />
            <SkeletonBlock height={14} width="min(540px, 78%)" />
          </div>
        </div>
      </SkeletonCard>

      <div
        style={{
          display: "grid",
          gap: 18,
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
        }}
      >
        <SkeletonCard minHeight={460}>
          <SkeletonBlock height={16} width="26%" />
          <SkeletonBlock height={320} width="100%" radius={24} />
          <div style={{ display: "flex", gap: 10 }}>
            <SkeletonBlock height={42} width={132} radius={16} />
            <SkeletonBlock height={42} width={112} radius={16} />
          </div>
        </SkeletonCard>
        <SkeletonCard minHeight={460}>
          <SkeletonBlock height={16} width="42%" />
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              style={{
                display: "grid",
                gap: 10,
                paddingBottom: 14,
                borderBottom:
                  index < 5 ? "1px solid var(--dashboard-border-soft)" : "none",
              }}
            >
              <SkeletonBlock height={14} width={`${58 + (index % 2) * 12}%`} />
              <SkeletonBlock height={12} width={`${46 + index * 5}%`} />
            </div>
          ))}
        </SkeletonCard>
      </div>
    </section>
  );
}
