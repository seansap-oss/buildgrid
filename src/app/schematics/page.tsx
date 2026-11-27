"use client";

import React from "react";
import { SchematicsStudio } from "@/features/schematics/SchematicsStudio";

export default function SchematicsStandalonePage() {
  return (
    <div className="w-screen h-screen overflow-hidden bg-[#0b1120]">
      <SchematicsStudio />
    </div>
  );
}
