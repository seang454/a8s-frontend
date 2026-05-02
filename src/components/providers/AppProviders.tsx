"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { LocaleProvider } from "@/components/providers/LocaleProvider";
import { SessionHeartbeat } from "@/components/providers/SessionHeartbeat";
import { SessionWorkspaceBootstrap } from "@/components/providers/SessionWorkspaceBootstrap";
import { ThemeProvider } from "@/components/theme";
import { ReduxProvider } from "@/store/provider";
import type { AppLocale } from "@/types/i18n";
import type { ThemeMode } from "@/types/theme";

export function AppProviders({
  children,
  initialLocale,
  initialTheme,
}: {
  children: ReactNode;
  initialLocale: AppLocale;
  initialTheme: ThemeMode;
}) {
  return (
    <ReduxProvider>
      <LocaleProvider initialLocale={initialLocale}>
        <ThemeProvider initialTheme={initialTheme}>
          {children}
          <SessionHeartbeat />
          <SessionWorkspaceBootstrap />
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </LocaleProvider>
    </ReduxProvider>
  );
}
