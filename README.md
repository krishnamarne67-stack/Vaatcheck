# VaatCheck (वाटCHECK) — Pune Street Co-Pilot

> **Live Cloud Run URL:** `https://vaatcheck-<YOUR-HASH>-el.a.run.app` *(Deploy to `asia-south1` on port `8080`)*

A single-screen, zero-form visual commute co-pilot for Pune that decodes handwritten/LED Marathi PMPML bus boards, Pune Metro exit/interchange signs, and auto tariffs into instant **BOARD THIS / SKIP THIS / TAKE THIS EXIT** decisions plus two-way spoken and visual Marathi ticketing phrases.

---

## Problem
Navigation apps stop at the metro gate or bus stop. Commuters in Pune get only seconds to read Marathi PMPML bus boards at hubs like Swargate, pick the right Pune Metro exit on a divided road, judge fair auto-rickshaw fares, and talk to bus conductors, Metro ticket counter staff, or auto drivers. Literal translation apps miss travel direction, drop-off chowks, and local fares.

## Solution
- **Instant Street Verdict:** Point the rear camera (or upload a photo / tap a demo card) to get a high-contrast **BOARD THIS**, **SKIP THIS**, or **TAKE THIS EXIT** decision with exact drop-off chowk and road-side crossing advice.
- **Grounded Fare Check:** Side-by-side PMPML/Metro fare vs. official Maharashtra RTO meter auto estimate (`₹30` min / `1.5 km`, `₹20/km`).
- **Two-Way Tap & Play Bridge:** Client-side ticket stepper (`1–6`, Devanagari numerals `२–६`), `mr-IN` / `hi-IN` audio playback, and Full-Screen Counter Mode in 6 languages (`EN | हिं | मर | த | తె | ಕ`).

## Tech Stack
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS v4, `output: "standalone"`)
- **AI Engine:** `@google/genai` SDK (`gemini-3.5-flash-lite` default via `GEMINI_MODEL`) with native Vision, native Audio, and strict flat `responseJsonSchema`
- **Fonts:** `Space Grotesk`, `JetBrains Mono`, `Noto Sans Devanagari`
- **Grounding:** Deterministic local JSON datasets (`data/pmpml_routes.json`, `data/metro_exits.json`, `data/pune_tariffs.json`)
- **Deployment:** Multi-stage Docker container (`HOSTNAME="0.0.0.0"`, `PORT=8080`) for Google Cloud Run

## Gemini Multimodal + Grounding Architecture
1. **Capture & Compress (`lib/imageUtils.ts`):** Browser captures rear camera frame or uploaded photo, scales to `<=1024px` width at `0.75` JPEG quality, and attaches optional voice destination audio (`SpeechRecognition` or `MediaRecorder` fallback).
2. **Deterministic Pune Grounding (`lib/grounding.ts`):** Matches up to 6 relevant PMPML routes (from 35 Pune routes including `203` and `21/21A`), relevant Metro exits (including Civil Court / Hinjewadi Line-3 interchange), and `pune_tariffs.json`. Falls back to the top 12 core Pune corridors when destination text is blank.
3. **Structured Gemini Inference (`app/api/analyze/route.ts`):** Sends image `inlineData` + optional audio `inlineData` + grounded Pune context to `ai.models.generateContent` (`temperature: 0.2`, `responseJsonSchema: VAATCHECK_JSON_SCHEMA` from `lib/schema.ts`), returning `{ result, trace }`.

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env.local` (never commit `.env*` files):
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. *(Optional)* Add demo images to `public/samples/` (`bus-match.jpg`, `bus-wrong.jpg`, `metro-exit.jpg`).
4. Run locally:
   ```bash
   npm run dev
   ```
   Verify health at `http://localhost:3000/api/health` (`{"status":"ok","service":"vaatcheck"}`).

## Cloud Run Build
```bash
docker build -t vaatcheck .
docker run -p 8080:8080 -e GEMINI_API_KEY=your_key vaatcheck
```
