import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const ImageScannerPageContent = dynamic(
  () =>
    import("@/components/security/ImageScannerPageContent").then(
      (mod) => mod.ImageScannerPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="image scanner"
        description="Preparing the image scanning workspace."
      />
    ),
  },
);

export default function ImageScannerPage() {
  return <ImageScannerPageContent />;
}
