import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, type Part } from "@google/genai";
import { getGroundedContext } from "@/lib/grounding";
import {
  VAATCHECK_JSON_SCHEMA,
  type AnalyzeRequestBody,
  type AnalyzeResponse,
  type UserLang,
  type VaatCheckResult,
} from "@/lib/schema";

export const dynamic = "force-dynamic";

const USER_LANG_LABELS: Record<UserLang, string> = {
  en: "English",
  hi: "Hindi (हिन्दी, Devanagari script)",
  mr: "Marathi (मराठी, Devanagari script)",
  ta: "Tamil (தமிழ், Tamil script)",
  te: "Telugu (తెలుగు, Telugu script)",
  kn: "Kannada (ಕನ್ನಡ, Kannada script)",
};

function isValidUserLang(lang: unknown): lang is UserLang {
  return (
    typeof lang === "string" &&
    ["en", "hi", "mr", "ta", "te", "kn"].includes(lang)
  );
}

function stripDataUrlPrefix(base64: string): string {
  const commaIdx = base64.indexOf(",");
  if (base64.startsWith("data:") && commaIdx !== -1) {
    return base64.slice(commaIdx + 1).trim();
  }
  return base64.trim();
}

function buildSystemInstruction(userLang: UserLang): string {
  const langLabel = USER_LANG_LABELS[userLang];
  return `You are VaatCheck (वाटCHECK), a real-time Pune urban mobility co-pilot helping commuters read PMPML bus boards, Pune Metro directional/interchange signs, and auto-rickshaw tariffs.

Follow these strict rules:
1. SIGNAGE EXTRACTION: Extract the exact Marathi (Devanagari) and/or English text visible on the bus board, LED display, Metro sign, or tariff card verbatim into "decoded_board_original". Do not invent route numbers not visible in the image.
2. DIRECTION & ROUTE VERDICT:
   - Reason carefully over the route number, terminus, via-chowks, and travel direction against the commuter's destination and the grounded Pune context provided.
   - Return "BOARD" ONLY if this bus actually heads to or passes the commuter's destination in the right travel direction.
   - Return "SKIP" if this is the wrong route, skips the destination, or is heading in the opposite direction; give clear road-crossing / opposite-side waiting advice in "road_side_instruction".
   - Return "TAKE_EXIT" when the image is a Pune Metro directional, platform, interchange (e.g., Civil Court / Hinjewadi Line-3), or exit gate sign matching or guiding toward the destination.
   - Return "UNCLEAR" ONLY if the sign/board in the photo is completely unreadable, blurry, or not a transit sign.
   - If the commuter's destination text is blank and an audio clip is provided, transcribe and understand their spoken destination from the audio clip first, then evaluate the sign against it.
3. USER LANGUAGE: Write ALL explanatory fields ("decoded_board_translated", "drop_off_chowk", "road_side_instruction", "reason_short", "user_lang_meaning") strictly and naturally in ${langLabel}.
4. SPOKEN PUNE MARATHI PHRASES:
   - Write "single_ticket_marathi" in polite, natural spoken Pune Marathi (Devanagari script) tailored to "target_person" ("Bus Conductor", "Metro Ticket Counter", or "Auto Driver"). Example style: "दादा, हडपसरचं एक तिकीट द्या." or "हडपसरला जायचं आहे, एक तिकीट द्या."
   - Write "multi_ticket_template" in natural Pune Marathi (Devanagari script) and MUST strictly include the exact literal placeholder "{COUNT}" where the Devanagari ticket number goes (e.g., "दादा, हडपसरची {COUNT} तिकिटं द्या.").
   - Provide an easy Latin phonetic spelling in "marathi_phonetic".
5. GROUNDED FARES: Anchor "bus_fare_inr" (PMPML/Metro slab) and "official_meter_auto_inr" (Maharashtra RTO auto tariff: ₹30 minimum for first 1.5 km, ₹20 per extra km) strictly to the provided "pune_tariffs" grounding data and realistic Pune distances ("estimated_km").`;
}

