"use client";

import { startTransition, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FolderGit2,
  FolderSearch2,
  GitBranch,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { buildRepositoryUrl } from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { authClient } from "@/lib/auth-client";
import {
  emptyProjectCanvasDraftStorage,
  loadProjectCanvasDraftStorage,
  saveProjectCanvasDraftStorage,
} from "@/lib/project-canvas-storage";
import { selectProjectCanvasState } from "@/store/selectors/project-canvas-selectors";
import {
  selectProjectSetupProjectName,
  selectProjectSetupRepository,
} from "@/store/selectors/project-setup-selectors";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import {
  setProjectCanvasDraft,
  setProjectCanvasImportResult,
} from "@/store/slices/project-canvas-slice";
import type { CanvasImportedService, CanvasImportResponse } from "@/types/project-canvas";

const inputClassName =
  "min-h-[50px] w-full rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_100%)] px-4 text-[15px] text-(--dashboard-text) outline-none";

function Field({
  children,
  helper,
  label,
}: {
  children: ReactNode;
  helper?: string;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-muted)">
        {label}
      </span>
      {children}
      {helper ? <span className="text-[12px] leading-5 text-(--dashboard-muted)">{helper}</span> : null}
    </label>
  );
}

function normalizeProjectName(value: string, repoFullName: string) {
  const trimmedValue = value.trim();
  if (trimmedValue.length > 0) {
    return trimmedValue;
  }

  return (repoFullName.split("/").pop() || "microservice-workspace").replace(/\.git$/i, "");
}

function readinessTone(ready: boolean) {
  return ready ? "#59b45a" : "var(--dashboard-muted)";
}

