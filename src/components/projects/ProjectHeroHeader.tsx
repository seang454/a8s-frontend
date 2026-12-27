"use client";

import Image from "next/image";
import { Trash2 } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type ProjectHeroHeaderProps = {
  title: string;
  subtitle: string;
  status: {
    label: string;
    text: string;
    border: string;
    background: string;
  } | null;
  logoSrc?: string | null;
  onRemove?: () => void;
  alias?: string | null;
  operatorNote?: string | null;
  maintenanceMode?: boolean;
};

export function ProjectHeroHeader({ title, subtitle, status, logoSrc, onRemove, alias, operatorNote, maintenanceMode }: ProjectHeroHeaderProps) {
  const { t } = useDashboardI18n();
  return (
    <div className="a8s-glass-card rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3.5 min-w-0" style={{ flex: "1 1 0%" }}>
          {logoSrc ? (
            <div className="a8s-glass-elevated w-11 h-11 rounded-xl flex items-center justify-center p-2 shrink-0">
              <Image src={logoSrc} alt={title} width={28} height={28} className="object-contain" />
            </div>
          ) : null}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="m-0 text-xl font-semibold tracking-tight text-foreground" style={{ wordBreak: "break-word" }}>
                {t(title)}
                {alias && (
                  <span className="ml-2 text-sm font-medium text-muted-foreground opacity-70">
                    ({alias})
                  </span>
                )}
              </h1>
              {status && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap"
                  style={{
                    backgroundColor: status.background,
                    color: status.text,
                    borderColor: status.border,
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: status.text }}
                  />
                  {t(status.label)}
                </span>
              )}
            </div>
            <p className="m-0 text-xs text-muted-foreground">{t(subtitle)}</p>
          </div>
        </div>

        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="a8s-btn-glass h-9 w-9 inline-flex items-center justify-center hover:bg-rose-500/10 hover:border-rose-500/25 hover:text-rose-500 transition-all text-muted-foreground cursor-pointer"
            title={t("Remove Project")}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {operatorNote && (
        <div className="a8s-glass-subcard p-3 rounded-xl border border-amber-500/25 bg-amber-500/5 text-xs text-amber-700 dark:text-amber-300">
          <strong className="mr-2 opacity-80">{t("Operator Note:")}</strong>
          {t(operatorNote)}
        </div>
      )}

      {maintenanceMode && (
        <div className="a8s-glass-subcard p-3 rounded-xl border border-sky-500/25 bg-sky-500/5 text-xs text-sky-700 dark:text-sky-300 flex items-center gap-2">
          <span className="animate-pulse w-2 h-2 rounded-full bg-sky-500 shrink-0" />
          <span>
            <strong className="mr-2 opacity-80">{t("Maintenance Mode Active:")}</strong>
            {t("This project is under active maintenance. Some operations may be suspended.")}
          </span>
        </div>
      )}
    </div>
  );
}
