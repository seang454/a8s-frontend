"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, LoaderCircle, Server } from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import {
  selectDatabaseDeploymentById,
  selectDatabaseDeploymentCredentialsError,
  selectDatabaseDeploymentDetailError,
  selectDatabaseDeploymentDetailLoading,
} from "@/store/selectors/database-deployments-selectors";
import {
  loadDatabaseDeployment,
  loadDatabaseDeploymentCredentials,
} from "@/store/slices/database-deployments-slice";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { DatabaseConnectPanel, OneTimePassword, PublicBadge } from "@/components/projects/DatabaseConnectPanel";
import { DATABASE_CONSOLE_READY } from "@/lib/single-database";

export function DatabaseDeploymentSuccessPageContent({
  deploymentId,
}: {
  deploymentId: string | null;
}) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const deployment = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentById(state, deploymentId) : null,
  );
  const deploymentLoading = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentDetailLoading(state, deploymentId)
      : false,
  );
  const deploymentError = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentDetailError(state, deploymentId)
      : null,
  );
  const credentialsError = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentCredentialsError(state, deploymentId)
      : null,
  );
  const [oneTimePassword] = useState<string | null>(() => {
    if (!deploymentId || typeof window === "undefined") {
      return null;
    }

    const storageKey = `a8s-singledb-success:${deploymentId}`;
    const rawPayload = window.sessionStorage.getItem(storageKey);
    if (!rawPayload) {
      return null;
    }

    try {
      const parsed = JSON.parse(rawPayload) as { password?: unknown };
      return typeof parsed.password === "string" && parsed.password.length > 0
        ? parsed.password
        : null;
    } catch {
      return null;
    } finally {
      window.sessionStorage.removeItem(storageKey);
    }
  });

  useEffect(() => {
    if (!deploymentId) {
      return;
    }

    void dispatch(loadDatabaseDeployment(deploymentId, { force: true }));
    if (DATABASE_CONSOLE_READY) {
      void dispatch(loadDatabaseDeploymentCredentials(deploymentId));
    }
  }, [deploymentId, dispatch]);

  // The certificate of a public address comes a little later than the database itself.
  const waitsForAddress = deployment?.publicReady === false;
  useEffect(() => {
    if (!deploymentId || !waitsForAddress) {
      return;
    }
    const intervalId = window.setInterval(() => {
      void dispatch(loadDatabaseDeployment(deploymentId, { force: true }));
    }, 10_000);
    return () => window.clearInterval(intervalId);
  }, [deploymentId, waitsForAddress, dispatch]);

  const loading =
    Boolean(deploymentId) &&
    (deploymentLoading || (!deployment && !deploymentError));

  const error = !deploymentId
    ? "Missing deployment id for the success page."
    : deploymentError;

  const projectHref = deployment
    ? `/project/${toProjectSlug(deployment.projectName)}`
    : "/dashboard";
  const logoSrc = resolveDatabaseEngineLogoSrc(deployment?.engine);
  const running = ["RUNNING", "DEPLOYED"].includes(deployment?.status ?? "");

  return (
    <section className="mx-auto grid w-full max-w-[880px] content-start gap-5 pb-10 pt-6">
      {loading ? (
        <div role="status" className="a8s-glass-card flex items-center justify-center gap-3 rounded-2xl p-10 text-sm text-(--dashboard-muted)">
          <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {t("Loading your deployment details and connection credentials.")}
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="a8s-glass-card grid gap-2 rounded-2xl p-6">
          <h1 className="m-0 text-lg font-semibold text-(--dashboard-text)">{t("Could not load success page")}</h1>
          <p className="m-0 text-sm text-(--dashboard-muted)">{t(error)}</p>
        </div>
      ) : null}

      {!loading && !error && deployment ? (
        <article className="a8s-glass-card grid w-full gap-6 rounded-2xl p-5 sm:p-7">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-(--dashboard-border-soft) pb-5">
            <div className="flex min-w-0 items-start gap-4">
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
                  {t(running ? "{0} is running" : "{0} is created", [deployment.projectName])}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-xs text-(--dashboard-muted)">
                    {t(normalizeDatabaseEngineLabel(deployment.engine))} {deployment.version}
                  </span>
                  <PublicBadge isPublic={Boolean(deployment.publicPort)} />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {deploymentId && DATABASE_CONSOLE_READY ? (
                <Link href={`/database-deployments/${deploymentId}/console`} className="a8s-btn-glass min-h-9 px-4 text-sm no-underline">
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

          {oneTimePassword ? <OneTimePassword password={oneTimePassword} /> : null}

          <DatabaseConnectPanel deployment={deployment} password={oneTimePassword} />

          {credentialsError ? (
            <p role="alert" className="m-0 text-sm text-(--danger-fg)">{t(credentialsError)}</p>
          ) : null}
        </article>
      ) : null}
    </section>
  );
}
