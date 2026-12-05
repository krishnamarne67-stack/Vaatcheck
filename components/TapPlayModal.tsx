"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { UserLang, VaatCheckResult } from "@/lib/schema";

interface TapPlayModalProps {
  result: VaatCheckResult;
  userLang: UserLang;
  onClose: () => void;
}

const DEVANAGARI_DIGITS: Record<number, string> = {
  1: "१",
  2: "२",
  3: "३",
  4: "४",
  5: "५",
  6: "६",
};

const MARATHI_NUMBER_PHONETICS: Record<number, string> = {
  1: "ek",
  2: "don",
  3: "teen",
  4: "chaar",
  5: "paach",
  6: "saha",
};

const LANG_CODE_LABEL: Record<UserLang, string> = {
  en: "EN",
  hi: "हिं",
  mr: "मर",
  ta: "த",
  te: "ते",
  kn: "क",
};

function selectMarathiOrHindiVoice(
  voices: SpeechSynthesisVoice[]
): { voice: SpeechSynthesisVoice | null; lang: string } {
  const mrExact = voices.find((v) => v.lang.toLowerCase() === "mr-in");
  if (mrExact) return { voice: mrExact, lang: mrExact.lang };

  const mrAny = voices.find((v) => v.lang.toLowerCase().startsWith("mr"));
  if (mrAny) return { voice: mrAny, lang: mrAny.lang };

  const hiExact = voices.find((v) => v.lang.toLowerCase() === "hi-in");
  if (hiExact) return { voice: hiExact, lang: hiExact.lang };

  const hiAny = voices.find((v) => v.lang.toLowerCase().startsWith("hi"));
  if (hiAny) return { voice: hiAny, lang: hiAny.lang };

  return { voice: null, lang: "mr-IN" };
}

