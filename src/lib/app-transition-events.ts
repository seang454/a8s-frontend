"use client";

export type AppTransitionKind = "dashboard" | "sign-out";

export const APP_TRANSITION_EVENT = "a8s:app-transition";

export type AppTransitionEventDetail = {
  kind: AppTransitionKind;
};

export function announceAppTransition(kind: AppTransitionKind) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<AppTransitionEventDetail>(APP_TRANSITION_EVENT, {
      detail: { kind },
    }),
  );
}
