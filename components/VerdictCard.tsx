"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  HelpCircle,
  MapPin,
  Navigation,
  RotateCcw,
  TrainFront,
  XCircle,
} from "lucide-react";
import type { AnalyzeResponse, VerdictType } from "@/lib/schema";

interface VerdictCardProps {
  response: AnalyzeResponse;
  previewDataUrl?: string | null;
  onScanAnother: () => void;
  onOpenTapPlay: () => void;
}

const VERDICT_CONFIG: Record<
  VerdictType,
  {
    label: string;
    bg: string;
    text: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  BOARD: {
    label: "BOARD THIS",
    bg: "bg-[#10B981]",
    text: "text-[#141517]",
    Icon: CheckCircle2,
  },
  SKIP: {
    label: "SKIP THIS",
    bg: "bg-[#F66B53]",
    text: "text-[#141517]",
    Icon: XCircle,
  },
  TAKE_EXIT: {
    label: "TAKE THIS EXIT",
    bg: "bg-[#7D8BF9]",
    text: "text-[#141517]",
    Icon: Navigation,
  },
  UNCLEAR: {
    label: "UNCLEAR SIGN",
    bg: "bg-[#F7C948]",
    text: "text-[#141517]",
    Icon: HelpCircle,
  },
};

export function VerdictCard({
  response,
  previewDataUrl,
  onScanAnother,
  onOpenTapPlay,
}: VerdictCardProps) {
  const [traceOpen, setTraceOpen] = useState(false);
  const { result, trace } = response;
  const verdictMeta = VERDICT_CONFIG[result.verdict] || VERDICT_CONFIG.UNCLEAR;
  const VerdictIcon = verdictMeta.Icon;

  return (
    <section
      aria-label="Commute Verdict"
      className="animate-slide-up space-y-3 rounded-[28px] border border-[#2C2F33] bg-[#1F2124] p-4 shadow-2xl"
    >
      {/* 1. Colour-coded Status Banner */}
      <div
        className={`flex items-center justify-between gap-3 rounded-[22px] border-2 border-[#141517] px-4 py-3.5 ${verdictMeta.bg} ${verdictMeta.text}`}
      >
        <div className="flex items-center gap-3">
          <VerdictIcon className="h-7 w-7 shrink-0 stroke-[2.5]" />
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-80">
              {result.sign_type.replace("_", " ")}
            </p>
            <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-tight">
              {verdictMeta.label}
            </h2>
          </div>
        </div>

        <span className="rounded-full border-2 border-[#141517] bg-[#F7F7F5] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#141517]">
          {result.confidence}
        </span>
      </div>

      {/* 2. Soft Sage Decoded Board Card */}
      <div className="rounded-[24px] border-2 border-[#141517] bg-[#C8D6CE] p-4 text-[#141517]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#141517]/75">
            DECODED BOARD
          </span>
          {previewDataUrl && (
            <span className="rounded-full border border-[#141517]/30 bg-[#F7F7F5]/75 px-2 py-0.5 font-mono text-[10px] font-bold text-[#141517]">
              OCR VERIFIED
            </span>
          )}
        </div>

        <p className="font-devanagari text-xl font-extrabold leading-snug text-[#141517]">
          {result.decoded_board_original || "—"}
        </p>
        <p className="mt-1.5 text-sm font-semibold leading-snug text-[#141517]/90">
          {result.decoded_board_translated}
        </p>
        <p className="mt-2 border-t border-[#141517]/15 pt-2 text-xs leading-relaxed text-[#141517]/80">
          {result.reason_short}
        </p>
      </div>

      {/* 3. Dark Action Card: Drop-off Chowk & Road-Side Instruction */}
      <div className="rounded-[24px] border border-[#2C2F33] bg-[#141517] p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7C948] text-[#141517]">
            <MapPin className="h-4 w-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C8D6CE]/70">
              DROP-OFF CHOWK / NEXT POINT
            </p>
            <p className="mt-0.5 text-base font-bold text-[#F7F7F5]">
              {result.drop_off_chowk}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-3 border-t border-[#2C2F33] pt-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7D8BF9] text-[#141517]">
            <Compass className="h-4 w-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C8D6CE]/70">
              STREET / ROAD-SIDE ACTION
            </p>
            <p className="mt-0.5 text-sm font-bold leading-snug text-[#F7C948]">
              {result.road_side_instruction}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Side-by-Side KPI Fare Split */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[22px] border-2 border-[#141517] bg-[#F7C948] p-3.5 text-[#141517]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
              {result.sign_type === "METRO_EXIT" ? "PUNE METRO" : "PMPML BUS"}
            </span>
            {result.sign_type === "METRO_EXIT" ? (
              <TrainFront className="h-4 w-4 stroke-[2.4]" />
            ) : (
              <Bus className="h-4 w-4 stroke-[2.4]" />
            )}
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight">
            {result.bus_fare_inr}
          </p>
          <p className="mt-0.5 font-mono text-[10px] font-semibold text-[#141517]/75">
            Est. {result.estimated_km} km
          </p>
        </div>

        <div className="rounded-[22px] border-2 border-[#141517] bg-[#F66B53] p-3.5 text-[#141517]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
              METER AUTO
            </span>
            <span className="rounded-full bg-[#141517] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#F7F7F5]">
              RTO
            </span>
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight">
            {result.official_meter_auto_inr}
          </p>
          <p className="mt-0.5 font-mono text-[10px] font-semibold text-[#141517]/80">
            ₹30 min • ₹20/km
          </p>
        </div>
      </div>

      {/* 5. Primary CTA + Scan Another */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onOpenTapPlay}
          className="flex w-full items-center justify-between rounded-full border-2 border-[#141517] bg-[#F7F7F5] py-2 pl-5 pr-2 text-left text-[#141517] transition active:scale-[0.99]"
        >
          <div>
            <span className="block font-display text-sm font-bold uppercase tracking-tight">
              Tap &amp; Play to {result.target_person}
            </span>
            <span className="block font-mono text-[11px] font-medium text-[#141517]/70">
              Show &amp; speak Marathi ticket card
            </span>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#141517] text-[#F7C948]">
            <ArrowUpRight className="h-5 w-5 stroke-[2.5]" />
          </span>
        </button>

        <button
          type="button"
          onClick={onScanAnother}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-[#2C2F33] bg-[#141517] py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#C8D6CE] transition hover:border-[#F7C948] hover:text-[#F7F7F5]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Scan Another Board
        </button>
      </div>

      {/* 6. Collapsible View Grounding Trace */}
      <div className="rounded-[20px] border border-[#2C2F33] bg-[#141517]/80">
        <button
          type="button"
          onClick={() => setTraceOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C8D6CE]/85"
        >
          <span>View Grounding Trace</span>
          <span className="inline-flex items-center gap-1.5 text-[#F7C948]">
            {trace.latencyMs} ms
            {traceOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {traceOpen && (
          <div className="space-y-2.5 border-t border-[#2C2F33] px-4 py-3 font-mono text-[11px] text-[#C8D6CE]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#C8D6CE]/70">MODEL</span>
              <span className="rounded-full bg-[#1F2124] px-2.5 py-0.5 text-[#F7F7F5]">
                {trace.model}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#C8D6CE]/70">LATENCY</span>
              <span className="text-[#10B981]">{trace.latencyMs} ms</span>
            </div>

            <div>
              <span className="mb-1 block text-[#C8D6CE]/70">MODALITIES</span>
              <div className="flex flex-wrap gap-1.5">
                {trace.modalitiesUsed.map((mod) => (
                  <span
                    key={mod}
                    className="rounded-full border border-[#2C2F33] bg-[#1F2124] px-2.5 py-0.5 text-[10px] uppercase text-[#F7C948]"
                  >
                    {mod}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-[#C8D6CE]/70">RAW OCR READ</span>
              <p className="rounded-xl bg-[#1F2124] p-2 font-devanagari text-xs text-[#F7F7F5]">
                {result.decoded_board_original}
              </p>
            </div>

            <div>
              <span className="mb-1 block text-[#C8D6CE]/70">
                MATCHED PUNE GTFS / METRO RECORDS ({trace.matchedRoutesCount})
              </span>
              <ul className="space-y-1 text-[10px] text-[#C8D6CE]/90">
                {trace.matchedRouteNames.map((routeName) => (
                  <li
                    key={routeName}
                    className="rounded-lg bg-[#1F2124] px-2.5 py-1"
                  >
                    {routeName}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
