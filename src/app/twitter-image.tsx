import { createSeoImage, SEO_IMAGE_SIZE } from "@/lib/seoImage";

export const alt = "A8S deployment automation platform";
export const size = SEO_IMAGE_SIZE;
export const contentType = "image/png";

export default function TwitterImage() {
  return createSeoImage({
    eyebrow: "Push, Deploy, Done",
    title: "A8S for modern releases",
    description:
      "Automated deployments, GitOps workflows, live logs, rollback, and production-ready delivery in one platform.",
  });
}
