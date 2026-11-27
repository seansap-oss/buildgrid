"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Sparkles, Wand2, X } from "lucide-react";
import { useCadStore } from "../../store/useCadStore";
import { generateAiBlockoutEntities } from "../../engine/GeometryBuilder";
import { exportDataUrlToPNG } from "../../engine/FileIO";

const RENDER_STYLES = [
  { id: "photoreal", label: "Photorealistic Exterior", promptBoost: "crisp architectural daylight, global illumination" },
  { id: "japandi", label: "Japandi Warm Interior", promptBoost: "warm oak slats, diffused shoji daylight, minimal plaster" },
  { id: "watercolor", label: "Watercolor Architectural Concept", promptBoost: "hand-tinted ink & watercolor architectural sketch" },
  { id: "night", label: "Night Illumination Study", promptBoost: "twilight blue hour, warm interior recessed grazing lights" },
] as const;

export function AiRenderModal() {
  const show = useCadStore((s) => s.showAiModal);
  const setShow = useCadStore((s) => s.setShowAiModal);
  const screenshotUrl = useCadStore((s) => s.latestScreenshotUrl);
  const addEntities = useCadStore((s) => s.addEntities);
  const setStatusMessage = useCadStore((s) => s.setStatusMessage);

  const [tab, setTab] = useState<"render" | "text3d">("render");
  const [selectedStyle, setSelectedStyle] = useState<(typeof RENDER_STYLES)[number]["id"]>("photoreal");
  const [renderPrompt, setRenderPrompt] = useState("Minimalist architectural timber pavilion surrounded by courtyard landscaping");
  const [rendering, setRendering] = useState(false);
  const [styledResultUrl, setStyledResultUrl] = useState<string | null>(null);
  const [blockoutPrompt, setBlockoutPrompt] = useState("2-story modern house with overhanging roof and timber deck");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setStyledResultUrl(null);
  }, [screenshotUrl, selectedStyle]);

  if (!show) return null;

  function runDiffusionRender() {
    setRendering(true);
    setTimeout(() => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement("canvas");
        canvas.width = img.width || 960;
        canvas.height = img.height || 540;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          if (selectedStyle === "photoreal") {
            ctx.filter = "contrast(1.16) saturate(1.22) brightness(1.04)";
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
            g.addColorStop(0, "rgba(186, 230, 253, 0.14)");
            g.addColorStop(1, "rgba(251, 191, 36, 0.08)");
            ctx.filter = "none";
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else if (selectedStyle === "japandi") {
            ctx.filter = "sepia(0.24) contrast(1.06) brightness(1.06) saturate(0.95)";
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            ctx.filter = "none";
            ctx.fillStyle = "rgba(245, 222, 179, 0.12)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else if (selectedStyle === "watercolor") {
            ctx.filter = "contrast(1.25) saturate(0.8) brightness(1.08)";
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            ctx.filter = "none";
            ctx.fillStyle = "rgba(255, 250, 240, 0.18)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else {
            ctx.filter = "brightness(0.62) contrast(1.32) saturate(1.18)";
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            ctx.filter = "none";
            const rad = ctx.createRadialGradient(canvas.width * 0.5, canvas.height * 0.5, 40, canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.6);
            rad.addColorStop(0, "rgba(251, 191, 36, 0.25)");
            rad.addColorStop(1, "rgba(15, 23, 42, 0.45)");
            ctx.fillStyle = rad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.fillStyle = "rgba(15,23,42,0.75)";
          ctx.fillRect(16, canvas.height - 44, 340, 28);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 12px sans-serif";
          ctx.fillText(`DrawUp AI • ${RENDER_STYLES.find((s) => s.id === selectedStyle)?.label}`, 26, canvas.height - 26);
          setStyledResultUrl(canvas.toDataURL("image/png"));
        }
        setRendering(false);
      };
      img.src = screenshotUrl || "";
      if (!screenshotUrl) setRendering(false);
    }, 350);
  }

  return (
    <div
      onClick={() => setShow(false)}
      className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900"
      >
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#0063A3] to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold">
            <Sparkles className="w-4 h-4" />
            DrawUp AI Studio — Diffusion Style Render &amp; Text-to-3D Blockout
          </div>
          <button onClick={() => setShow(false)} className="p-1 rounded hover:bg-white/20">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="border-b border-slate-200 px-5 flex gap-4 text-xs font-bold">
          <button
            onClick={() => setTab("render")}
            className={`py-2.5 border-b-2 ${tab === "render" ? "border-[#0063A3] text-[#0063A3]" : "border-transparent text-slate-500"}`}
          >
            1. Viewport AI Render Style-Transfer
          </button>
          <button
            onClick={() => setTab("text3d")}
            className={`py-2.5 border-b-2 ${tab === "text3d" ? "border-[#0063A3] text-[#0063A3]" : "border-transparent text-slate-500"}`}
          >
            2. Text-to-3D Parametric Generator
          </button>
        </div>

        {tab === "render" ? (
          <div className="p-5 grid md:grid-cols-12 gap-5">
            <div className="md:col-span-4 space-y-3 text-xs">
              <div>
                <div className="font-bold text-slate-700 mb-1.5">Render Style Preset</div>
                <div className="space-y-1.5">
                  {RENDER_STYLES.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setSelectedStyle(st.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition ${
                        selectedStyle === st.id
                          ? "border-[#0063A3] bg-sky-50 font-semibold text-[#0063A3]"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div>{st.label}</div>
                      <div className="text-[10px] text-slate-500 font-normal">{st.promptBoost}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-700 mb-1">Material &amp; Lighting Prompt</div>
                <textarea
                  value={renderPrompt}
                  onChange={(e) => setRenderPrompt(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <button
                onClick={runDiffusionRender}
                disabled={rendering || !screenshotUrl}
                className="w-full py-2.5 rounded-xl bg-[#0063A3] hover:bg-[#004f82] text-white font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {rendering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Generate AI Visualization
              </button>
            </div>

            <div className="md:col-span-8 flex flex-col gap-3">
              <div className="aspect-video rounded-xl border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center relative">
                {styledResultUrl || screenshotUrl ? (
                  <img
                    src={styledResultUrl || screenshotUrl || ""}
                    alt="AI Render Preview"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-xs text-slate-400">Capturing live 3D viewport perspective...</div>
                )}
              </div>
              {styledResultUrl && (
                <div className="flex justify-end">
                  <button
                    onClick={() => exportDataUrlToPNG(styledResultUrl, `drawup-ai-${selectedStyle}.png`)}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500"
                  >
                    Download AI Render (.PNG)
                  </button>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4 text-xs">
            <p className="text-slate-600">
              Describe an architectural building, interior space, or AV stage in natural language to synthesize editable 3D DrawUp geometry directly inside your active scene:
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                "2-story modern house with overhanging roof and timber deck",
                "Conference room with LED video wall and boardroom table",
                "Exhibition pavilion with timber louvers and concrete plinth",
              ].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setBlockoutPrompt(preset)}
                  className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[#0063A3] font-medium hover:bg-sky-100"
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              value={blockoutPrompt}
              onChange={(e) => setBlockoutPrompt(e.target.value)}
              rows={3}
              className="w-full p-3 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShow(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const generated = generateAiBlockoutEntities(blockoutPrompt);
                  addEntities(generated, true);
                  setStatusMessage(`Synthesized ${generated.length} editable 3D AI blockout entities`);
                  setShow(false);
                }}
                className="px-5 py-2 rounded-xl bg-[#0063A3] text-white font-bold inline-flex items-center gap-2 hover:bg-[#004f82]"
              >
                <Wand2 className="w-4 h-4" /> Build 3D Geometry into Scene
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
