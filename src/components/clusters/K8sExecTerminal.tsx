"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";
import { Terminal, X } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type Props = {
  clusterId: string;
  namespace: string;
  pod: string;
  containers: string[];
  initialContainer?: string;
  onClose: () => void;
};

export function K8sExecTerminal({
  namespace,
  pod,
  onClose,
}: Props) {
  const { t } = useDashboardI18n();
  return (
    <ViewportPortal>
      <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-slate-900/35 dark:bg-black/65 p-4">
        <div className="a8s-glass-panel rounded-2xl p-6 max-w-md w-full grid gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="a8s-glass-elevated w-9 h-9 rounded-xl inline-flex items-center justify-center text-primary">
                <Terminal size={16} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-content m-0">Pod Terminal</h3>
                <p className="text-xs text-muted font-mono m-0">
                  {namespace}/{pod}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="a8s-btn-glass w-8 h-8 rounded-full inline-flex items-center justify-center"
            >
              <X size={14} />
            </button>
          </div>
          <p className="text-xs text-muted m-0 leading-relaxed">
            {t("Interactive pod exec shells are restricted to platform administrators. Use")}{" "}
            <strong className="text-content">{t("View Logs")}</strong>{" "}{t("or")}{" "}<strong className="text-content">{t("Edit")}</strong>{" "}{t("to inspect this pod.")}
          </p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="a8s-btn-primary px-4 py-2 text-xs font-semibold"
            >
              {t("Close")}
            </button>
          </div>
        </div>
      </div>
    </ViewportPortal>
  );
}
