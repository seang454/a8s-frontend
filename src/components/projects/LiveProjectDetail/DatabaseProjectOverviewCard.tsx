"use client";

import { useMemo } from "react";
import { 
  Database, 
  HardDrive, 
  ShieldCheck, 
  Clock,
} from "lucide-react";
import Image from "next/image";
import { 
  normalizeDatabaseEngineLabel, 
  resolveDatabaseEngineLogoSrc,
  getDatabaseDeploymentStatusPalette,
  formatDeploymentTimestamp,
  formatDeploymentAge
} from "@/lib/database-deployment-ui";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type MetricBoxProps = {
  label: string;
  value: string;
  icon: React.ReactNode;
};

function MetricBox({ label, value, icon }: MetricBoxProps) {
  const { t } = useDashboardI18n();
  return (
    <div className="a8s-glass-subcard rounded-xl flex flex-col gap-1 p-3 transition-colors hover:border-[var(--app-border-strong)]">
      <div className="flex items-center gap-1.5 text-[var(--app-text-muted)]" style={{ ...typography.caption, fontSize: 14 }}>
        {icon}
        <span>{t(label)}</span>
      </div>
      <div style={{ ...typography.bodySm, fontWeight: 500, color: "var(--dashboard-text)", fontSize: 14 }}>
        {value}
      </div>
    </div>

  );
}

type DatabaseProjectOverviewCardProps = {
  projectName: string;
  engine: string;
  status: string;
  deploymentMode: string;
  version?: string;
  storage?: string;
  storageType?: string;
  security?: string;
  deployTime?: string;
  logoSrc?: string | null;
  actions?: React.ReactNode;
  alias?: string | null;
  operatorNote?: string | null;
  /** Why it does not run, or what it waits for. */
  statusMessage?: string | null;
};

export function DatabaseProjectOverviewCard({
  projectName,
  engine,
  status,
  deploymentMode,
  version,
  storage = "1Gi",
  storageType = "longhorn",
  security = "TLS on · NetworkPolicy on",
  deployTime,
  logoSrc,
  actions,
  alias,
  operatorNote,
  statusMessage,
}: DatabaseProjectOverviewCardProps) {
  const { t } = useDashboardI18n();
  const statusPalette = getDatabaseDeploymentStatusPalette(status);
  const resolvedLogo = logoSrc || resolveDatabaseEngineLogoSrc(engine);
  const engineLabel = normalizeDatabaseEngineLabel(engine);
  
  const formattedDeployTime = useMemo(() => {
    if (!deployTime) return t("Unknown");
    return `${formatDeploymentTimestamp(deployTime)} · ${t(formatDeploymentAge(deployTime))}`;
  }, [deployTime, t]);

  return (
    <div className="a8s-glass-card rounded-2xl p-5 flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="a8s-glass-elevated rounded-xl flex items-center justify-center p-2.5">
              {resolvedLogo ? (
                <Image 
                  src={resolvedLogo} 
                  alt={engine} 
                  width={36} 
                  height={36} 
                  className="w-9 h-9 object-contain" 
                />
              ) : (
                <Database className="w-9 h-9 opacity-40" />
              )}
            </div>
            
            <div className="flex flex-col flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="m-0 truncate" style={{ ...typography.title, fontSize: 20, fontWeight: 600 }}>
                  {projectName}
                  {alias && (
                    <span className="ml-3 text-lg font-medium text-muted-foreground opacity-70">
                      ({alias})
                    </span>
                  )}
                </h1>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span 
                    className="px-2 py-0.5 rounded-full type-caption weight-bold"
                    style={{
                      background: statusPalette.background,
                      color: statusPalette.text,
                      border: `1px solid ${statusPalette.border}`,
                      fontSize: 14,
                    }}
                  >
                    {t(statusPalette.label)}
                  </span>
                </div>
              </div>
              <div style={{ ...typography.bodySm, opacity: 0.6, fontSize: 14, marginTop: 2 }}>
                {t(engineLabel)} · {deploymentMode}{" "}{t("· Version")}{" "}{version || "latest"}
              </div>
            </div>
          </div>
          {actions}
        </div>

        {statusMessage ? (
          <p role="status" className="m-0 text-sm text-[var(--app-text)]">{statusMessage}</p>
        ) : null}

        {operatorNote && (
          <div className="a8s-glass-tray text-sm text-[var(--app-text)] p-3.5 rounded-xl">
            <span className="font-semibold text-[var(--app-text-muted)] mr-2">{t("Operator Note:")}</span>
            {t(operatorNote)}
          </div>
        )}
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mt-2">
          <div 
            className="a8s-stagger grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 w-full"
          >


            <MetricBox 
              label="Engine" 
              value={engineLabel} 
              icon={<Database size={14} />} 
            />
            <MetricBox 
              label={t("Storage")} 
              value={[storage, storageType].filter(Boolean).join(" · ")} 
              icon={<HardDrive size={14} />} 
            />
            <MetricBox 
              label={t("Security")} 
              value={security} 
              icon={<ShieldCheck size={14} />} 
            />
            <MetricBox 
              label={t("Deploy time")} 
              value={formattedDeployTime} 
              icon={<Clock size={14} />} 
            />
          </div>
        </div>
      </div>
      
      <p style={{ ...typography.bodySm, opacity: 0.6, margin: 0 }}>
        {t("Use the connection profile to connect from your database client.")}
      </p>
    </div>
  );
}