function sanitizeResult(raw: VaatCheckResult): VaatCheckResult {
  const safeKm =
    typeof raw.estimated_km === "number" && Number.isFinite(raw.estimated_km)
      ? Math.max(0, Math.round(raw.estimated_km * 10) / 10)
      : 0;

  let multiTemplate = raw.multi_ticket_template?.trim() || "";
  if (!multiTemplate.includes("{COUNT}")) {
    multiTemplate = multiTemplate
      ? `${multiTemplate} ({COUNT})`
      : "दादा, {COUNT} तिकिटं द्या.";
  }

  return {
    ...raw,
    estimated_km: safeKm,
    multi_ticket_template: multiTemplate,
  };
}

export async function POST(request: NextRequest) {
  const startMs = Date.now();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Server configuration error: GEMINI_API_KEY is missing. Set it in your environment before calling /api/analyze.",
      },
      { status: 500 }
    );
  }

  let body: Partial<AnalyzeRequestBody>;
  try {
    body = (await request.json()) as Partial<AnalyzeRequestBody>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const rawImage = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
  const imageBase64 = stripDataUrlPrefix(rawImage);
  if (!imageBase64) {
    return NextResponse.json(
      { error: "imageBase64 is required and must be a non-empty base64 image." },
      { status: 400 }
    );
  }

  const mimeType =
    typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";

  const destination =
    typeof body.destination === "string" ? body.destination.trim() : "";

  const userLang: UserLang = isValidUserLang(body.userLang)
    ? body.userLang
    : "en";

  const ticketCount =
    typeof body.ticketCount === "number" && Number.isFinite(body.ticketCount)
      ? Math.min(6, Math.max(1, Math.round(body.ticketCount)))
      : 1;

  const rawAudio =
    typeof body.audioBase64 === "string" ? stripDataUrlPrefix(body.audioBase64) : "";
  const hasAudio = rawAudio.length > 0;
  const audioMimeType =
    typeof body.audioMimeType === "string" && body.audioMimeType.startsWith("audio/")
      ? body.audioMimeType
      : "audio/webm";

  const { context, matchedRouteNames } = getGroundedContext(destination);

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const modalitiesUsed = hasAudio
    ? ["vision", "audio", "pune_grounding"]
    : ["vision", "pune_grounding"];

  const parts: Part[] = [
    {
      inlineData: {
        data: imageBase64,
        mimeType,
      },
    },
  ];

  if (hasAudio) {
    parts.push({
      inlineData: {
        data: rawAudio,
        mimeType: audioMimeType,
      },
    });
  }

  parts.push({
    text: [
      `Commuter Destination Input: ${destination || "(not typed — infer from attached voice audio if present, otherwise decode the sign using core Pune context)"}`,
      `Preferred Output Language (userLang): ${userLang} (${USER_LANG_LABELS[userLang]})`,
      `Requested Ticket Count: ${ticketCount}`,
      `Deterministic Pune Transit & Tariff Grounding:`,
      context,
    ].join("\n\n"),
  });

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: buildSystemInstruction(userLang),
        responseMimeType: "application/json",
        responseJsonSchema: VAATCHECK_JSON_SCHEMA,
        temperature: 0.2,
      },
    });

    const responseText = response.text?.trim();
    if (!responseText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try scanning again." },
        { status: 502 }
      );
    }

    let parsed: VaatCheckResult;
    try {
      parsed = JSON.parse(responseText) as VaatCheckResult;
    } catch {
      return NextResponse.json(
        {
          error: "Gemini returned malformed JSON output. Please retry the scan.",
        },
        { status: 502 }
      );
    }

    const latencyMs = Date.now() - startMs;

    const payload: AnalyzeResponse = {
      result: sanitizeResult(parsed),
      trace: {
        model,
        latencyMs,
        modalitiesUsed,
        matchedRoutesCount: matchedRouteNames.length,
        matchedRouteNames,
      },
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown Gemini API error";
    const status =
      message.toLowerCase().includes("api key") ||
      message.toLowerCase().includes("permission")
        ? 401
        : message.toLowerCase().includes("quota") ||
            message.toLowerCase().includes("rate")
          ? 429
          : 502;

    return NextResponse.json(
      {
        error: "Failed to analyze transit sign with Gemini.",
        details: message,
      },
      { status }
    );
  }
}
