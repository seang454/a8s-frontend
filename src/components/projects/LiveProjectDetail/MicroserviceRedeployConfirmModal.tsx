"use client";

import { useEffect } from "react";
import { LoaderCircle, Rocket, X } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type MicroserviceRedeployConfirmModalProps = {
  open: boolean;
  projectName: string;
  namespace: string | null;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function MicroserviceRedeployConfirmModal({
  open,
  projectName,
  namespace,
  loading = false,
  onCancel,
  onConfirm,
}: MicroserviceRedeployConfirmModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onCancel, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="microservice-redeploy-title"
      onClick={() => {
        if (!loading) {
          onCancel();
        }
      }}
      style={{
        background: "color-mix(in srgb, #0f0a05 72%, transparent)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div
        className="grid gap-4 w-full"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(100%, 560px)",
          padding: "22px",
          borderRadius: borderRadius.xl,
          border:
            "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          boxShadow:
            "0 24px 64px color-mix(in srgb, var(--dashboard-shadow) 58%, transparent)",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1.5 min-w-0">
            <h2
              id="microservice-redeploy-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              Redeploy workspace
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Start a fresh update for{" "}
              <strong style={{ color: "var(--dashboard-text)" }}>
                {projectName}
              </strong>{" "}
              using the current version and settings.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex items-center justify-center border-0"
            style={{
              width: 36,
              height: 36,
              borderRadius: borderRadius.lg,
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-muted)",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          className="grid gap-1.5"
          style={{
            padding: "16px 18px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, white 6%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 90%, transparent) 100%)",
          }}
        >
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-accent)",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            Confirmation
          </span>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
            This will run the workspace again with the same setup you have now.
          </span>
          <span
            style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
          >
            {namespace
              ? `Workspace: ${namespace}`
              : "The workspace location will be filled in automatically."}
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 flex-wrap">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2"
            style={{
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              cursor: loading ? "not-allowed" : "pointer",
              ...typography.bodySm,
              fontWeight: 600,
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 border-0"
            style={{
              padding: "0 18px",
              borderRadius: borderRadius.lg,
              background:
                "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
              color: "#fff7ed",
              boxShadow: "0 16px 30px rgb(var(--primary-rgb) / 0.18)",
              cursor: loading ? "not-allowed" : "pointer",
              ...typography.bodySm,
              fontWeight: 700,
            }}
          >
            {loading ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Rocket size={16} />
            )}
            Redeploy
          </button>
        </div>
      </div>
    </div>
  );
}
