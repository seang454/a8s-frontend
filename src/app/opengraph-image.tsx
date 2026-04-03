import { createSeoImage, SEO_IMAGE_SIZE } from "@/lib/seoImage";

export const alt = "A8S deployment automation platform";
export const size = SEO_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createSeoImage({
    eyebrow: "Deployment Automation",
    title: "Push, Deploy, Done.",
    description:
      "Production-grade GitOps, Kubernetes delivery, release visibility, and safer deploy workflows with A8S.",
  });
}
