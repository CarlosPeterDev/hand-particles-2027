import React, { useCallback, useEffect, useRef, useState } from 'react';
import ParticleCanvas from './components/ParticleCanvas';
import { HandTrackerService } from './utils/handTracker';
import { HolidayAudioEngine } from './utils/audioEngine';

function friendlyCameraError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission is blocked. Allow camera access for this site, then reload the page.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device.';
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is busy or in use by another app. Close it, then reload the page.';
    default:
      return err?.message || 'Could not start the camera. Reload the page to try again.';
  }
}

export default function App() {
  const [activeShape, setActiveShape] = useState('intro2027');
  const [quality] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
      ? 'low'
      : 'normal'
  );
  const [burstSignal, setBurstSignal] = useState(0);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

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

  if (import.meta.env.DEV) {
    // test hooks (dev server only)
    window.__hand = handStateRef;
    window.__setShape = setActiveShape;
  }

  if (!audioRef.current) {
    audioRef.current = new HolidayAudioEngine();
  }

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
  }, []);

  const startCamera = useCallback(async () => {
    if (startingRef.current) return;
    startingRef.current = true;
    setCameraError('');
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
          'Could not load the hand-tracking engine. Check your connection, then reload the page.'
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
    let gotFrame = false;
    const startedAt = performance.now();

    const loop = (now) => {
      rafId = requestAnimationFrame(loop);
      const video = videoRef.current;
      const tracker = trackerRef.current;
      if (!video || !tracker) return;

      if (tracker.failed) {
        setCameraError(
          `${tracker.lastError || 'Hand tracking stopped working.'} Reload the page to try again.`
        );
        stopCamera();
        return;
      }

      const res = tracker.detect(video, now);
      if (!res) {
        if (!gotFrame && now - startedAt > 10000) {
          setCameraError('The camera is on but no video frames are arriving. Reload the page to try again.');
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
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [cameraActive, stopCamera]);

  // Music plays by itself (no controls). Browsers keep sound blocked until they allow it,
  // so keep trying quietly; the melody starts the moment sound is permitted.
  useEffect(() => {
    const eng = audioRef.current;
    eng.play();
    const unlock = () => eng.tryResume();
    const events = ['pointerdown', 'touchstart', 'keydown', 'click'];
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    const timer = window.setInterval(unlock, 1000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (cameraActive) audioRef.current.tryResume();
  }, [cameraActive]);

  return (
    <main className="relative w-[100dvw] h-[100dvh] overflow-hidden bg-[#05070d]">
      <ParticleCanvas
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

      {cameraError && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-10 max-w-[80vw] text-center text-sm text-rose-300/90">
          {cameraError}
        </div>
      )}
    </main>
  );
}
