import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Target, Eye, Users, ArrowRight } from "lucide-react";
import { SectionHeader } from "@/components/site/SectionHeader";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — TruthLens AI" },
      { name: "description", content: "Our mission: rebuild trust in a world flooded with synthetic media." },
    ],
  }),
  component: About,
});

function About() {
  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16">
      <SectionHeader eyebrow="About" title="We're rebuilding trust in what you see." subtitle="Synthetic media is here to stay. Our job is to make sure the truth keeps up." />

      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        {[
          { icon: Target, title: "Our Mission", body: "Give every person a fair shot at telling real from fake — before they share, forward, or believe." },
          { icon: Eye, title: "Our Approach", body: "Explainable, multi-signal verification. Not a black-box. Every score comes with evidence." },
          { icon: ShieldCheck, title: "Our Promise", body: "We never store your files. Verification happens in-memory and is destroyed after your session." },
          { icon: Users, title: "Our Users", body: "Journalists, researchers, cyber teams, and everyday people who refuse to be fooled." },
        ].map((c) => (
          <div key={c.title} className="glass rounded-2xl p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <c.icon className="h-5 w-5 text-cyber-cyan" />
            </div>
            <h3 className="mt-4 font-semibold">{c.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{c.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 glass-strong rounded-2xl p-8">
        <h3 className="text-xl font-semibold">Why "TruthLens"?</h3>
        <p className="mt-3 text-muted-foreground leading-relaxed">
          A lens doesn't manufacture truth — it reveals it. TruthLens is the layer between raw digital
          content and your judgement, giving you a clear, honest look at what you're about to trust.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/upload" className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90">Try it</Link>
          <Link to="/upload" className="rounded-xl border border-border bg-white/5 px-4 py-2 text-sm hover:bg-white/10 flex items-center gap-1.5"><span>Start verification</span><ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </div>
    </section>
  );
}
