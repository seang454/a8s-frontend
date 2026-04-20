"use client";

// import { useEffect, useMemo, type CSSProperties, type ReactNode } from "react";
// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import {
//   ArrowLeft,
//   Check,
//   Rocket,
//   Sparkles,
// } from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { DatabaseProjectSetupContent } from "@/components/projects/DatabaseProjectSetupContent";
import { MonolithProjectSetupContent } from "@/components/projects/MonolithProjectSetupContent";
import { MicroserviceRepositorySelectionPageContent } from "@/components/projects/MicroserviceRepositorySelectionPageContent";
// import { architectureOptions, type ArchitectureId } from "@/data/projects/project-architecture";
import {
  selectProjectSetupArchitecture,
  // selectProjectSetupDeployTarget,
  // selectProjectSetupDraftState,
  // selectProjectSetupEntrypoint,
  // selectProjectSetupProjectName,
  // selectProjectSetupRepository,
} from "@/store/selectors/project-setup-selectors";
import {
  setProjectSetupArchitecture,
  // setProjectSetupDeployTarget,
  // setProjectSetupDraftState,
  // setProjectSetupEntrypoint,
  // setProjectSetupProjectName,
  // setProjectSetupRepository,
} from "@/store/slices/project-setup-slice";
// import { fontWeights, typography } from "@/styles/typography";
import { useEffect } from "react";
import { ArchitectureId } from "@/data/projects/project-architecture";

// const inputStyle: CSSProperties = {
//   minHeight: 50,
//   width: "100%",
//   padding: "0 14px",
//   borderRadius: 16,
//   border: "1px solid var(--dashboard-border)",
//   background:
//     "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 100%)",
//   color: "var(--dashboard-text)",
//   outline: "none",
//   boxSizing: "border-box",
//   ...typography.bodySm,
// };

// function Field({
//   label,
//   helper,
//   children,
// }: {
//   label: string;
//   helper?: string;
//   children: ReactNode;
// }) {
//   return (
//     <label
//       style={{
//         display: "grid",
//         gap: 8,
//       }}
//     >
//       <span
//         style={{
//           ...typography.caption,
//           color: "var(--dashboard-muted)",
//           textTransform: "uppercase",
//           letterSpacing: "0.08em",
//         }}
//       >
//         {label}
//       </span>
//       {children}
//       {helper ? (
//         <span
//           style={{
//             ...typography.caption,
//             color: "var(--dashboard-muted)",
//           }}
//         >
//           {helper}
//         </span>
//       ) : null}
//     </label>
//   );
// }

type NewProjectSetupPageContentProps = {
  initialArchitecture?: ArchitectureId;
};

