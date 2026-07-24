# Movement Intelligence

A camera-assisted **movement observation research prototype**. It uses the real,
official Google MediaPipe Tasks Vision **Pose Landmarker** running entirely in
the browser to observe three structured movement activities and offer
transparent, rules-based exercise suggestions.

This is a **technical-feasibility prototype**, not a medical device. See
[Regulatory and claims constraints](#regulatory-and-claims-constraints) below.

## Prototype purpose

Movement Intelligence demonstrates that an ordinary laptop or tablet camera can
assist with *observing* (not diagnosing):

- functional lower-body movement and sit-to-stand performance
- gait, turning and functional mobility
- static standing balance
- movement consistency and left-right differences

Every result is traceable to recorded timing, detected movement events,
calculated landmark geometry, predefined interpretation rules and
tracking-quality information. **No general-purpose language model interprets
video or chooses exercises.** MediaPipe produces the landmark data,
deterministic TypeScript calculates the metrics, and a fixed rules engine
selects exercises from a curated library.

## Technology stack

- Next.js 16 (App Router) + React 19 + TypeScript (strict)
- `@mediapipe/tasks-vision` - official Pose Landmarker task, `VIDEO` running mode
- Browser `MediaDevices` camera API, HTML Canvas skeleton overlay
- Tailwind CSS 4
- Vitest (unit tests) + Playwright (installed, browser-flow tests)
- Local, in-browser processing only - no raw video is ever uploaded

## Real MediaPipe integration

The Pose Landmarker model (`pose_landmarker_lite`, float16, official Google
asset) is downloaded once into `public/models/pose_landmarker_lite.task` and
served locally - the app never fetches the model from a third-party CDN at
runtime. The WASM runtime is copied from the installed `@mediapipe/tasks-vision`
npm package into `public/mediapipe/wasm/` by `scripts/copy-mediapipe-wasm.mjs`,
which runs automatically via the `postinstall` npm script (that directory is
gitignored - it is regenerated from `node_modules` on every `npm install`).

`src/lib/mediapipe/poseLandmarker.ts` configures the task for:

- `runningMode: 'VIDEO'`
- `numPoses: 1`
- GPU delegate with automatic fallback to CPU if GPU init fails
- normalised landmarks, world landmarks, visibility and presence values

All 33 landmark indexes/names are typed in `src/types/landmarks.ts`, along
with the official MediaPipe `POSE_CONNECTIONS` skeleton topology used for
overlay rendering.

## Data flow

```
Camera
  ↓
MediaPipe Pose Landmarker (real, local WASM + model)
  ↓
33 Pose Landmarks (normalised + world + visibility/presence)
  ↓
Filtering and Quality Checks  (EMA smoothing, gap interpolation, outlier rejection)
  ↓
Assessment State Machine      (per-assessment, framework-agnostic)
  ↓
Movement Metrics               (Metric<T> = { value, unit, quality, reason })
  ↓
Movement Themes                (ranked, evidence-linked)
  ↓
Curated Exercise Rules         (fixed library + deterministic matching)
  ↓
One or Two Suggested Exercises
```

## Installation

```bash
npm install     # also copies the MediaPipe wasm runtime into public/
npm run dev     # http://localhost:3000
```

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Run the Vitest unit suite once |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright browser-flow tests |

## Deployment

The app is a standard Next.js App Router project and deploys to Vercel (or
any Node host) without extra configuration. Ensure the `postinstall` script
runs during the build so `public/mediapipe/wasm/` is populated, and that
`public/models/pose_landmarker_lite.task` is present in the deployed build
output (it is committed to the repository).

## Camera permissions

The app requests camera access via `navigator.mediaDevices.getUserMedia` on
the camera setup screen and on each assessment screen. Camera errors
(permission denied, no camera, unsupported browser) are surfaced with plain
guidance rather than failing silently. No raw video is stored or uploaded -
frames are processed locally and only derived landmark/event data is kept.

## Architecture

```
src/
  app/                      Next.js routes (welcome, camera-setup, assessments, results, review, debug)
  components/
    camera/                 CameraView, SkeletonOverlay (canvas, subscribes to the frame bus directly)
    exercises/               SafetyScreening, ExerciseCard
    shared/                  Button, Card, SafetyBanner, StopButton, ProgressSteps, BackLink, PerformanceWarning
  hooks/                     useCamera, usePoseTracking, useTrackingQuality, useEngineDriver, useSession, useSpeech
  lib/
    mediapipe/                Pose Landmarker loader, frame pub-sub bus, skeleton drawing
    geometry/                  distance/angle/kinematics/sway math (pure, unit-tested)
    filtering/                 EMA smoothing, gap interpolation, outlier rejection, visibility checks
    assessment-engine/         positioning guidance, capture-quality scoring, quality collector
    recommendation-engine/     movement-theme ranking, exercise matching
    recording/                 localStorage session store, JSON/CSV export
  assessments/
    sit-to-stand/               Five-Times Sit-to-Stand state machine + metrics
    timed-up-and-go/            Timed Up and Go state machine + metrics
    tandem-balance/              Tandem Stance Balance Hold state machine + metrics
  exercises/                   Curated exercise library (fixed data, not AI-generated)
  types/, constants/           Shared types and central threshold/config files
  tests/                        Vitest unit tests + synthetic landmark fixtures
public/
  models/                      Real MediaPipe .task model (committed)
  mediapipe/wasm/               MediaPipe WASM runtime (generated by postinstall, gitignored)
```

Camera acquisition, MediaPipe inference, smoothing, geometry, state machines,
metric calculation, interpretation rules, exercise matching and rendering are
kept in separate modules - no assessment logic lives inside a React
component. Each `assessments/*/engine.ts` is a plain, framework-agnostic
class: it is fed frames via `processFrame()` and produces metrics via
`computeMetrics()`, independent of React, which is what makes it directly
unit-testable with synthetic landmark sequences (see `src/tests/`).

### Performance

Per-frame MediaPipe results are **not** pushed into React state. A small
pub-sub (`FrameBus`, `src/lib/mediapipe/frameBus.ts`) delivers every frame
directly to the canvas overlay and to assessment engines via `requestAnimationFrame`;
UI-facing React state (rep counts, phase text, tracking-quality banners) is
updated at a throttled ~10 Hz via `useEngineDriver`/`useTrackingQuality`, not
on every frame.

Inference itself runs at a **configurable target rate**
(`PERFORMANCE_THRESHOLDS.targetInferenceFps`, default 24 fps) independent of
the display's refresh rate - `usePoseTracking` only calls the model when the
target interval has elapsed (`shouldRunInference`,
`src/lib/assessment-engine/performanceMonitor.ts`). Because a `requestAnimationFrame`
tick that arrives before the interval is due is simply skipped, this also
gives us **frame skipping under load** for free: the model is never asked to
run faster than it can keep up. A rolling average of inference latency and
fps (`RollingAverage`) feeds a `LowPerformanceDetector`, which requires
several consecutive degraded readings (not one slow frame) before flipping
`lowPerformance` to true - this is surfaced as a warning banner
(`PerformanceWarning`) on the camera-setup and every assessment setup screen,
with a manual "reduce camera quality" action (`useCamera.requestLowerQuality`)
that restarts the stream at a lower resolution. GPU delegate is attempted
first with automatic CPU fallback (`src/lib/mediapipe/poseLandmarker.ts`).
Web-Worker-based inference is not implemented in v1 - see Known limitations.

## Accessibility

Built for older users and calm, low-clutter use rather than a technical
dashboard feel:

- **Large text and touch targets**: base body text is 17px/1.6 line-height;
  interactive checkboxes/radios sit inside a full-row label with a 44px
  (`min-h-11`) minimum touch target, meeting WCAG 2.5.5.
- **Progress indicators**: a persistent `ProgressSteps` bar (Welcome → Camera
  setup → Assessments → Results) orients the user at every stage of the main
  journey, in addition to the numbered 1-5 sequence on the assessment
  selection screen.
- **Back and stop controls**: a `BackLink` is present on every setup screen;
  a fixed `StopButton` is present throughout every active assessment. Neither
  relies on the browser's own back button.
- **Spoken instructions with captions**: `useSpeech` wraps
  `SpeechSynthesisUtterance` and always also renders the spoken text as an
  `aria-live` caption, so instructions are available with audio off or
  unsupported.
- **No colour-only signalling**: capture-quality, positioning guidance and
  performance warnings always pair colour with a text label/icon.
- **Keyboard accessibility**: every interactive element is a native
  `<button>`, `<input>`, or `<a>`/`next/link` - no custom non-semantic
  clickable `<div>`s. A skip-to-content link (`.skip-link` in `globals.css`)
  lets keyboard users jump past repeated navigation straight to `#main-content`.
- **Reduced motion**: a `prefers-reduced-motion: reduce` media query in
  `globals.css` disables decorative animation/transition duration app-wide;
  the live camera/skeleton feed is exempt as essential real-time content, not
  decorative motion.
- **Zoom**: the viewport does not set `maximumScale`, so pinch-to-zoom stays
  available for low-vision users (WCAG 1.4.4).

## Assessment state machines

Each assessment (`src/assessments/*/engine.ts`) implements the state machine
described in the product spec (e.g. Sit-to-Stand: `SEATED_START → RISING →
STANDING → LOWERING → SEATED`, repeated, with `COMPLETE`/`INVALID`/`STOPPED`
terminal states). Transitions use **multi-frame hysteresis**
(`minStateFramesForConfirmation`) and **minimum phase durations**
(`minPhaseDurationMs`) so a single noisy frame can never register a
repetition or phase change - see `src/constants/thresholds.ts` for every
tunable value (nothing is a buried magic number).

Timed Up and Go's turn/walking-direction detection is inferred from
hip-midpoint horizontal velocity and direction reversal, since a monocular
camera cannot resolve exact travel distance or body rotation - step counts,
cadence and stride-related values are explicitly labelled `limited` quality
with a "not a calibrated measurement" reason rather than presented as exact.

Tandem Balance auto-starts the hold once shoulder movement has settled below
a threshold for a sustained period (a proxy for "support released"), and
always exposes a manual start/support-taken fallback in the UI, since
reliably detecting "hand left a support surface" from pose landmarks alone is
not robust.

## Geometry and filtering

`src/lib/geometry/` provides tested, pure functions for distance, midpoint,
joint/trunk angles, velocity, angular velocity, direction changes, peaks/
minima, temporal consistency (coefficient of variation) and sway-path/range
approximations. `src/lib/filtering/` provides an exponential-moving-average
landmark smoother, short-gap interpolation (frames are marked `interpolated`
and a gap beyond `maxInterpolationGapFrames` is never used to drive a movement
event), and single-frame outlier rejection.

## Data quality

Every derived metric is a `Metric<T>` (`src/types/metrics.ts`):

```ts
{ value: number | null; unit: string; quality: 'good' | 'limited' | 'unavailable'; reason?: string }
```

Every completed assessment also gets an overall capture-quality rating -
`Good capture quality` / `Usable with limitations` / `Repeat recommended` /
`Insufficient data` - computed deterministically from frame rate, missing-frame
percentage, required-landmark visibility, jitter and whether the assessment
actually completed (`src/lib/assessment-engine/qualityScoring.ts`). Weak
tracking is never hidden behind a confident-looking result.

## Exercise recommendation logic

`src/exercises/library.ts` is a fixed, hand-authored library (16 exercises
across sit-to-stand/lower-body, gait/stepping and static-balance categories).
`src/lib/recommendation-engine/themes.ts` groups observations from
quality-acceptable assessments into up to three ranked movement themes;
`matchExercises.ts` deterministically picks one primary and, from a
*different* theme, one complementary exercise, applying safety-exclusion
rules and never repeating an exercise. Every recommendation carries its
supporting observations and a reason string. A safety-screening form
(`src/components/exercises/SafetyScreening.tsx`) runs before any exercise is
shown; a "yes" to pain, needing physical assistance, concerning symptoms
during the assessment, or having been advised against unsupervised exercise
suppresses exercise suggestions entirely in favour of a "talk to a
professional" message.

## Privacy model

- Camera frames are processed locally in the browser only.
- Raw video is never uploaded and never persisted.
- Only derived landmarks, world landmarks, visibility values, computed
  metrics, detected events, quality data and recommendations are stored, in
  `localStorage` (`src/lib/recording/storage.ts`).
- The results screen offers JSON export, CSV summary export, and full
  session deletion.

## Known limitations (v1)

- MediaPipe landmarks are estimated anatomical reference points, not
  guaranteed exact joint centres.
- A monocular camera does not measure force, muscle strength or centre of
  pressure. Sway/strength-adjacent metrics are explicitly labelled
  experimental/estimated.
- World landmarks are not equivalent to calibrated clinical measurements;
  camera angle affects observed geometry.
- Timed Up and Go's 3-metre walk is user-marked, not camera-calibrated; step
  counts and cadence are estimates from vertical ankle-motion peaks, not a
  validated gait measurement. There is no interactive zone-calibration UI in
  v1 (spec section 10's "optional calibration screen" is a documented gap).
- Camera-movement detection (as a capture-quality factor) is not yet
  implemented and is conservatively left `false`.
- Practitioner review mode (v1) supports event/metric inspection and reviewer
  notes; it does not yet include landmark-animation replay or per-repetition
  boundary editing beyond the sit-to-stand rep-count adjustment on the result
  screen.
- Loose clothing, occlusion, low lighting and walking aids may affect
  tracking quality.
- Exercise matching is prototype rules logic, not a validated clinical
  prescription. Timing/event detection should be compared against human
  measurement before being relied on.
- Inference still runs on the main thread. A Web Worker (with `OffscreenCanvas`
  for the overlay) would keep the UI thread free during heavy processing but
  is not implemented in v1; the configurable-rate throttling and frame
  skipping in `usePoseTracking` mitigate the main-thread cost in the
  meantime. "Graceful resolution reduction" is a manual, user-initiated
  action (the performance warning banner's "reduce camera quality" button)
  rather than automatic.

## Testing

`npm test` runs the Vitest unit suite (76 tests) covering geometry, EMA
smoothing/gap-interpolation/outlier-rejection, quality-scoring, all three
assessment state machines (driven with synthetic landmark sequences - see
`src/tests/fixtures/syntheticLandmarks.ts` - which are used for algorithm
testing only, never as real application results), movement-theme ranking,
exercise matching/exclusion, performance-monitor throttling/degradation
detection, and JSON/CSV export.

`npm run test:e2e` runs Playwright against a real headless Chromium with
`--use-fake-device-for-media-stream`, covering: the welcome-screen safety
gate, real camera permission + stream attachment + real MediaPipe model
loading, and the accessibility affordances (skip link, progress indicator,
back links). The Playwright config launches the pre-installed Chromium
binary directly (`playwright.config.ts`) rather than downloading a
headless-shell build.

## Debug mode

`/debug` shows all 33 live landmarks (index, name, x/y/z, visibility),
pipeline status (model load state, delegate, fps, inference latency,
interpolation/gap flags) and a "download debug report" button that exports
the current thresholds and last frame as JSON.

## Regulatory and claims constraints

This prototype does **not** diagnose a condition, predict or calculate falls
risk, identify disease, prescribe treatment, or replace a physiotherapist or
other healthcare professional. The single source of truth for the intended
use statement is `src/constants/intended-purpose.ts` - review this file
before any pilot or commercial deployment. UI copy consistently uses
"movement observation", "camera-assisted measurement" and "practice
suggestion" rather than clinical/diagnostic language.

## Validation roadmap

- Compare automated timing/event detection against human stopwatch/video
  review across a range of body types, clothing and lighting conditions.
- Add interactive TUG zone calibration and camera-movement detection.
- Extend practitioner review mode with landmark-animation replay.
- Move MediaPipe inference to a Web Worker with `OffscreenCanvas`, and make
  resolution reduction automatic rather than user-initiated.
- Formal review of `intended-purpose.ts` and exercise library wording before
  any pilot involving real participants.
