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

  const dashArray =
    lineStyle === "dashed" ? "8 5" : lineStyle === "dotted" ? "2.5 4.5" : undefined;

  const badgeParts: string[] = [];
  if (viewOptions.showCableIds && data?.cableId) badgeParts.push(data.cableId);
  if (viewOptions.showCustomLabels && data?.label) badgeParts.push(data.label);
  if (viewOptions.showCableLengths && data?.lengthFt) badgeParts.push(`${data.lengthFt}ft`);

  const badgeText = badgeParts.join(" • ");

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
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r={3.5}
            fill="#f43f5e"
            stroke="#ffffff"
            strokeWidth={1}
          />
        ))}

      {badgeText && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${midpoint.x}px, ${midpoint.y}px)`,
              pointerEvents: "all",
              borderColor: `${color}88`,
            }}
            className={`px-1.5 py-0.5 rounded-md border text-[9px] font-mono font-bold shadow-md whitespace-nowrap ${
              viewOptions.darkCanvas
                ? "bg-slate-950/95 text-slate-100"
                : "bg-white/95 text-slate-900"
            } ${selected ? "ring-1 ring-sky-400" : ""}`}
          >
            <span className="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle" style={{ backgroundColor: color }} />
            {badgeText}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const SCHEMATIC_EDGE_TYPES = {
  routedWire: RoutedWireEdge,
};
