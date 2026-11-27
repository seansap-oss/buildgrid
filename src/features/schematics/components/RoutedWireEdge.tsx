"use client";

import React from "react";
import { BaseEdge, EdgeLabelRenderer, type Edge, type EdgeProps } from "@xyflow/react";
import { SIGNAL_MAP } from "../catalog";
import { buildSvgPathWithJumps, computeQuickOrthogonalPoints, getPolylineMidpoint } from "../routing";
import { useSchematicStore } from "../store/useSchematicStore";
import type { SchematicEdgeData } from "../types";

export function RoutedWireEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  selected,
}: EdgeProps<Edge<SchematicEdgeData>>) {
  const viewOptions = useSchematicStore((s) => s.viewOptions);
  const preferences = useSchematicStore((s) => s.preferences);
  const signalColors = useSchematicStore((s) => s.signalColors);

  const signalId = data?.signalId || "eth-1g";
  if (viewOptions.hiddenSignals[signalId]) return null;

  const sigDef = SIGNAL_MAP[signalId];
  const color = signalColors[signalId] || sigDef?.defaultColor || "#38bdf8";
  const lineStyle = viewOptions.signalLineStyles[signalId] || data?.lineStyle || sigDef?.lineStyle || "solid";

  const pts =
    viewOptions.autoRouteEdges && data?.routedPoints && data.routedPoints.length >= 2
      ? data.routedPoints
      : computeQuickOrthogonalPoints(sourceX, sourceY, targetX, targetY);

  const path = buildSvgPathWithJumps(pts, data?.crossings || [], viewOptions.showLineJumps, 7);
  const midpoint = getPolylineMidpoint(pts);

  const dashArray = lineStyle === "dashed" ? "8 5" : lineStyle === "dotted" ? "2.5 4.5" : undefined;

  const lenVal = data?.lengthFt
    ? preferences.lengthUnit === "m"
      ? `${(data.lengthFt * 0.3048).toFixed(1)}m`
      : `${data.lengthFt}ft`
    : "";

  const badgeParts: string[] = [];
  if (viewOptions.showCableIds && data?.cableId) badgeParts.push(data.cableId);
  if (viewOptions.showCustomLabels && data?.label) badgeParts.push(data.label);
  if (viewOptions.showCableLengths && lenVal) badgeParts.push(lenVal);

  const badgeText = badgeParts.join(" • ");
  const isLight = viewOptions.printView || !viewOptions.darkCanvas;

  // Compute end-point badge positions near source and target when cableIdPosition === "ends"
  const srcEndX = sourceX + (targetX >= sourceX ? 34 : -34);
  const tgtEndX = targetX + (targetX >= sourceX ? -34 : 34);

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        style={{
          stroke: color,
          strokeWidth: selected ? 3.5 : 2.3,
          strokeDasharray: dashArray,
          filter: selected ? `drop-shadow(0 0 6px ${color})` : undefined,
        }}
      />

      {viewOptions.debugEdges &&
        pts.map((pt, idx) => (
          <circle key={idx} cx={pt.x} cy={pt.y} r={3.5} fill="#f43f5e" stroke="#ffffff" strokeWidth={1} />
        ))}

      <EdgeLabelRenderer>
        {viewOptions.cableIdPosition === "ends" && data?.cableId ? (
          <>
            <div
              style={{
                position: "absolute",
                transform: `translate(-50%, -50%) translate(${srcEndX}px, ${sourceY - 12}px)`,
                pointerEvents: "all",
                borderColor: `${color}88`,
              }}
              className={`px-1.5 py-0.5 rounded text-[8.5px] font-mono font-bold border shadow ${
                isLight ? "bg-white text-slate-900" : "bg-slate-950/95 text-slate-100"
              }`}
            >
              {data.cableId}
            </div>
            <div
              style={{
                position: "absolute",
                transform: `translate(-50%, -50%) translate(${tgtEndX}px, ${targetY - 12}px)`,
                pointerEvents: "all",
                borderColor: `${color}88`,
              }}
              className={`px-1.5 py-0.5 rounded text-[8.5px] font-mono font-bold border shadow ${
                isLight ? "bg-white text-slate-900" : "bg-slate-950/95 text-slate-100"
              }`}
            >
              {data.cableId}
            </div>
          </>
        ) : (
          badgeText && (
            <div
              style={{
                position: "absolute",
                transform: `translate(-50%, -50%) translate(${midpoint.x}px, ${midpoint.y}px)`,
                pointerEvents: "all",
                borderColor: `${color}88`,
              }}
              className={`px-1.5 py-0.5 rounded-md border text-[9px] font-mono font-bold shadow-md whitespace-nowrap ${
                isLight ? "bg-white/95 text-slate-900" : "bg-slate-950/95 text-slate-100"
              } ${selected ? "ring-1 ring-sky-400" : ""}`}
            >
              <span className="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle" style={{ backgroundColor: color }} />
              {badgeText}
            </div>
          )
        )}

        {viewOptions.showAdapters && data?.adapterNote && (
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${midpoint.x}px, ${midpoint.y + 18}px)`,
              pointerEvents: "all",
            }}
            className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[8.5px] font-bold shadow whitespace-nowrap"
          >
            Adapter: {data.adapterNote}
          </div>
        )}
      </EdgeLabelRenderer>
    </>
  );
}

export const SCHEMATIC_EDGE_TYPES = {
  routedWire: RoutedWireEdge,
};
