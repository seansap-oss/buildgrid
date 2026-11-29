"use client";

import React from "react";
import { SlackWorkspace } from "@/features/slack/components/SlackWorkspace";

export default function SlackPage() {
  return (
    <div className="w-screen h-screen overflow-hidden">
      <SlackWorkspace />
    </div>
  );
}
