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
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type MetricBoxProps = {
  label: string;
  value: string;
  icon: React.ReactNode;
};

function MetricBox({ label, value, icon }: MetricBoxProps) {
  return (
    <div 
      className="flex flex-col gap-1 p-3 transition-all hover:bg-white/4"
      style={{
        borderRadius: borderRadius.lg,
        border: "1px solid rgba(255, 255, 255, 0.05)",
        background: "rgba(255, 255, 255, 0.03)",
      }}
    >
      <div className="flex items-center gap-1.5 opacity-60" style={{ ...typography.caption, fontSize: 16 }}>
        {icon}
        <span>{label}</span>
      </div>
      <div style={{ ...typography.bodySm, fontWeight: 500, color: "var(--dashboard-text)", fontSize: 16 }}>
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
  operatorNote
}: DatabaseProjectOverviewCardProps) {
  const statusPalette = getDatabaseDeploymentStatusPalette(status);
  const resolvedLogo = logoSrc || resolveDatabaseEngineLogoSrc(engine);
  const engineLabel = normalizeDatabaseEngineLabel(engine);
  
  const formattedDeployTime = useMemo(() => {
    if (!deployTime) return "Unknown";
    return `${formatDeploymentTimestamp(deployTime)} · ${formatDeploymentAge(deployTime)}`;
  }, [deployTime]);

  return (
    <div 
      className="p-5 flex flex-col gap-5 shadow-md"
      style={{
        borderRadius: borderRadius.xl,
        border: "1px solid rgba(255, 255, 255, 0.08)",
        background: "linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%)",
        backdropFilter: "blur(12px)",
      }}
    >

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div 
              className="flex items-center justify-center p-2.5"
              style={{
                borderRadius: borderRadius.lg,
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid var(--dashboard-border)",
              }}
            >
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
                <h1 className="m-0 truncate" style={{ ...typography.title, fontSize: 22, fontWeight: 700 }}>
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
                      fontSize: 16,
                    }}
                  >
                    {statusPalette.label}
                  </span>
                </div>
              </div>
              <div style={{ ...typography.bodySm, opacity: 0.6, fontSize: 16, marginTop: 2 }}>
                {engineLabel} · {deploymentMode} · Version {version || "latest"}
              </div>
            </div>
          </div>
          {actions}
        </div>
        
        {operatorNote && (
          <div className="text-base text-foreground/80 bg-black/20 p-3 rounded-lg border border-white/5">
            <span className="font-semibold text-white/50 mr-2">Operator Note:</span>
            {operatorNote}
          </div>
        )}
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mt-2">
          <div 
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 w-full"
          >


            <MetricBox 
              label="Engine" 
              value={engineLabel} 
              icon={<Database size={14} />} 
            />
            <MetricBox 
              label="Storage" 
              value={`${storage} · ${storageType}`} 
              icon={<HardDrive size={14} />} 
            />
            <MetricBox 
              label="Security" 
              value={security} 
              icon={<ShieldCheck size={14} />} 
            />
            <MetricBox 
              label="Deploy time" 
              value={formattedDeployTime} 
              icon={<Clock size={14} />} 
            />
          </div>
        </div>
      </div>
      
      <p style={{ ...typography.bodySm, opacity: 0.6, margin: 0 }}>
        Use the connection profile to connect from your database client.
      </p>
    </div>
  );
}
