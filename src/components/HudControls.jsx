import React, { useState } from 'react';
import {
  Camera,
  CameraOff,
  Download,
  HelpCircle,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { SHAPE_CATALOG } from '../utils/shapes';
import ChristmasTreeLogo from './ChristmasTreeLogo';

export default function HudControls({
  activeShape,
  onSelectShape,
  customText,
  onChangeCustomText,
  quality,
  onChangeQuality,
  cameraActive,
  onToggleCamera,
  handStats,
  audioPlaying,
  audioMuted,
  audioVolume,
  audioMode,
  onToggleAudioPlay,
  onToggleAudioMute,
  onChangeAudioVolume,
  onChangeAudioMode,
  onSnapPng,
  onTriggerBurst,
  isFullscreen,
  onToggleFullscreen,
  canInstallApp,
  onInstallApp,
  videoRef,
  overlayCanvasRef,
}) {
  const [packTab, setPackTab] = useState('holiday');
  const [showGuide, setShowGuide] = useState(false);

  const activeMeta = SHAPE_CATALOG.find((s) => s.id === activeShape) || SHAPE_CATALOG[0];
  const visibleShapes = SHAPE_CATALOG.filter((s) => s.pack === packTab);

  return (
    <>
      <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[#090d1a]/75 backdrop-blur-xl border border-white/15 shadow-lg">
          <ChristmasTreeLogo className="w-8 h-8 shrink-0" />
          <div className="leading-tight">
            <div className="text-xs sm:text-sm font-semibold text-white flex items-center gap-2">
              <span>{activeMeta.name}</span>
              {handStats.handCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-medium">
                  {handStats.handCount === 2 ? '2 Hands' : `${handStats.fingersUp} Fingers`}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              {handStats.handCount > 0
                ? `Scale ${(handStats.pinchFactor * (handStats.twoHandScale || 1)).toFixed(2)}x • ${activeMeta.gesture}`
                : cameraActive
                ? 'Show hand to camera to sculpt'
                : 'Manual / Keyboard mode (Keys 0–9)'}
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-[#090d1a]/75 backdrop-blur-xl border border-white/15">
            <button
              type="button"
              onClick={onToggleAudioPlay}
              title={audioPlaying ? 'Pause Holiday Audio' : 'Play Holiday Audio'}
              className="p-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 transition"
            >
              {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleAudioMute}
              title={audioMuted ? 'Unmute' : 'Mute'}
              className="p-1.5 rounded-xl hover:bg-white/10 text-slate-200 transition"
            >
              {audioMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audioVolume}
              onChange={(e) => onChangeAudioVolume(parseFloat(e.target.value))}
              aria-label="Audio Volume"
              className="w-14 sm:w-16 accent-amber-400 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => onChangeAudioMode(audioMode === 'synth' ? 'orchestral' : 'synth')}
              title="Switch between Built-in Holiday Chimes & Kevin MacLeod CC-BY 3.0 Track"
              className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] text-slate-300 transition"
            >
              <Music className="w-3 h-3 text-cyan-300" />
              <span>{audioMode === 'synth' ? 'Chimes' : 'CC-BY'}</span>
            </button>
          </div>

          <div className="hidden sm:inline-flex items-center rounded-2xl bg-[#090d1a]/75 backdrop-blur-xl border border-white/15 p-1 text-[11px]">
            {['low', 'medium', 'high'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onChangeQuality(q)}
                className={`px-2 py-1 rounded-xl capitalize transition ${
                  quality === q
                    ? 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {q === 'medium' ? 'Med' : q}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onTriggerBurst}
            title="Trigger Supernova Burst (Space)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#090d1a]/75 hover:bg-white/15 backdrop-blur-xl border border-white/15 text-xs font-medium text-amber-200 transition"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Burst</span>
          </button>

          <button
            type="button"
            onClick={onSnapPng}
            title="Snap PNG"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#090d1a]/75 hover:bg-white/15 backdrop-blur-xl border border-white/15 text-xs font-medium text-white transition"
          >
            <Download className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Snap PNG</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode'}
            className="p-2 rounded-2xl bg-[#090d1a]/75 hover:bg-white/15 backdrop-blur-xl border border-white/15 text-slate-200 transition"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-cyan-300" />
            ) : (
              <Maximize2 className="w-4 h-4 text-cyan-300" />
            )}
          </button>

          {canInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              title="Install as Web App"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 backdrop-blur-xl border border-emerald-400/35 text-xs font-medium text-emerald-200 transition"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Install</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleCamera}
            title={cameraActive ? 'Pause Camera' : 'Enable Camera'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl backdrop-blur-xl border text-xs font-medium transition ${
              cameraActive
                ? 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200'
                : 'bg-[#090d1a]/75 border-white/15 text-slate-200 hover:bg-white/15'
            }`}
          >
            {cameraActive ? <Camera className="w-3.5 h-3.5" /> : <CameraOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{cameraActive ? 'Cam On' : 'Cam Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            title="Gesture & Controls Guide"
            className="p-2 rounded-2xl bg-[#090d1a]/75 hover:bg-white/15 backdrop-blur-xl border border-white/15 text-slate-200 transition"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className={`fixed right-3 bottom-20 z-20 w-32 sm:w-44 aspect-video rounded-2xl overflow-hidden border border-white/20 bg-slate-950/80 shadow-xl transition-opacity duration-300 ${
          cameraActive ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
        <canvas
          ref={overlayCanvasRef}
          width={320}
          height={180}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
        <div className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/55 text-[9px] text-slate-300">
          Local AI • Not Recorded
        </div>
      </div>

      <div className="fixed bottom-3 left-3 right-3 z-20 flex flex-col items-center gap-2 pointer-events-none">
        {activeShape === 'customText' && (
          <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#090d1a]/85 backdrop-blur-xl border border-amber-300/30 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <input
              type="text"
              value={customText}
              maxLength={22}
              onChange={(e) => onChangeCustomText(e.target.value)}
              placeholder="Type custom 3D text..."
              className="bg-transparent text-xs sm:text-sm text-white placeholder-slate-400 outline-none w-44 sm:w-56"
            />
          </div>
        )}

        <div className="pointer-events-auto max-w-full flex items-center gap-1.5 px-2 py-1.5 rounded-2xl bg-[#090d1a]/80 backdrop-blur-xl border border-white/15 shadow-2xl overflow-x-auto">
          <div className="flex items-center rounded-xl bg-white/5 p-0.5 shrink-0 mr-1">
            <button
              type="button"
              onClick={() => setPackTab('holiday')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                packTab === 'holiday'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Holiday
            </button>
            <button
              type="button"
              onClick={() => setPackTab('extra')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                packTab === 'extra'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              2027 &amp; More
            </button>
          </div>

          {visibleShapes.map((shape) => {
            const selected = activeShape === shape.id;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => onSelectShape(shape.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition ${
                  selected
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'bg-white/5 hover:bg-white/10 text-slate-200'
                }`}
              >
                <span className="opacity-75 text-[11px]">{shape.badge}</span>
                <span>{shape.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-3xl border border-white/15 bg-[#090d1a]/95 p-5 sm:p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold">Gestures &amp; Controls</h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
              <li><strong className="text-white">1–5 Fingers:</strong> Snowman, Christmas Tree, Reindeer, Gift Box, Snowflake</li>
              <li><strong className="text-white">Fist:</strong> Santa Sleigh &amp; Leaping Reindeer + Merry Christmas</li>
              <li><strong className="text-white">Pinch (Thumb + Index):</strong> Zoom &amp; tighten/expand particle scale</li>
              <li><strong className="text-white">Move / Roll / Depth:</strong> Mirrored X/Y position, wrist tilt, and Z depth</li>
              <li><strong className="text-white">Two Hands:</strong> Spread palms apart to expand the 3D formation</li>
              <li><strong className="text-white">Combo (Fist → Open Palm):</strong> Triggers a golden supernova burst</li>
              <li><strong className="text-white">Keyboard Fallback:</strong> Keys 0–9 switch shapes, Space = Burst, M = Music</li>
            </ul>
            <div className="mt-4 pt-3 border-t border-white/10 text-[11px] text-slate-400">
              Audio: Built-in Web Audio API Holiday Chimes + optional CC-BY 3.0 &ldquo;We Wish You a Merry Christmas&rdquo; by Kevin MacLeod (incompetech.com / Wikimedia Commons).
            </div>
          </div>
        </div>
      )}
    </>
  );
}
