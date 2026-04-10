import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInPageContent } from "@/components/auth/SignInPageContent";
import {
  createAccountRecoveryRedirectPath,
  getServerAccountLifecycle,
  getServerSession,
} from "@/lib/auth-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Sign in to the A8S Dashboard",
  description:
    "Sign in with Keycloak to access the protected Autonomous ISTAD A8S dashboard.",
  path: "/sign-in",
  keywords: [
    "A8S sign in",
    "Autonomous A8S login",
    "Keycloak login",
    "dashboard",
  ],
});

type SignInPageProps = {
  searchParams: Promise<{
    redirectTo?: string;
  }>;
};

function resolveRedirectTo(value: string | undefined) {
  if (value?.startsWith("/")) {
    return value;
  }

  return "/dashboard";
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const redirectTo = resolveRedirectTo(params.redirectTo);
  const session = await getServerSession();

  if (session) {
    const accountLifecycle = await getServerAccountLifecycle();

    if (accountLifecycle?.deactivated) {
      redirect(createAccountRecoveryRedirectPath(redirectTo));
    }

    redirect(redirectTo);
  }

  return <SignInPageContent initialRedirectTo={redirectTo} />;
}
