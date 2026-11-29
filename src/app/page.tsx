"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  Layers,
  ShieldCheck,
  GitBranch,
  Film,
  Compass,
  Sun,
  Moon,
  Monitor,
  Trash2,
  ArrowRight,
  Building2,
  Cpu,
  ClipboardList,
  Package,
  Sparkles,
} from "lucide-react";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import {
  PROJECT_TEMPLATES,
  createProjectFromTemplate,
  deleteProject,
  listCustomTemplates,
  listProjects,
  type CustomTemplateItem,
  type ProjectSummary,
  type ProjectTemplateId,
} from "@/lib/projectStore";

const TEMPLATE_ICONS: Record<string, React.ElementType> = {
  "av-basic": Cpu,
  "av-level-1": Cpu,
  "av-level-2": Cpu,
  "av-level-3": Cpu,
  "control-system": Layers,
  construction: Building2,
  "av-smart": Cpu,
  "project-mgmt": ClipboardList,
  procurement: Package,
  blank: Sparkles,
};

export default function HomePage() {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [customTemplates, setCustomTemplates] = useState<CustomTemplateItem[]>([]);
  const [showFilesPanel, setShowFilesPanel] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light" | "system">("dark");

  // New project form
  const [newName, setNewName] = useState("");
  const [newClient, setNewClient] = useState("");
  const [newTemplate, setNewTemplate] = useState<ProjectTemplateId>("av-basic");
  const [newOrientation, setNewOrientation] = useState<"landscape" | "portrait">("landscape");

  useEffect(() => {
    setProjects(listProjects());
    setCustomTemplates(listCustomTemplates());
  }, []);

  function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const created = createProjectFromTemplate({
      name: newName || "New Construction & AV Project",
      client: newClient || "Client Draft",
      template: newTemplate,
      orientation: newOrientation,
    });
    setProjects(listProjects());
    setShowNewModal(false);
    router.push(`/studio/${created.id}`);
  }

  const pageBg =
    theme === "light"
      ? "bg-slate-50 text-slate-900"
      : theme === "system"
        ? "bg-[#1f2124] text-zinc-100"
        : "bg-[#0b1120] text-slate-100";

  const cardBg =
    theme === "light"
      ? "bg-white border-slate-200"
      : theme === "system"
        ? "bg-[#2b2d30] border-zinc-700"
        : "bg-slate-900/80 border-slate-800";

  return (
    <main className={`min-h-screen transition-colors ${pageBg}`}>
      {/* Top Navbar */}
      <nav className="border-b border-slate-800/60 px-6 py-3.5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <BuildGridLogo size={34} />
          <div>
            <div className="text-base font-bold tracking-tight flex items-center gap-2">
              BuildGrid Studio
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 font-semibold">
                v1.3
              </span>
            </div>
            <div className="text-[11px] opacity-70">AviT Solutions • Design, CAD, Media &amp; Construction Suite</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-lg border border-slate-700/60 p-0.5 text-xs">
            <button
              onClick={() => setTheme("dark")}
              className={`p-1.5 rounded ${theme === "dark" ? "bg-sky-600 text-white" : "opacity-60 hover:opacity-100"}`}
              title="Dark Mode"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTheme("system")}
              className={`p-1.5 rounded ${theme === "system" ? "bg-sky-600 text-white" : "opacity-60 hover:opacity-100"}`}
              title="Neutral Gray (Photoshop Mode)"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTheme("light")}
              className={`p-1.5 rounded ${theme === "light" ? "bg-sky-600 text-white" : "opacity-60 hover:opacity-100"}`}
              title="Light Mode"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg"
          >
            <Plus className="w-4 h-4" /> Create New Project
          </button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto p-6 md:p-10 space-y-10">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Photoshop + SketchUp + AutoCAD + Construction PM
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
              Draw, wire, collage, procure &amp; present every building discipline in one studio.
            </h1>
            <p className="text-sm opacity-75 max-w-2xl leading-relaxed">
              Start from a blank canvas or a multidisciplinary template. Draft floor plans with Golden Ratio guides,
              connect AV/MEP systems with smart logic checks, pin blinking handoff sticky notes to any block, embed
              PIP videos &amp; voice notes, and export compact AV1 walkthroughs or WhatsApp-ready PDFs.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => setShowNewModal(true)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Create New Project
              </button>
              <Link
                href="/studio/heritage-museum-pilot"
                className={`px-5 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 ${cardBg}`}
              >
                Open Museum Pilot <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/flow-editor"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                Flow Editor (Floor Plans) <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/drawup"
                className={`px-5 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 ${cardBg}`}
              >
                DrawUp 3D <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/slack"
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                Slack Hub <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/drawup"
                className="px-5 py-2.5 rounded-xl bg-[#0063A3] hover:bg-[#004f82] text-white text-sm font-semibold inline-flex items-center gap-2 shadow"
              >
                Launch DrawUp 3D <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Quick-Start Template Cards */}
          <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-2.5 ${cardBg}`}>
            <div className="text-xs font-bold uppercase tracking-wider opacity-70">
              Start From Template ({PROJECT_TEMPLATES.length + customTemplates.length})
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {[...customTemplates, ...PROJECT_TEMPLATES].map((t) => {
                const Icon = TEMPLATE_ICONS[t.id] || Sparkles;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setNewTemplate(t.id);
                      setShowNewModal(true);
                    }}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-700/40 hover:border-sky-500/60 hover:bg-sky-500/10 text-left transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-sky-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{t.title}</div>
                        <div className="text-[11px] opacity-65 truncate">{t.subtitle}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Collapsible Photoshop-Style Recent Files Drawer */}
        <section className={`rounded-2xl border overflow-hidden ${cardBg}`}>
          <button
            onClick={() => setShowFilesPanel((v) => !v)}
            className="w-full px-5 py-3.5 flex items-center justify-between border-b border-slate-800/50 text-sm font-bold"
          >
            <span className="inline-flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-sky-400" />
              Recent Project Files ({projects.length})
            </span>
            {showFilesPanel ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>

          {showFilesPanel && (
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-700/50 p-4 flex flex-col justify-between gap-3 hover:border-sky-500/50 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-sky-400 font-semibold">
                        {p.templateLabel} • {p.orientation === "portrait" ? "Portrait 9:16" : "Landscape 16:9"}
                      </div>
                      <h3 className="text-base font-bold mt-0.5">{p.name}</h3>
                      <p className="text-xs opacity-70 mt-0.5">
                        Client: {p.client} • {p.progress}
                      </p>
                    </div>
                    {p.id !== "heritage-museum-pilot" && p.id !== "ibemhal-ias-web" && (
                      <button
                        onClick={() => setProjects(deleteProject(p.id))}
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                        title="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/studio/${p.id}`}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                    >
                      Open in Studio
                    </Link>
                    <Link
                      href={`/c/${p.token}`}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-600/30 text-xs font-semibold"
                    >
                      Client Portal
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Core Capabilities Overview */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className={`rounded-xl border p-4 space-y-1.5 ${cardBg}`}>
            <Layers className="w-4 h-4 text-sky-400" />
            <div className="font-bold">Photoshop Floating Panels</div>
            <p className="opacity-70">Drag, resize, minimize, hide, or duplicate any layer, toolbar, or inspector.</p>
          </div>
          <div className={`rounded-xl border p-4 space-y-1.5 ${cardBg}`}>
            <Compass className="w-4 h-4 text-amber-400" />
            <div className="font-bold">SketchUp Rulers &amp; φ=1.618</div>
            <p className="opacity-70">Architectural rulers, Golden Ratio overlay, vector shapes, and Free Transform.</p>
          </div>
          <div className={`rounded-xl border p-4 space-y-1.5 ${cardBg}`}>
            <Film className="w-4 h-4 text-purple-400" />
            <div className="font-bold">Video PIP, Voice &amp; AV1</div>
            <p className="opacity-70">Play videos &amp; PDFs inside boxes, record voice STT, and export AV1 walkthroughs.</p>
          </div>
          <div className={`rounded-xl border p-4 space-y-1.5 ${cardBg}`}>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <div className="font-bold">Checkpoints &amp; Client Isolation</div>
            <p className="opacity-70">Git-style snapshots, blinking handoff notes, and zero-leak `/c/[token]` portals.</p>
          </div>
        </section>
      </div>

      {/* Create New Project Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 text-slate-100 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <BuildGridLogo size={22} /> Create New BuildGrid Project
              </div>
              <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-white text-xs">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Project Name</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Villa MEP & AV Design"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Client / Site</label>
                <input
                  value={newClient}
                  onChange={(e) => setNewClient(e.target.value)}
                  placeholder="e.g. AviT Client"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="text-slate-400 font-semibold">Choose Template</label>
              <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
                {PROJECT_TEMPLATES.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => setNewTemplate(t.id)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      newTemplate === t.id
                        ? "bg-sky-600/20 border-sky-500 text-white"
                        : "bg-slate-950 border-slate-800 text-slate-300"
                    }`}
                  >
                    <div className="font-bold">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <label className="text-slate-400 font-semibold">Canvas Orientation</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewOrientation("landscape")}
                  className={`py-2 rounded-lg border font-semibold ${
                    newOrientation === "landscape"
                      ? "bg-sky-600/20 border-sky-500 text-sky-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  Landscape (16:9 Desktop)
                </button>
                <button
                  type="button"
                  onClick={() => setNewOrientation("portrait")}
                  className={`py-2 rounded-lg border font-semibold ${
                    newOrientation === "portrait"
                      ? "bg-sky-600/20 border-sky-500 text-sky-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  Portrait (9:16 Mobile)
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Launch Studio
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
