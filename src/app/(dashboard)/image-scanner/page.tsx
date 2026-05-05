import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const ImageScannerPageContent = dynamic(
  () =>
    import("@/components/security/ImageScannerPageContent").then(
      (mod) => mod.ImageScannerPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="image scanner"
        description="Preparing the image scanning workspace."
      />
    ),
  },
);

export default function ImageScannerPage() {
  return <ImageScannerPageContent />;
}
