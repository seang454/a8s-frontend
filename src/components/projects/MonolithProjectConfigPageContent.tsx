"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, FolderGit2, GitBranch } from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { suggestProjectName } from "@/lib/monolith-deployment";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import {
  selectProjectSetupMonolithAppPort,
  selectProjectSetupMonolithBranch,
  selectProjectSetupProjectName,
} from "@/store/selectors/project-setup-selectors";
import {
  resetProjectSetupMonolithDeployment,
  setProjectSetupMonolithAppPort,
  setProjectSetupMonolithBranch,
  setProjectSetupProjectName,
} from "@/store/slices/project-setup-slice";
import { borderRadius } from "@/styles/border";
import { getResponsiveTitleTypography, typography } from "@/styles/typography";

const inputStyle = {
  minHeight: 48,
  width: "100%",
  padding: "0 14px",
  borderRadius: borderRadius.lg,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
  color: "var(--dashboard-text)",
  outline: "none",
  boxSizing: "border-box" as const,
  ...typography.bodySm,
};

export function MonolithProjectConfigPageContent() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const monolithBranch = useAppSelector(selectProjectSetupMonolithBranch);
  const monolithAppPort = useAppSelector(selectProjectSetupMonolithAppPort);

  const repositoryLabel = selectedRepository?.fullName || selectedRepository?.name || null;
  const defaultBranch = selectedRepository?.defaultBranch?.trim() || "main";
  const branchValue = monolithBranch.trim() || defaultBranch;
  const resolvedProjectName = projectName.trim() || (selectedRepository ? suggestProjectName(selectedRepository) : "");

  if (!selectedRepository || !repositoryLabel) {
    return (
      <section className="grid gap-2.5 w-full">
        <article className="grid gap-5 w-full">
          <div
            className="grid gap-4 pb-1.5"
            style={{
              borderBottom: "1px solid var(--dashboard-border-soft)",
            }}
          >
            <div className="flex items-center gap-3">
              <Link
                className="w-9 h-9 inline-flex items-center justify-center no-underline"
                href="/project/new/import?architecture=monolith"
                style={{
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                  color: "var(--dashboard-muted-strong)",
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={16} />
              </Link>
              <div className="grid gap-1">
                <h1
                  className="type-title m-0"
                  style={{
                    color: "var(--dashboard-text)",
                    ...getResponsiveTitleTypography(1280, {
                      fontSize: {
                        desktop: "clamp(28px, 4vw, 40px)",
                      },
                      lineHeight: {
                        default: 1.05,
                      },
                      letterSpacing: "-0.04em",
                    }),
                  }}
                >
                  Deploy Monolith
                </h1>
                <p className="type-body-sm m-0" style={{ color: "var(--dashboard-muted)" }}>
                  Choose a repository first before configuring deployment inputs.
                </p>
              </div>
            </div>
          </div>

          <div
            className="grid gap-3 justify-items-center text-center"
            style={{
              padding: "28px 22px",
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
            }}
          >
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 52,
                height: 52,
                borderRadius: borderRadius.circle,
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
              }}
            >
              <FolderGit2 size={22} />
            </span>
            <div className="grid gap-1.5">
              <h2 style={{ ...typography.subtitle, margin: 0, color: "var(--dashboard-text)" }}>
                No repository imported yet
              </h2>
              <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
                Go back to the import step, select one repository, then continue to this form.
              </p>
            </div>
            <Link
              href="/project/new/import?architecture=monolith"
              className="min-h-10.5 inline-flex items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "none",
                color: "#fff7ed",
                backgroundImage:
                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                ...typography.bodyStrong,
              }}
            >
              Back to import
            </Link>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section className="grid w-full">
      <article className="grid gap-5 w-full">
        <div className="flex items-center gap-3">
          <Link
            className="w-9 h-9 inline-flex items-center justify-center no-underline"
            href="/project/new/import?architecture=monolith"
            style={{
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              color: "var(--dashboard-muted-strong)",
              flexShrink: 0,
            }}
          >
              <ArrowLeft size={16} />
            </Link>
          <div className="grid gap-1">
            <h1
              className="type-title m-0"
              style={{
                color: "var(--dashboard-text)",
                ...getResponsiveTitleTypography(1280, {
                  fontSize: {
                    desktop: "clamp(28px, 4vw, 40px)",
                  },
                  lineHeight: {
                    default: 1.05,
                  },
                  letterSpacing: "-0.04em",
                }),
              }}
            >
              Deploy Monolith
            </h1>
            <p className="type-body-sm m-0" style={{ color: "var(--dashboard-muted)" }}>
              Review the imported repository, set the name, and confirm the app port.
            </p>
          </div>
        </div>

        <div
          className="grid gap-5"
          style={{
            padding: "22px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          }}
        >
          <div className="grid gap-2">
            <span
              style={{
                ...typography.caption,
                color: "var(--dashboard-muted)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Select
            </span>
            <div
              className="grid gap-3"
              style={{
                gridTemplateColumns: "minmax(0, 1fr)",
              }}
            >
              <div
                className="flex items-center gap-3"
                style={{
                  minHeight: 56,
                  padding: "0 16px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel-soft) 72%, transparent)",
                }}
              >
                <span
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: borderRadius.circle,
                    background:
                      "color-mix(in srgb, var(--dashboard-panel) 88%, white 12%)",
                    color: "var(--dashboard-text)",
                    flexShrink: 0,
                  }}
                >
                  <FolderGit2 size={16} />
                </span>
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {repositoryLabel}
                </span>
              </div>

              <label className="grid gap-1.5">
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  Branch
                </span>
                <div
                  className="flex items-center gap-2.5"
                  style={{
                    ...inputStyle,
                    minHeight: 56,
                    padding: "0 16px",
                  }}
                >
                  <GitBranch size={16} style={{ color: "var(--dashboard-muted)" }} />
                  <input
                    type="text"
                    value={branchValue}
                    placeholder={defaultBranch}
                    onChange={(event) => {
                      dispatch(setProjectSetupMonolithBranch(event.target.value));
                    }}
                    style={{
                      width: "100%",
                      border: "none",
                      outline: "none",
                      background: "transparent",
                      color: "var(--dashboard-text)",
                      padding: 0,
                      ...typography.bodySm,
                    }}
                  />
                </div>
              </label>
            </div>
          </div>

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: "minmax(0, 1fr)",
            }}
          >
            <label className="grid gap-1.5">
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Project name
              </span>
              <input
                type="text"
                value={projectName}
                placeholder={suggestProjectName(selectedRepository)}
                onChange={(event) => {
                  dispatch(setProjectSetupProjectName(event.target.value));
                  dispatch(resetProjectSetupMonolithDeployment());
                }}
                style={{
                  ...inputStyle,
                  minHeight: 58,
                }}
              />
            </label>

            <label className="grid gap-1.5">
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                App port
              </span>
              <input
                type="number"
                min={1}
                max={65535}
                value={monolithAppPort}
                placeholder="3000"
                onChange={(event) => {
                  dispatch(setProjectSetupMonolithAppPort(event.target.value));
                }}
                style={{
                  ...inputStyle,
                  minHeight: 58,
                }}
              />
            </label>
          </div>

          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{
              paddingTop: 2,
              borderTop: "1px solid var(--dashboard-border-soft)",
            }}
          >
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              {resolvedProjectName || suggestProjectName(selectedRepository)}
            </span>

            <button
              type="button"
              onClick={() => {
                dispatch(resetProjectSetupMonolithDeployment());
                router.push("/project/new/deploy?architecture=monolith");
              }}
              className="min-h-10.5 inline-flex items-center justify-center gap-2"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "none",
                color: "#fff7ed",
                backgroundImage:
                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                cursor: "pointer",
                ...typography.bodyStrong,
              }}
            >
              Deploy
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
