import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { motion } from "framer-motion";
import { AlertCircle, AudioLines, Image as ImageIcon, Lock, ShieldCheck, UploadCloud, Video } from "lucide-react";

interface DropZoneProps {
  onFile: (file: File) => void;
  error?: string | null;
}

/**
 * Standalone drop zone. It only knows how to hand a File to its parent —
 * validation, encoding, and analysis all live outside.
 */
export function DropZone({ onFile, error }: DropZoneProps) {
  const [isDragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  const handleBrowse = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
    event.target.value = "";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      className={`mt-10 rounded-xl border-2 border-dashed p-10 sm:p-16 text-center transition-all relative overflow-hidden ${
        isDragActive
          ? "border-cyber-blue bg-cyber-blue/[0.06] scale-[1.01]"
          : "border-border/70 bg-white/[0.015] hover:border-border"
      }`}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 0%, oklch(0.55 0.20 260 / 0.15), transparent 70%)",
        }}
      />
      <div className="relative">
        <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 rounded-2xl blur-2xl opacity-70" style={{ background: "var(--gradient-cyber)" }} />
          <div
            className="relative flex h-20 w-20 items-center justify-center rounded-2xl"
            style={{ background: "var(--gradient-cyber)" }}
          >
            <UploadCloud className="h-9 w-9 text-white" aria-hidden />
          </div>
        </div>
        <h2 className="mt-6 text-2xl sm:text-3xl font-semibold tracking-tight">Drop your file to verify</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Images, video, or audio · up to 25MB · processed in-memory
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-7 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium text-white hover:-translate-y-0.5 transition-transform focus:outline-none focus:ring-2 focus:ring-cyber-blue"
          style={{ background: "var(--gradient-cyber)" }}
        >
          Choose file
        </button>
        <input
          ref={inputRef}
          type="file"
          aria-label="Choose a file to verify"
          accept="image/*,video/*,audio/*"
          className="hidden"
          onChange={handleBrowse}
        />

        <div
          className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground"
          aria-label="Supported formats"
        >
          <SupportBadge icon={<ImageIcon className="h-3.5 w-3.5" />} label="Image · 11 checks" />
          <SupportBadge icon={<Video className="h-3.5 w-3.5" />} label="Video · 11 checks" />
          <SupportBadge icon={<AudioLines className="h-3.5 w-3.5" />} label="Audio · 9 checks" />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Lock className="h-3 w-3 text-cyber-cyan" /> No media stored permanently</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3 w-3 text-cyber-cyan" /> Analyzed in a secure enclave</span>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-danger/40 bg-danger/10 px-4 py-2 text-sm text-danger"
          >
            <AlertCircle className="h-4 w-4" /> {error}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SupportBadge({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/[0.03] px-3 py-1.5">
      <span className="text-cyber-cyan">{icon}</span>
      {label}
    </span>
  );
}
