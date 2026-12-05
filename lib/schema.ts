export type SignType = "PMPML_BUS" | "METRO_EXIT" | "AUTO_TARIFF" | "UNKNOWN";

export type VerdictType = "BOARD" | "SKIP" | "TAKE_EXIT" | "UNCLEAR";

export type ConfidenceLevel = "HIGH" | "MEDIUM" | "LOW";

export type TargetPerson =
  | "Bus Conductor"
  | "Metro Ticket Counter"
  | "Auto Driver";

export type UserLang = "en" | "hi" | "mr" | "ta" | "te" | "kn";

export interface VaatCheckResult {
  sign_type: SignType;
  verdict: VerdictType;
  confidence: ConfidenceLevel;
  decoded_board_original: string;
  decoded_board_translated: string;
  drop_off_chowk: string;
  road_side_instruction: string;
  reason_short: string;
  bus_fare_inr: string;
  official_meter_auto_inr: string;
  estimated_km: number;
  target_person: TargetPerson;
  single_ticket_marathi: string;
  multi_ticket_template: string;
  marathi_phonetic: string;
  user_lang_meaning: string;
}

export interface GroundingTrace {
  model: string;
  latencyMs: number;
  modalitiesUsed: string[];
  matchedRoutesCount: number;
  matchedRouteNames: string[];
}

export interface AnalyzeResponse {
  result: VaatCheckResult;
  trace: GroundingTrace;
}

export interface AnalyzeRequestBody {
  imageBase64: string;
  mimeType: string;
  destination: string;
  audioBase64?: string;
  audioMimeType?: string;
  userLang: UserLang;
  ticketCount: number;
}

export const VAATCHECK_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    sign_type: {
      type: "string",
      enum: ["PMPML_BUS", "METRO_EXIT", "AUTO_TARIFF", "UNKNOWN"],
      description: "Detected Pune transit sign or board category.",
    },
    verdict: {
      type: "string",
      enum: ["BOARD", "SKIP", "TAKE_EXIT", "UNCLEAR"],
      description:
        "Instant commute decision: BOARD if bus goes to destination in the right direction, SKIP if wrong route or opposite direction, TAKE_EXIT for matching Metro exit/interchange sign, UNCLEAR only if completely unreadable.",
    },
    confidence: {
      type: "string",
      enum: ["HIGH", "MEDIUM", "LOW"],
      description: "Confidence level in the visual/audio reading and route match.",
    },
    decoded_board_original: {
      type: "string",
      description:
        "Exact Marathi (Devanagari) and/or English text extracted verbatim from the board, LED display, or sign in the image.",
    },
    decoded_board_translated: {
      type: "string",
      description:
        "Human-friendly meaning of the extracted signage text written in userLang.",
    },
    drop_off_chowk: {
      type: "string",
      description:
        "Exact Pune chowk, bus stop, or Metro gate/platform where the commuter should get down or head next, written in userLang.",
    },
    road_side_instruction: {
      type: "string",
      description:
        "Clear, bold directional street advice (e.g., which road side to stand on, whether to cross the road, or which Metro exit gate to take), written in userLang.",
    },
    reason_short: {
      type: "string",
      description:
        "Concise 1-2 sentence explanation of why this verdict applies, written in userLang.",
    },
    bus_fare_inr: {
      type: "string",
      description:
        "Estimated PMPML bus or Pune Metro fare in INR (e.g., '₹15–₹20' or '₹20'), anchored to pune_tariffs.json.",
    },
    official_meter_auto_inr: {
      type: "string",
      description:
        "Official Maharashtra/Pune RTO meter auto fare estimate in INR (₹30 min for 1.5 km + ₹20/km extra, e.g., '₹110–₹130'), anchored to pune_tariffs.json.",
    },
    estimated_km: {
      type: "number",
      description: "Estimated travel distance in kilometers (number >= 0).",
    },
    target_person: {
      type: "string",
      enum: ["Bus Conductor", "Metro Ticket Counter", "Auto Driver"],
      description: "Who the commuter will speak to or show the phrase card to.",
    },
    single_ticket_marathi: {
      type: "string",
      description:
        "Polite, natural spoken Pune Marathi phrase in Devanagari script for 1 passenger (e.g., 'दादा, हडपसरचं एक तिकीट द्या.').",
    },
    multi_ticket_template: {
      type: "string",
      description:
        "Polite, natural spoken Pune Marathi phrase template in Devanagari script for multiple passengers, strictly containing the literal placeholder {COUNT} (e.g., 'दादा, हडपसरची {COUNT} तिकिटं द्या.').",
    },
    marathi_phonetic: {
      type: "string",
      description:
        "Easy-to-pronounce Latin phonetic transliteration of the Marathi phrase.",
    },
    user_lang_meaning: {
      type: "string",
      description:
        "Exact translation/meaning of the Marathi ticketing phrase written in userLang.",
    },
  },
  required: [
    "sign_type",
    "verdict",
    "confidence",
    "decoded_board_original",
    "decoded_board_translated",
    "drop_off_chowk",
    "road_side_instruction",
    "reason_short",
    "bus_fare_inr",
    "official_meter_auto_inr",
    "estimated_km",
    "target_person",
    "single_ticket_marathi",
    "multi_ticket_template",
    "marathi_phonetic",
    "user_lang_meaning",
  ],
  propertyOrdering: [
    "sign_type",
    "verdict",
    "confidence",
    "decoded_board_original",
    "decoded_board_translated",
    "drop_off_chowk",
    "road_side_instruction",
    "reason_short",
    "bus_fare_inr",
    "official_meter_auto_inr",
    "estimated_km",
    "target_person",
    "single_ticket_marathi",
    "multi_ticket_template",
    "marathi_phonetic",
    "user_lang_meaning",
  ],
} as const;
