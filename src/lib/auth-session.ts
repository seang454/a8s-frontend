import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";

export function createSignInRedirectPath(redirectTo = "/dashboard") {
  const params = new URLSearchParams({
    redirectTo,
  });

  return `/sign-in?${params.toString()}`;
}

export async function getServerSession() {
  return getAuth().api.getSession({
    headers: await headers(),
  });
}

export async function requireSession(redirectTo = "/dashboard") {
  const session = await getServerSession();

  if (!session) {
    redirect(createSignInRedirectPath(redirectTo));
  }

  return session;
}
