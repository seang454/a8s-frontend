"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ProjectToolbarButton({
  icon: Icon,
  label,
  href,
  tone = "secondary",
  external = false,
}: {
  icon: LucideIcon;
  label: string;
  href?: string;
  tone?: "secondary" | "ghost";
  external?: boolean;
}) {
  const { t } = useDashboardI18n();
  const palette =
    tone === "ghost"
      ? {
          border: "1px solid var(--dashboard-border)",
          background: "var(--dashboard-panel)",
        }
      : {
          border:
            "1px solid color-mix(in srgb, var(--dashboard-border) 82%, white 18%)",
          background:
            "color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent)",
        };

  const content = (
    <>
      <Icon size={16} />
      {t(label)}
    </>
  );

  const style = {
    minHeight: 40,
    padding: "0 15px",
    borderRadius: 9999,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    textDecoration: "none",
    color: "var(--dashboard-text)",
    ...palette,
    ...typography.button,
  } as const;

  if (!href) {
    return (
      <button
        className="cursor-pointer"
        type="button"
        style={{
          ...style,
        }}
      >
        {content}
      </button>
    );
  }

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" style={style}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} style={style}>
      {content}
    </Link>
  );
}
