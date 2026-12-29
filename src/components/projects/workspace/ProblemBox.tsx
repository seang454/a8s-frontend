"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import type { Diagnosis, ProblemOwner } from "@/lib/diagnosis";
import { redeployLiveMonolithProject } from "@/lib/live-project-client";

const OWNERS: Record<ProblemOwner, string> = {
  project: "You, in your project",
  cluster: "You, in your cluster",
  platform: "The A8S team",
  unknown: "Not clear yet",
};

/** Says in simple words why a deployment failed or an app does not run, how to solve it, and who can. */
export function ProblemBox({
  projectId,
  diagnosis,
  linkToLog = true,
  older = false,
}: {
  projectId: string;
  diagnosis: Diagnosis;
  /** Not needed where the log is already on the page */
  linkToLog?: boolean;
  /** For a build that a newer one has followed: it is explained, but there is nothing left to do */
  older?: boolean;
}) {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const [redeploying, setRedeploying] = useState(false);
  const { problem, source, stillOnline } = diagnosis;
  const fromApp = source === "app";

  const redeploy = async () => {
    setRedeploying(true);
    const result = await redeployLiveMonolithProject(projectId);
    setRedeploying(false);
    if (result.ok) {
      router.push(`/project/${projectId}/logs`);
    } else {
      toast.error(t(result.message || "Redeploy failed"));
    }
  };

  return (
    <section role="status" aria-labelledby="problem-title" className="a8s-glass-card grid gap-5 rounded-2xl p-5">
      <div className="flex items-start gap-3.5">
        <span
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full"
          style={
            stillOnline
              ? { background: "var(--warning-bg)", color: "var(--warning-fg)" }
              : { background: "var(--danger-bg)", color: "var(--danger-fg)" }
          }
        >
          <AlertTriangle size={20} aria-hidden="true" />
        </span>
        <div className="grid min-w-0 gap-0.5">
          <p className="m-0 text-[13px] text-muted">{t("What went wrong")}</p>
          <h3 id="problem-title" className="m-0 text-[15px] font-semibold text-content [overflow-wrap:anywhere]">
            {t(problem.title, problem.values)}
          </h3>
          {stillOnline ? <p className="m-0 text-[13px] text-muted">{t("The previous version is still online.")}</p> : null}
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_200px]">
        <div className="grid content-start gap-2">
          <h4 className="m-0 text-[13px] font-semibold text-content">{t("How to fix it")}</h4>
          <ol className="m-0 grid list-decimal gap-1.5 pl-5 text-[13.5px] leading-relaxed text-soft">
            {problem.steps.map((step) => (
              <li key={step} className="[overflow-wrap:anywhere]">
                {t(step)}
              </li>
            ))}
          </ol>
        </div>
        <div className="grid content-start gap-2">
          <h4 className="m-0 text-[13px] font-semibold text-content">{t("Who can fix it")}</h4>
          <p className="m-0 text-[13.5px] text-soft">{t(OWNERS[problem.owner] ?? OWNERS.unknown)}</p>
        </div>
      </div>

      {problem.evidence ? (
        <div className="grid gap-2">
          <h4 className="m-0 text-[13px] font-semibold text-content">{t("This line of the log says it")}</h4>
          <code className="block max-h-32 overflow-y-auto rounded-xl bg-(--app-surface-strong) px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-soft [overflow-wrap:anywhere]">
            {problem.evidence}
          </code>
        </div>
      ) : null}

      {older ? null : (
        <div className="flex flex-wrap items-center gap-2">
          {problem.action === "environment" ? (
            <Link href={`/project/${projectId}/environment-variables`} className="a8s-btn-primary h-9 px-4 text-[13px] no-underline">
              {t("Environment Variables")}
            </Link>
          ) : null}
          {problem.action === "new" ? (
            <Link href="/project/new" className="a8s-btn-primary h-9 px-4 text-[13px] no-underline">
              {t("New project")}
            </Link>
          ) : (
            <button
              type="button"
              disabled={redeploying}
              onClick={() => void redeploy()}
              className={`${problem.action === "redeploy" ? "a8s-btn-primary" : "a8s-btn-glass"} h-9 gap-1.5 px-4 text-[13px]`}
            >
              {redeploying ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : null}
              {t("Redeploy")}
            </button>
          )}
          {linkToLog ? (
            <Link
              href={`/project/${projectId}/logs${fromApp ? "?view=app" : ""}`}
              className="a8s-btn-glass h-9 px-4 text-[13px] no-underline"
            >
              {fromApp ? t("App log") : t("Build log")}
            </Link>
          ) : null}
        </div>
      )}
    </section>
  );
}
