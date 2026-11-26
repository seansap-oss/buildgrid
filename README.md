# BuildGrid Studio — v0.1 Foundation (AviT Solutions)

Modular engineering schematic studio, procurement tracker, and isolated client portal built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL + RLS)**, and **PWA** support.

## Quick Start (Windows PowerShell)

```powershell
# 1. Extract the ZIP into your projects folder and enter it
cd buildgrid-v0.1

# 2. Install dependencies
npm install

# 3. Copy environment template (optional for local preview; required for Supabase persistence)
Copy-Item .env.example .env.local

# 4. Run locally
npm run dev
```

Open `http://localhost:3000`.

## Push to GitHub & Deploy to Vercel

```powershell
git init
git add .
git commit -m "BuildGrid v0.1 Foundation: Studio, Layers, Checkpoints, Client Portal, PWA"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/buildgrid-studio.git
git push -u origin main
```

Then import the repo in **Vercel**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and run `supabase/migrations/001_buildgrid_v01_foundation.sql` in your Supabase SQL Editor.

## Android PWA Now → Android APK Later

- **Right now (PWA):** Open your live Vercel URL in Chrome on Android and tap **Install App / Add to Home Screen**. It launches full-screen in portrait or landscape.
- **Later (Android `.apk`):** Wrap this exact Next.js app with **Capacitor** (`@capacitor/core` + `@capacitor/android`) or **Bubblewrap (TWA)** to build a testable `.apk` without rewriting any UI code.
