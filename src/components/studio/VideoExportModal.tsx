"use client";

import React, { useRef, useState } from "react";
import { X, Video, Square, Download, Film } from "lucide-react";

interface VideoExportModalProps {
  open: boolean;
  onClose: () => void;
}

export function VideoExportModal({ open, onClose }: VideoExportModalProps) {
  const [resolution, setResolution] = useState<"720p" | "1080p" | "4k">("1080p");
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [codec, setCodec] = useState<"av1" | "vp9">("av1");
  const [recording, setRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  if (!open) return null;

  async function startRecording() {
    setDownloadUrl(null);
    setStatusMsg("");
    try {
      const dims =
        resolution === "4k"
          ? { w: 3840, h: 2160 }
          : resolution === "1080p"
            ? { w: 1920, h: 1080 }
            : { w: 1280, h: 720 };
      const width = orientation === "landscape" ? dims.w : dims.h;
      const height = orientation === "landscape" ? dims.h : dims.w;

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { width, height, frameRate: 30 },
        audio: true,
      });

      const av1Mime = "video/webm;codecs=av01.0.04M.08";
      const vp9Mime = "video/webm;codecs=vp9";
      const chosenMime =
        codec === "av1" && MediaRecorder.isTypeSupported(av1Mime)
          ? av1Mime
          : MediaRecorder.isTypeSupported(vp9Mime)
            ? vp9Mime
            : "video/webm";

      const recorder = new MediaRecorder(stream, {
        mimeType: chosenMime,
        videoBitsPerSecond: resolution === "4k" ? 6_000_000 : resolution === "1080p" ? 2_500_000 : 1_200_000,
      });

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: chosenMime });
        setDownloadUrl(URL.createObjectURL(blob));
        setRecording(false);
        setStatusMsg(`Recorded with ${chosenMime.includes("av01") ? "AV1" : "VP9"} compression.`);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setStatusMsg("Recording active — switch to your canvas tab/window and click Stop when done.");
    } catch {
      setStatusMsg("Screen capture cancelled or not permitted in this browser.");
      setRecording(false);
    }
  }

  function stopRecording() {
    recorderRef.current?.stop();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold">Built-In Video &amp; AV1 Screen Exporter</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 font-semibold">Resolution</label>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value as "720p" | "1080p" | "4k")}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="720p">720p HD (Small File)</option>
                <option value="1080p">1080p Full HD</option>
                <option value="4k">4K Ultra HD</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 font-semibold">Orientation</label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as "landscape" | "portrait")}
                className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="landscape">Landscape (16:9)</option>
                <option value="portrait">Portrait (9:16 Mobile)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 font-semibold">Compression Codec</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setCodec("av1")}
                className={`p-2 rounded-lg border text-left ${
                  codec === "av1" ? "bg-sky-600/20 border-sky-500 text-sky-300" : "bg-slate-950 border-slate-800"
                }`}
              >
                <div className="font-bold">AV1 (Recommended)</div>
                <div className="text-[10px] text-slate-400">Smallest file for WhatsApp</div>
              </button>
              <button
                onClick={() => setCodec("vp9")}
                className={`p-2 rounded-lg border text-left ${
                  codec === "vp9" ? "bg-sky-600/20 border-sky-500 text-sky-300" : "bg-slate-950 border-slate-800"
                }`}
              >
                <div className="font-bold">VP9 WebM</div>
                <div className="text-[10px] text-slate-400">Universal fallback</div>
              </button>
            </div>
          </div>

          {statusMsg && <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sky-300">{statusMsg}</div>}

          <div className="flex items-center justify-between gap-2 pt-2">
            {!recording ? (
              <button
                onClick={startRecording}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center justify-center gap-2"
              >
                <Video className="w-4 h-4" /> Start Studio Recording
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="flex-1 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold inline-flex items-center justify-center gap-2 animate-pulse"
              >
                <Square className="w-4 h-4" /> Stop &amp; Compress
              </button>
            )}

            {downloadUrl && (
              <a
                href={downloadUrl}
                download={`buildgrid-walkthrough-${resolution}-${codec}.webm`}
                className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Download
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
