# AI-assisted development workflow

## Project context

Sakura Calc React and Vite calculator.

## Disclosure

AI tools are used as part of the development workflow and may assist with research, planning, implementation, debugging, integration, and documentation. The exact contribution varies by task; this is not a claim that every line or feature was AI-generated.

## Human direction and responsibility

The project owner defines goals and requirements, supplies context, evaluates alternatives, chooses which changes to keep, and is responsible for reviewing the resulting implementation. AI suggestions are treated as drafts or hypotheses, not authoritative output.

## Validation

Check changes against the documented setup, available automated tests, and manual acceptance criteria. A successful check only covers the behavior it exercises. Keep untested, simulated, and prototype behavior clearly labelled.

## Project-specific focus

Describe only the calculator behavior present in the application. Avoid claiming advanced scientific functions unless implemented and verified.

## AI-assisted development milestone — 16 December 2026

- **Human direction:** The owner requested looping Blue Bird background audio, supplied the exact MP3 and confirmed permission to redistribute the recording publicly.
- **AI assistance:** Audited the existing calculator, implemented a native HTML audio player with play/pause, volume and autoplay fallback, refactored arithmetic into a separately testable module, corrected sign/percentage/decimal/scientific-notation and history edge cases, and refreshed the README, screenshots and Pages workflow.
- **Implementation choice:** Cherry blossom effects are custom React-rendered petals and CSS keyframes. At this earlier implementation milestone, no sakura-rain npm package was installed or used; the subsequent integration below supersedes that choice. Audio playback uses the native HTML Audio API, not an additional audio library.
- **Validation:** Five arithmetic regression tests and the Vite production build passed. A local Chromium smoke check verified audio loading and playback, pause retention, the loop setting, keyboard interaction, theme changes and responsive overflow checks at 320, 390, 768 and 1440 pixels. The live MP3 returned HTTP 200. npm audit --omit=dev reported zero known production-dependency vulnerabilities at the time of checking.
- **Limitations:** Audible autoplay remains subject to browser policy; the entire recording was not auditioned, and the checks do not establish full accessibility, security or mathematical correctness. Source-code licensing and audio redistribution rights remain separate.

## AI-assisted sakura-rain integration — 16 December 2026

