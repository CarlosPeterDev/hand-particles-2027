import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

// Files are served from this site first (copied/downloaded at build time by
// scripts/fetch-mediapipe.mjs) so tracking does not depend on third-party hosts.
// The public CDNs are only a fallback.
const BASE = import.meta.env.BASE_URL || '/';
const SOURCES = [
  {
    wasm: `${BASE}mediapipe/wasm`,
    model: `${BASE}mediapipe/hand_landmarker.task`,
  },
  {
    wasm: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm',
    model:
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task',
  },
];

const HAND_OPTIONS = {
  runningMode: 'VIDEO',
  numHands: 2,
  minHandDetectionConfidence: 0.45,
  minHandPresenceConfidence: 0.45,
  minTrackingConfidence: 0.45,
};

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class HandTrackerService {
  constructor() {
    this.landmarker = null;
    this.lastVideoTime = -1;
    this.prevPalm = null;
    this.prevFingersUp = 0;
    this.wasClosedOrPartial = false;
    this.lastClosedTime = 0;
    this.gestureHistory = [];
    this.stableGesture = null;
    this.vision = null;
    this.source = null;
    this.delegate = null;
    this.errorCount = 0;
    this.switching = false;
    this.disposed = false;
    this.failed = false;
    this.lastError = '';
  }

  async createLandmarker(delegate, source) {
    if (this.vision?.source !== source) {
      this.vision = {
        source,
        fileset: await FilesetResolver.forVisionTasks(source.wasm),
      };
    }
    return HandLandmarker.createFromOptions(this.vision.fileset, {
      baseOptions: { modelAssetPath: source.model, delegate },
      ...HAND_OPTIONS,
    });
  }

  async init() {
    if (this.landmarker) return this.landmarker;
    this.disposed = false;
    this.failed = false;
    this.errorCount = 0;

    let lastErr = null;
    for (const source of SOURCES) {
      for (const delegate of ['GPU', 'CPU']) {
        try {
          this.landmarker = await this.createLandmarker(delegate, source);
          this.source = source;
          this.delegate = delegate;
          return this.landmarker;
        } catch (err) {
          lastErr = err;
        }
      }
    }
    throw lastErr || new Error('Hand tracking model could not be loaded.');
  }

  // GPU creation can succeed on devices where GPU inference later throws on every
  // frame. After a few consecutive errors, rebuild on CPU; if CPU also fails, give up
  // and flag `failed` so the app can tell the user instead of failing silently.
  handleDetectError(err) {
    this.errorCount += 1;
    if (this.errorCount < 3) return;
    this.errorCount = 0;

    if (this.delegate === 'GPU') {
      this.switching = true;
      const old = this.landmarker;
      this.landmarker = null;
      try {
        old?.close();
      } catch {
        // ignore close errors
      }
      this.createLandmarker('CPU', this.source)
        .then((lm) => {
          if (this.disposed) {
            lm.close();
            return;
          }
          this.landmarker = lm;
          this.delegate = 'CPU';
        })
        .catch(() => {
          this.failed = true;
          this.lastError = 'Hand tracking could not start on this device.';
        })
        .finally(() => {
          this.switching = false;
        });
    } else {
      this.failed = true;
      this.lastError = err?.message || 'Hand tracking stopped working on this device.';
    }
  }

  analyzeHand(landmarks) {
    const wrist = landmarks[0];
    const thumbTip = landmarks[4];
    const thumbIp = landmarks[3];
    const indexTip = landmarks[8];
    const indexMcp = landmarks[5];
    const middleMcp = landmarks[9];
    const pinkyMcp = landmarks[17];

    const palmScale = Math.max(0.04, dist2D(wrist, middleMcp));

    const fingerPairs = [
      [8, 6],
      [12, 10],
      [16, 14],
      [20, 18],
    ];

    let fingersUp = 0;
    for (const [tipIdx, pipIdx] of fingerPairs) {
      const tipDist = dist2D(landmarks[tipIdx], wrist);
      const pipDist = dist2D(landmarks[pipIdx], wrist);
      if (tipDist > pipDist * 1.06) {
        fingersUp += 1;
      }
    }

    const thumbOut =
      dist2D(thumbTip, pinkyMcp) > dist2D(thumbIp, pinkyMcp) * 1.08 &&
      dist2D(thumbTip, indexMcp) > palmScale * 0.38;
    if (thumbOut) fingersUp += 1;

    const pinchNorm = dist2D(thumbTip, indexTip) / palmScale;
    const pinchFactor = Math.min(1.55, Math.max(0.55, 0.55 + (pinchNorm - 0.18) * 1.05));

    const cx = (wrist.x + indexMcp.x + pinkyMcp.x) / 3;
    const cy = (wrist.y + indexMcp.y + pinkyMcp.y) / 3;
    const roll = Math.atan2(pinkyMcp.y - indexMcp.y, pinkyMcp.x - indexMcp.x);
    const depthZ = Math.min(1.6, Math.max(-1.6, (palmScale - 0.18) * 6.5));

    return {
      fingersUp,
      isFist: fingersUp === 0,
      isOpenPalm: fingersUp === 5,
      pinchFactor,
      cx,
      cy,
      indexTipX: (0.5 - indexTip.x) * 4.8,
      indexTipY: (0.5 - indexTip.y) * 3.0,
      roll,
      depthZ,
    };
  }

  detect(videoEl, nowMs) {
    if (this.failed || this.switching) return null;
    if (!this.landmarker || !videoEl || videoEl.readyState < 2) return null;
    if (videoEl.currentTime === this.lastVideoTime) return null;
    this.lastVideoTime = videoEl.currentTime;

    let result;
    try {
      result = this.landmarker.detectForVideo(videoEl, nowMs);
      this.errorCount = 0;
    } catch (err) {
      this.handleDetectError(err);
      return null;
    }
    const hands = result?.handLandmarks || [];

    if (hands.length === 0) {
      this.prevPalm = null;
      this.gestureHistory = [];
      this.wasClosedOrPartial = false;
      return {
        handCount: 0,
        hands: [],
        gestureKey: 'none',
        fingersUp: 0,
        offsetX: 0,
        offsetY: 0,
        indexTipX: 0,
        indexTipY: 0,
        depthZ: 0,
        roll: 0,
        pinchFactor: 1,
        twoHandScale: 1,
        velocity: 0,
        burstTriggered: false,
      };
    }

    const primary = this.analyzeHand(hands[0]);
    const offsetX = (0.5 - primary.cx) * 4.2;
    const offsetY = (0.5 - primary.cy) * 2.6;

    let velocity = 0;
    if (this.prevPalm) {
      velocity = Math.min(
        1.6,
        Math.hypot(primary.cx - this.prevPalm.x, primary.cy - this.prevPalm.y) * 18
      );
    }
    this.prevPalm = { x: primary.cx, y: primary.cy };

    let twoHandScale = 1;
    if (hands.length >= 2) {
      const secondary = this.analyzeHand(hands[1]);
      const span = Math.hypot(primary.cx - secondary.cx, primary.cy - secondary.cy);
      twoHandScale = Math.min(1.85, Math.max(0.65, span * 2.4));
    }

    let burstTriggered = false;
    if (primary.fingersUp <= 2) {
      this.wasClosedOrPartial = true;
      this.lastClosedTime = nowMs;
    } else if (
      primary.isOpenPalm &&
      this.wasClosedOrPartial &&
      nowMs - this.lastClosedTime < 900
    ) {
      burstTriggered = true;
      this.wasClosedOrPartial = false;
    } else if (nowMs - this.lastClosedTime > 1000) {
      this.wasClosedOrPartial = false;
    }
    this.prevFingersUp = primary.fingersUp;

    let rawGesture = 'trail';
    if (primary.isFist) rawGesture = 'sleigh';
    else if (primary.fingersUp === 1) rawGesture = 'snowman';
    else if (primary.fingersUp === 2) rawGesture = 'tree';
    else if (primary.fingersUp === 3) rawGesture = 'reindeer';
    else if (primary.fingersUp === 4) rawGesture = 'gift';
    else if (primary.fingersUp >= 5) rawGesture = 'snowflake';

    this.gestureHistory.push(rawGesture);
    if (this.gestureHistory.length > 4) this.gestureHistory.shift();
    if (
      this.gestureHistory.length >= 3 &&
      this.gestureHistory.every((g) => g === rawGesture)
    ) {
      this.stableGesture = rawGesture;
    }

    return {
      handCount: hands.length,
      hands,
      gestureKey: this.stableGesture || rawGesture,
      fingersUp: primary.fingersUp,
      isFist: primary.isFist,
      offsetX,
      offsetY,
      indexTipX: primary.indexTipX,
      indexTipY: primary.indexTipY,
      depthZ: primary.depthZ,
      roll: primary.roll,
      pinchFactor: primary.pinchFactor,
      twoHandScale,
      velocity,
      burstTriggered,
    };
  }

  dispose() {
    this.disposed = true;
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
  }
}
