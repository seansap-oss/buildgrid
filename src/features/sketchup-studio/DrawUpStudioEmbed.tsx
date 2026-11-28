"use client";

import React, { useEffect, useRef } from "react";
import { useCadStore } from "./store/useCadStore";
import { CadViewport, type ViewportApi } from "./engine/CadViewport";
import { TopMenuBar } from "./components/workspace/TopMenuBar";
import { LeftToolPalette } from "./components/workspace/LeftToolPalette";
import { RightInspectorDock } from "./components/workspace/RightInspectorDock";
import { BottomStatusBar } from "./components/workspace/BottomStatusBar";
import { AiRenderModal } from "./components/workspace/AiRenderModal";
import { LayoutSheetModal } from "./components/workspace/LayoutSheetModal";
import { HelpGuideModal } from "./components/workspace/HelpGuideModal";
import { DrawUpPortal } from "./components/portal/DrawUpPortal";

export interface DrawUpStudioEmbedProps {
  defaultMode?: "portal" | "modeler";
  onSendToBuildGrid?: (snapshotPng: string | null, summary: { projectName: string; objectCount: number }) => void;
  onClose?: () => void;
}

export function DrawUpStudioEmbed({
  defaultMode = "modeler",
  onSendToBuildGrid,
  onClose,
}: DrawUpStudioEmbedProps) {
  const mode = useCadStore((s) => s.mode);
  const setMode = useCadStore((s) => s.setMode);
  const viewportApiRef = useRef<ViewportApi | null>(null);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode, setMode]);

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-slate-100">
      {mode === "portal" ? (
        <DrawUpPortal onCloseEmbed={onClose} />
      ) : (
        <>
          <TopMenuBar
            viewportApiRef={viewportApiRef}
            onSendToBuildGrid={onSendToBuildGrid}
            onCloseEmbed={onClose}
          />
          <div className="flex-1 flex min-h-0 relative">
            <LeftToolPalette />
            <main className="flex-1 min-w-0 min-h-0 relative">
              <CadViewport onApiReady={(api) => { viewportApiRef.current = api; }} />
            </main>
            <RightInspectorDock viewportApiRef={viewportApiRef} />
          </div>
          <BottomStatusBar />
          <AiRenderModal />
          <LayoutSheetModal viewportApiRef={viewportApiRef} />
          <HelpGuideModal />
        </>
      )}
    </div>
  );
}

export const SketchUpStudioEmbed = DrawUpStudioEmbed;
