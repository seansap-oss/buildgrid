"use client";

import React, { useEffect, useState } from "react";
import { INITIAL_NODES } from "@/data/museumPilot";
import { loadWorkspace, mapTokenToProjectId } from "@/lib/projectStore";
import { CheckCircle2, Clock, Package, ShieldCheck } from "lucide-react";

interface ClientAssetProjection {
  id: string;
  label: string;
  subtitle: string;
  roomName?: string;
  status: string;
}

export default function IsolatedClientPortal({ params }: { params: { token: string } }) {
  // Strictly projected client data ONLY — internal costs, supplier names, and crew notes/chat are never included.
  const [publishedItems, setPublishedItems] = useState<ClientAssetProjection[]>(() =>
    INITIAL_NODES.filter((n) => n.visibleToClient).map((n) => ({
      id: n.id,
      label: n.label,
      subtitle: n.subtitle,
      roomName: n.roomName,
      status: n.procurementStatus,
    }))
  );

  useEffect(() => {
    const projectId = mapTokenToProjectId(params.token);
    const workspace = loadWorkspace(projectId);
    setPublishedItems(
      workspace.nodes
        .filter((n) => n.visibleToClient)
        .map((n) => ({
          id: n.id,
          label: n.label,
          subtitle: n.subtitle,
          roomName: n.roomName,
          status: n.procurementStatus,
        }))
    );
  }, [params.token]);

  const installedCount = publishedItems.filter((i) => i.status === "Installed" || i.status === "In Stock").length;
  const procurementPct = publishedItems.length
    ? Math.round((installedCount / publishedItems.length) * 100)
    : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-5 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="border-b border-slate-800 pb-4">
          <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> AviT Solutions • Private Client Portal
          </div>
          <h1 className="text-2xl font-bold mt-1">Interactive Heritage Museum</h1>
          <p className="text-xs text-slate-400 mt-1">
            Secure View Token: <code className="text-slate-300">{params.token}</code> • Internal supplier pricing, crew
            sticky notes &amp; team chat are strictly excluded.
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Design
            </div>
            <div className="text-xl font-bold mt-1">85%</div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-sky-400" /> Ready / In Stock
            </div>
            <div className="text-xl font-bold mt-1">{procurementPct}%</div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" /> Site Install
            </div>
            <div className="text-xl font-bold mt-1">Scheduled</div>
          </div>
        </section>

        <section className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Published Equipment &amp; Delivery Progress ({publishedItems.length})
          </h2>
          <div className="divide-y divide-slate-800">
            {publishedItems.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{item.label}</div>
                  <div className="text-xs text-slate-400">
                    {item.subtitle}
                    {item.roomName ? ` • ${item.roomName}` : ""}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
