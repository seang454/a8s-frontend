import type { Metadata } from "next";
import { AccountRecoveryPageContent } from "@/components/profile/AccountRecoveryPageContent";
import { requireDeactivatedSession } from "@/lib/auth-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Recover Your A8S Account",
  description:
    "Recover a deactivated A8S account before it reaches permanent deletion.",
  path: "/account-recovery",
});

type AccountRecoveryPageProps = {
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

export default async function AccountRecoveryPage({
  searchParams,
}: AccountRecoveryPageProps) {
  const params = await searchParams;
  const redirectTo = resolveRedirectTo(params.redirectTo);
  const { session, accountLifecycle } = await requireDeactivatedSession(redirectTo);

  return (
    <AccountRecoveryPageContent
      daysUntilDeletion={accountLifecycle.daysUntilDeletion}
      displayName={session.user.name || session.user.email?.split("@")[0] || "A8S User"}
      email={session.user.email || ""}
      redirectTo={redirectTo}
      scheduledDeletionAt={accountLifecycle.scheduledDeletionAt}
    />
  );
}
