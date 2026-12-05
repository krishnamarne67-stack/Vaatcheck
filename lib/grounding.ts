import pmpmlRoutesData from "@/data/pmpml_routes.json";
import metroExitsData from "@/data/metro_exits.json";
import puneTariffsData from "@/data/pune_tariffs.json";

export interface PmpmlRoute {
  route_no: string;
  marathi_board: string;
  origin: string;
  destination: string;
  via_chowks: string[];
  direction_notes: string;
  fare_slab_inr: string;
}

export interface MetroExit {
  gate: string;
  landmark: string;
  road_side: string;
  feeder_notes: string;
}

export interface MetroStation {
  station_name: string;
  marathi_name: string;
  lines: string[];
  is_interchange: boolean;
  exits: MetroExit[];
  ticketing_notes: string;
}

export interface GroundedContextResult {
  context: string;
  matchedRouteNames: string[];
}

const pmpmlRoutes = pmpmlRoutesData as PmpmlRoute[];
const metroStations = metroExitsData as MetroStation[];

const CORE_ROUTE_NUMBERS = [
  "203",
  "21/21A",
  "1",
  "2",
  "4",
  "10",
  "43",
  "81",
  "100",
  "114",
  "115",
  "208",
];

const STOP_WORDS = new Set([
  "to",
  "from",
  "via",
  "near",
  "at",
  "in",
  "the",
  "bus",
  "metro",
  "auto",
  "chowk",
  "road",
  "gate",
  "stop",
  "station",
  "phase",
]);

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s/]/gu, " ").replace(/\s+/g, " ").trim();
}

function extractTokens(destination: string): string[] {
  const normalized = normalizeText(destination);
  if (!normalized) return [];

  const tokens = normalized
    .split(" ")
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  return Array.from(new Set(tokens));
}

function scoreRoute(route: PmpmlRoute, normalizedDest: string, tokens: string[]): number {
  const haystack = normalizeText(
    [
      route.route_no,
      route.marathi_board,
      route.origin,
      route.destination,
      route.via_chowks.join(" "),
      route.direction_notes,
    ].join(" ")
  );

  let score = 0;

  if (normalizedDest.length >= 3) {
    if (normalizeText(route.destination).includes(normalizedDest)) score += 12;
    if (normalizeText(route.origin).includes(normalizedDest)) score += 10;
    if (route.via_chowks.some((c) => normalizeText(c).includes(normalizedDest))) score += 8;
    if (normalizeText(route.route_no) === normalizedDest) score += 15;
  }

  for (const token of tokens) {
    if (normalizeText(route.route_no).includes(token)) score += 8;
    if (normalizeText(route.destination).includes(token)) score += 5;
    if (normalizeText(route.origin).includes(token)) score += 4;
    if (route.via_chowks.some((c) => normalizeText(c).includes(token))) score += 4;
    else if (haystack.includes(token)) score += 1;
  }

  return score;
}

function scoreMetroStation(
  station: MetroStation,
  normalizedDest: string,
  tokens: string[]
): number {
  const exitText = station.exits
    .map((e) => `${e.gate} ${e.landmark} ${e.road_side} ${e.feeder_notes}`)
    .join(" ");
  const haystack = normalizeText(
    [station.station_name, station.marathi_name, station.lines.join(" "), exitText].join(" ")
  );

  let score = 0;

  if (normalizedDest.length >= 3 && normalizeText(station.station_name).includes(normalizedDest)) {
    score += 12;
  }

  for (const token of tokens) {
    if (normalizeText(station.station_name).includes(token)) score += 6;
    if (haystack.includes(token)) score += 3;
  }

  return score;
}

function getCoreRoutes(): PmpmlRoute[] {
  const byNo = new Map(pmpmlRoutes.map((route) => [route.route_no, route]));
  const ordered = CORE_ROUTE_NUMBERS.map((no) => byNo.get(no)).filter(
    (route): route is PmpmlRoute => Boolean(route)
  );
  return ordered.slice(0, 12);
}

function getCoreMetroExits(): MetroStation[] {
  const priorityNames = [
    "Civil Court (District Court)",
    "Shivajinagar",
    "Swargate",
    "Pune Railway Station",
    "SPPU (Pune University)",
    "Wakad Chowk",
    "Maan / Hinjewadi",
  ];
  const matched = metroStations.filter((s) => priorityNames.includes(s.station_name));
  return matched.length > 0 ? matched : metroStations;
}

/**
 * Retrieves deterministic Pune PMPML, Metro exit, and RTO auto tariff grounding context
 * for a commuter's destination. Falls back to core Pune corridors when destination is empty
 * or produces no direct matches (e.g., voice-only / photo-only scans).
 */
export function getGroundedContext(destination: string): GroundedContextResult {
  const normalizedDest = normalizeText(destination || "");
  const tokens = extractTokens(destination || "");

  let selectedRoutes: PmpmlRoute[] = [];
  let selectedStations: MetroStation[] = [];
  let usedFallback = false;

  if (tokens.length > 0 || normalizedDest.length >= 2) {
    selectedRoutes = pmpmlRoutes
      .map((route) => ({ route, score: scoreRoute(route, normalizedDest, tokens) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((item) => item.route);

    selectedStations = metroStations
      .map((station) => ({
        station,
        score: scoreMetroStation(station, normalizedDest, tokens),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((item) => item.station);
  }

  if (selectedRoutes.length === 0 && selectedStations.length === 0) {
    usedFallback = true;
    selectedRoutes = getCoreRoutes();
    selectedStations = getCoreMetroExits();
  } else if (selectedStations.length === 0) {
    // Always include Civil Court Line-3 interchange when only bus routes matched
    selectedStations = metroStations.filter(
      (s) => s.station_name.includes("Civil Court") || s.station_name.includes("Hinjewadi")
    );
  }

  const matchedRouteNames = [
    ...selectedRoutes.map((r) => `PMPML ${r.route_no}: ${r.origin} - ${r.destination}`),
    ...selectedStations.map((s) => `Metro: ${s.station_name}`),
  ];

  const context = JSON.stringify(
    {
      grounding_mode: usedFallback ? "FALLBACK_CORE_PUNE_CORRIDORS" : "DESTINATION_MATCHED",
      requested_destination: destination?.trim() || "(unspecified - voice/image only)",
      pmpml_routes: selectedRoutes,
      metro_exits: selectedStations,
      pune_tariffs: puneTariffsData,
    },
    null,
    2
  );

  return {
    context,
    matchedRouteNames,
  };
}
