import React from "react";

export function BuildGridLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="9" fill="url(#bgGrad)" />
      <path
        d="M18 6L29 12.5V23.5L18 30L7 23.5V12.5L18 6Z"
        stroke="#38BDF8"
        strokeWidth="2"
        fill="#0F172A"
        fillOpacity="0.55"
      />
      <path d="M18 6V18M18 18L29 12.5M18 18L7 12.5M18 18V30" stroke="#7DD3FC" strokeWidth="1.5" />
      <circle cx="18" cy="18" r="2.5" fill="#22D3EE" />
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1D4ED8" />
          <stop offset="1" stopColor="#0F172A" />
        </linearGradient>
      </defs>
    </svg>
  );
}
