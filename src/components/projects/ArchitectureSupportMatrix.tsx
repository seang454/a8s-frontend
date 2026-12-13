"use client";

import Image from "next/image";

import type { ArchitectureId } from "@/data/projects/project-architecture";
import { typography } from "@/styles/typography";
import { supportMatrix } from "@/data/supportmatrix";

export type SupportItem = {
  accent?: string;
  logoSrc?: string | null;
  name: string;
  subtitle?: string;
};

function SupportBadge({
  item,
}: {
  item: SupportItem;
}) {
  return (
    <div
      className="a8s-glass-subcard rounded-[16px] flex items-center gap-4 transition-all group hover:-translate-y-0.5"
      style={{
        padding: "16px 20px",
      }}
    >
      <div 
        className="a8s-glass-elevated rounded-[12px] flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
        style={{
          width: 44,
          height: 44,
          overflow: "hidden",
        }}
      >
        {item.logoSrc ? (
          <Image
            src={item.logoSrc}
            alt={`${item.name} logo`}
            width={24}
            height={24}
            style={{ width: 24, height: 24, objectFit: "contain" }}
          />
        ) : (
          <span
            style={{
              ...typography.bodyStrong,
              fontSize: 16,
              color: item.accent || "var(--dashboard-accent)",
            }}
          >
            {item.name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>

      <div className="grid gap-0.5 min-w-0">
        <span
          className="text-sm font-bold truncate"
          style={{
            color: "var(--dashboard-text)",
            lineHeight: 1.3,
          }}
        >
          {item.name}
        </span>
        {item.subtitle ? (
          <span
            className="text-[13px] truncate"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            {item.subtitle}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function ArchitectureSupportMatrix({
  architecture,
}: {
  architecture: ArchitectureId;
}) {
  const content = supportMatrix[architecture];
  const Icon = content.icon;

  return (
    <section
      className="a8s-glass-card rounded-[24px] grid gap-5 p-6"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <div 
            className="a8s-glass-elevated rounded-[10px] flex items-center justify-center"
            style={{
              width: 30,
              height: 30,
              color: "var(--primary)",
            }}
          >
            <Icon size={15} />
          </div>
          <span
            className="text-[11px] uppercase tracking-[0.1em] font-bold"
            style={{ color: "var(--dashboard-muted)" }}
          >
            {content.kicker}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <h2
            className="text-[18px] font-bold m-0"
            style={{
              color: "var(--dashboard-text)",
              letterSpacing: "-0.015em",
            }}
          >
            {content.title}
          </h2>
          
          <p
            className="text-[13px] m-0 max-w-140"
            style={{
              color: "var(--dashboard-muted)",
              lineHeight: 1.5,
            }}
          >
            {content.description}
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        {content.groups.map((group) => (
          <div className="grid gap-3.5" key={group.title}>
            <div className="flex items-center gap-3">
              <h3
                className="text-[11px] uppercase tracking-[0.12em] font-bold m-0"
                style={{
                  color: "var(--dashboard-muted)",
                  whiteSpace: "nowrap",
                }}
              >
                {group.title}
              </h3>
              <div className="h-px flex-1" style={{ background: "var(--app-border)" }} />
            </div>

            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              }}
            >
              {group.items.map((item) => (
                <SupportBadge key={`${group.title}-${item.name}-${item.subtitle || ""}`} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
