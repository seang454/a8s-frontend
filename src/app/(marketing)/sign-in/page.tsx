import type { Metadata } from "next";
import { SignInPageContent } from "@/components/auth/SignInPageContent";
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

export default function SignInPage() {
  return <SignInPageContent />;
}
