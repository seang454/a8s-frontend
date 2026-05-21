"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RouteLoader } from "@/components/loading/RouteLoader";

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
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const storedReturnPath = resolveStoredReturnPath(
      window.sessionStorage.getItem(githubAppReturnStorageKey),
    );

    window.sessionStorage.removeItem(githubAppReturnStorageKey);

    const returnPath = storedReturnPath ?? resolveFallbackReturnPath(searchParams);
    router.replace(buildReturnUrl(returnPath, searchParams));
  }, [router, searchParams]);

  return (
    <RouteLoader
      title="finishing GitHub connection"
      description="Taking you back to your project setup."
    />
  );
}
