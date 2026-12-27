"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const githubAppReturnStorageKey = "a8s:github-app-return-url";

function resolveStoredReturnPath(value: string | null) {
  if (!value?.startsWith("/")) {
    return null;
  }

  return value;
}

function resolveFallbackReturnPath(searchParams: URLSearchParams) {
  const architecture = searchParams.get("architecture");

  if (architecture === "monolith") {
    return "/project/new/import?architecture=monolith&provider=github";
  }

  return "/project/new/setup?architecture=microservice&provider=github";
}

function buildReturnUrl(returnPath: string, searchParams: URLSearchParams) {
  const [pathname, query = ""] = returnPath.split("?");
  const nextSearchParams = new URLSearchParams(query);

  for (const key of ["installation_id", "setup_action", "state"]) {
    const value = searchParams.get(key);
    if (value) {
      nextSearchParams.set(key, value);
    }
  }

  nextSearchParams.set("provider", "github");

  const nextQuery = nextSearchParams.toString();
  return nextQuery ? `${pathname}?${nextQuery}` : pathname;
}

export function GithubAppCallbackPageContent() {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    let active = true;
    const installationId = searchParams.get("installation_id");
    const storedReturnPath = resolveStoredReturnPath(
      window.sessionStorage.getItem(githubAppReturnStorageKey),
    );

    window.sessionStorage.removeItem(githubAppReturnStorageKey);

    const finalize = async () => {
      if (installationId) {
        await fetch("/api/git-integrations/github", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            installationId,
            accessLevel: "private",
          }),
        }).catch(() => null);
      }
      if (!active) return;
      const returnPath = storedReturnPath ?? (searchParams.get("architecture") ? resolveFallbackReturnPath(searchParams) : "/profile");
      router.replace(buildReturnUrl(returnPath, searchParams));
    };

    void finalize();
    return () => {
      active = false;
    };
  }, [router, searchParams]);

  return (
    <RouteLoader
      title={t("finishing GitHub connection")}
      description={t("Taking you back to your project setup.")}
    />
  );
}