export function NewProjectSetupPageContent({
  initialArchitecture = "microservice",
}: NewProjectSetupPageContentProps) {
  // const router = useRouter();
  const dispatch = useAppDispatch();
  const architecture = useAppSelector(selectProjectSetupArchitecture);
  // const projectName = useAppSelector(selectProjectSetupProjectName);
  // const repository = useAppSelector(selectProjectSetupRepository);
  // const deployTarget = useAppSelector(selectProjectSetupDeployTarget);
  // const entrypoint = useAppSelector(selectProjectSetupEntrypoint);
  // const draftState = useAppSelector(selectProjectSetupDraftState);

  useEffect(() => {
    dispatch(setProjectSetupArchitecture(initialArchitecture));
  }, [dispatch, initialArchitecture]);

  // const selectedArchitecture = useMemo(
  //   () => architectureOptions.find((option) => option.id === architecture) ?? architectureOptions[1],
  //   [architecture],
  // );

  if (architecture === "monolith") {
    return <MonolithProjectSetupContent />;
  }
  if (architecture === "microservice") {
    return <MicroserviceRepositorySelectionPageContent />;
  }
  if (architecture === "database") {
    return <DatabaseProjectSetupContent />;
  }

  // const isReady = projectName.trim().length > 0;

  return (
    // <section
    //   style={{
    //     display: "grid",
    //     gap: 18,
    //     width: "100%",
    //   }}
    // >
    //   <article
    //     style={{
    //       display: "grid",
    //       gap: 24,
    //       padding: "clamp(24px, 3vw, 32px)",
    //       borderRadius: 30,
    //       border: "1px solid var(--dashboard-border)",
    //       background:
    //         "radial-gradient(circle at top right, color-mix(in srgb, var(--dashboard-accent-soft) 76%, transparent) 0%, transparent 34%), radial-gradient(circle at bottom left, color-mix(in srgb, var(--dashboard-accent-soft) 60%, transparent) 0%, transparent 28%), linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, var(--dashboard-panel-soft) 100%)",
    //       boxShadow: "0 22px 40px var(--dashboard-shadow)",
    //       overflow: "hidden",
    //     }}
    //   >
    //     <div
    //       style={{
    //         display: "flex",
    //         alignItems: "flex-start",
    //         justifyContent: "space-between",
    //         gap: 24,
    //         flexWrap: "wrap",
    //       }}
    //     >
    //       <div
    //         style={{
    //           display: "grid",
    //           gap: 16,
    //           maxWidth: 760,
    //           paddingBottom: 18,
    //           borderBottom: "1px solid var(--dashboard-border-soft)",
    //           flex: 1,
    //         }}
    //       >
    //         <div
    //           style={{
    //             display: "flex",
    //             alignItems: "center",
    //             justifyContent: "space-between",
    //             gap: 16,
    //             flexWrap: "wrap",
    //           }}
    //         >
    //           <div
    //             style={{
    //               display: "flex",
    //               alignItems: "center",
    //               gap: 12,
    //             }}
    //           >
    //             <Link
    //               href="/project/new"
    //               aria-label="Back to architecture selection"
    //               style={{
    //                 width: 36,
    //                 height: 36,
    //                 borderRadius: 12,
    //                 border: "1px solid var(--dashboard-border)",
    //                 background:
    //                   "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
    //                 color: "var(--dashboard-muted-strong)",
    //                 display: "inline-flex",
    //                 alignItems: "center",
    //                 justifyContent: "center",
    //                 textDecoration: "none",
    //                 flexShrink: 0,
    //               }}
    //             >
    //               <ArrowLeft size={16} />
    //             </Link>
    //             <h1
    //               style={{
    //                 ...typography.title,
    //                 margin: 0,
    //                 color: "var(--dashboard-text)",
    //                 fontSize: "clamp(28px, 4vw, 40px)",
    //                 lineHeight: 1.05,
    //               }}
    //             >
    //               Project Setup
    //             </h1>
    //           </div>
    //             <span
    //               style={{
    //                 minHeight: 34,
    //                 padding: "0 12px",
    //                 borderRadius: 999,
    //                 border: "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
    //                 background: "var(--dashboard-accent-soft)",
    //                 color: "var(--dashboard-accent)",
    //                 display: "inline-flex",
    //                 alignItems: "center",
    //                 justifyContent: "center",
    //                 gap: 8,
    //                 width: "fit-content",
    //                 ...typography.caption,
    //                 fontWeight: fontWeights.bold,
    //                 lineHeight: 1,
    //               }}
    //             >
    //               <Sparkles size={14} />
    //               Step 2 of 2
    //             </span>
    //           </div>

    //           <p
    //             style={{
    //               ...typography.body,
    //               margin: 0,
    //               color: "var(--dashboard-muted)",
    //               maxWidth: 760,
    //             }}
    //           >
    //             You already picked the base pattern. Now add the project details you need to prepare a cleaner production handoff.
    //           </p>
    //         </div>

    //       <div
    //         style={{
    //           minWidth: "min(100%, 280px)",
    //           maxWidth: 340,
    //           display: "grid",
    //           gap: 12,
    //           padding: 18,
    //           borderRadius: 24,
    //           border: "1px solid color-mix(in srgb, var(--dashboard-accent) 20%, var(--dashboard-border) 80%)",
    //           background:
    //             "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 72%, var(--dashboard-panel) 28%) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
    //         }}
    //       >
    //         <span
    //           style={{
    //             ...typography.caption,
    //             color: "var(--dashboard-muted)",
    //             textTransform: "uppercase",
    //             letterSpacing: "0.08em",
    //           }}
    //         >
    //           Current recommendation
    //         </span>
    //         <div style={{ display: "grid", gap: 6 }}>
    //           <span
    //             style={{
    //               ...typography.bodyStrong,
    //               color: "var(--dashboard-text)",
    //               fontSize: 22,
    //             }}
    //           >
    //             {selectedArchitecture.label}
    //           </span>
    //           <span
    //             style={{
    //               ...typography.bodySm,
    //               color: "var(--dashboard-muted-strong)",
    //             }}
    //           >
    //             {selectedArchitecture.description}
    //           </span>
    //         </div>
    //         <div
    //           style={{
    //             display: "flex",
    //             flexWrap: "wrap",
    //             gap: 8,
    //           }}
    //         >
    //           {selectedArchitecture.highlights.map((item) => (
    //             <span
    //               key={item}
    //               style={{
    //                 minHeight: 32,
    //                 padding: "0 10px",
    //                 borderRadius: 999,
    //                 border: "1px solid var(--dashboard-border)",
    //                 background: "var(--dashboard-panel)",
    //                 color: "var(--dashboard-text)",
    //                 display: "inline-flex",
    //                 alignItems: "center",
    //                 justifyContent: "center",
    //                 gap: 6,
    //                 width: "fit-content",
    //                 ...typography.caption,
    //                 fontWeight: fontWeights.medium,
    //                 lineHeight: 1,
    //               }}
    //             >
    //               <Check size={12} color={selectedArchitecture.tone} />
    //               {item}
    //             </span>
    //           ))}
    //         </div>
    //       </div>
    //     </div>

    //     <div
    //       style={{
    //         display: "grid",
    //         gap: 18,
    //       }}
    //     >
    //       <div
    //         style={{
    //           display: "grid",
    //           gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
    //           gap: 14,
    //         }}
    //       >
    //         {architectureOptions.map((option) => {
    //           const active = option.id === architecture;
    //           const Icon = option.icon;

    //           return (
    //             <button
    //               key={option.id}
    //               type="button"
    //               onClick={() => dispatch(setProjectSetupArchitecture(option.id))}
    //               style={{
    //                 display: "grid",
    //                 gap: 14,
    //                 padding: "20px 18px",
    //                 borderRadius: 24,
    //                 border: `1px solid ${
    //                   active
    //                     ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
    //                     : "var(--dashboard-border)"
    //                 }`,
    //                 background: active
    //                   ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 78%, var(--dashboard-panel) 22%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
    //                   : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
    //                 boxShadow: active ? "0 18px 30px var(--dashboard-shadow)" : "none",
    //                 textAlign: "left",
    //                 cursor: "pointer",
    //               }}
    //             >
    //               <span
    //                 style={{
    //                   width: 52,
    //                   height: 52,
    //                   borderRadius: 18,
    //                   display: "grid",
    //                   placeItems: "center",
    //                   background: active
    //                     ? `linear-gradient(135deg, ${option.tone}, var(--secondary))`
    //                     : "var(--dashboard-panel)",
    //                   color: active ? "#fff7ed" : option.tone,
    //                   border: `1px solid ${
    //                     active
    //                       ? "color-mix(in srgb, #ffffff 28%, transparent)"
    //                       : "color-mix(in srgb, var(--dashboard-border) 72%, transparent)"
    //                   }`,
    //                 }}
    //               >
    //                 <Icon size={22} />
    //               </span>
    //               <div style={{ display: "grid", gap: 6 }}>
    //                 <div
    //                   style={{
    //                     display: "flex",
    //                     alignItems: "center",
    //                     justifyContent: "space-between",
    //                     gap: 10,
    //                     flexWrap: "wrap",
    //                   }}
    //                 >
    //                   <span
    //                     style={{
    //                       ...typography.bodyStrong,
    //                       color: "var(--dashboard-text)",
    //                       fontSize: 18,
    //                     }}
    //                   >
    //                     {option.label}
    //                   </span>
    //                   {option.id === "microservice" ? (
    //                     <span
    //                       style={{
    //                         minHeight: 26,
    //                         padding: "0 10px",
    //                         borderRadius: 999,
    //                         background: "var(--dashboard-accent-soft)",
    //                         color: "var(--dashboard-accent)",
    //                         display: "inline-flex",
    //                         alignItems: "center",
    //                         justifyContent: "center",
    //                         ...typography.caption,
    //                         fontWeight: fontWeights.bold,
    //                         lineHeight: 1,
    //                       }}
    //                     >
    //                       Recommended
    //                     </span>
    //                   ) : null}
    //                 </div>
    //                 <span
    //                   style={{
    //                     ...typography.caption,
    //                     color: active ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
    //                     textTransform: "uppercase",
    //                     letterSpacing: "0.08em",
    //                   }}
    //                 >
    //                   {option.kicker}
    //                 </span>
    //                 <p
    //                   style={{
    //                     ...typography.bodySm,
    //                     margin: 0,
    //                     color: "var(--dashboard-muted-strong)",
    //                   }}
    //                 >
    //                   {option.description}
    //                 </p>
    //               </div>
    //             </button>
    //           );
    //         })}
    //       </div>

    //       <div
    //         style={{
    //           display: "flex",
    //           flexWrap: "wrap",
    //           gap: 22,
    //           alignItems: "flex-start",
    //         }}
    //       >
    //         <div
    //           style={{
    //             flex: "1 1 720px",
    //             minWidth: 0,
    //             display: "grid",
    //             gap: 18,
    //             padding: "clamp(20px, 2.8vw, 26px)",
    //             borderRadius: 26,
    //             border: "1px solid var(--dashboard-border)",
    //             background:
    //               "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 95%, transparent) 100%)",
    //           }}
    //         >
    //           <div style={{ display: "grid", gap: 6 }}>
    //             <h2
    //               style={{
    //                 ...typography.bodyStrong,
    //                 margin: 0,
    //                 color: "var(--dashboard-text)",
    //                 fontSize: 22,
    //               }}
    //             >
    //               Shape the initial deployment
    //             </h2>
    //             <p
    //               style={{
    //                 ...typography.bodySm,
    //                 margin: 0,
    //                 color: "var(--dashboard-muted)",
    //               }}
    //             >
    //               Start with just the essentials. You can connect repositories, domains, and environments after this step.
    //             </p>
    //           </div>

    //           <div
    //             style={{
    //               display: "grid",
    //               gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
    //               gap: 16,
    //             }}
    //           >
    //             <Field
    //               label="Project name"
    //               helper="This becomes your main project label across the dashboard."
    //             >
    //               <input
    //                 type="text"
    //                 placeholder="shopping-pinkpink"
    //                 value={projectName}
    //                 onChange={(event) =>
    //                   dispatch(setProjectSetupProjectName(event.target.value))
    //                 }
    //                 style={inputStyle}
    //               />
    //             </Field>

    //             <Field
    //               label="Repository"
    //               helper="Owner and repo name, or leave blank until your code is ready."
    //             >
    //               <input
    //                 type="text"
    //                 placeholder="eric/shopping-pinkpink"
    //                 value={repository}
    //                 onChange={(event) =>
    //                   dispatch(setProjectSetupRepository(event.target.value))
    //                 }
    //                 style={inputStyle}
    //               />
    //             </Field>

    //             <Field label="Deploy target">
    //               <select
    //                 value={deployTarget}
    //                 onChange={(event) =>
    //                   dispatch(setProjectSetupDeployTarget(event.target.value))
    //                 }
    //                 style={inputStyle}
    //               >
    //                 <option>Web application</option>
    //                 <option>API service</option>
    //                 <option>Background worker</option>
    //                 <option>Managed database</option>
    //               </select>
    //             </Field>

    //             <Field
    //               label="Entrypoint"
    //               helper="Repository root, service folder, Dockerfile path, or image name."
    //             >
    //               <input
    //                 type="text"
    //                 placeholder="apps/web or Dockerfile"
    //                 value={entrypoint}
    //                 onChange={(event) =>
    //                   dispatch(setProjectSetupEntrypoint(event.target.value))
    //                 }
    //                 style={inputStyle}
    //               />
    //             </Field>
    //           </div>

    //           <div
    //             style={{
    //               display: "flex",
    //               alignItems: "center",
    //               justifyContent: "space-between",
    //               gap: 14,
    //               flexWrap: "wrap",
    //               paddingTop: 4,
    //             }}
    //           >
    //             <p
    //               style={{
    //                 ...typography.bodySm,
    //                 margin: 0,
    //                 color: "var(--dashboard-muted)",
    //                 maxWidth: 520,
    //               }}
    //             >
    //               {draftState === "saved"
    //                 ? "Draft saved locally. You can keep refining before you connect infra."
    //                 : draftState === "prepared"
    //                   ? "Project blueprint prepared. Next step would be wiring the real backend creation flow."
    //                   : "Pick the architecture, name the project, and keep the first setup intentionally lightweight."}
    //             </p>

    //             <div
    //               style={{
    //                 display: "flex",
    //                 alignItems: "center",
    //                 gap: 10,
    //                 flexWrap: "wrap",
    //               }}
    //             >
    //               <button
    //                 type="button"
    //                 onClick={() => dispatch(setProjectSetupDraftState("saved"))}
    //                 style={{
    //                   minHeight: 42,
    //                   padding: "0 16px",
    //                   borderRadius: 14,
    //                   border: "1px solid var(--dashboard-border)",
    //                   background: "var(--dashboard-panel)",
    //                   color: "var(--dashboard-text)",
    //                   cursor: "pointer",
    //                   ...typography.button,
    //                 }}
    //               >
    //                 Save draft
    //               </button>
    //               <button
    //                 type="button"
    //                 disabled={!isReady}
    //                 onClick={() => {
    //                   dispatch(setProjectSetupDraftState("prepared"));

    //                   if (architecture === "microservice") {
    //                     router.push("/project/new/import");
    //                   }
    //                 }}
    //                 style={{
    //                   minHeight: 42,
    //                   padding: "0 18px",
    //                   border: "none",
    //                   borderRadius: 14,
    //                   display: "inline-flex",
    //                   alignItems: "center",
    //                   justifyContent: "center",
    //                   gap: 10,
    //                   color: "#fff7ed",
    //                   backgroundImage: isReady
    //                     ? "linear-gradient(135deg, var(--primary), var(--secondary))"
    //                     : "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-muted) 42%, var(--dashboard-border) 58%), color-mix(in srgb, var(--dashboard-muted) 36%, var(--dashboard-border) 64%))",
    //                   boxShadow: isReady ? "0 12px 24px rgb(255 106 24 / 0.18)" : "none",
    //                   cursor: isReady ? "pointer" : "not-allowed",
    //                   ...typography.button,
    //                 }}
    //               >
    //                 <Rocket size={15} />
    //                 {architecture === "microservice" ? "Continue to import" : "Continue setup"}
    //               </button>
    //             </div>
    //           </div>
    //         </div>

    //         <aside
    //           style={{
    //             flex: "0 1 320px",
    //             minWidth: "min(100%, 300px)",
    //             display: "grid",
    //             gap: 16,
    //           }}
    //         >
    //           <div
    //             style={{
    //               display: "grid",
    //               gap: 12,
    //               padding: 20,
    //               borderRadius: 24,
    //               border: "1px solid var(--dashboard-border)",
    //               background:
    //                 "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
    //             }}
    //           >
    //             <span
    //               style={{
    //                 ...typography.caption,
    //                 color: "var(--dashboard-muted)",
    //                 textTransform: "uppercase",
    //                 letterSpacing: "0.08em",
    //               }}
    //             >
    //               Deployment preview
    //             </span>
    //             <div style={{ display: "grid", gap: 8 }}>
    //               <span
    //                 style={{
    //                   ...typography.bodyStrong,
    //                   color: "var(--dashboard-text)",
    //                   fontSize: 20,
    //                 }}
    //               >
    //                 {projectName.trim() || "Untitled project"}
    //               </span>
    //               <span
    //                 style={{
    //                   ...typography.bodySm,
    //                   color: "var(--dashboard-muted-strong)",
    //                 }}
    //               >
    //                 {repository.trim() || "No repository attached yet"}
    //               </span>
    //             </div>
    //             <div
    //               style={{
    //                 display: "grid",
    //                 gap: 10,
    //               }}
    //             >
    //               {[
    //                 ["Pattern", selectedArchitecture.label],
    //                 ["Target", deployTarget],
    //                 ["Entrypoint", entrypoint.trim() || "To be decided"],
    //               ].map(([label, value]) => (
    //                 <div
    //                   key={label}
    //                   style={{
    //                     display: "flex",
    //                     alignItems: "center",
    //                     justifyContent: "space-between",
    //                     gap: 12,
    //                     paddingBottom: 10,
    //                     borderBottom: "1px solid var(--dashboard-border)",
    //                   }}
    //                 >
    //                   <span
    //                     style={{
    //                       ...typography.caption,
    //                       color: "var(--dashboard-muted)",
    //                     }}
    //                   >
    //                     {label}
    //                   </span>
    //                   <span
    //                     style={{
    //                       ...typography.bodySm,
    //                       color: "var(--dashboard-text)",
    //                       textAlign: "right",
    //                     }}
    //                   >
    //                     {value}
    //                   </span>
    //                 </div>
    //               ))}
    //             </div>
    //           </div>

    //           <div
    //             style={{
    //               display: "grid",
    //               gap: 14,
    //               padding: 20,
    //               borderRadius: 24,
    //               border: "1px solid var(--dashboard-border)",
    //               background:
    //                 "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
    //             }}
    //           >
    //             <span
    //               style={{
    //                 ...typography.caption,
    //                 color: "var(--dashboard-muted)",
    //                 textTransform: "uppercase",
    //                 letterSpacing: "0.08em",
    //               }}
    //             >
    //               What happens next
    //             </span>
    //             {[
    //               "Connect the repository or image source.",
    //               "Pick environments like production or preview.",
    //               "Add domains, secrets, and alert routing after creation.",
    //             ].map((step, index) => (
    //               <div
    //                 key={step}
    //                 style={{
    //                   display: "grid",
    //                   gridTemplateColumns: "28px minmax(0, 1fr)",
    //                   gap: 12,
    //                   alignItems: "flex-start",
    //                 }}
    //               >
    //                 <span
    //                   style={{
    //                     width: 28,
    //                     height: 28,
    //                     borderRadius: 999,
    //                     display: "inline-flex",
    //                     alignItems: "center",
    //                     justifyContent: "center",
    //                     background: "var(--dashboard-accent-soft)",
    //                     color: "var(--dashboard-accent)",
    //                     ...typography.caption,
    //                     fontWeight: fontWeights.bold,
    //                     lineHeight: 1,
    //                   }}
    //                 >
    //                   {index + 1}
    //                 </span>
    //                 <span
    //                   style={{
    //                     ...typography.bodySm,
    //                     color: "var(--dashboard-text)",
    //                     paddingTop: 4,
    //                   }}
    //                 >
    //                   {step}
    //                 </span>
    //               </div>
    //             ))}
    //           </div>
    //         </aside>
    //       </div>
    //     </div>
    //   </article>
    // </section>
    <MicroserviceRepositorySelectionPageContent />
  );
}
