import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import ParticleCanvas from './components/ParticleCanvas';
import IntroOverlay from './components/IntroOverlay';
import HudControls from './components/HudControls';
import { HandTrackerService, drawLandmarksOnCanvas } from './utils/handTracker';
import { HolidayAudioEngine } from './utils/audioEngine';
import { SHAPE_CATALOG } from './utils/shapes';

const KEY_TO_SHAPE = {
  '0': 'trail',
  '1': 'snowman',
  '2': 'tree',
  '3': 'reindeer',
  '4': 'gift',
  '5': 'snowflake',
  '6': 'year2027',
  '7': 'saturn',
  '8': 'galaxy',
  '9': 'heart',
  f: 'fireworks',
  F: 'fireworks',
};

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [activeShape, setActiveShape] = useState('trail');
  const [customText, setCustomText] = useState('HAPPY 2027');
  const [quality, setQuality] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 900 ? 'low' : 'medium'
  );
  const [burstSignal, setBurstSignal] = useState(0);

  const [cameraActive, setCameraActive] = useState(false);
  const [isLoadingCamera, setIsLoadingCamera] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioVolume, setAudioVolume] = useState(0.55);
  const [audioMode, setAudioMode] = useState('synth');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  const [isPortraitPhone, setIsPortraitPhone] = useState(false);
  const [dismissedPortrait, setDismissedPortrait] = useState(false);

  const [handStats, setHandStats] = useState({
    handCount: 0,
    fingersUp: 0,
    pinchFactor: 1,
    twoHandScale: 1,
  });

  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const trackerRef = useRef(null);
  const audioRef = useRef(null);
  const handStateRef = useRef({
    handCount: 0,
    fingersUp: 0,
    offsetX: 0,
    offsetY: 0,
    depthZ: 0,
    roll: 0,
    pinchFactor: 1,
    twoHandScale: 1,
    velocity: 0,
    burstTriggered: false,
  });

  if (!audioRef.current) {
    audioRef.current = new HolidayAudioEngine();
  }

  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitPhone(portrait);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is unsupported
    }
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => {});
    setInstallPrompt(null);
  }, [installPrompt]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (trackerRef.current) {
        trackerRef.current.dispose();
      }
      if (audioRef.current) {
        audioRef.current.dispose();
      }
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    handStateRef.current.handCount = 0;
    setHandStats({ handCount: 0, fingersUp: 0, pinchFactor: 1, twoHandScale: 1 });
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError('');
    setIsLoadingCamera(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam API is unavailable in this browser. Try HTTPS or manual mode.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;

      if (!trackerRef.current) {
        trackerRef.current = new HandTrackerService();
      }
      await trackerRef.current.init();

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraActive(true);
      setShowIntro(false);
    } catch (err) {
      setCameraError(
        err?.message || 'Camera permission denied or unavailable. You can still explore manually!'
      );
      stopCamera();
    } finally {
      setIsLoadingCamera(false);
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!cameraActive) return;
    let rafId = 0;
    let lastUiSync = 0;

    const loop = (now) => {
      rafId = requestAnimationFrame(loop);
      const video = videoRef.current;
      const tracker = trackerRef.current;
      if (!video || !tracker) return;

      const res = tracker.detect(video, now);
      if (!res) return;

      handStateRef.current = res;

      if (res.handCount > 0 && res.gestureKey && res.gestureKey !== 'none') {
        setActiveShape((prev) => (prev !== res.gestureKey ? res.gestureKey : prev));
      }

      if (res.burstTriggered) {
        setBurstSignal((n) => n + 1);
      }

      if (overlayCanvasRef.current) {
        const ctx = overlayCanvasRef.current.getContext('2d');
        if (ctx) {
          drawLandmarksOnCanvas(
            ctx,
            res.hands,
            overlayCanvasRef.current.width,
            overlayCanvasRef.current.height
          );
        }
      }

      if (now - lastUiSync > 140) {
        lastUiSync = now;
        setHandStats({
          handCount: res.handCount,
          fingersUp: res.fingersUp,
          pinchFactor: res.pinchFactor,
          twoHandScale: res.twoHandScale,
        });
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [cameraActive]);

  const handleToggleAudioPlay = useCallback(async () => {
    const eng = audioRef.current;
    if (audioPlaying) {
      eng.pause();
      setAudioPlaying(false);
    } else {
      const actualMode = await eng.play();
      setAudioMode(actualMode);
      setAudioPlaying(true);
    }
  }, [audioPlaying]);

  const handleToggleAudioMute = useCallback(() => {
    const next = !audioMuted;
    audioRef.current.setMuted(next);
    setAudioMuted(next);
  }, [audioMuted]);

  const handleChangeAudioVolume = useCallback((vol) => {
    audioRef.current.setVolume(vol);
    setAudioVolume(vol);
  }, []);

  const handleChangeAudioMode = useCallback(async (mode) => {
    const actual = await audioRef.current.setMode(mode);
    setAudioMode(actual);
  }, []);

  const handleSnapPng = useCallback(() => {
    const meta = SHAPE_CATALOG.find((s) => s.id === activeShape);
    canvasRef.current?.capturePng(meta?.name || activeShape);
  }, [activeShape]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
        return;
      }
      if (KEY_TO_SHAPE[e.key]) {
        setActiveShape(KEY_TO_SHAPE[e.key]);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setBurstSignal((n) => n + 1);
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleAudioPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleAudioPlay]);

  return (
    <main className="relative w-[100dvw] h-[100dvh] overflow-hidden bg-[#05070d]">
      <ParticleCanvas
        ref={canvasRef}
        shapeId={activeShape}
        customText={customText}
        quality={quality}
        handStateRef={handStateRef}
        audioEngine={audioRef.current}
        burstSignal={burstSignal}
      />

      {showIntro && (
        <IntroOverlay
          onStartCamera={startCamera}
          onStartDemo={() => {
            setShowIntro(false);
            setActiveShape('tree');
          }}
          quality={quality}
          onChangeQuality={setQuality}
          onSnapPng={handleSnapPng}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          canInstallApp={Boolean(installPrompt)}
          onInstallApp={handleInstallApp}
          isLoadingCamera={isLoadingCamera}
          cameraError={cameraError}
        />
      )}

      {!showIntro && (
        <HudControls
          activeShape={activeShape}
          onSelectShape={setActiveShape}
          customText={customText}
          onChangeCustomText={setCustomText}
          quality={quality}
          onChangeQuality={setQuality}
          cameraActive={cameraActive}
          onToggleCamera={() => (cameraActive ? stopCamera() : startCamera())}
          handStats={handStats}
          audioPlaying={audioPlaying}
          audioMuted={audioMuted}
          audioVolume={audioVolume}
          audioMode={audioMode}
          onToggleAudioPlay={handleToggleAudioPlay}
          onToggleAudioMute={handleToggleAudioMute}
          onChangeAudioVolume={handleChangeAudioVolume}
          onChangeAudioMode={handleChangeAudioMode}
          onSnapPng={handleSnapPng}
          onTriggerBurst={() => setBurstSignal((n) => n + 1)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          canInstallApp={Boolean(installPrompt)}
          onInstallApp={handleInstallApp}
          videoRef={videoRef}
          overlayCanvasRef={overlayCanvasRef}
        />
      )}

      {isPortraitPhone && !dismissedPortrait && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#05070d]/90 backdrop-blur-xl text-center">
          <div className="max-w-xs rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-2xl">
            <RotateCw className="w-10 h-10 text-amber-300 mx-auto mb-3 animate-spin" style={{ animationDuration: '6s' }} />
            <h2 className="font-display text-lg font-bold text-white">
              Rotate to Landscape
            </h2>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              For wide 3D particle framing and comfortable hand tracking, rotate your phone to landscape mode.
            </p>
            <button
              type="button"
              onClick={() => setDismissedPortrait(true)}
              className="mt-4 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition"
            >
              Continue Anyway
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
