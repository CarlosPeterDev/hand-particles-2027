import React from 'react';
import {
  Camera,
  Sparkles,
  ShieldCheck,
  Download,
  Sliders,
  Maximize2,
  Minimize2,
  Smartphone,
} from 'lucide-react';
import ChristmasTreeLogo from './ChristmasTreeLogo';

const QUALITY_OPTIONS = [
  { id: 'veryLow', label: 'Very Low' },
  { id: 'low', label: 'Low' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'High' },
];

export default function IntroOverlay({
  onStartCamera,
  quality,
  onChangeQuality,
  onSnapPng,
  isFullscreen,
  onToggleFullscreen,
  canInstallApp,
  onInstallApp,
  isLoadingCamera,
  cameraError,
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-3 sm:p-6 bg-slate-950/25 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-3xl border border-white/15 bg-[#090d1a]/75 backdrop-blur-xl shadow-2xl p-5 sm:p-7 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>2027 SPATIAL CAMERA STUDIO</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onSnapPng}
              title="Capture current 3D particle frame as PNG"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Snap PNG</span>
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium transition"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-cyan-300" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-cyan-300" />
              )}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <ChristmasTreeLogo className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 shadow-lg shadow-emerald-500/15 animate-float-slow" />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-white via-amber-100 to-cyan-200 bg-clip-text text-transparent">
              Merry Christmas 2027
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-cyan-200/80 font-medium">
              Hand-Controlled 3D Particle Experience
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/5 border border-white/10 px-3 py-2">
          <span className="text-xs text-slate-300 inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-amber-300" /> Particle Quality
          </span>
          <div className="inline-flex items-center gap-1">
            {QUALITY_OPTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onChangeQuality(q.id)}
                className={`px-2.5 py-1 rounded-xl text-xs transition ${
                  quality === q.id
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {cameraError && (
          <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs sm:text-sm">
            {cameraError}
          </div>
        )}

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={onStartCamera}
            disabled={isLoadingCamera}
            className="flex-1 inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-300 text-slate-950 font-semibold text-sm sm:text-base shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
          >
            <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>
              {isLoadingCamera ? 'Starting Camera & MediaPipe...' : 'Enable Camera & Start'}
            </span>
          </button>

          {canInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 font-medium text-sm transition"
            >
              <Smartphone className="w-4 h-4" />
              <span>Install App</span>
            </button>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2 text-[11px] sm:text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            100% Local Privacy: Hand landmarks run locally in your browser; no camera video is recorded or uploaded.
          </span>
        </div>
      </div>
    </div>
  );
}
