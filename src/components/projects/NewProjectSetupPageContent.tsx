"use client";

import dynamic from "next/dynamic";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Rocket,
  Sparkles,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { architectureOptions, type ArchitectureId } from "@/data/projects/project-architecture";
import {
  selectProjectSetupArchitecture,
  selectProjectSetupDeployTarget,
  selectProjectSetupDraftState,
  selectProjectSetupEntrypoint,
  selectProjectSetupProjectName,
  selectProjectSetupRepository,
} from "@/store/selectors/project-setup-selectors";
import {
  setProjectSetupArchitecture,
  setProjectSetupDeployTarget,
  setProjectSetupDraftState,
  setProjectSetupEntrypoint,
  setProjectSetupProjectName,
  setProjectSetupRepository,
} from "@/store/slices/project-setup-slice";
import { fontWeights, typography } from "@/styles/typography";
import { useEffect } from "react";

const MonolithProjectConfigPageContent = dynamic(
  () =>
    import("@/components/projects/MonolithProjectConfigPageContent").then(
      (mod) => mod.MonolithProjectConfigPageContent,
    ),
  { ssr: false },
);

const MicroserviceRepositorySelectionPageContent = dynamic(
  () =>
    import("@/components/projects/MicroserviceRepositorySelectionPageContent").then(
      (mod) => mod.MicroserviceRepositorySelectionPageContent,
    ),
  { ssr: false },
);

const DatabaseProjectSetupContent = dynamic(
  () =>
    import("@/components/projects/DatabaseProjectSetupContent").then(
      (mod) => mod.DatabaseProjectSetupContent,
    ),
  { ssr: false },
);

const inputStyle: CSSProperties = {
  minHeight: 50,
  width: "100%",
  padding: "0 14px",
  borderRadius: 14,
  border: "1px solid var(--form-input-border)",
  background: "var(--form-input-bg)",
  color: "var(--app-text)",
  outline: "none",
  boxSizing: "border-box",
  ...typography.bodySm,
};

function Field({
  label,
  helper,
  children,
}: {
  label: string;
  helper?: string;
  children: ReactNode;
}) {
  return (
    <label
      style={{
        display: "grid",
        gap: 8,
      }}
    >
      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      {children}
      {helper ? (
        <span
          style={{
            ...typography.caption,
            color: "var(--dashboard-muted)",
          }}
        >
          {helper}
        </span>
      ) : null}
    </label>
  );
}

type NewProjectSetupPageContentProps = {
  initialArchitecture?: ArchitectureId;
};

