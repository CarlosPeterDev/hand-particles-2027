# Hand Particles 2027 — Spatial Holiday & Gesture Studio

A hand-controlled 3D particle morphing web application powered by **MediaPipe Hands** (`@mediapipe/hands`, bundled locally), **Three.js** custom GLSL shaders, and **Web Audio API** (`AnalyserNode`).

## Features

- **Trail-to-Shape Swirl Morphing:** Particles originate as a glowing midnight stardust ribbon in `#05070d` space and swirl smoothly into multi-color 3D formations.
- **Core Holiday Gesture Pack (Finger Count & Fist):**
  - Idle / intro: dots scattered everywhere gather into **Merry Christmas 2027**, then drift as **magic dust**
  - Point (index finger only): **Wizard Wand** — magic dust everywhere; dots orbit your fingertip, draw circles to cast a spell
  - Thumb only: **Snowman** with carrot nose, scarf, coal buttons & top hat
  - `2` Fingers: **Decorated Christmas Tree** with golden spiral garland, multicolor ornaments & apex star
  - `3` Fingers: **Rudolph Reindeer Bust** with branching antlers & glowing red nose
  - `4` Fingers: **Wrapped Gift Box** with golden satin ribbon & 3D bow
  - `5` Fingers (Open Hand): **6-Pointed Crystal Snowflake** emerging from a frost cloud
  - `Fist`: **Santa's Sleigh & Leaping Reindeer** with trailing stardust & **MERRY CHRISTMAS** 3D particle text
- **Expressive Hand Controls:**
  - Figures stay upright and the same size (no flipping, no zooming).
  - **Mirrored X/Y & Velocity:** Moving your hand right moves the 3D object right, with velocity-reactive curl turbulence.
  - **Wrist Roll & Palm Depth:** Tilts/rolls and adjusts Z-depth smoothly.
  - **Two-Hand Spread & Fist → Open Palm Combo:** Spread two hands to expand; snap from Fist to Open Palm for a golden supernova burst.
- **Extra 2027 & Cosmos Pack:**
  - **2027 Spatial Typography**, **Saturn with Rings**, **4-Arm Spiral Galaxy**, **Aurora Heart**, **Fireworks Burst**, and **Custom 3D Text**.
- **2027 Spatial Intro, Quality & Capture:**
  - `Low / Medium / High` particle density toggle (`6,500` / `14,000` / `25,000` particles).
  - **Snap PNG** instant high-res canvas export.
  - **Auto-start camera:** The camera starts as soon as the site opens (no start button) and runs in the background with no on-screen preview. Use the **Cam On / Cam Off** button to pause or retry.
  - **100% Local Privacy:** Webcam landmarks are processed strictly on-device in the browser; no video is recorded or uploaded.

## Audio & Licensing

- **Built-in Web Audio API Holiday Synthesizer (`synth` mode):** Polyphonic celesta, glockenspiel, and sleigh-bell arrangement of *"We Wish You a Merry Christmas"* and *"Jingle Bells"*, routed through `AnalyserNode` for real-time audio-reactive particle pulsing with zero external CORS dependencies.
- **Optional Orchestral Track (`CC-BY` mode):** *"We Wish You a Merry Christmas"* (ISRC `USUAN1100369`) by **Kevin MacLeod** ([incompetech.com](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100369&Search=Search) / [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:We_Wish_you_a_Merry_Christmas_(Kevin_MacLeod_)_(ISRC_USUAN1100369).oga)), licensed under **Creative Commons Attribution 3.0 Unported / 4.0 International (CC BY 3.0 / 4.0)**, with automatic fallback to the built-in synth if blocked.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Keyboard Fallback Controls

- `0`–`9`: Switch formations (`0` Wizard Magic, `1`–`5` Holiday Pack, `S` Sleigh, `6` 2027, `7` Saturn, `8` Galaxy, `9` Heart, `I` Intro)
- `F`: Fireworks Burst
- `Space`: Trigger Supernova Burst
- `M`: Play / Pause Holiday Audio
