"use client";

import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Rocket,
  Sparkles,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { MonolithProjectSetupContent } from "@/components/projects/MonolithProjectSetupContent";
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
import { typography } from "@/styles/typography";

const inputStyle: CSSProperties = {
  minHeight: 50,
  width: "100%",
  padding: "0 14px",
  borderRadius: 16,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 100%)",
  color: "var(--dashboard-text)",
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
    <label className="grid gap-2"
    >
      <span className="type-caption uppercase"
        style={{
          color: "var(--dashboard-muted)",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      {children}
      {helper ? (
        <span className="type-caption"
          style={{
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

  const selectedArchitecture = useMemo(
    () => architectureOptions.find((option) => option.id === architecture) ?? architectureOptions[1],
    [architecture],
  );

  if (architecture === "monolith") {
    return <MonolithProjectSetupContent />;
  }

  const isReady = projectName.trim().length > 0;

  return (
    <section className="grid gap-4.5 w-full"
    >
      <article className="grid gap-6 rounded-[30px] overflow-hidden"
        style={{
          padding: "clamp(24px, 3vw, 32px)",
          border: "1px solid var(--dashboard-border)",
          background:
            "radial-gradient(circle at top right, color-mix(in srgb, var(--dashboard-accent-soft) 76%, transparent) 0%, transparent 34%), radial-gradient(circle at bottom left, color-mix(in srgb, var(--dashboard-accent-soft) 60%, transparent) 0%, transparent 28%), linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow: "0 22px 40px var(--dashboard-shadow)",
        }}
      >
        <div className="flex items-start justify-between gap-6 flex-wrap"
        >
          <div className="grid gap-4 max-w-[760px] pb-4.5"
            style={{
              borderBottom: "1px solid var(--dashboard-border-soft)",
              flex: 1,
            }}
          >
            <div className="flex items-center justify-between gap-4 flex-wrap"
            >
              <div className="flex items-center gap-3"
              >
                <Link className="w-9 h-9 rounded-[12px] inline-flex items-center justify-center no-underline"
                  href="/project/new"
                  aria-label="Back to architecture selection"
                  style={{
                    border: "1px solid var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                    color: "var(--dashboard-muted-strong)",
                    flexShrink: 0,
                  }}
                >
                  <ArrowLeft size={16} />
                </Link>
                <h1 className="type-title m-0"
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: "clamp(28px, 4vw, 40px)",
                    lineHeight: 1.05,
                  }}
                >
                  Project Setup
                </h1>
              </div>
                <span className="min-h-[34px] rounded-full inline-flex items-center justify-center gap-2 type-caption weight-bold"
                  style={{
                    padding: "0 12px",
                    border: "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
                    background: "var(--dashboard-accent-soft)",
                    color: "var(--dashboard-accent)",
                    width: "fit-content",
                    lineHeight: 1,
                  }}
                >
                  <Sparkles size={14} />
                  Step 2 of 2
                </span>
              </div>

              <p className="type-body m-0 max-w-[760px]"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                You already picked the base pattern. Now add the project details you need to prepare a cleaner production handoff.
              </p>
            </div>

          <div className="min-w-[min(100%,280px)] max-w-[340px] grid gap-3 p-4.5 rounded-[24px]"
            style={{
              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 20%, var(--dashboard-border) 80%)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 72%, var(--dashboard-panel) 28%) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
            }}
          >
            <span className="type-caption uppercase"
              style={{
                color: "var(--dashboard-muted)",
                letterSpacing: "0.08em",
              }}
            >
              Current recommendation
            </span>
            <div className="grid gap-1.5">
              <span className="type-body-strong"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 22,
                }}
              >
                {selectedArchitecture.label}
              </span>
              <span className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                {selectedArchitecture.description}
              </span>
            </div>
            <div className="flex flex-wrap gap-2"
            >
              {selectedArchitecture.highlights.map((item) => (
                <span className="min-h-8 rounded-full inline-flex items-center justify-center gap-1.5 type-caption weight-medium"
                  key={item}
                  style={{
                    padding: "0 10px",
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    width: "fit-content",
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

        <div className="grid gap-4.5"
        >
          <div className="grid gap-3.5"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
            {architectureOptions.map((option) => {
              const active = option.id === architecture;
              const Icon = option.icon;

              return (
                <button className="grid gap-3.5 rounded-[24px] text-left cursor-pointer"
                  key={option.id}
                  type="button"
                  onClick={() => dispatch(setProjectSetupArchitecture(option.id))}
                  style={{
                    padding: "20px 18px",
                    border: `1px solid ${
                      active
                        ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                        : "var(--dashboard-border)"
                    }`,
                    background: active
                      ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 78%, var(--dashboard-panel) 22%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
                      : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
                    boxShadow: active ? "0 18px 30px var(--dashboard-shadow)" : "none",
                  }}
                >
                  <span className="w-13 h-13 rounded-[18px] grid"
                    style={{
                      placeItems: "center",
                      background: active
                        ? `linear-gradient(135deg, ${option.tone}, var(--secondary))`
                        : "var(--dashboard-panel)",
                      color: active ? "#fff7ed" : option.tone,
                      border: `1px solid ${
                        active
                          ? "color-mix(in srgb, #ffffff 28%, transparent)"
                          : "color-mix(in srgb, var(--dashboard-border) 72%, transparent)"
                      }`,
                    }}
                  >
                    <Icon size={22} />
                  </span>
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between gap-2.5 flex-wrap"
                    >
                      <span className="type-body-strong"
                        style={{
                          color: "var(--dashboard-text)",
                          fontSize: 18,
                        }}
                      >
                        {option.label}
                      </span>
                      {option.id === "microservice" ? (
                        <span className="min-h-[26px] rounded-full inline-flex items-center justify-center type-caption weight-bold"
                          style={{
                            padding: "0 10px",
                            background: "var(--dashboard-accent-soft)",
                            color: "var(--dashboard-accent)",
                            lineHeight: 1,
                          }}
                        >
                          Recommended
                        </span>
                      ) : null}
                    </div>
                    <span className="type-caption uppercase"
                      style={{
                        color: active ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
                        letterSpacing: "0.08em",
                      }}
                    >
                      {option.kicker}
                    </span>
                    <p className="type-body-sm m-0"
                      style={{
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

          <div className="flex flex-wrap gap-5.5 items-start"
          >
            <div className="min-w-0 grid gap-4.5 rounded-[26px]"
              style={{
                flex: "1 1 720px",
                padding: "clamp(20px, 2.8vw, 26px)",
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 95%, transparent) 100%)",
              }}
            >
              <div className="grid gap-1.5">
                <h2 className="type-body-strong m-0"
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 22,
                  }}
                >
                  Shape the initial deployment
                </h2>
                <p className="type-body-sm m-0"
                  style={{
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Start with just the essentials. You can connect repositories, domains, and environments after this step.
                </p>
              </div>

              <div className="grid gap-4"
                style={{
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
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
                  <select
                    value={deployTarget}
                    onChange={(event) =>
                      dispatch(setProjectSetupDeployTarget(event.target.value))
                    }
                    style={inputStyle}
                  >
                    <option>Web application</option>
                    <option>API service</option>
                    <option>Background worker</option>
                    <option>Managed database</option>
                  </select>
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

              <div className="flex items-center justify-between gap-3.5 flex-wrap pt-1"
              >
                <p className="type-body-sm m-0 max-w-[520px]"
                  style={{
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {draftState === "saved"
                    ? "Draft saved locally. You can keep refining before you connect infra."
                    : draftState === "prepared"
                      ? "Project blueprint prepared. Next step would be wiring the real backend creation flow."
                      : "Pick the architecture, name the project, and keep the first setup intentionally lightweight."}
                </p>

                <div className="flex items-center gap-2.5 flex-wrap"
                >
                  <button className="min-h-[42px] rounded-[14px] cursor-pointer type-button"
                    type="button"
                    onClick={() => dispatch(setProjectSetupDraftState("saved"))}
                    style={{
                      padding: "0 16px",
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                    }}
                  >
                    Save draft
                  </button>
                  <button className="min-h-[42px] rounded-[14px] inline-flex items-center justify-center gap-2.5 type-button"
                    type="button"
                    disabled={!isReady}
                    onClick={() => dispatch(setProjectSetupDraftState("prepared"))}
                    style={{
                      padding: "0 18px",
                      border: "none",
                      color: "#fff7ed",
                      backgroundImage: isReady
                        ? "linear-gradient(135deg, var(--primary), var(--secondary))"
                        : "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-muted) 42%, var(--dashboard-border) 58%), color-mix(in srgb, var(--dashboard-muted) 36%, var(--dashboard-border) 64%))",
                      boxShadow: isReady ? "0 12px 24px rgb(255 106 24 / 0.18)" : "none",
                      cursor: isReady ? "pointer" : "not-allowed",
                    }}
                  >
                    <Rocket size={15} />
                    Continue setup
                  </button>
                </div>
              </div>
            </div>

            <aside className="min-w-[min(100%,300px)] grid gap-4"
              style={{
                flex: "0 1 320px",
              }}
            >
              <div className="grid gap-3 p-5 rounded-[24px]"
                style={{
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
                }}
              >
                <span className="type-caption uppercase"
                  style={{
                    color: "var(--dashboard-muted)",
                    letterSpacing: "0.08em",
                  }}
                >
                  Deployment preview
                </span>
                <div className="grid gap-2">
                  <span className="type-body-strong"
                    style={{
                      color: "var(--dashboard-text)",
                      fontSize: 20,
                    }}
                  >
                    {projectName.trim() || "Untitled project"}
                  </span>
                  <span className="type-body-sm"
                    style={{
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    {repository.trim() || "No repository attached yet"}
                  </span>
                </div>
                <div className="grid gap-2.5"
                >
                  {[
                    ["Pattern", selectedArchitecture.label],
                    ["Target", deployTarget],
                    ["Entrypoint", entrypoint.trim() || "To be decided"],
                  ].map(([label, value]) => (
                    <div className="flex items-center justify-between gap-3 pb-2.5"
                      key={label}
                      style={{
                        borderBottom: "1px solid var(--dashboard-border)",
                      }}
                    >
                      <span className="type-caption"
                        style={{
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        {label}
                      </span>
                      <span className="type-body-sm text-right"
                        style={{
                          color: "var(--dashboard-text)",
                        }}
                      >
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-3.5 p-5 rounded-[24px]"
                style={{
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
                }}
              >
                <span className="type-caption uppercase"
                  style={{
                    color: "var(--dashboard-muted)",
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
                  <div className="grid gap-3 items-start"
                    key={step}
                    style={{
                      gridTemplateColumns: "28px minmax(0, 1fr)",
                    }}
                  >
                    <span className="w-7 h-7 rounded-full inline-flex items-center justify-center type-caption weight-bold"
                      style={{
                        background: "var(--dashboard-accent-soft)",
                        color: "var(--dashboard-accent)",
                        lineHeight: 1,
                      }}
                    >
                      {index + 1}
                    </span>
                    <span className="type-body-sm pt-1"
                      style={{
                        color: "var(--dashboard-text)",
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
