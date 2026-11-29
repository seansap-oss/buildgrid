"use client";

import React from "react";
import { MessageSquare } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import type { CanvasNode, CrewMember } from "@/data/museumPilot";
import { SlackWorkspace } from "@/features/slack/components/SlackWorkspace";

interface SlackPanelProps {
  open: boolean;
  onClose: () => void;
  theme: "dark" | "light" | "system";
  activeCrew: CrewMember;
  nodes: CanvasNode[];
  onFocusNode: (nodeId: string) => void;
}

export function SlackPanel({ open, onClose, theme, nodes, onFocusNode }: SlackPanelProps) {
  if (!open) return null;

  return (
    <FloatingPanel
      title="CrewPulse — BuildGrid Slack Hub"
      icon={<MessageSquare className="w-3.5 h-3.5 text-purple-400" />}
      defaultX={200}
      defaultY={60}
      defaultW={680}
      defaultH={460}
      minW={460}
      minH={320}
      theme={theme}
      onClose={onClose}
    >
      <div className="w-full h-full -m-2">
        <SlackWorkspace compact nodes={nodes} onFocusNode={onFocusNode} />
      </div>
    </FloatingPanel>
  );
}
