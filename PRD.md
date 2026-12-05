# Product Requirements Document (PRD): VaatCheck (वाटCHECK)

## 1. Product Overview
- **Product Name:** VaatCheck (Brand Lockup: `वाटCHECK`)
- **Hackathon Track:** Urban Mobility (Commute planning, Last mile, Crowd & street friction)
- **One-Line Summary:** A single-screen, zero-form visual commute co-pilot for Pune that decodes handwritten/LED Marathi PMPML bus boards, Pune Metro signs, and auto tariffs into instant **BOARD THIS / SKIP THIS / TAKE THIS EXIT** decisions plus two-way spoken and visual Marathi ticketing phrases.
- **Deployment Target:** Single-container Next.js 15 web app deployed publicly on Google Cloud Run (`asia-south1`, port `8080`).

## 2. Problem & Target Users
- **Problem:** Navigation apps stop at the metro gate or bus stop. Commuters get only 10 seconds to read Marathi PMPML bus boards at hubs like Swargate, pick the right Pune Metro exit/interchange on a divided road, judge fair auto fares, and talk to bus conductors, Metro ticket counter staff, or auto drivers. Literal translation apps miss travel direction, drop-off chowks, and local fares.
- **Primary Users:** Out-of-state students, IT newcomers, senior citizens, daily PMPML/Metro commuters, and visitors who cannot read or speak Marathi.
- **Secondary Beneficiaries:** Bus conductors, Pune Metro ticket counter staff, and auto drivers who get clear, fast passenger communication.

## 3. Tech Stack
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS, `output: "standalone"`).
- **AI Engine:** `@google/genai` SDK using `process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"` with native Vision, native Audio, and strict `responseJsonSchema`.
- **Fonts (`next/font/google`):** `Space Grotesk` (bold uppercase headings), `JetBrains Mono` (fares, route codes, badges, telemetry), `Noto Sans Devanagari` (weights 700, 800 for `वाट` logo and large Marathi conductor text).
- **Grounding Data:** Deterministic local JSON lookup (`/data/pmpml_routes.json`, `/data/metro_exits.json`, `/data/pune_tariffs.json`).
- **Voice & Camera:** HTML5 rear camera (`facingMode: "environment"`) + Canvas JPEG compression (`<=1024px`, 0.75 quality) + Web Speech API (`SpeechRecognition` & `speechSynthesis`) with `MediaRecorder` audio fallback.

## 4. Visual Identity & UI System
- **Style:** Neo-editorial dark-bento mobile-first interface (`max-w-md mx-auto`).
- **Colour Palette:**
  - App Shell: Matte Charcoal `#141517`
  - Dark Surface Cards: `#1F2124` (border `#2C2F33`)
  - Editorial Surfaces & Accents: Soft Sage `#C8D6CE`, Mustard Yellow `#F7C948`, Maharashtra Saffron-Coral `#F66B53`, Periwinkle Blue `#7D8BF9`, Crisp White `#F7F7F5`
  - Verdict Banners: Emerald `#10B981` (`BOARD`), Coral-Red `#F66B53` (`SKIP`), Periwinkle `#7D8BF9` (`TAKE_EXIT`), Mustard `#F7C948` (`UNCLEAR`)
- **Geometry:** `rounded-[28px]` bento cards, `rounded-full` pill inputs/filters, overlapping stacked sample cards, bold `#141517` ink-outlined flat illustrations, and circular diagonal-arrow (`↗`) action buttons.
- **Mixed Logo (`VaatCheckLogo` + `app/icon.svg`):** Inline SVG icon mark combining Mustard camera viewfinder corners, a Shaniwar Wada pointed Maratha arch in Saffron-Coral, and a street-path-to-checkmark inside, paired with mixed wordmark `वाट` (`Noto Sans Devanagari`) + `CHECK` (`Space Grotesk`).

## 5. Finalised App Views & Features (Zero Bloat)

### View 1: Pune Cultural Loader Screen (`components/PuneLoader.tsx`)
- Runs smoothly for **2.5 seconds** on initial load (with subtle "Tap anywhere to enter" skip) before sliding up cleanly into the main app.
- Warm Sage `#C8D6CE` framed card inside `#141517`, featuring the large `वाटCHECK` logo, custom inline ink-outlined flat-vector Pune illustration (Shaniwar Wada arch, elevated Pune Metro, PMPML bus, yellow-black auto, Puneri Pagadi accent), subtitle `पुणे • PUNE STREET CO-PILOT`, and a 2.5s animated route-dot progress bar (`Civil Court • Swargate • Hinjewadi`).

### View 2: Main Camera & Capture Hub (`app/page.tsx`)
1. **Top Bar:** Compact `वाटCHECK` logo + scrollable white pill language bar (`EN | हिं | मर | த | తె | ಕ`).
2. **Pune Transit Hero Strip:** Compact Mustard/Sage editorial bento card with flat SVG emblems (Metro, PMPML, Auto), `PUNE PACK #1 • LIVE` pill, and 1-line prompt.
3. **Destination Bar:** Pill text input + Coral circular Mic button (Web Speech synced to `userLang`, `MediaRecorder` fallback) + 4 quick chips: `Hadapsar`, `Pune Station`, `Hinjewadi Phase 2`, `Swargate`.
4. **Live Camera Viewfinder:** Rear camera (`autoPlay muted playsInline`), corner scan brackets, single large Shutter button, and styled Upload Photo fallback if camera access is blocked.
5. **3 Stacked Demo Sample Cards:** Overlapping Periwinkle, Coral, and Mustard tabs calling the **real** `/api/analyze` endpoint (never mocked):
   - `/samples/bus-match.jpg` — `PMPML 203 • Hadapsar`
   - `/samples/bus-wrong.jpg` — `PMPML 21 • Swargate`
   - `/samples/metro-exit.jpg` — `Metro Line-3 Sign`
