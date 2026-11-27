import { jsPDF } from "jspdf";
import type { Edge, Node } from "@xyflow/react";
import { SIGNAL_MAP } from "./catalog";
import { buildSvgPathWithJumps, computeQuickOrthogonalPoints } from "./routing";
import type { RackDefinition, SchematicEdgeData, SchematicNodeData, ShowInfo } from "./types";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildSchematicSvgString(
  nodes: Node<SchematicNodeData>[],
  edges: Edge<SchematicEdgeData>[],
  signalColors: Record<string, string>,
  showInfo: ShowInfo,
  darkCanvas = true
): string {
  const deviceNodes = nodes.filter((n) => n.data.kind !== "room");
  const roomNodes = nodes.filter((n) => n.data.kind === "room");

  let maxX = 1400;
  let maxY = 860;
  nodes.forEach((n) => {
    const w = n.data.roomWidth || n.measured?.width || 280;
    const h = n.data.roomHeight || n.measured?.height || 220;
    maxX = Math.max(maxX, n.position.x + w + 80);
    maxY = Math.max(maxY, n.position.y + h + 110);
  });

  const bg = darkCanvas ? "#0b1120" : "#f8fafc";
  const textCol = darkCanvas ? "#f8fafc" : "#0f172a";
  const subCol = darkCanvas ? "#94a3b8" : "#475569";

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX}" height="${maxY}" viewBox="0 0 ${maxX} ${maxY}">`,
    `<rect width="${maxX}" height="${maxY}" fill="${bg}"/>`,
  ];

  // Rooms
  roomNodes.forEach((r) => {
    const w = r.data.roomWidth || 480;
    const h = r.data.roomHeight || 360;
    const acc = r.data.accentColor || "#38bdf8";
    parts.push(
      `<rect x="${r.position.x}" y="${r.position.y}" width="${w}" height="${h}" rx="16" fill="${acc}14" stroke="${acc}" stroke-width="2" stroke-dasharray="8 6"/>`,
      `<text x="${r.position.x + 14}" y="${r.position.y + 24}" fill="${acc}" font-family="sans-serif" font-size="13" font-weight="700">${escapeXml(r.data.label)}</text>`
    );
  });

  // Edges
  edges.forEach((e) => {
    const src = nodes.find((n) => n.id === e.source);
    const tgt = nodes.find((n) => n.id === e.target);
    if (!src || !tgt) return;
    const sw = src.measured?.width || 270;
    const sh = src.measured?.height || 160;
    const th = tgt.measured?.height || 160;
    const pts =
      e.data?.routedPoints && e.data.routedPoints.length >= 2
        ? e.data.routedPoints
        : computeQuickOrthogonalPoints(
            src.position.x + sw,
            src.position.y + sh / 2,
            tgt.position.x,
            tgt.position.y + th / 2
          );
    const sigId = e.data?.signalId || "eth-1g";
    const color = signalColors[sigId] || SIGNAL_MAP[sigId]?.defaultColor || "#38bdf8";
    const pathD = buildSvgPathWithJumps(pts, e.data?.crossings || [], true, 7);
    parts.push(`<path d="${pathD}" fill="none" stroke="${color}" stroke-width="2.4"/>`);
    const mid = pts[Math.floor(pts.length / 2)] || pts[0];
    if (mid && e.data?.cableId) {
      parts.push(
        `<rect x="${mid.x - 28}" y="${mid.y - 10}" width="56" height="18" rx="4" fill="#0f172a" stroke="${color}" stroke-width="1"/>`,
        `<text x="${mid.x}" y="${mid.y + 3}" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="10" font-weight="700">${escapeXml(e.data.cableId)}</text>`
      );
    }
  });

  // Devices / Notes
  deviceNodes.forEach((n) => {
    const w = n.measured?.width || 270;
    const h = n.measured?.height || Math.max(110, (n.data.ports?.length || 2) * 24 + 62);
    const acc = n.data.accentColor || "#38bdf8";
    parts.push(
      `<rect x="${n.position.x}" y="${n.position.y}" width="${w}" height="${h}" rx="10" fill="${darkCanvas ? "#0f172a" : "#ffffff"}" stroke="${darkCanvas ? "#334155" : "#cbd5e1"}" stroke-width="1.5"/>`,
      `<rect x="${n.position.x}" y="${n.position.y}" width="${w}" height="4" rx="2" fill="${acc}"/>`,
      `<text x="${n.position.x + 12}" y="${n.position.y + 24}" fill="${textCol}" font-family="sans-serif" font-size="12" font-weight="700">${escapeXml(n.data.label)}</text>`,
      `<text x="${n.position.x + 12}" y="${n.position.y + 39}" fill="${subCol}" font-family="sans-serif" font-size="10">${escapeXml((n.data.brand || "") + " • " + (n.data.locationTag || ""))}</text>`
    );
    (n.data.ports || []).slice(0, 12).forEach((p, idx) => {
      const py = n.position.y + 58 + idx * 20;
      const pCol = signalColors[p.signalId] || "#38bdf8";
      const isIn = p.direction === "in";
      const tx = isIn ? n.position.x + 16 : n.position.x + w - 16;
      parts.push(
        `<circle cx="${isIn ? n.position.x : n.position.x + w}" cy="${py - 3}" r="4" fill="${pCol}"/>`,
        `<text x="${tx}" y="${py}" text-anchor="${isIn ? "start" : "end"}" fill="${textCol}" font-family="monospace" font-size="9.5">${escapeXml(p.name)}</text>`
      );
    });
  });

  // Engineering Title Block bottom right
  const tbW = 420;
  const tbH = 72;
  const tbX = maxX - tbW - 24;
  const tbY = maxY - tbH - 20;
  parts.push(
    `<rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" rx="8" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>`,
    `<text x="${tbX + 12}" y="${tbY + 22}" fill="#38bdf8" font-family="sans-serif" font-size="12" font-weight="700">${escapeXml(showInfo.drawingTitle)}</text>`,
    `<text x="${tbX + 12}" y="${tbY + 40}" fill="#f8fafc" font-family="sans-serif" font-size="10">${escapeXml(showInfo.showProject)} — ${escapeXml(showInfo.venueLocation)}</text>`,
    `<text x="${tbX + 12}" y="${tbY + 56}" fill="#94a3b8" font-family="sans-serif" font-size="9.5">Designer: ${escapeXml(showInfo.designer)} | ${escapeXml(showInfo.revision)} | ${escapeXml(showInfo.date)}</text>`,
    `</svg>`
  );

  return parts.join("\n");
}

