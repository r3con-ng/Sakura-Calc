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
- **Implementation choice:** Cherry blossom effects are custom React-rendered petals and CSS keyframes. No sakura-rain npm package was installed or used. Audio playback uses the native HTML Audio API, not an additional audio library.
- **Validation:** Five arithmetic regression tests and the Vite production build passed. A local Chromium smoke check verified audio loading and playback, pause retention, the loop setting, keyboard interaction, theme changes and responsive overflow checks at 320, 390, 768 and 1440 pixels. The live MP3 returned HTTP 200. npm audit --omit=dev reported zero known production-dependency vulnerabilities at the time of checking.
- **Limitations:** Audible autoplay remains subject to browser policy; the entire recording was not auditioned, and the checks do not establish full accessibility, security or mathematical correctness. Source-code licensing and audio redistribution rights remain separate.

## Transparency boundary

This is a high-level workflow disclosure, not a per-commit provenance record. It does not imply that AI output is correct, secure, production-ready, or independently validated. See the README for current scope and limitations.
