import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence } from "framer-motion";

import { DropZone } from "@/features/verification/components/DropZone";
import { ScanProgress } from "@/features/verification/components/ScanProgress";
import { useVerification } from "@/features/verification/hooks/useVerification";

export const Route = createFileRoute("/upload")({
  head: () => ({
    meta: [
      { title: "Verify a file — TruthLens AI" },
      {
        name: "description",
        content: "Upload an image, video, or audio file to run the TruthLens Trust Engine.",
      },
    ],
  }),
  component: UploadPage,
});

function UploadPage() {
  const { file, stages, stageIndex, isScanning, error, startAnalysis } = useVerification();

  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16">
      <header className="text-center">
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">Verify a file</h1>
        <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
          Upload an image, video, or audio file. Each check runs through an explainable pipeline
          and returns a clear result.
        </p>
      </header>


      <AnimatePresence mode="wait">
        {isScanning && file ? (
          <ScanProgress
            key="scan"
            fileName={file.name}
            stages={stages}
            stageIndex={stageIndex}
          />
        ) : (
          <DropZone key="drop" onFile={startAnalysis} error={error} />
        )}
      </AnimatePresence>
    </section>
  );
}
