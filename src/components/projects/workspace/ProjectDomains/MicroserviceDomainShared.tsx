"use client";

import type { CSSProperties, ReactNode } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { actionButtonStyle } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function normalizeDomainHost(value: string) {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .replace(/\.+$/, "")
    .toLowerCase();
}

export function looksLikeDomainHost(value: string) {
  return /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(
    value,
  );
}

export function normalizePlatformSubdomainLabel(value: string) {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .replace(/\.+$/, "")
    .toLowerCase();
}

export function looksLikePlatformSubdomainLabel(value: string) {
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(value);
}

export function extractPlatformDomainFromUrl(url: string | null) {
  if (!url) {
    return null;
  }

  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const labels = hostname.split(".").filter(Boolean);
    if (labels.length < 3) {
      return null;
    }
    return labels.slice(1).join(".");
  } catch {
    return null;
  }
}

export function extractHostnameFromUrl(url: string | null) {
  if (!url) {
    return null;
  }

  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function Pill({
  children,
  accent = false,
}: {
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <span
      className="inline-flex items-center"
      style={{
        minHeight: 24,
        padding: "0 10px",
        borderRadius: 9999,
        border: accent
          ? "1px solid color-mix(in srgb, var(--dashboard-accent) 32%, var(--dashboard-border) 68%)"
          : "1px solid var(--dashboard-border)",
        background: accent
          ? "color-mix(in srgb, var(--dashboard-accent) 10%, var(--dashboard-panel) 90%)"
          : "var(--dashboard-panel-soft)",
        color: accent
          ? "var(--dashboard-accent)"
          : "var(--dashboard-muted-strong)",
        ...typography.caption,
      }}
    >
      {children}
    </span>
  );
}

export function primaryActionButtonStyle() {
  return {
    ...actionButtonStyle("accent" as const),
  };
}

function brandIconButtonStyle(copied = false): CSSProperties {
  return {
    ...actionButtonStyle(),
    width: 30,
    height: 30,
    minHeight: 30,
    padding: 0,
    borderRadius: 9999,
    transition:
      "transform 180ms ease-out, border-color 180ms ease-out, background-color 180ms ease-out, color 180ms ease-out",
    transform: copied
      ? "translateY(0) scale(1.05)"
      : "translateY(0) scale(1)",
    border: copied
      ? "1px solid color-mix(in srgb, var(--primary) 38%, var(--dashboard-border) 62%)"
      : "1px solid var(--dashboard-border)",
    background: copied
      ? "color-mix(in srgb, var(--primary) 10%, var(--dashboard-panel) 90%)"
      : "var(--dashboard-panel)",
    color: copied ? "var(--primary)" : "var(--dashboard-text)",
  };
}

export function InlineCopyIconButton({
  copied,
  label,
  onClick,
}: {
  copied: boolean;
  label: string;
  onClick: () => void;
}) {
  const { t } = useDashboardI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={copied ? t("Copied") : t(label)}
      title={copied ? t("Copied") : t(label)}
      style={brandIconButtonStyle(copied)}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

export function InlineLinkIconButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={t(label)}
      title={t(label)}
      className="no-underline"
      style={brandIconButtonStyle()}
    >
      <ExternalLink size={14} />
    </a>
  );
}

export function DomainUrlSurface({
  href,
  label,
  copyKey,
  copiedField,
  onCopy,
}: {
  href: string;
  label: string;
  copyKey: string;
  copiedField: string | null;
  onCopy: (value: string, key: string) => void;
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className="flex items-center justify-between gap-3 flex-wrap"
      style={{
        width: "100%",
      }}
    >
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 no-underline min-w-0 flex-1"
        style={{
          color: "var(--dashboard-muted-strong)",
          ...typography.caption,
          overflowWrap: "anywhere",
          wordBreak: "break-word",
          minWidth: 0,
        }}
      >
        <span
          style={{
            display: "inline-block",
            maxWidth: "100%",
            overflowWrap: "anywhere",
            wordBreak: "break-word",
          }}
        >
          {t(label)}
        </span>
      </a>
      <div className="flex items-center gap-2 flex-shrink-0">
        <InlineCopyIconButton
          copied={copiedField === copyKey}
          label={t("Copy {0}", [label])}
          onClick={() => onCopy(href, copyKey)}
        />
        <InlineLinkIconButton href={href} label={t("Open {0}", [label])} />
      </div>
    </div>
  );
}
