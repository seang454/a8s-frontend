"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { architectureOptions, type ArchitectureId } from "@/data/projects/project-architecture";
import { fontWeights, typography } from "@/styles/typography";

export function NewProjectPageContent() {
  const [architecture, setArchitecture] = useState<ArchitectureId>("microservice");
  const router = useRouter();

  const selectedArchitecture = useMemo(
    () => architectureOptions.find((option) => option.id === architecture) ?? architectureOptions[1],
    [architecture],
  );

  useEffect(() => {
    router.prefetch(`/project/new/setup?architecture=${architecture}`);
  }, [architecture, router]);

  return (
    <section
      style={{
        display: "grid",
        gap: 28,
        width: "100%",
      }}
    >
      <div
        style={{
          display: "grid",
          gap: 16,
          paddingBottom: 18,
          borderBottom: "1px solid var(--dashboard-border-soft)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <Link
              href="/dashboard"
              aria-label="Back to projects"
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                color: "var(--dashboard-muted-strong)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                textDecoration: "none",
                flexShrink: 0,
              }}
            >
              <ArrowLeft size={16} />
            </Link>
            <h1
              style={{
                ...typography.title,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: "clamp(28px, 4vw, 40px)",
                lineHeight: 1.05,
              }}
            >
              New Project
            </h1>
          </div>

          <span
            style={{
              minHeight: 34,
              padding: "0 12px",
              borderRadius: 999,
              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              width: "fit-content",
              ...typography.caption,
              fontWeight: fontWeights.bold,
              lineHeight: 1,
            }}
          >
            <Sparkles size={14} />
            Step 1 of 2
          </span>
        </div>

        <p
          style={{
            ...typography.body,
            margin: 0,
            color: "var(--dashboard-muted)",
            maxWidth: 760,
          }}
        >
          Choose the architecture style you want to start with, then continue to the next setup screen.
        </p>
      </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
            gap: 16,
          }}
        >
          {architectureOptions.map((option) => {
            const active = option.id === architecture;
            const Icon = option.icon;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setArchitecture(option.id);
                }}
                style={{
                  display: "grid",
                  gap: 16,
                  padding: "22px 20px",
                  borderRadius: 26,
                  border: `1px solid ${
                    active
                      ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                      : "var(--dashboard-border)"
                  }`,
                  background: active
                    ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 78%, var(--dashboard-panel) 22%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
                    : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
                  boxShadow: active ? "0 18px 30px var(--dashboard-shadow)" : "none",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <span
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 18,
                      display: "grid",
                      placeItems: "center",
                      background: active
                        ? `linear-gradient(135deg, ${option.tone}, var(--secondary))`
                        : "var(--dashboard-panel)",
                      color: active ? "#fff7ed" : option.tone,
                      border: `1px solid ${
                        active
                          ? "color-mix(in srgb, #ffffff 26%, transparent)"
                          : "color-mix(in srgb, var(--dashboard-border) 76%, transparent)"
                      }`,
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={24} />
                  </span>

                  {active ? (
                    <span
                      style={{
                        minHeight: 28,
                        padding: "0 10px",
                        borderRadius: 999,
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-accent)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        ...typography.caption,
                        fontWeight: fontWeights.bold,
                        lineHeight: 1,
                      }}
                    >
                      <Check size={12} />
                      Selected
                    </span>
                  ) : null}
                </div>

                <div style={{ display: "grid", gap: 8 }}>
                  <div style={{ display: "grid", gap: 5 }}>
                    <span
                      style={{
                        ...typography.bodyStrong,
                        color: "var(--dashboard-text)",
                        fontSize: 20,
                      }}
                    >
                      {option.label}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: active ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                      }}
                    >
                      {option.kicker}
                    </span>
                  </div>
                  <p
                    style={{
                      ...typography.bodySm,
                      margin: 0,
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 18,
            flexWrap: "wrap",
            padding: "18px 20px",
            borderRadius: 24,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
          }}
        >
          <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
            <span
              style={{
                ...typography.caption,
                color: "var(--dashboard-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Selected option
            </span>
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 22,
              }}
            >
              {selectedArchitecture.label}
            </span>
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted-strong)",
                maxWidth: 640,
              }}
            >
              {selectedArchitecture.highlights.join(" · ")}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              router.push(`/project/new/setup?architecture=${architecture}`);
            }}
            style={{
              minHeight: 46,
              padding: "0 18px",
              border: "none",
              borderRadius: 16,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              color: "#fff7ed",
              backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
              boxShadow: "0 12px 24px rgb(255 106 24 / 0.18)",
              textDecoration: "none",
              cursor: "pointer",
              ...typography.button,
            }}
          >
            Next
            <ArrowRight size={16} />
          </button>
        </div>
    </section>
  );
}
