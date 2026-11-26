import Link from "next/link";
import { Layers, ShieldCheck, GitBranch, Smartphone, ArrowRight } from "lucide-react";

const SAMPLE_PROJECTS = [
  {
    id: "heritage-museum-pilot",
    name: "Interactive Heritage Museum (6 Rooms)",
    client: "Heritage Trust Pilot",
    template: "Museum / Multidisciplinary (Illustrative Seed)",
    token: "museum-8f3k9a",
    progress: "Design 85% • Procurement 40%",
  },
  {
    id: "ibemhal-ias-web",
    name: "Ibemhal IAS Website & Portal",
    client: "Ibemhal IAS",
    template: "Website & Menu Flowchart",
    token: "ibemhal-4c9x2p",
    progress: "Design 100% • Review",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
              AviT Solutions • BuildGrid v0.1 Foundation (PWA Ready)
            </div>
            <h1 className="text-2xl md:text-3xl font-bold">BuildGrid Studio</h1>
            <p className="text-sm text-slate-400 mt-1">
              Design it. Connect it. Procure it. Install it. Deliver it. One workspace, every discipline.
            </p>
          </div>
          <Link
            href="/studio/heritage-museum-pilot"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white"
          >
            Open Museum Pilot Studio <ArrowRight className="w-4 h-4" />
          </Link>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SAMPLE_PROJECTS.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs text-blue-400 font-semibold">{p.template}</div>
                <h2 className="text-lg font-bold mt-1">{p.name}</h2>
                <p className="text-xs text-slate-400 mt-1">Client: {p.client} • {p.progress}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/studio/${p.id}`}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                >
                  Open Engineer Studio
                </Link>
                <Link
                  href={`/c/${p.token}`}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-xs font-semibold"
                >
                  Preview Isolated Client Portal
                </Link>
              </div>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-300">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-1.5">
            <Layers className="w-4 h-4 text-sky-400" />
            <div className="font-semibold text-white">Nested Layers</div>
            <p className="text-slate-400">Toggle AV (Video, Audio, Dante), IT, Lighting, Electrical, and Plumbing layers.</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-1.5">
            <GitBranch className="w-4 h-4 text-amber-400" />
            <div className="font-semibold text-white">Git-Style Checkpoints</div>
            <p className="text-slate-400">Save 1-hour section snapshots, restore older steps, or cherry-pick elements.</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <div className="font-semibold text-white">Strict Client Isolation</div>
            <p className="text-slate-400">Clients open private `/c/[token]` links with zero internal costs or crew notes.</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-1.5">
            <Smartphone className="w-4 h-4 text-purple-400" />
            <div className="font-semibold text-white">PWA + APK Path</div>
            <p className="text-slate-400">Install directly on Android phones/tablets now; wrap with Capacitor for APK later.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
