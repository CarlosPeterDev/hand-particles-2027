import React from 'react';
import {
  Camera,
  Sparkles,
  ShieldCheck,
  Hand,
  Music,
  Download,
  Sliders,
} from 'lucide-react';

const GESTURE_PILLS = [
  { key: '1', label: 'Snowman' },
  { key: '2', label: 'Tree' },
  { key: '3', label: 'Reindeer' },
  { key: '4', label: 'Gift Box' },
  { key: '5', label: 'Snowflake' },
  { key: '✊', label: 'Sleigh + Merry Christmas' },
];

export default function IntroOverlay({
  onStartCamera,
  onStartDemo,
  quality,
  onChangeQuality,
  onSnapPng,
  isLoadingCamera,
  cameraError,
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-slate-950/45 backdrop-blur-[3px]">
      <div className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-3xl border border-white/15 bg-[#090d1a]/80 backdrop-blur-2xl shadow-2xl p-5 sm:p-8 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>2027 SPATIAL GESTURE STUDIO</span>
          </div>

          <div className="flex items-center gap-2">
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
          </div>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-white via-amber-100 to-cyan-200 bg-clip-text text-transparent">
          Sculpt 3D Holiday Particles With Your Hands
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
          Hold up your hand in front of the camera to morph 14,000+ glowing particles from a midnight stardust trail into festive 3D formations, cosmic galaxies, and 2027 typography.
        </p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-300/90 flex items-center gap-1.5">
              <Hand className="w-3.5 h-3.5" /> Gesture Guide
            </span>
            <span className="text-[11px] text-slate-400">
              Pinch to zoom • Move &amp; roll hand • Fist → Open Palm for burst
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GESTURE_PILLS.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10"
              >
                <span className="w-7 h-7 shrink-0 rounded-lg bg-amber-400/15 border border-amber-300/30 text-amber-200 font-display font-bold text-xs flex items-center justify-center">
                  {item.key}
                </span>
                <span className="text-xs sm:text-sm text-slate-200 font-medium truncate">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {cameraError && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 text-xs sm:text-sm">
            {cameraError}
          </div>
        )}

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={onStartCamera}
            disabled={isLoadingCamera}
            className="flex-1 inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-300 text-slate-950 font-semibold text-sm sm:text-base shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
          >
            <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>
              {isLoadingCamera ? 'Initializing Hand Tracking...' : 'Enable Camera & Start'}
            </span>
          </button>

          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-medium text-sm transition"
          >
            <Music className="w-4 h-4 text-cyan-300" />
            <span>Explore Without Camera</span>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 text-[11px] sm:text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            100% Local Privacy: MediaPipe processes your webcam landmarks directly in your browser. No camera video is ever recorded or uploaded.
          </span>
        </div>
      </div>
    </div>
  );
}
