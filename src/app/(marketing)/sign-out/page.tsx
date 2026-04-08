import type { Metadata } from "next";
import { SignOutPageContent } from "@/components/auth/SignOutPageContent";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Signing Out of A8S",
  description: "Finishing secure sign-out from Autonomous ISTAD A8S.",
  path: "/sign-out",
  keywords: [
    "A8S sign out",
    "Autonomous A8S logout",
    "Keycloak logout",
  ],
});

export default function SignOutPage() {
  return <SignOutPageContent />;
}