6. **Live Scanning Overlay:** Freezes the snapped photo with an animated CSS scan beam + 3-step monospace ticker (`01. Compressing photo`, `02. Reading Marathi via Gemini Vision`, `03. Verifying Pune route & fare`).
7. **Error Resilience:** Inline Coral retry card on timeout/network failure without losing destination or image.

### View 3: Verdict Card (`components/VerdictCard.tsx`)
- Slides up cleanly showing:
  1. Colour-coded status header (`BOARD THIS`, `SKIP THIS`, `TAKE THIS EXIT`, `UNCLEAR`) + confidence badge.
  2. Soft Sage Decoded Board card: exact raw Marathi text read from photo + meaning in `userLang`.
  3. Dark Action Card: exact drop-off chowk + bold road-side / cross-the-road instruction.
  4. Side-by-side KPI fare split: `PMPML BUS` (Mustard) vs. `OFFICIAL METER AUTO` (Coral) based on Maharashtra tariff (₹30 min / 1.5 km, ₹20/km).
  5. Primary CTA with `↗` icon: **Tap & Play to Conductor / Counter** + **Scan Another** button.
  6. Collapsible **`View Grounding Trace`** panel displaying live `model`, `latencyMs`, `modalitiesUsed` chips, raw Marathi OCR read, and `matchedRouteNames`.

### View 4: Two-Way Tap & Play Modal (`components/TapPlayModal.tsx`)
- Target badge (`Bus Conductor` / `Metro Ticket Counter` / `Auto Driver`).
- Ticket Stepper (`-` `1` `+`, range 1–6) dynamically switching between `single_ticket_marathi` and `multi_ticket_template` (replacing `{COUNT}` with Devanagari digits `२`, `३`, `४`, `५`, `६`).
- Two stacked high-contrast panels: user's language on top, huge `text-3xl font-bold` Devanagari Marathi + phonetic pronunciation below.
- **Play Marathi Audio** button (`speechSynthesis` preloaded via `voiceschanged`; prefers `mr-IN`, cleanly falls back to `hi-IN`, animated speaking pulse).
- **Full-Screen Counter Mode** toggle hiding extra chrome so commuters can tilt the screen towards conductors or glass Metro counters.

## 6. Backend API & Structured Schema (`app/api/analyze/route.ts`)
- Accepts JSON `{ imageBase64, mimeType, destination, audioBase64?, audioMimeType?, userLang, ticketCount }`.
- Uses `lib/grounding.ts` to attach matching Pune PMPML routes, Metro exits, and Maharashtra auto tariffs.
- **Structured JSON Output (`responseMimeType: "application/json"`, flat `responseJsonSchema`):**
  ```json
  {
    "sign_type": "PMPML_BUS | METRO_EXIT | AUTO_TARIFF | UNKNOWN",
    "verdict": "BOARD | SKIP | TAKE_EXIT | UNCLEAR",
    "confidence": "HIGH | MEDIUM | LOW",
    "decoded_board_original": "string",
    "decoded_board_translated": "string",
    "drop_off_chowk": "string",
    "road_side_instruction": "string",
    "reason_short": "string",
    "bus_fare_inr": "string",
    "official_meter_auto_inr": "string",
    "estimated_km": 0,
    "target_person": "Bus Conductor | Metro Ticket Counter | Auto Driver",
    "single_ticket_marathi": "string",
    "multi_ticket_template": "string (must include {COUNT})",
    "marathi_phonetic": "string",
    "user_lang_meaning": "string"
  }
  ```
- Response wraps `{ result, trace: { model, latencyMs, modalitiesUsed, matchedRoutesCount, matchedRouteNames } }`.
- Includes `GET /api/health` returning `{ status: "ok", service: "vaatcheck" }`.

## 7. Critical Demo Safeguards (Mandatory)
- **Fallback Grounding:** If `destination` is blank (voice-only input), `lib/grounding.ts` must return the top 12 core Pune corridors (including Routes 203 & 21/21A) + all key Pune Metro exits so Gemini always receives grounded context.
- **Exact Sample Route Coverage:** `data/pmpml_routes.json` MUST include Route 203 (`शेवाळेवाडी - हडपसर - पुणे स्टेशन` via Hadapsar Gadital, Magarpatta, Fatima Nagar, Pulgate, GPO) and Route 21/21A (`स्वारगेट - मेडीपॉईंट` via MaNaPa, Shivajinagar, SPPU, Parihar Chowk Aundh). `data/metro_exits.json` MUST include Civil Court / District Court and the Hinjewadi Line-3 interchange.
- **Fail-Safe Audio & Camera:** Preload `speechSynthesis.getVoices()` on mount and `voiceschanged`. Always set `autoPlay muted playsInline` on `<video>`.
- **Docker Standalone Assets & Security:** `Dockerfile` MUST explicitly copy `public/` and `.next/static/` into the runner stage. `GEMINI_API_KEY` must stay server-only and `.env*` must be in `.gitignore`.
