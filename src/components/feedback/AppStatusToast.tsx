"use client";

import { X, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { borderRadius } from "@/styles/border";
import { fontWeights, typography } from "@/styles/typography";

function renderToastNode(value: ReactNode) {
  return typeof value === "string" ? <LocalizedText text={value} /> : value;
}

export function AppStatusToast({
  tone,
  title,
  message,
  actionLabel,
  actionIcon: ActionIcon,
  onAction,
  onDismiss,
}: {
  tone: "success" | "error";
  title: ReactNode;
  message?: ReactNode;
  actionLabel?: ReactNode;
  actionIcon?: LucideIcon;
  onAction?: () => void;
  onDismiss: () => void;
}) {
  const palette =
    tone === "error"
      ? {
          accent: "#ff8d66",
          badgeBackground: "rgb(255 122 47 / 0.12)",
          border:
            "color-mix(in srgb, #ff7a2f 24%, var(--app-border) 76%)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--app-surface-strong) 94%, #ff7a2f 6%) 0%, color-mix(in srgb, var(--app-surface) 96%, #ff7a2f 4%) 100%)",
        }
      : {
          accent: "#6bcf8c",
          badgeBackground: "rgb(107 207 140 / 0.14)",
          border:
            "color-mix(in srgb, #6bcf8c 24%, var(--app-border) 76%)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--app-surface-strong) 94%, #6bcf8c 6%) 0%, color-mix(in srgb, var(--app-surface) 96%, #6bcf8c 4%) 100%)",
        };

  const hasAction = Boolean(actionLabel && onAction);
  const isCompact = !message && !hasAction;

  return (
    <div
      className="grid gap-2"
      style={{
        width: "min(332px, calc(100vw - 28px))",
        borderRadius: borderRadius.lg,
        padding: "12px 12px 12px 14px",
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: "var(--app-text)",
        boxShadow: "0 14px 32px rgb(var(--app-shadow-rgb) / 0.16)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div
        className="flex items-start gap-3"
        style={{
          minWidth: 0,
          alignItems: isCompact ? "center" : "flex-start",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 10,
            height: 10,
            minWidth: 10,
            marginTop: isCompact ? 0 : 6,
            borderRadius: borderRadius.pill,
            background: palette.accent,
            boxShadow: `0 0 0 6px ${palette.badgeBackground}`,
          }}
        />

        <div
          className="grid gap-1.5"
          style={{
            flex: "1 1 auto",
            minWidth: 0,
            gap: isCompact ? 0 : 6,
            alignSelf: "center",
          }}
        >
          <span
            className="type-caption uppercase"
            style={{
              color: palette.accent,
              letterSpacing: "0.08em",
              fontWeight: fontWeights.bold,
              lineHeight: isCompact ? 1 : 1.1,
            }}
          >
            {renderToastNode(title)}
          </span>

          {message ? (
            <span
              className="type-body-sm"
              style={{
                color: "var(--app-text-muted)",
                lineHeight: 1.5,
              }}
            >
              {renderToastNode(message)}
            </span>
          ) : null}

          {hasAction ? (
            <button
              type="button"
              onClick={onAction}
              style={{
                marginTop: 2,
                minHeight: 30,
                width: "fit-content",
                padding: "0 12px",
                borderRadius: borderRadius.lg,
                border: `1px solid ${palette.border}`,
                background: "rgb(var(--app-surface-rgb) / 0.76)",
                color: "var(--app-text)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                cursor: "pointer",
                ...typography.caption,
                fontWeight: fontWeights.semibold,
              }}
            >
              {ActionIcon ? <ActionIcon size={13} /> : null}
              {renderToastNode(actionLabel)}
            </button>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="Dismiss message"
          onClick={onDismiss}
          style={{
            width: 28,
            height: 28,
            minWidth: 28,
            borderRadius: borderRadius.md,
            border: `1px solid ${palette.border}`,
            background: "rgb(var(--app-surface-rgb) / 0.68)",
            color: "var(--app-text-muted)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
