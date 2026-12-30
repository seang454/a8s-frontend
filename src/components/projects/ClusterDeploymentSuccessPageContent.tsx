"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Download, LoaderCircle, Server } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { fetchClusterConsoleCredentials } from "@/lib/cluster-console-client";
import { DatabaseConnectPanel, OneTimePassword, PublicBadge } from "@/components/projects/DatabaseConnectPanel";
import { clusterVersion, hasConsole } from "@/lib/single-database";
import { buildClusterConnectionArtifacts } from "@/lib/cluster-connection-profile";
import {
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
} from "@/lib/database-deployment-ui";
import {
  selectClusterDeploymentById,
  selectClusterDeploymentDetailErrorById,
  selectClusterDeploymentDetailLoadingById,
} from "@/store/selectors/cluster-deployments-selectors";
import { loadClusterDeployment } from "@/store/slices/cluster-deployments-slice";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentCredentialsRecord } from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type QuickAccess = {
  projectName: string;
  databaseName: string;
  username: string;
  password: string;
  version: string;
  engine: string;
  cloneFromBackup?: boolean;
};

/** One mark for each server, so that nobody has to read to see whether all of them run. */
function ServerCount({ ready, total }: { ready: number; total: number }) {
  const { t } = useDashboardI18n();
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-xs tabular-nums text-(--dashboard-muted)">
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: Math.min(total, 9) }, (_, index) => (
          <span
            key={index}
            className={`h-2 w-2 rounded-full border ${index < ready ? "border-(--success-fg) bg-(--success-fg)" : "border-(--dashboard-muted)"}`}
          />
        ))}
      </span>
      {t("{0} of {1} servers ready", [String(ready), String(total)])}
    </span>
  );
}

function LoadingCard() {
  const { t } = useDashboardI18n();
  return (
    <div role="status" className="a8s-glass-card flex items-center justify-center gap-3 rounded-2xl p-10 text-sm text-(--dashboard-muted)">
      <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {t("Loading your deployment details and connection credentials.")}
    </div>
  );
}

