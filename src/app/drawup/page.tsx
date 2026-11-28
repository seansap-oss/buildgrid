"use client";

import React from "react";
import { DrawUpStudioEmbed } from "@/features/sketchup-studio";

export default function DrawUpStandalonePage() {
  return (
    <div className="w-screen h-screen overflow-hidden">
      <DrawUpStudioEmbed defaultMode="modeler" />
    </div>
  );
}