export function TapPlayModal({
  result,
  userLang,
  onClose,
}: TapPlayModalProps) {
  const [ticketCount, setTicketCount] = useState(1);
  const [counterMode, setCounterMode] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ttsSupported, setTtsSupported] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioStatus, setAudioStatus] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.speechSynthesis === "undefined"
    ) {
      setTtsSupported(false);
      return;
    }

    const synth = window.speechSynthesis;
    const loadVoices = () => {
      try {
        const list = synth.getVoices();
        if (list.length > 0) {
          setVoices(list);
        }
      } catch {
        // Ignore browser voice enumeration errors
      }
    };

    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);

    return () => {
      synth.removeEventListener?.("voiceschanged", loadVoices);
      try {
        synth.cancel();
      } catch {
        // Ignore cleanup cancel errors
      }
    };
  }, []);

  const marathiText = useMemo(() => {
    if (ticketCount <= 1) {
      return result.single_ticket_marathi;
    }
    const devDigit = DEVANAGARI_DIGITS[ticketCount] || String(ticketCount);
    const template = result.multi_ticket_template || result.single_ticket_marathi;
    return template.includes("{COUNT}")
      ? template.replaceAll("{COUNT}", devDigit)
      : `${template} (${devDigit})`;
  }, [result.multi_ticket_template, result.single_ticket_marathi, ticketCount]);

  const phoneticLine = useMemo(() => {
    if (ticketCount <= 1) return result.marathi_phonetic;
    const numWord = MARATHI_NUMBER_PHONETICS[ticketCount] || String(ticketCount);
    return `${result.marathi_phonetic} (${ticketCount} = "${numWord}")`;
  }, [result.marathi_phonetic, ticketCount]);

  const countUpdatedMeaning = useMemo(() => {
    const base = result.user_lang_meaning?.trim() || "";
    if (ticketCount === 1) return base;
    if (/\b1\b/.test(base)) {
      return base.replace(/\b1\b/, String(ticketCount));
    }
    if (/\bone\b/i.test(base)) {
      return base.replace(/\bone\b/i, String(ticketCount));
    }
    return `${ticketCount}× — ${base}`;
  }, [result.user_lang_meaning, ticketCount]);

  const stopSpeech = useCallback(() => {
    if (
      typeof window !== "undefined" &&
      typeof window.speechSynthesis !== "undefined"
    ) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setIsSpeaking(false);
  }, []);

  const handlePlayAudio = () => {
    if (
      typeof window === "undefined" ||
      typeof window.speechSynthesis === "undefined"
    ) {
      setTtsSupported(false);
      setAudioStatus("Browser speech playback is unavailable. Show screen directly.");
      return;
    }

    if (isSpeaking) {
      stopSpeech();
      return;
    }

    setAudioStatus(null);

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const availableVoices = voices.length > 0 ? voices : synth.getVoices();
      const { voice, lang } = selectMarathiOrHindiVoice(availableVoices);

      const utterance = new SpeechSynthesisUtterance(marathiText);
      utterance.lang = lang;
      if (voice) {
        utterance.voice = voice;
      }
      utterance.rate = 0.92;
      utterance.pitch = 1;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setIsSpeaking(false);
        setAudioStatus(
          "Audio voice unavailable on this device — tilt screen to show Marathi text."
        );
      };

      utteranceRef.current = utterance;
      setIsSpeaking(true);
      synth.speak(utterance);
    } catch {
      setIsSpeaking(false);
      setAudioStatus(
        "Audio playback blocked on this browser — show the Marathi card directly."
      );
    }
  };

  const handleCountChange = (delta: number) => {
    stopSpeech();
    setTicketCount((prev) => Math.min(6, Math.max(1, prev + delta)));
  };

  // Full-Screen Counter Mode: hides modal chrome, expands stacked bilingual panels
  if (counterMode) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Full-Screen Counter Mode"
        className="fixed inset-0 z-[60] flex flex-col justify-between bg-[#141517] p-4 sm:p-6"
      >
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4">
          {/* Top Dark Meaning Panel */}
          <div className="rounded-[28px] border border-[#2C2F33] bg-[#1F2124] p-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-full bg-[#F7C948] px-3 py-1 font-mono text-xs font-bold uppercase text-[#141517]">
                {ticketCount} {ticketCount === 1 ? "TICKET" : "TICKETS"} •{" "}
                {LANG_CODE_LABEL[userLang]}
              </span>
              <span className="font-mono text-xs font-bold uppercase text-[#C8D6CE]/75">
                {result.target_person}
              </span>
            </div>
            <p className="text-xl font-bold leading-snug text-[#F7F7F5]">
              {countUpdatedMeaning}
            </p>
          </div>

          {/* Bottom Soft Sage High-Contrast Marathi Panel */}
          <div className="flex flex-1 flex-col justify-center rounded-[28px] border-2 border-[#141517] bg-[#C8D6CE] p-6 text-[#141517]">
            <span className="mb-3 inline-block w-fit rounded-full border border-[#141517] bg-[#F7F7F5] px-3 py-1 font-mono text-[11px] font-bold uppercase">
              मराठी • MARATHI
            </span>
            <p className="font-devanagari text-4xl font-extrabold leading-tight tracking-tight text-[#141517]">
              {marathiText}
            </p>
            <p className="mt-4 font-mono text-sm font-bold text-[#141517]/80">
              {phoneticLine}
            </p>
          </div>
        </div>

        {/* Minimal Counter Mode Footer */}
        <div className="mx-auto mt-4 flex w-full max-w-md items-center gap-2.5">
          <button
            type="button"
            onClick={handlePlayAudio}
            disabled={!ttsSupported}
            className={`flex flex-1 items-center justify-center gap-2.5 rounded-full border-2 border-[#141517] py-3.5 font-display text-sm font-bold uppercase transition ${
              isSpeaking
                ? "bg-[#10B981] text-[#141517]"
                : "bg-[#F7C948] text-[#141517]"
            } disabled:opacity-50`}
          >
            <Volume2 className="h-5 w-5 stroke-[2.5]" />
            {isSpeaking ? "Speaking…" : "Play Marathi"}
          </button>

          <button
            type="button"
            onClick={() => setCounterMode(false)}
            className="inline-flex items-center gap-2 rounded-full border border-[#2C2F33] bg-[#1F2124] px-5 py-3.5 font-mono text-xs font-bold uppercase text-[#F7F7F5]"
          >
            <Minimize2 className="h-4 w-4" />
            Exit
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Two-Way Marathi Ticketing Bridge"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141517]/90 p-3 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="animate-slide-up w-full max-w-md rounded-[28px] border border-[#2C2F33] bg-[#1F2124] p-4 shadow-2xl">
        {/* Header: Target Badge + Close */}
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#141517] bg-[#7D8BF9] px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#141517]">
            For {result.target_person}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCounterMode(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2C2F33] bg-[#141517] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#F7C948] transition hover:border-[#F7C948]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Counter Mode
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Close ticketing card"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2C2F33] bg-[#141517] text-[#C8D6CE] hover:text-[#F7F7F5]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Ticket Count Stepper (1 - 6) */}
        <div className="mb-3.5 flex items-center justify-between rounded-[22px] border border-[#2C2F33] bg-[#141517] px-4 py-2.5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C8D6CE]/70">
              PASSENGER / TICKET COUNT
            </p>
            <p className="font-mono text-xs font-bold text-[#F7C948]">
              {ticketCount === 1
                ? "Single ticket"
                : `${ticketCount} tickets (Devanagari ${DEVANAGARI_DIGITS[ticketCount]})`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCountChange(-1)}
              disabled={ticketCount <= 1}
              aria-label="Decrease ticket count"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2C2F33] bg-[#1F2124] text-[#F7F7F5] transition hover:border-[#F7C948] disabled:opacity-35"
            >
              <Minus className="h-4 w-4" />
            </button>

            <span className="w-7 text-center font-mono text-lg font-bold text-[#F7F7F5]">
              {ticketCount}
            </span>

            <button
              type="button"
              onClick={() => handleCountChange(1)}
              disabled={ticketCount >= 6}
              aria-label="Increase ticket count"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2C2F33] bg-[#1F2124] text-[#F7F7F5] transition hover:border-[#F7C948] disabled:opacity-35"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Stacked High-Contrast Bilingual Panels */}
        <div className="space-y-2.5">
          {/* Top Dark Card: User Language Meaning */}
          <div className="rounded-[22px] border border-[#2C2F33] bg-[#141517] p-4">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C8D6CE]/70">
                YOUR MEANING ({LANG_CODE_LABEL[userLang]})
              </span>
              <span className="rounded-full bg-[#1F2124] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F7C948]">
                {ticketCount}×
              </span>
            </div>
            <p className="text-base font-bold leading-snug text-[#F7F7F5]">
              {countUpdatedMeaning}
            </p>
          </div>

          {/* Bottom Soft Sage Card: Large Devanagari Marathi + Phonetic */}
          <div className="rounded-[24px] border-2 border-[#141517] bg-[#C8D6CE] p-5 text-[#141517]">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-full border border-[#141517]/40 bg-[#F7F7F5] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                SHOW THIS • MARATHI
              </span>
              <span className="font-mono text-[11px] font-bold text-[#141517]/75">
                {result.drop_off_chowk}
              </span>
            </div>

            <p className="font-devanagari text-3xl font-bold leading-snug text-[#141517]">
              {marathiText}
            </p>

            <p className="mt-2.5 border-t border-[#141517]/15 pt-2.5 font-mono text-xs font-bold text-[#141517]/80">
              Speak: “{phoneticLine}”
            </p>
          </div>
        </div>

        {/* Fail-Safe Marathi Audio Button + Status */}
        <div className="mt-3.5 space-y-2">
          <button
            type="button"
            onClick={handlePlayAudio}
            disabled={!ttsSupported}
            className={`flex w-full items-center justify-between rounded-full border-2 border-[#141517] px-5 py-3.5 font-display text-sm font-bold uppercase tracking-tight transition active:scale-[0.99] ${
              isSpeaking
                ? "bg-[#10B981] text-[#141517]"
                : "bg-[#F7C948] text-[#141517]"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span className="inline-flex items-center gap-2.5">
              {ttsSupported ? (
                <Volume2 className="h-5 w-5 stroke-[2.5]" />
              ) : (
                <VolumeX className="h-5 w-5 stroke-[2.5]" />
              )}
              {isSpeaking ? "Speaking Marathi… (Tap to Stop)" : "Play Marathi Audio"}
            </span>

            {/* Animated Speaking Soundwave Pulse */}
            <span className="flex h-5 items-end gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((bar) => (
                <span
                  key={bar}
                  className={`w-1 rounded-full bg-[#141517] transition-all ${
                    isSpeaking
                      ? bar % 2 === 0
                        ? "h-5 animate-pulse"
                        : "h-3 animate-bounce"
                      : "h-2 opacity-40"
                  }`}
                />
              ))}
            </span>
          </button>

          {audioStatus && (
            <p className="text-center font-mono text-[11px] text-[#F66B53]">
              {audioStatus}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
