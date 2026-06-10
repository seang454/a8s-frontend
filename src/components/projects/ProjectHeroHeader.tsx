"use client";

import Image from "next/image";
import { Trash2 } from "lucide-react";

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
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 min-w-0" style={{ flex: "1 1 0%" }}>
          {logoSrc && (
            <div className="w-12 h-12 rounded-xl border border-(--dashboard-border) bg-panel flex items-center justify-center p-2" style={{ flexShrink: 0 }}>
              <Image src={logoSrc} alt={title} width={32} height={32} className="object-contain" />
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground" style={{ wordBreak: "break-word" }}>
                {title}
                {alias && (
                  <span className="ml-3 text-lg font-medium text-muted-foreground opacity-70">
                    ({alias})
                  </span>
                )}
              </h1>
              {status && (
                <span 
                  className="px-2 py-0.5 rounded-full text-base font-bold uppercase tracking-wider border whitespace-nowrap"
                  style={{
                    backgroundColor: status.background,
                    color: status.text,
                    borderColor: status.border
                  }}
                >
                  {status.label}
                </span>
              )}
            </div>
            <p className="text-base text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        {onRemove && (
          <button 
            onClick={onRemove}
            className="p-2.5 rounded-lg border border-(--dashboard-border) bg-panel hover:bg-red-500/10 hover:border-red-500/20 hover:text-red-500 transition-all text-muted-foreground"
            title="Remove Project"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        )}
      </div>

      {operatorNote && (
        <div className="mt-2 p-3 rounded-lg border border-yellow-500/20 bg-yellow-500/5 text-base text-yellow-700 dark:text-yellow-400">
          <strong className="mr-2 opacity-80">Operator Note:</strong>
          {operatorNote}
        </div>
      )}

      {maintenanceMode && (
        <div className="mt-2 p-3 rounded-lg border border-sky-500/20 bg-sky-500/5 text-base text-sky-700 dark:text-sky-400 flex items-center gap-2">
          <span className="animate-pulse w-2 h-2 rounded-full bg-sky-500" style={{ flexShrink: 0 }} />
          <span className="text-base">
            <strong className="mr-2 opacity-80">Maintenance Mode Active:</strong>
            This project is under active maintenance. Some operations may be suspended.
          </span>
        </div>
      )}
    </div>
  );
}