export function ClusterDeploymentSuccessPageContent({
  clusterId,
}: {
  clusterId: string | null;
}) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const deployment = useAppSelector((state) =>
    clusterId ? selectClusterDeploymentById(state, clusterId) : null,
  );
  const deploymentLoading = useAppSelector((state) =>
    clusterId
      ? selectClusterDeploymentDetailLoadingById(state, clusterId)
      : false,
  );
  const deploymentError = useAppSelector((state) =>
    clusterId ? selectClusterDeploymentDetailErrorById(state, clusterId) : null,
  );

  const [mounted, setMounted] = useState(false);
  const [clusterCredentials, setClusterCredentials] =
    useState<DatabaseDeploymentCredentialsRecord | null>(null);

  const quickAccess = ((): QuickAccess | null => {
    if (!clusterId || typeof window === "undefined") {
      return null;
    }

    const raw = window.sessionStorage.getItem(
      `a8s-dbcluster-success:${clusterId}`,
    );
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<QuickAccess>;

      return {
        projectName: parsed.projectName?.trim() || "",
        databaseName: parsed.databaseName?.trim() || "",
        username: parsed.username?.trim() || "",
        password: parsed.password || "",
        version: parsed.version?.trim() || "",
        engine: parsed.engine?.trim() || "",
        cloneFromBackup: parsed.cloneFromBackup === true,
      };
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
    if (!clusterId && typeof window !== "undefined") {
      const lastCloneId = window.sessionStorage.getItem("a8s-dbcluster-last-clone-id");
      if (lastCloneId) {
        router.replace(
          `/project/new/success?architecture=dbcluster&clusterId=${encodeURIComponent(lastCloneId)}`,
        );
      }
    }

    if (!clusterId) {
      return;
    }

    void dispatch(loadClusterDeployment(clusterId));
  }, [clusterId, dispatch, router]);

  useEffect(() => {
    const resolvedNamespace = deployment?.namespace?.trim() || "";
    if (!clusterId || resolvedNamespace.length === 0) {
      return;
    }
    const resolvedClusterId = clusterId;

    let cancelled = false;

    async function loadCredentials() {
      const result = await fetchClusterConsoleCredentials(
        resolvedNamespace,
        resolvedClusterId,
      );
      if (cancelled || !result.ok || !result.data) {
        return;
      }
      setClusterCredentials(result.data);
    }

    void loadCredentials();

    return () => {
      cancelled = true;
    };
  }, [clusterId, deployment?.namespace]);

  const loading =
    Boolean(clusterId) &&
    (deploymentLoading || (!deployment && !deploymentError));

  const error = !clusterId
    ? "Missing cluster id for the success page."
    : deploymentError;

  const resolvedClusterId = deployment?.clusterId || clusterId;
  const projectHref = resolvedClusterId
    ? `/project/${encodeURIComponent(resolvedClusterId)}?kind=dbcluster`
    : "/dashboard";
  const engine = deployment?.engine || quickAccess?.engine;
  const consoleHref = resolvedClusterId && hasConsole(engine)
    ? `/project/${encodeURIComponent(resolvedClusterId)}/console?kind=dbcluster`
    : null;
  const logoSrc = resolveDatabaseEngineLogoSrc(engine);
  const password = clusterCredentials?.password || quickAccess?.password || null;
  const name = quickAccess?.projectName || deployment?.name || t("Database cluster");
  const version = clusterVersion(engine, quickAccess?.version || deployment?.version);
  const connectable = buildClusterConnectionArtifacts({
    cluster: deployment,
    databaseName: clusterCredentials?.databaseName || quickAccess?.databaseName,
    username: clusterCredentials?.username || quickAccess?.username,
    version,
  }).deployment;

  const readyPods =
    typeof deployment?.readyPods === "number" ? deployment.readyPods : null;
  const totalPods =
    typeof deployment?.totalPods === "number" ? deployment.totalPods : null;
  const podsReady =
    readyPods != null &&
    totalPods != null &&
    totalPods > 0 &&
    readyPods >= totalPods;
  const isClone = quickAccess?.cloneFromBackup === true;
  const deploymentReady =
    deployment?.status === "DEPLOYED" || (!isClone && podsReady);
  const deploymentPending =
    Boolean(clusterId) &&
    deployment?.status != null &&
    !deploymentReady;
  const waitsForAddress = deployment?.publicReady === false;

  useEffect(() => {
    if (!clusterId || !(deploymentPending || waitsForAddress)) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void dispatch(loadClusterDeployment(clusterId, { force: true }));
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [clusterId, deploymentPending, waitsForAddress, dispatch]);

  const handleDownloadCertificate = async () => {
    const namespace = deployment?.namespace;
    const certificateClusterId = deployment?.clusterId || clusterId;
    if (!namespace || !certificateClusterId) {
      return;
    }

    const response = await fetch(
      `/api/cluster-deployments/${encodeURIComponent(namespace)}/${encodeURIComponent(certificateClusterId)}/certificate`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      toast.error(
        typeof payload?.message === "string"
          ? t(payload.message)
          : t("Could not download the database CA certificate."),
      );
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quickAccess?.projectName || deployment?.name || "cluster"}-ca.crt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!mounted) {
    return null;
  }

  return (
    <section className="mx-auto grid w-full max-w-[880px] content-start gap-5 pb-10 pt-6">
      {error && !deployment && !quickAccess ? (
        <div role="alert" className="a8s-glass-card grid gap-2 rounded-2xl p-6">
          <h1 className="m-0 text-lg font-semibold text-(--dashboard-text)">{t("Could not load success page")}</h1>
          <p className="m-0 text-sm text-(--dashboard-muted)">{t(error)}</p>
        </div>
      ) : loading && !deployment && !quickAccess ? (
        <LoadingCard />
      ) : (
        <article className="a8s-glass-card grid w-full gap-6 rounded-2xl p-5 sm:p-7">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-(--dashboard-border-soft) pb-5">
            <div className="flex min-w-0 flex-1 basis-80 items-start gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft)">
                {logoSrc ? (
                  <Image src={logoSrc} alt="" width={28} height={28} className="h-7 w-7 object-contain" />
                ) : (
                  <Server size={22} aria-hidden="true" />
                )}
              </span>
              <div className="grid min-w-0 gap-2">
                <h1
                  className="[overflow-wrap:anywhere]"
                  style={{
                    ...typography.title,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: "clamp(22px, 2.4vw, 28px)",
                    lineHeight: 1.2,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {t(
                    !deployment
                      ? "{0} is created"
                      : !deploymentPending
                        ? "{0} is running"
                        : isClone
                          ? "{0} is being restored"
                          : "{0} is starting",
                    [name],
                  )}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-xs text-(--dashboard-muted)">
                    {t(normalizeDatabaseEngineLabel(engine))} {version} · {t("Cluster")}
                  </span>
                  {readyPods != null && totalPods ? <ServerCount ready={readyPods} total={totalPods} /> : null}
                  {deployment ? <PublicBadge isPublic={Boolean(deployment.publicPort)} /> : null}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {consoleHref && deployment && !deploymentPending ? (
                <Link href={consoleHref} className="a8s-btn-glass min-h-9 px-4 text-sm no-underline">
                  <Server size={15} aria-hidden="true" />
                  {t("Open Console")}
                </Link>
              ) : null}
              <Link href={projectHref} className="a8s-btn-glass min-h-9 px-4 text-sm no-underline">
                {t("Open project")}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </header>

          {deploymentPending ? (
            <p role="status" className="m-0 flex items-start gap-2 text-sm leading-relaxed text-(--dashboard-text)">
              <LoaderCircle size={16} className="mt-0.5 shrink-0 animate-spin text-(--warning-fg) motion-reduce:animate-none" aria-hidden="true" />
              {t(
                deployment?.statusMessage ||
                  (isClone
                    ? "The new cluster is online, but the backup restore is still running. Wait until restore completes before opening the console."
                    : "Database resource exists but is not ready yet."),
              )}
            </p>
          ) : null}

          {password ? <OneTimePassword password={password} /> : null}

          {connectable ? (
            <DatabaseConnectPanel deployment={connectable} password={password} />
          ) : (
            <p role="status" className="m-0 flex items-center gap-2 text-sm text-(--dashboard-muted)">
              <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              {t("Loading your deployment details and connection credentials.")}
            </p>
          )}

          {deployment?.tlsEnabled ? (
            <button
              type="button"
              onClick={() => void handleDownloadCertificate()}
              className="a8s-btn-glass min-h-9 justify-self-start px-4 text-sm"
            >
              <Download size={15} aria-hidden="true" />
              {t("Download Certificate")}
            </button>
          ) : null}
        </article>
      )}
    </section>
  );
}