export function exportSchematicSvgFile(
  filename: string,
  nodes: Node<SchematicNodeData>[],
  edges: Edge<SchematicEdgeData>[],
  signalColors: Record<string, string>,
  showInfo: ShowInfo,
  darkCanvas = true
) {
  const svg = buildSchematicSvgString(nodes, edges, signalColors, showInfo, darkCanvas);
  triggerDownload(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), filename);
}

export async function exportSchematicPngFile(
  filename: string,
  nodes: Node<SchematicNodeData>[],
  edges: Edge<SchematicEdgeData>[],
  signalColors: Record<string, string>,
  showInfo: ShowInfo,
  darkCanvas = true
) {
  const svg = buildSchematicSvgString(nodes, edges, signalColors, showInfo, darkCanvas);
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width || 1600;
      canvas.height = img.height || 1000;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) triggerDownload(blob, filename);
          URL.revokeObjectURL(url);
          resolve();
        }, "image/png");
      } else {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas context unavailable"));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("SVG render failed"));
    };
    img.src = url;
  });
}

export function exportSchematicDxfFile(
  filename: string,
  nodes: Node<SchematicNodeData>[],
  edges: Edge<SchematicEdgeData>[]
) {
  const lines: string[] = [
    "0",
    "SECTION",
    "2",
    "ENTITIES",
  ];

  const pushLine = (x1: number, y1: number, x2: number, y2: number, layer: string) => {
    lines.push(
      "0",
      "LINE",
      "8",
      layer,
      "10",
      x1.toFixed(2),
      "20",
      (-y1).toFixed(2),
      "30",
      "0.0",
      "11",
      x2.toFixed(2),
      "21",
      (-y2).toFixed(2),
      "31",
      "0.0"
    );
  };

  const pushText = (x: number, y: number, text: string, layer: string, height = 10) => {
    lines.push(
      "0",
      "TEXT",
      "8",
      layer,
      "10",
      x.toFixed(2),
      "20",
      (-y).toFixed(2),
      "30",
      "0.0",
      "40",
      String(height),
      "1",
      text.replace(/\r?\n/g, " ")
    );
  };

  nodes.forEach((n) => {
    const w = n.data.roomWidth || n.measured?.width || 270;
    const h = n.data.roomHeight || n.measured?.height || 160;
    const x = n.position.x;
    const y = n.position.y;
    const layer = n.data.kind === "room" ? "ROOMS" : "DEVICES";
    pushLine(x, y, x + w, y, layer);
    pushLine(x + w, y, x + w, y + h, layer);
    pushLine(x + w, y + h, x, y + h, layer);
    pushLine(x, y + h, x, y, layer);
    pushText(x + 10, y + 20, n.data.label, layer, 12);
  });

  edges.forEach((e) => {
    const pts = e.data?.routedPoints || [];
    const layer = (e.data?.signalId || "WIRE").toUpperCase();
    for (let i = 0; i < pts.length - 1; i++) {
      pushLine(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, layer);
    }
    if (pts.length > 0 && e.data?.cableId) {
      pushText(pts[0].x + 12, pts[0].y - 6, e.data.cableId, layer, 8);
    }
  });

  lines.push("0", "ENDSEC", "0", "EOF");
  triggerDownload(new Blob([lines.join("\n")], { type: "application/dxf" }), filename);
}