export function NewProjectSetupPageContent({
  initialArchitecture = "microservice",
}: NewProjectSetupPageContentProps) {
  // const router = useRouter();
  const dispatch = useAppDispatch();
  const architecture = useAppSelector(selectProjectSetupArchitecture);
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const repository = useAppSelector(selectProjectSetupRepository);
  const deployTarget = useAppSelector(selectProjectSetupDeployTarget);
  const entrypoint = useAppSelector(selectProjectSetupEntrypoint);
  const draftState = useAppSelector(selectProjectSetupDraftState);

  useEffect(() => {
    dispatch(setProjectSetupArchitecture(initialArchitecture));
  }, [dispatch, initialArchitecture]);

  const effectiveArchitecture = architecture === initialArchitecture ? architecture : initialArchitecture;

  const selectedArchitecture = useMemo(
    () => architectureOptions.find((option) => option.id === effectiveArchitecture) ?? architectureOptions[1],
    [effectiveArchitecture],
  );

  if (effectiveArchitecture === "monolith") {
    return <MonolithProjectConfigPageContent />;
  }
  if (effectiveArchitecture === "microservice") {
    return <MicroserviceRepositorySelectionPageContent />;
  }
  if (effectiveArchitecture === "database") {
    return <DatabaseProjectSetupContent />;
  }


  const isReady = projectName.trim().length > 0;

  return (
    <section
      style={{
        display: "grid",
        gap: 18,
        width: "100%",
      }}
    >
      <article
        className="a8s-glass-card rounded-[24px]"
        style={{
          display: "grid",
          gap: 24,
          padding: "clamp(24px, 3vw, 32px)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "grid",
              gap: 16,
              maxWidth: 760,
              paddingBottom: 18,
              borderBottom: "1px solid var(--dashboard-border-soft)",
              flex: 1,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <Link
                  href="/project/new"
                  aria-label="Back to architecture selection"
                  className="a8s-btn-glass h-9 w-9 shrink-0 no-underline"
                >
                  <ArrowLeft size={16} />
                </Link>
                <h1
                  style={{
                    ...typography.title,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: "clamp(28px, 4vw, 40px)",
                    lineHeight: 1.05,
                  }}
                >
                  Project Setup
                </h1>
              </div>
                <span
                  className="a8s-glass-tray rounded-full"
                  style={{
                    minHeight: 34,
                    padding: "0 12px",
                    color: "var(--dashboard-accent)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    width: "fit-content",
                    ...typography.caption,
                    fontWeight: fontWeights.bold,
                    lineHeight: 1,
                  }}
                >
                  <Sparkles size={14} />
                  Step 2 of 2
                </span>
              </div>

              <p
                style={{
                  ...typography.body,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                  maxWidth: 760,
                }}
              >
                You already picked the base pattern. Now add the project details you need to prepare a cleaner production handoff.
              </p>
            </div>

          <div
            className="a8s-glass-subcard rounded-[16px]"
            style={{
              minWidth: "min(100%, 280px)",
              maxWidth: 340,
              display: "grid",
              gap: 12,
              padding: 18,
            }}
          >
            <span
              style={{
                ...typography.caption,
                color: "var(--dashboard-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Current recommendation
            </span>
            <div style={{ display: "grid", gap: 6 }}>
              <span
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 22,
                }}
              >
                {selectedArchitecture.label}
              </span>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                {selectedArchitecture.description}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              {selectedArchitecture.highlights.map((item) => (
                <span
                  key={item}
                  className="a8s-glass-tray rounded-full"
                  style={{
                    minHeight: 32,
                    padding: "0 10px",
                    color: "var(--dashboard-text)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    width: "fit-content",
                    ...typography.caption,
                    fontWeight: fontWeights.medium,
                    lineHeight: 1,
                  }}
                >
                  <Check size={12} color={selectedArchitecture.tone} />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gap: 18,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              gap: 14,
            }}
          >
            {architectureOptions.map((option) => {
              const active = option.id === architecture;
              const Icon = option.icon;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => dispatch(setProjectSetupArchitecture(option.id))}
                  className={`rounded-[16px] transition-all ${
                    active
                      ? "a8s-glass-elevated ring-2 ring-(--primary)/45"
                      : "a8s-glass-subcard hover:ring-1 hover:ring-(--app-border-strong)"
                  }`}
                  style={{
                    display: "grid",
                    gap: 14,
                    padding: "20px 18px",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span
                    className={`rounded-[14px] ${active ? "" : "a8s-glass-tray"}`}
                    style={{
                      width: 52,
                      height: 52,
                      display: "grid",
                      placeItems: "center",
                      background: active
                        ? `linear-gradient(135deg, ${option.tone}, var(--secondary))`
                        : undefined,
                      color: active ? "#ffffff" : option.tone,
                      border: active
                        ? "1px solid rgb(255 255 255 / 0.24)"
                        : undefined,
                    }}
                  >
                    <Icon size={22} />
                  </span>
                  <div style={{ display: "grid", gap: 6 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          ...typography.bodyStrong,
                          color: "var(--dashboard-text)",
                          fontSize: 18,
                        }}
                      >
                        {option.label}
                      </span>
                      {option.id === "microservice" ? (
                        <span
                          style={{
                            minHeight: 26,
                            padding: "0 10px",
                            borderRadius: 999,
                            background: "var(--dashboard-accent-soft)",
                            color: "var(--dashboard-accent)",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                            lineHeight: 1,
                          }}
                        >
                          Recommended
                        </span>
                      ) : null}
                    </div>
                    <span
                      style={{
                        ...typography.caption,
                        color: active ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                      }}
                    >
                      {option.kicker}
                    </span>
                    <p
                      style={{
                        ...typography.bodySm,
                        margin: 0,
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      {option.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 22,
              alignItems: "flex-start",
            }}
          >
            <div
              className="a8s-glass-subcard rounded-[20px]"
              style={{
                flex: "1 1 720px",
                minWidth: 0,
                display: "grid",
                gap: 18,
                padding: "clamp(20px, 2.8vw, 26px)",
              }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                <h2
                  style={{
                    ...typography.bodyStrong,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: 22,
                  }}
                >
                  Shape the initial deployment
                </h2>
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Start with just the essentials. You can connect repositories, domains, and environments after this step.
                </p>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                  gap: 16,
                }}
              >
                <Field
                  label="Project name"
                  helper="This becomes your main project label across the dashboard."
                >
                  <input
                    type="text"
                    placeholder="shopping-pinkpink"
                    value={projectName}
                    onChange={(event) =>
                      dispatch(setProjectSetupProjectName(event.target.value))
                    }
                    style={inputStyle}
                  />
                </Field>

                <Field
                  label="Repository"
                  helper="Owner and repo name, or leave blank until your code is ready."
                >
                  <input
                    type="text"
                    placeholder="eric/shopping-pinkpink"
                    value={repository}
                    onChange={(event) =>
                      dispatch(setProjectSetupRepository(event.target.value))
                    }
                    style={inputStyle}
                  />
                </Field>

                <Field label="Deploy target">
                  <SearchableSelect
                    value={deployTarget}
                    onChange={(val) => dispatch(setProjectSetupDeployTarget(val))}
                    searchable={false}
                    options={[
                      { value: "Web application", label: "Web application" },
                      { value: "API service", label: "API service" },
                      { value: "Background worker", label: "Background worker" },
                      { value: "Managed database", label: "Managed database" },
                    ]}
                  />
                </Field>

                <Field
                  label="Entrypoint"
                  helper="Repository root, service folder, Dockerfile path, or image name."
                >
                  <input
                    type="text"
                    placeholder="apps/web or Dockerfile"
                    value={entrypoint}
                    onChange={(event) =>
                      dispatch(setProjectSetupEntrypoint(event.target.value))
                    }
                    style={inputStyle}
                  />
                </Field>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  flexWrap: "wrap",
                  paddingTop: 4,
                }}
              >
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                    maxWidth: 520,
                  }}
                >
                  {draftState === "saved"
                    ? "Draft saved locally. You can keep refining before you connect infra."
                    : draftState === "prepared"
                      ? "Project blueprint prepared. Next step would be wiring the real backend creation flow."
                      : "Pick the architecture, name the project, and keep the first setup intentionally lightweight."}
                </p>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => dispatch(setProjectSetupDraftState("saved"))}
                    className="a8s-btn-glass min-h-[42px] px-4"
                    style={{
                      ...typography.button,
                    }}
                  >
                    Save draft
                  </button>
                  <button
                    type="button"
                    disabled={!isReady}
                    onClick={() => {
                      dispatch(setProjectSetupDraftState("prepared"));

                      // if (architecture === "microservice") {
                      //   router.push("/project/new/import");
                      // }
                    }}
                    className="a8s-btn-primary min-h-[42px] px-[18px] disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                      ...typography.button,
                    }}
                  >
                    <Rocket size={15} />
                    {/* {architecture === "microservice" ? "Continue to import" : "Continue setup"} */}
                  </button>
                </div>
              </div>
            </div>

            <aside
              style={{
                flex: "0 1 320px",
                minWidth: "min(100%, 300px)",
                display: "grid",
                gap: 16,
              }}
            >
              <div
                className="a8s-glass-subcard rounded-[16px]"
                style={{
                  display: "grid",
                  gap: 12,
                  padding: 20,
                }}
              >
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  Deployment preview
                </span>
                <div style={{ display: "grid", gap: 8 }}>
                  <span
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      fontSize: 20,
                    }}
                  >
                    {projectName.trim() || "Untitled project"}
                  </span>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    {repository.trim() || "No repository attached yet"}
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gap: 10,
                  }}
                >
                  {[
                    ["Pattern", selectedArchitecture.label],
                    ["Target", deployTarget],
                    ["Entrypoint", entrypoint.trim() || "To be decided"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        paddingBottom: 10,
                        borderBottom: "1px solid var(--dashboard-border)",
                      }}
                    >
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        {label}
                      </span>
                      <span
                        style={{
                          ...typography.bodySm,
                          color: "var(--dashboard-text)",
                          textAlign: "right",
                        }}
                      >
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="a8s-glass-subcard rounded-[16px]"
                style={{
                  display: "grid",
                  gap: 14,
                  padding: 20,
                }}
              >
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  What happens next
                </span>
                {[
                  "Connect the repository or image source.",
                  "Pick environments like production or preview.",
                  "Add domains, secrets, and alert routing after creation.",
                ].map((step, index) => (
                  <div
                    key={step}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "28px minmax(0, 1fr)",
                      gap: 12,
                      alignItems: "flex-start",
                    }}
                  >
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 999,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "var(--dashboard-accent-soft)",
                        color: "var(--dashboard-accent)",
                        ...typography.caption,
                        fontWeight: fontWeights.bold,
                        lineHeight: 1,
                      }}
                    >
                      {index + 1}
                    </span>
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-text)",
                        paddingTop: 4,
                      }}
                    >
                      {step}
                    </span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </article>
    </section>

  );
}
