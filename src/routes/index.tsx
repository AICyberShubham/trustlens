import { createFileRoute, Link } from "@tanstack/react-router";
import { FileAudio, FileImage, FileVideo } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TruthLens AI — Detect Deepfakes and Synthetic Media" },
      {
        name: "description",
        content:
          "Deepfake and synthetic media detection for images, video, and audio with explainable trust scores.",
      },
      { property: "og:title", content: "TruthLens AI — Detect Deepfakes and Synthetic Media" },

      {
        property: "og:description",
        content:
          "Deepfake and synthetic media detection for images, video, and audio.",
      },
    ],
  }),
  component: Home,
});

const formats = [
  { icon: FileImage, title: "Images", text: "Looks for editing and generation artefacts." },
  { icon: FileVideo, title: "Video", text: "Reviews one representative frame from the clip." },
  { icon: FileAudio, title: "Audio", text: "Listens for signs of synthetic or cloned speech." },
];

const steps = ["Upload a file", "The model reviews it", "Read the score and reasons"];

function Home() {
  return (
    <div className="mx-auto max-w-5xl px-6">
      <section className="py-20">
        <p className="neo mb-6 inline-block px-3 py-1 font-mono text-xs uppercase">Media verification</p>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
          Check whether a file has been manipulated
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          TruthLens reviews images, video and audio, then explains what it found. Treat the score as
          a guide, not as proof.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/upload" className="neo-btn bg-primary text-primary-foreground">
            Verify a file
          </Link>
          <Link to="/about" className="neo-btn bg-accent">
            How it works
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {formats.map(({ icon: Icon, title, text }) => (
          <div key={title} className="neo p-6">
            <Icon className="h-5 w-5 text-primary" aria-hidden />
            <h2 className="mt-4 font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>

      <ol className="my-16 grid gap-6 border-t-2 border-border pt-8 md:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step} className="text-sm font-medium">
            <span className="mr-2 text-muted-foreground">{i + 1}.</span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}