export function MicroserviceRepositoryImportPageContent() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const setupProjectName = useAppSelector(selectProjectSetupProjectName);
  const setupRepository = useAppSelector(selectProjectSetupRepository);
  const canvasState = useAppSelector(selectProjectCanvasState);
  const [hydrated, setHydrated] = useState(false);
  const [persistedCanvasDraft, setPersistedCanvasDraft] = useState(emptyProjectCanvasDraftStorage);
  const [projectName, setProjectName] = useState(canvasState.projectName || setupProjectName || "");
  const [branch, setBranch] = useState(canvasState.branch || selectedRepository?.defaultBranch || "main");
  const [githubToken, setGithubToken] = useState("");
  const [scanStatus, setScanStatus] = useState<"idle" | "loading" | "ready" | "error">(
    canvasState.services.length > 0 ? "ready" : "idle",
  );
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [previewServices, setPreviewServices] = useState<CanvasImportedService[]>(canvasState.services);

  const resolvedUserId = session?.user?.id || canvasState.userId || persistedCanvasDraft.userId;
  const selectedRepoUrl =
    selectedRepository?.htmlUrl
    || persistedCanvasDraft.repoUrl
    || canvasState.repoUrl
    || setupRepository
    || "";
  const selectedRepoFullName =
    selectedRepository?.fullName
    || persistedCanvasDraft.repoFullName
    || canvasState.repoFullName
    || "";
  const selectedRepoDefaultBranch =
    selectedRepository?.defaultBranch
    || persistedCanvasDraft.branch
    || canvasState.branch
    || "main";
  const selectedRepoOpenUrl =
    selectedRepository?.htmlUrl
    || (selectedRepoFullName ? buildRepositoryUrl("github", selectedRepoFullName) : selectedRepoUrl);

  useEffect(() => {
    const nextDraft = loadProjectCanvasDraftStorage();
    startTransition(() => {
      setPersistedCanvasDraft(nextDraft);
      setProjectName((current) => current || nextDraft.projectName || setupProjectName || "");
      setBranch((current) => current || nextDraft.branch || selectedRepository?.defaultBranch || "main");
      setPreviewServices((current) => (current.length > 0 ? current : nextDraft.services));
      setHydrated(true);
    });
  }, [selectedRepository?.defaultBranch, setupProjectName]);

  const serviceBreakdown = useMemo(() => {
    return previewServices.reduce<Record<string, number>>((accumulator, service) => {
      accumulator[service.serviceType] = (accumulator[service.serviceType] || 0) + 1;
      return accumulator;
    }, {});
  }, [previewServices]);

  const canContinue = previewServices.length > 0 && Boolean(resolvedUserId);
  const isBusy = scanStatus === "loading" || sessionPending;

  if (!hydrated) {
    return (
      <section className="grid min-h-[calc(100vh-220px)] w-full place-items-center">
        <div className="grid gap-3 text-center">
          <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-(--dashboard-accent)">
            Preparing Import
          </span>
          <span className="text-[16px] text-(--dashboard-muted)">
            Loading your saved repository draft...
          </span>
        </div>
      </section>
    );
  }

  const handleScan = async () => {
    if (!selectedRepoUrl.trim()) {
      setScanStatus("error");
      setScanMessage("Import a repository first before scanning.");
      return;
    }

    if (!resolvedUserId) {
      setScanStatus("error");
      setScanMessage("A signed-in user is required before scanning and continuing to deployment.");
      return;
    }

    dispatch(
      setProjectCanvasDraft({
        branch,
        projectName,
        repoUrl: selectedRepoUrl,
        userId: resolvedUserId,
      }),
    );

    saveProjectCanvasDraftStorage({
      branch,
      projectName,
      repoFullName: selectedRepoFullName || canvasState.repoFullName || persistedCanvasDraft.repoFullName,
      repoUrl: selectedRepoUrl,
      scannedAt: persistedCanvasDraft.scannedAt,
      services: previewServices,
      userId: resolvedUserId,
    });

    setScanStatus("loading");
    setScanMessage(null);

    try {
      const response = await fetch("/api/project-canvas/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          branch,
          githubToken,
          repoUrl: selectedRepoUrl,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | CanvasImportResponse
        | { message?: string }
        | null;

      if (!response.ok || !payload || !("services" in payload)) {
        setScanStatus("error");
        setScanMessage(
          payload && "message" in payload && typeof payload.message === "string"
            ? payload.message
            : "Could not scan this repository right now.",
        );
        return;
      }

      const nextProjectName = normalizeProjectName(projectName, payload.repository.fullName);

      setProjectName(nextProjectName);
      setBranch(payload.repository.defaultBranch || branch || "main");
      setPreviewServices(payload.services);
      setScanStatus("ready");
      setScanMessage(
        payload.services.length > 0
          ? `Detected ${payload.services.length} service${payload.services.length === 1 ? "" : "s"} in ${payload.repository.fullName}.`
          : `No deployable services were detected in ${payload.repository.fullName}.`,
      );

      dispatch(
        setProjectCanvasImportResult({
          branch: payload.repository.defaultBranch || branch || "main",
          projectName: nextProjectName,
          repoFullName: payload.repository.fullName,
          repoUrl: payload.repository.htmlUrl,
          services: payload.services,
          userId: resolvedUserId,
        }),
      );

      saveProjectCanvasDraftStorage({
        branch: payload.repository.defaultBranch || branch || "main",
        projectName: nextProjectName,
        repoFullName: payload.repository.fullName,
        repoUrl: payload.repository.htmlUrl,
        scannedAt: Date.now(),
        services: payload.services,
        userId: resolvedUserId,
      });
    } catch {
      setScanStatus("error");
      setScanMessage("The repository scan could not reach the backend.");
    }
  };

  if (!selectedRepoUrl.trim()) {
    return (
      <section className="grid w-full gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid max-w-4xl gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/project/new/setup?architecture=microservice"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
              >
                <ArrowLeft size={16} />
              </Link>
              <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
                Import Repository Scan
              </h1>
            </div>
            <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
              Choose a repository first, then come back here to scan and review the detected microservices.
            </p>
          </div>
        </div>

        <div className="grid min-h-[calc(100vh-260px)] place-items-center rounded-[32px] border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] p-8 text-center shadow-[0_24px_42px_var(--dashboard-shadow)]">
          <div className="grid max-w-md gap-4">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
              <FolderGit2 size={28} />
            </span>
            <span className="text-[24px] font-bold text-(--dashboard-text)">
              No repository imported yet
            </span>
            <span className="text-[15px] leading-7 text-(--dashboard-muted)">
              Start with the repository selection step first, then this screen will focus only on the scan and preview flow.
            </span>
            <div className="flex justify-center">
              <Link
                href="/project/new/setup?architecture=microservice"
                className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] px-4 text-[15px] font-bold text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
              >
                Choose Repository
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="grid w-full gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid max-w-4xl gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/project/new/setup?architecture=microservice"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
            >
              <ArrowLeft size={16} />
            </Link>

            <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Import Repository Scan
            </h1>

            <span className="inline-flex min-h-8.5 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_24%,var(--dashboard-border)_76%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
              <Sparkles size={14} />
              Step 3 of 4
            </span>
          </div>

          <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
            Now that the repository is imported, this step stays focused on scanning and reviewing the detected services before you move into the canvas.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/project/new/setup?architecture=microservice"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] px-4 text-[15px] font-bold text-(--dashboard-text)"
          >
            Change Repository
          </Link>
          <Link
            href="/project/new/canvas"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] px-4 text-[15px] font-bold text-(--dashboard-text)"
          >
            <Workflow size={16} />
            Open Canvas
          </Link>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]">
        <section className="grid gap-5 rounded-[30px] border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_20px_36px_var(--dashboard-shadow)] lg:sticky lg:top-6">
          <div className="grid gap-2">
            <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
              Selected Repository
            </span>
            <h2 className="text-[24px] font-extrabold tracking-[-0.03em] text-(--dashboard-text)">
              Prepare the repository scan
            </h2>
            <p className="text-[14px] leading-6 text-(--dashboard-muted)">
              The repository is already chosen. This screen now focuses only on scan controls and the detected output.
            </p>
          </div>

          <div className="grid gap-3 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="grid gap-1 min-w-0">
                <span className="text-[16px] font-bold text-(--dashboard-text) truncate" title={selectedRepoFullName || selectedRepoUrl}>
                  {selectedRepoFullName || selectedRepoUrl}
                </span>
                <a
                  href={selectedRepoOpenUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-(--dashboard-muted)"
                >
                  Open repository
                </a>
              </div>
              <span className="inline-flex min-h-7 items-center justify-center gap-1 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 text-[12px] font-semibold text-(--dashboard-text)">
                <GitBranch size={12} />
                {selectedRepoDefaultBranch}
              </span>
            </div>
          </div>

          <Field label="Project Name">
            <input
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              placeholder="flower-shop-workspace"
              className={inputClassName}
            />
          </Field>

          <Field label="Branch">
            <input
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              placeholder="main"
              className={inputClassName}
            />
          </Field>

          <Field
            label="GitHub Token"
            helper="Optional. Add this when the repo is private or GitHub rate limits anonymous scans."
          >
            <input
              type="password"
              value={githubToken}
              onChange={(event) => setGithubToken(event.target.value)}
              placeholder="ghp_..."
              className={inputClassName}
            />
          </Field>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={isBusy || !resolvedUserId}
              onClick={handleScan}
              className={`inline-flex min-h-11.5 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
                isBusy || !resolvedUserId
                  ? "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                  : "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
              }`}
            >
              {scanStatus === "loading" ? <LoaderCircle size={16} className="animate-spin" /> : <FolderSearch2 size={16} />}
              Scan Repository
            </button>

            <button
              type="button"
              disabled={!canContinue}
              onClick={() => router.push("/project/new/canvas")}
              className={`inline-flex min-h-11.5 flex-1 items-center justify-center gap-2 rounded-2xl border px-4 text-[15px] font-bold ${
                canContinue
                  ? "border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] text-(--dashboard-text)"
                  : "cursor-not-allowed border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted)"
              }`}
            >
              <ArrowRight size={16} />
              Continue to Canvas
            </button>
          </div>

          {scanMessage ? (
            <div
              className={`rounded-2xl border px-4 py-3 text-[14px] leading-6 ${
                scanStatus === "error"
                  ? "border-[color-mix(in_srgb,#ff8a7a_34%,var(--dashboard-border)_66%)] bg-[color-mix(in_srgb,#fff0ed_84%,var(--dashboard-panel)_16%)] text-[#a54336]"
                  : "border-[color-mix(in_srgb,#8bdd8b_28%,var(--dashboard-border)_72%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_60%,var(--dashboard-panel)_40%)] text-(--dashboard-muted-strong)"
              }`}
            >
              {scanMessage}
            </div>
          ) : null}

          <div className="grid gap-3 border-t border-(--dashboard-border-soft) pt-3">
            {[
              {
                icon: FolderGit2,
                label: "Repository already imported",
                value: "This step no longer mixes repo browsing into the scan screen",
              },
              {
                icon: GitBranch,
                label: "Branch-aware scan",
                value: "The backend scans the selected branch and falls back to the repo default when needed",
              },
              {
                icon: ShieldCheck,
                label: "Canvas handoff",
                value: "Detected components are stored and ready for the next canvas step",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.label} className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
                    <Icon size={18} />
                  </span>

                  <div className="grid gap-1">
                    <span className="text-[15px] font-bold text-(--dashboard-text)">{item.label}</span>
                    <span className="text-[14px] leading-6 text-(--dashboard-muted)">{item.value}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid min-h-180 gap-5 overflow-hidden rounded-4xl border border-(--dashboard-border) bg-[radial-gradient(circle_at_top_right,color-mix(in_srgb,var(--dashboard-accent-soft)_72%,transparent)_0%,transparent_34%),linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_24px_42px_var(--dashboard-shadow)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="grid gap-2">
              <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
                Detection Preview
              </span>
              <h2 className="text-[clamp(26px,3vw,34px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
                {previewServices.length > 0
                  ? "Services ready for mapping"
                  : "Run the scan to generate component candidates"}
              </h2>
              <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
                The repository is already chosen. This stage is only about verifying what the backend detected before you shape the service graph on the canvas.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                {previewServices.length} detected
              </span>
              {Object.entries(serviceBreakdown).map(([label, count]) => (
                <span
                  key={label}
                  className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)"
                >
                  {label}: {count}
                </span>
              ))}
            </div>
          </div>

          <div className="grid min-h-0 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid min-h-0 gap-4 content-start">
              {previewServices.length === 0 ? (
                <div className="grid min-h-104 place-items-center rounded-[28px] border border-dashed border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel-soft)_88%,transparent)_100%)] p-8 text-center">
                  <div className="grid max-w-md gap-4">
                    <span className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
                      <FolderSearch2 size={28} />
                    </span>
                    <span className="text-[24px] font-bold text-(--dashboard-text)">
                      No components detected yet
                    </span>
                    <span className="text-[15px] leading-7 text-(--dashboard-muted)">
                      Run the repository scan and this stage will fill with detected microservices that can move into the canvas.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="grid min-h-0 gap-4 overflow-y-auto pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden xl:max-h-[calc(135vh-18rem)]">
                  {previewServices.map((service, index) => (
                    <div
                      key={service.id}
                      className="grid gap-3 rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-(--dashboard-accent-soft) text-[16px] font-bold text-(--dashboard-accent)">
                            {index + 1}
                          </span>
                          <div className="grid gap-1">
                            <span className="text-[18px] font-bold text-(--dashboard-text)">
                              {service.name}
                            </span>
                            <span className="text-[12px] text-(--dashboard-muted)">
                              {service.path} · {service.manifest}
                            </span>
                          </div>
                        </div>

                        <span className="inline-flex min-h-7 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                          :{service.appPort}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {[service.serviceType, service.framework].map((item) => (
                          <span
                            key={item}
                            className="inline-flex min-h-7 items-center justify-center rounded-full bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid h-fit gap-4 rounded-3xl border border-[color-mix(in_srgb,var(--dashboard-accent)_20%,var(--dashboard-border)_80%)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-accent-soft)_68%,var(--dashboard-panel)_32%)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] p-5 xl:sticky xl:top-6">
              <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-muted)">
                Ready Check
              </span>

              <div className="grid gap-3">
                {[
                  {
                    label: "Repository imported",
                    ready: Boolean(selectedRepoUrl),
                  },
                  {
                    label: "Authenticated session ready",
                    ready: Boolean(resolvedUserId) && !sessionPending,
                  },
                  {
                    label: "Components detected",
                    ready: previewServices.length > 0,
                  },
                ].map(({ label, ready }) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <span className="text-[14px] font-medium text-(--dashboard-muted-strong)">
                      {label}
                    </span>
                    <CheckCircle2 size={16} color={readinessTone(ready)} />
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={!canContinue}
                onClick={() => router.push("/project/new/canvas")}
                className={`inline-flex min-h-11.5 w-full items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
                  canContinue
                    ? "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
                    : "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                }`}
              >
                <Workflow size={16} />
                Continue to Canvas
              </button>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