export async function exportSchematicPdfFile(
  filename: string,
  nodes: Node<SchematicNodeData>[],
  edges: Edge<SchematicEdgeData>[],
  signalColors: Record<string, string>,
  showInfo: ShowInfo
) {
  const svg = buildSchematicSvgString(nodes, edges, signalColors, showInfo, false);
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = img.width || 1600;
      const h = img.height || 1000;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const dataUrl = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: w >= h ? "landscape" : "portrait",
        unit: "pt",
        format: "a3",
      });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      const scale = Math.min((pw - 32) / w, (ph - 32) / h);
      pdf.addImage(dataUrl, "PNG", 16, 16, w * scale, h * scale);
      pdf.save(filename);
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("PDF image render failed"));
    };
    img.src = url;
  });
}

export function exportRackPdfFile(filename: string, racks: RackDefinition[], showInfo: ShowInfo) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  racks.forEach((rack, rIdx) => {
    if (rIdx > 0) pdf.addPage();
    pdf.setFontSize(14);
    pdf.text(`${rack.name} — ${showInfo.showProject}`, 40, 42);
    pdf.setFontSize(9);
    pdf.text(`Venue: ${showInfo.venueLocation} | Engineer: ${showInfo.engineer} | ${showInfo.date}`, 40, 58);

    const startX = 60;
    const startY = 85;
    const rackW = 460;
    const uH = 15;
    pdf.setDrawColor(80, 100, 140);
    pdf.rect(startX, startY, rackW, rack.totalU * uH);

    for (let u = rack.totalU; u >= 1; u--) {
      const rowY = startY + (rack.totalU - u) * uH;
      pdf.setFontSize(7);
      pdf.text(`${u}U`, startX - 24, rowY + 11);
      pdf.setDrawColor(220, 226, 235);
      pdf.line(startX, rowY, startX + rackW, rowY);
    }

    rack.placements.forEach((p) => {
      const topU = p.uStart + p.uHeight - 1;
      const py = startY + (rack.totalU - topU) * uH;
      const ph = p.uHeight * uH;
      pdf.setFillColor(235, 244, 255);
      pdf.setDrawColor(14, 165, 233);
      pdf.rect(startX + 4, py + 1, rackW - 8, ph - 2, "FD");
      pdf.setFontSize(8.5);
      pdf.setTextColor(15, 23, 42);
      pdf.text(`${p.brand} ${p.model} (${p.uHeight}U • ${p.powerWatts}W)`, startX + 12, py + ph / 2 + 3);
    });
  });
  pdf.save(filename);
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8" }), filename);
}

export function downloadJsonFile(filename: string, payload: unknown) {
  triggerDownload(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), filename);
}
