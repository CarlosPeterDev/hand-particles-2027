import React from 'react';
import {
  Camera,
  Sparkles,
  ShieldCheck,
  Music,
  Download,
  Sliders,
  Maximize2,
  Minimize2,
  Smartphone,
} from 'lucide-react';
import ChristmasTreeLogo from './ChristmasTreeLogo';

export default function IntroOverlay({
  onStartCamera,
  onStartDemo,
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-slate-950/40 backdrop-blur-[2px]">
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-3xl border border-white/15 bg-[#090d1a]/80 backdrop-blur-2xl shadow-2xl p-5 sm:p-8 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>2027 SPATIAL EXPERIENCE</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-full bg-white/5 border border-white/10 p-0.5 text-xs">
              <span className="px-2 text-slate-400 hidden sm:inline-flex items-center gap-1">
                <Sliders className="w-3 h-3" /> Quality
              </span>
              {['low', 'medium', 'high'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChangeQuality(q)}
                  className={`px-2.5 py-1 rounded-full capitalize transition ${
                    quality === q
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>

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

        <div className="flex items-center gap-4">
          <ChristmasTreeLogo className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 shadow-lg shadow-emerald-500/15 animate-float-slow" />
          <div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-white via-amber-100 to-cyan-200 bg-clip-text text-transparent">
              Hand Particles 2027
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-cyan-200/80 font-medium">
              Spatial Holiday &amp; Cosmos Particle Studio
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
          Step into an interactive 3D stardust space. Raise your hand in front of the camera to sculpt festive winter formations, cosmic galaxies, and 2027 typography in real time.
        </p>

        {cameraError && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs sm:text-sm">
            {cameraError}
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={onStartCamera}
            disabled={isLoadingCamera}
            className="flex-1 inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-300 text-slate-950 font-semibold text-sm sm:text-base shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
          >
            <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>
              {isLoadingCamera ? 'Initializing Hand Tracking...' : 'Enable Camera & Enter'}
            </span>
          </button>

          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-medium text-sm transition"
          >
            <Music className="w-4 h-4 text-cyan-300" />
            <span>Enter Without Camera</span>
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

        <div className="mt-5 flex items-center gap-2 text-[11px] sm:text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            100% Local Privacy: Webcam landmarks are processed on-device by MediaPipe and never recorded or uploaded.
          </span>
        </div>
      </div>
    </div>
  );
}