- **Human direction:** The owner shared the [inspiration reel](https://www.instagram.com/reel/DgsO9ftJET5/) and asked to experience sakura-rain's visual effect in Sakura Calc while preserving the original interface and simplifying its source.
- **AI assistance:** Verified the exact npm package, inspected its published distribution and license, installed the pinned MIT-licensed sakura-rain 0.1.0 dependency, replaced custom petal rendering with its canvas effect, and simplified the UI and audio components into JSX.
- **Bug fixes:** Direct unary-minus entry after subtraction, safe editing of generated exponential operands, finite-value rounding at the numeric limit, and touch-compatible music autoplay fallback.
- **Validation:** Eight arithmetic regression tests, the Vite production build and production dependency audit passed locally. Chromium smoke checks confirmed one live canvas, visible petal pixels, theme switching, reduced-motion handling, click-through behavior, real audio looping, pause retention, keyboard arithmetic, touch activation and responsive widths. The screenshots were refreshed.
- **Attribution:** The original reel link is supplied by the owner; the reel itself was not independently viewed. sakura-rain is credited separately as an upstream MIT-licensed dependency. The owner retains responsibility for the app and its audio rights.

## Desktop viewport and petal refinement — 16 December 2026

- **Human direction:** The owner supplied a screenshot at 100% browser zoom showing the bottom calculator rows cut off and requested denser, larger petals.
- **AI assistance:** Increased sakura-rain from 28 to 68 petals, enlarged the size range and added a responsive compact desktop layout without redesigning the interface.
- **Validation:** Eight arithmetic tests and the production build passed. Local Chromium checks verified all 20 keys and controls fit at nine desktop viewport sizes (including 1366×647 and 1366×500), even with long input and populated history. Mobile retained horizontal fit and normal vertical scrolling. Screenshots were refreshed.

## Compact control and display polish — 16 December 2026

- **Human direction:** The owner requested smaller keypad buttons and reduced calculator width, and supplied a screenshot showing an unwanted vertical scrollbar beside the default zero.
- **AI assistance:** Narrowed the desktop shell to 820 pixels, reduced keypad row heights, allowed the panel to retain its natural compact height and repaired the result line box and overflow. Long inputs remain accessible horizontally.
- **Validation:** Eight arithmetic tests and the production build passed. Chromium verified all controls and the default zero at nine desktop viewport sizes, long-input horizontal access, internal history scrolling and mobile horizontal fit. Refreshed desktop and mobile screenshots.

## Audio buffering remediation — 16 December 2026

- **Human direction:** The owner reported repeated music interruptions during calculator use and approved the recommended audio optimization. They also supplied a YouTube reference.
- **Diagnosis:** Live Chromium instrumentation reproduced media waiting events without actual pause events, indicating network buffering rather than calculator buttons stopping music.
- **AI assistance:** Transcoded the provided recording to a 128 kbps, 3.39 MB MP3, leaving the original Downloads file unchanged. Implemented a full background download with progress, cache reuse where supported, local Blob playback, cancellable autoplay, recovery from failed downloads and accurate media-event status. No YouTube audio extraction or streaming is used.
- **Validation:** All eight arithmetic tests and the production build passed. The local preview downloaded the track on a throttled 1.2 Mbps connection in about 25 seconds. After disconnecting the browser from the network, playback continued through twenty calculator clicks, pause/resume, volume adjustment and an actual loop. A failed-download retry passed, and no browser page errors were observed.
- **Trade-off:** Slow connections may have a longer initial loading period; playback no longer relies on network delivery once the complete track is available.

## Persistent Opus audio — 16 December 2026

- **Human direction:** The owner requested a 64–96 kbps Opus replacement and persistent caching without changing the interface.
- **AI assistance:** Encoded the original supplied MP3 directly to 80 kbps stereo Opus in WebM, switched the player to that versioned asset, and added best-effort Cache Storage with network fallback and fresh-download retries. The original recording in Downloads is unchanged; the previous web MP3 remains in Git history.
- **Validation:** Eight arithmetic tests and the Vite build passed. The Opus file measured 2,198,987 bytes (83 kbps total, including container overhead). On a local Chromium preview throttled to 1.2 Mbps, the initial load took 17 seconds; a repeat visit loaded and played in about 540 ms with the HTTP cache cleared and the audio URL blocked. Offline playback through twenty calculator clicks, pause retention, volume control, looping, failed-download retry and playback with storage blocked all passed.
- **Limitations:** Audible autoplay still depends on browser policy; persistent storage can be blocked or evicted, and playback requires a browser supporting Opus/WebM. Only the audio file is cached by this feature, not the entire app.

## Stability, accessibility and audio regression QA — 19 December 2026

- **Human direction:** The owner requested a scheduled development session focused on stability, responsiveness, performance, usability and validation, while preserving the Sakura visual identity. Issue #1 asked for repeatable browser coverage of the cached Opus player and its edge cases without treating earlier intermittent-pause reports as confirmed defects on the current commit.
- **AI assistance:** Audited the current implementation and verified concrete defects before editing: pointer-clicked keypad/theme/music/history buttons retained focus and intercepted Enter; a focused volume slider disabled calculator shortcuts; the missing favicon produced console 404s; download percentages mutated a live region rapidly; the display's status label mixed hidden decoration text with the value; operator buttons used symbols instead of descriptive accessible names; `formatNumber(-0)` returned `"-0"`; the README still claimed a 128 kbps/3.39 MB web copy; and theme changes destroyed and recreated the sakura-rain canvas.
- **Fixes and refinements:** Released focus after pointer clicks while preserving native keyboard activation on focused buttons; allowed calculator shortcuts when only the volume range is focused and restored arrow-key volume control; added a moon-and-petal SVG favicon; split visible download progress from the stable accessible status region; moved `role="status"` to the result value with `aria-atomic`, grouped the theme picker and labelled operators; normalized negative zero; refreshed the README audio details; replaced the unsupported `color-mix()` background dependency with rgba theme variables and added `-webkit-backdrop-filter` fallbacks; added touch-action/user-select refinements; reused one sakura-rain instance across theme changes via its `update()` method and memoized the background wrapper.
- **Test tooling choice:** Added only `playwright-core` as a devDependency (no downloaded browser binaries) so the existing Node test runner can drive a locally installed Chrome/Chromium. A 3,423-byte, 1.208-second synthesized 440 Hz Opus/WebM tone under `tests/fixtures/` replaces the full track through request interception, keeping the suite fast and free of third-party audio. A pull-request workflow now runs the arithmetic/asset tests, build and Chromium regression suite.
- **Validation:** `npm test` passed 12 tests (10 calculator/number-format tests including the new negative-zero and formatting checks, plus 2 bundled-media codec/size checks). `npm run test:browser` passed 14 tests in headless Chromium 158.0.8127.107 covering cold/warm/evicted/blocked-cache playback, loop wrapping, queued-play cancellation, download failure/retry, invalid media, blocked autoplay, manual-pause retention through clicks and keyboard input, live-region progress suppression, console/network cleanliness, accessible names/status roles, mobile and compact-desktop layout alignment with populated history, focus/slider keyboard behavior, petal-canvas reuse and reduced motion. The Vite 6.4.6 production build passed, and `npm audit --omit=dev` reported zero production vulnerabilities.
- **Limitations:** Automated browser coverage is Chromium-only; Firefox, Safari and real touch devices were not exercised. The automated audio suite verifies the full bundled asset's Opus/WebM header and exact size separately, while playback scenarios use the short fixture; the complete recording was not audibly auditioned. CI results are reported on the pull request and are not claimed by this local milestone alone.

## Transparency boundary

This is a high-level workflow disclosure, not a per-commit provenance record. It does not imply that AI output is correct, secure, production-ready, or independently validated. See the README for current scope and limitations.
