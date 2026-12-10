import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import ParticleCanvas from './components/ParticleCanvas';
import HudControls from './components/HudControls';
import { HandTrackerService } from './utils/handTracker';
import { HolidayAudioEngine } from './utils/audioEngine';
import { SHAPE_CATALOG } from './utils/shapes';

function friendlyCameraError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission is blocked. Allow camera access for this site, then tap Cam Off to retry.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device.';
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is busy or in use by another app. Close it, then tap Cam Off to retry.';
    default:
      return err?.message || 'Could not start the camera. Tap Cam Off to retry.';
  }
}

export default function App() {
  const [activeShape, setActiveShape] = useState('intro2027');
  const [quality, setQuality] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
      ? 'low'
      : 'normal'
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
  const mountedRef = useRef(false);
  const startingRef = useRef(false);
  const introDoneRef = useRef(false);
  const autoStartedRef = useRef(false);
  const streamRef = useRef(null);
  const trackerRef = useRef(null);
  const audioRef = useRef(null);
  const handStateRef = useRef({
    handCount: 0,
    fingersUp: 0,
    offsetX: 0,
    offsetY: 0,
    indexTipX: 0,
    indexTipY: 0,
    tipNX: 0.5,
    tipNY: 0.5,
    gestureKey: 'none',
    depthZ: 0,
    roll: 0,
    pinchFactor: 1,
    twoHandScale: 1,
    velocity: 0,
    burstTriggered: false,
  });

  if (import.meta.env.DEV) window.__hand = handStateRef; // test hook (dev server only)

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
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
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
    if (startingRef.current) return;
    startingRef.current = true;
    setCameraError('');
    setIsLoadingCamera(true);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API is unavailable in this browser. Please open the site over HTTPS.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;

      if (trackerRef.current?.failed) {
        trackerRef.current.dispose();
        trackerRef.current = null;
      }
      if (!trackerRef.current) {
        trackerRef.current = new HandTrackerService();
      }
      try {
        await trackerRef.current.init();
      } catch {
        throw new Error(
          'Could not load the hand-tracking engine. Check your connection, then tap Cam Off to retry.'
        );
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraActive(true);
    } catch (err) {
      setCameraError(friendlyCameraError(err));
      stopCamera();
    } finally {
      startingRef.current = false;
      setIsLoadingCamera(false);
    }
  }, [stopCamera]);

  // The "Merry Christmas 2027" intro plays as soon as the site loads (independent of
  // the camera); afterwards hand gestures take over.
  useEffect(() => {
    const t = setTimeout(() => {
      introDoneRef.current = true;
      setActiveShape((prev) => (prev === 'intro2027' ? 'magic' : prev));
    }, 9500);
    return () => clearTimeout(t);
  }, []);

  // Start the camera as soon as the site opens (no "start" button).
  useEffect(() => {
    if (autoStartedRef.current) return;
    autoStartedRef.current = true;
    startCamera();
  }, [startCamera]);

  useEffect(() => {
    if (!cameraActive) return;
    let rafId = 0;
    let lastUiSync = 0;
    let gotFrame = false;
    const startedAt = performance.now();

    const loop = (now) => {
      rafId = requestAnimationFrame(loop);
      const video = videoRef.current;
      const tracker = trackerRef.current;
      if (!video || !tracker) return;

      if (tracker.failed) {
        setCameraError(
          `${tracker.lastError || 'Hand tracking stopped working.'} Tap Cam Off to retry.`
        );
        stopCamera();
        return;
      }

      const res = tracker.detect(video, now);
      if (!res) {
        if (!gotFrame && now - startedAt > 10000) {
          setCameraError('The camera is on but no video frames are arriving. Tap Cam Off to retry.');
          stopCamera();
        }
        return;
      }
      gotFrame = true;

      handStateRef.current = res;

      if (
        introDoneRef.current &&
        res.handCount > 0 &&
        res.gestureKey &&
        res.gestureKey !== 'none'
      ) {
        const next = res.gestureKey === 'wand' ? 'magic' : res.gestureKey;
        setActiveShape((prev) => (prev !== next ? next : prev));
      }

      if (res.burstTriggered) {
        setBurstSignal((n) => n + 1);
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
  }, [cameraActive, stopCamera]);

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

  // Keyboard fallback / testing: 0 magic, 1-5 holiday pack, S sleigh, 6-9 extras, F fireworks.
  useEffect(() => {
    const keyMap = {
      0: 'magic',
      1: 'snowman',
      2: 'tree',
      3: 'reindeer',
      4: 'gift',
      5: 'snowflake',
      s: 'sleigh',
      6: 'year2027',
      7: 'saturn',
      8: 'galaxy',
      9: 'heart',
      f: 'fireworks',
      i: 'intro2027',
    };
    const onKey = (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === ' ') {
        e.preventDefault();
        setBurstSignal((n) => n + 1);
      } else if (k === 'm') {
        handleToggleAudioPlay();
      } else if (keyMap[k]) {
        introDoneRef.current = true;
        setActiveShape(keyMap[k]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleAudioPlay]);

  const handleSnapPng = useCallback(() => {
    const meta = SHAPE_CATALOG.find((s) => s.id === activeShape);
    canvasRef.current?.capturePng(meta?.name || activeShape);
  }, [activeShape]);

  return (
    <main className="relative w-[100dvw] h-[100dvh] overflow-hidden bg-[#05070d]">
      <ParticleCanvas
        ref={canvasRef}
        shapeId={activeShape}
        customText="MERRY CHRISTMAS 2027"
        quality={quality}
        handStateRef={handStateRef}
        audioEngine={audioRef.current}
        burstSignal={burstSignal}
      />

      {/* Camera feed stays running for hand tracking but is never shown on screen. */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        className="fixed top-0 left-0 w-40 h-24 opacity-0 pointer-events-none -z-10"
      />

      <HudControls
        activeShape={activeShape}
        quality={quality}
        onChangeQuality={setQuality}
        cameraActive={cameraActive}
        cameraLoading={isLoadingCamera}
        cameraError={cameraError}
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
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        canInstallApp={Boolean(installPrompt)}
        onInstallApp={handleInstallApp}
      />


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
