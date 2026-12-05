"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import { PuneLoader } from "@/components/PuneLoader";
import { TapPlayModal } from "@/components/TapPlayModal";
import { VaatCheckLogo } from "@/components/VaatCheckLogo";
import { VerdictCard } from "@/components/VerdictCard";
import {
  captureVideoFrameToBase64,
  compressImageToBase64,
  type CompressedImageResult,
} from "@/lib/imageUtils";
import type { AnalyzeResponse, UserLang } from "@/lib/schema";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const LANGUAGE_PILLS: Array<{
  code: UserLang;
  label: string;
  speechLocale: string;
}> = [
  { code: "en", label: "EN", speechLocale: "en-IN" },
  { code: "hi", label: "हिं", speechLocale: "hi-IN" },
  { code: "mr", label: "मर", speechLocale: "mr-IN" },
  { code: "ta", label: "த", speechLocale: "ta-IN" },
  { code: "te", label: "ते", speechLocale: "te-IN" },
  { code: "kn", label: "क", speechLocale: "kn-IN" },
];

const QUICK_CHIPS = [
  "Hadapsar",
  "Pune Station",
  "Hinjewadi Phase 2",
  "Swargate",
];

const DEMO_SAMPLES = [
  {
    id: "bus-match",
    path: "/samples/bus-match.jpg",
    title: "PMPML 203 • Hadapsar",
    subtitle: "Shewalewadi - Hadapsar - Pune Station",
    defaultDestination: "Hadapsar",
    tag: "SAMPLE 01",
    bgClass: "bg-[#7D8BF9]",
  },
  {
    id: "bus-wrong",
    path: "/samples/bus-wrong.jpg",
    title: "PMPML 21 • Swargate",
    subtitle: "Swargate - MediPoint Aundh",
    defaultDestination: "Hadapsar",
    tag: "SAMPLE 02",
    bgClass: "bg-[#F66B53]",
  },
  {
    id: "metro-exit",
    path: "/samples/metro-exit.jpg",
    title: "Metro Line-3 Sign",
    subtitle: "Civil Court / Hinjewadi Interchange",
    defaultDestination: "Hinjewadi Phase 2",
    tag: "SAMPLE 03",
    bgClass: "bg-[#F7C948]",
  },
] as const;

const SCAN_TICKER_STEPS = [
  "01. Compressing street photo",
  "02. Reading Marathi signage via Gemini",
  "03. Verifying Pune route & fare",
];

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read recorded audio."));
    reader.readAsDataURL(blob);
  });
}

export default function HomePage() {
  const [showLoader, setShowLoader] = useState(true);
  const [userLang, setUserLang] = useState<UserLang>("en");
  const [destination, setDestination] = useState("");

  // Voice input state (Web Speech + MediaRecorder fallback)
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState<"speech" | "recorder" | null>(null);
  const [audioClip, setAudioClip] = useState<{
    base64: string;
    mimeType: string;
  } | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Camera state
  const [cameraState, setCameraState] = useState<
    "initializing" | "ready" | "unavailable"
  >("initializing");
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);

  // Analysis / Scanning / Error state
  const [capturedImage, setCapturedImage] =
    useState<CompressedImageResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanStepIndex, setScanStepIndex] = useState(0);
  const [apiError, setApiError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [tapPlayOpen, setTapPlayOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraState("unavailable");
      setCameraMessage("Camera not supported on this browser. Upload a photo instead.");
      return;
    }

    setCameraState("initializing");
    setCameraMessage(null);
    stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraState("ready");
    } catch {
      setCameraState("unavailable");
      setCameraMessage(
        "Camera access blocked or unavailable. Use Upload Photo or tap a Pune Demo Card below."
      );
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!showLoader && !analysis && !isAnalyzing) {
      void startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [showLoader, analysis, isAnalyzing, startCamera, stopCamera]);

  // Animate 3-step live scanner ticker while /api/analyze is running
  useEffect(() => {
    if (!isAnalyzing) {
      setScanStepIndex(0);
      return;
    }
    setScanStepIndex(0);
    const t1 = window.setTimeout(() => setScanStepIndex(1), 450);
    const t2 = window.setTimeout(() => setScanStepIndex(2), 1400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isAnalyzing]);

  const submitForAnalysis = useCallback(
    async (
      compressed: CompressedImageResult,
      effectiveDestination: string
    ) => {
      setCapturedImage(compressed);
      setApiError(null);
      setAnalysis(null);
      setTapPlayOpen(false);
      setIsAnalyzing(true);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 35000);

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            imageBase64: compressed.base64,
            mimeType: compressed.mimeType,
            destination: effectiveDestination,
            audioBase64: audioClip?.base64,
            audioMimeType: audioClip?.mimeType,
            userLang,
            ticketCount: 1,
          }),
        });

        const payload = (await res.json()) as AnalyzeResponse & {
          error?: string;
          details?: string;
        };

        if (!res.ok) {
          throw new Error(
            payload.error ||
              payload.details ||
              `Analysis failed with HTTP ${res.status}.`
          );
        }

        setAnalysis(payload);
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.name === "AbortError"
            ? "Request timed out while contacting Gemini. Retry with your saved photo."
            : err instanceof Error
              ? err.message
              : "Network error while analyzing sign.";
        setApiError(message);
      } finally {
        window.clearTimeout(timeoutId);
        setIsAnalyzing(false);
      }
    },
    [audioClip, userLang]
  );

  const handleSnapShutter = async () => {
    if (!videoRef.current || cameraState !== "ready") return;
    try {
      const compressed = captureVideoFrameToBase64(videoRef.current);
      await submitForAnalysis(compressed, destination.trim());
    } catch (err: unknown) {
      setApiError(
        err instanceof Error ? err.message : "Failed to capture camera frame."
      );
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const compressed = await compressImageToBase64(file);
      await submitForAnalysis(compressed, destination.trim());
    } catch (err: unknown) {
      setApiError(
        err instanceof Error ? err.message : "Could not process uploaded photo."
      );
    }
  };

  const handleDemoSample = async (
    sample: (typeof DEMO_SAMPLES)[number]
  ) => {
    const targetDest = destination.trim() || sample.defaultDestination;
    if (!destination.trim()) {
      setDestination(targetDest);
    }

    setApiError(null);
    try {
      const res = await fetch(sample.path);
      if (!res.ok) {
        throw new Error(
          `Demo sample image ${sample.path} not found yet (HTTP ${res.status}).`
        );
      }
      const blob = await res.blob();
      const compressed = await compressImageToBase64(blob);
      await submitForAnalysis(compressed, targetDest);
    } catch (err: unknown) {
      setApiError(
        err instanceof Error ? err.message : "Could not load sample image."
      );
    }
  };

  const startMediaRecorderFallback = async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setVoiceNotice("Voice recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsListening(false);
        setVoiceMode(null);
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size > 0) {
          const base64 = await blobToBase64(blob);
          setAudioClip({ base64, mimeType });
          setVoiceNotice("Voice destination clip attached for Gemini.");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
      setVoiceMode("recorder");
      setVoiceNotice("Recording voice destination… tap mic to stop.");
    } catch {
      setIsListening(false);
      setVoiceMode(null);
      setVoiceNotice("Microphone access denied.");
    }
  };

  const handleToggleMic = async () => {
    setVoiceNotice(null);

    if (isListening) {
      if (voiceMode === "speech" && recognitionRef.current) {
        recognitionRef.current.stop();
      } else if (voiceMode === "recorder" && mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const speechWindow = window as unknown as WindowWithSpeech;
    const SpeechRec =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        const langMeta = LANGUAGE_PILLS.find((l) => l.code === userLang);
        recognition.lang = langMeta?.speechLocale || "en-IN";
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          const lastIdx = event.results.length - 1;
          if (lastIdx >= 0) {
            const transcript = event.results[lastIdx]?.[0]?.transcript?.trim();
            if (transcript) {
              setDestination(transcript);
            }
          }
        };

        recognition.onerror = () => {
          recognitionRef.current = null;
          setIsListening(false);
          setVoiceMode(null);
          // Fallback cleanly to MediaRecorder audio clip
          void startMediaRecorderFallback();
        };

        recognition.onend = () => {
          setIsListening(false);
          setVoiceMode(null);
        };

        recognitionRef.current = recognition;
        recognition.start();
        setIsListening(true);
        setVoiceMode("speech");
        setVoiceNotice("Listening for destination…");
        return;
      } catch {
        // Fall through to MediaRecorder
      }
    }

    await startMediaRecorderFallback();
  };

  const handleRetryError = () => {
    if (!capturedImage) return;
    void submitForAnalysis(capturedImage, destination.trim());
  };

  const handleScanAnother = () => {
    setAnalysis(null);
    setApiError(null);
    setCapturedImage(null);
    setTapPlayOpen(false);
  };

  return (
    <>
      {showLoader && <PuneLoader onComplete={() => setShowLoader(false)} />}

      <main className="mx-auto min-h-screen w-full max-w-md bg-[#141517] px-4 pb-10 pt-4 text-[#F7F7F5]">
        {/* 1. Top Bar: Logo + Scrollable Crisp White Language Pills */}
        <header className="mb-3.5 flex items-center justify-between gap-3">
          <VaatCheckLogo size="sm" variant="dark" />

          <nav
            aria-label="Language selector"
            className="no-scrollbar flex max-w-[54%] items-center gap-1 overflow-x-auto rounded-full border border-[#2C2F33] bg-[#F7F7F5] p-1"
          >
            {LANGUAGE_PILLS.map((pill) => {
              const active = userLang === pill.code;
              return (
                <button
                  key={pill.code}
                  type="button"
                  onClick={() => setUserLang(pill.code)}
                  className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                    active
                      ? "bg-[#141517] text-[#F7C948]"
                      : "text-[#141517]/75 hover:text-[#141517]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* 2. Pune Transit Hero Strip */}
        <section className="mb-3.5 rounded-[28px] border-2 border-[#141517] bg-[#F7C948] p-4 text-[#141517]">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#141517] bg-[#C8D6CE] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#141517]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              PUNE PACK #1 • LIVE
            </span>

            {/* Flat ink-outlined emblems: Metro, PMPML, Auto */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {/* Metro pill icon */}
              <svg viewBox="0 0 36 22" className="h-5 w-8" fill="none">
                <rect
                  x="2"
                  y="3"
                  width="32"
                  height="16"
                  rx="6"
                  fill="#7D8BF9"
                  stroke="#141517"
                  strokeWidth="2"
                />
                <rect x="7" y="7" width="9" height="5" rx="1.5" fill="#F7F7F5" />
                <rect x="20" y="7" width="9" height="5" rx="1.5" fill="#F7F7F5" />
              </svg>
              {/* PMPML Bus icon */}
              <svg viewBox="0 0 36 22" className="h-5 w-8" fill="none">
                <rect
                  x="2"
                  y="3"
                  width="32"
                  height="14"
                  rx="4"
                  fill="#F66B53"
                  stroke="#141517"
                  strokeWidth="2"
                />
                <rect x="6" y="6" width="8" height="5" rx="1" fill="#F7F7F5" />
                <rect x="17" y="6" width="13" height="5" rx="1" fill="#141517" />
                <circle cx="9" cy="18" r="2.5" fill="#141517" />
                <circle cx="27" cy="18" r="2.5" fill="#141517" />
              </svg>
              {/* Auto icon */}
              <svg viewBox="0 0 32 22" className="h-5 w-7" fill="none">
                <path
                  d="M4 15L7 6C8 4 10 3 13 3H22C25 3 27 5 28 8L29 15H4Z"
                  fill="#F7F7F5"
                  stroke="#141517"
                  strokeWidth="2"
                />
                <path d="M6 8C7 5 10 3 13 3H22C24 3 26 5 27 8H6Z" fill="#141517" />
                <circle cx="9" cy="18" r="2.5" fill="#141517" />
                <circle cx="24" cy="18" r="2.5" fill="#141517" />
              </svg>
            </div>
          </div>

          <p className="font-display text-base font-bold leading-snug tracking-tight text-[#141517]">
            Point at any Marathi PMPML board, Metro exit, or auto meter — get an
            instant go / skip call.
          </p>
        </section>

        {/* 3. Destination Input Card */}
        <section className="mb-3.5 rounded-[28px] border border-[#2C2F33] bg-[#1F2124] p-4">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="destination-input"
              className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C8D6CE]"
            >
              DESTINATION IN PUNE
            </label>
            {audioClip && (
              <button
                type="button"
                onClick={() => {
                  setAudioClip(null);
                  setVoiceNotice(null);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#F66B53]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#F66B53]"
              >
                Voice audio attached
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                id="destination-input"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Where in Pune? e.g. Hadapsar"
                className="w-full rounded-full border border-[#2C2F33] bg-[#141517] px-4 py-3 pr-9 text-sm font-medium text-[#F7F7F5] placeholder:text-[#C8D6CE]/45 focus:border-[#F7C948] focus:outline-none"
              />
              {destination && (
                <button
                  type="button"
                  aria-label="Clear destination"
                  onClick={() => setDestination("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#C8D6CE]/60 hover:text-[#F7F7F5]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={isListening ? "Stop voice input" : "Speak destination"}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#141517] transition active:scale-95 ${
                isListening
                  ? "animate-pulse bg-[#10B981] text-[#141517]"
                  : "bg-[#F66B53] text-[#141517] hover:brightness-105"
              }`}
            >
              {isListening ? (
                <MicOff className="h-5 w-5 stroke-[2.4]" />
              ) : (
                <Mic className="h-5 w-5 stroke-[2.4]" />
              )}
            </button>
          </div>

          {voiceNotice && (
            <p className="mt-2 font-mono text-[11px] text-[#F7C948]">
              {voiceNotice}
            </p>
          )}

          {/* 4 Monospace Quick Chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {QUICK_CHIPS.map((chip) => {
              const selected =
                destination.trim().toLowerCase() === chip.toLowerCase();
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setDestination(chip)}
                  className={`rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition ${
                    selected
                      ? "border-[#F7C948] bg-[#F7C948] text-[#141517]"
                      : "border-[#2C2F33] bg-[#141517] text-[#C8D6CE] hover:border-[#C8D6CE]/60"
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </section>

        {/* Inline Error Resilience Card (preserves destination & captured photo) */}
        {apiError && !isAnalyzing && (
          <section
            role="alert"
            className="animate-slide-up mb-3.5 rounded-[28px] border-2 border-[#141517] bg-[#F66B53] p-4 text-[#141517]"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 stroke-[2.5]" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold uppercase">
                  Scan Interrupted
                </p>
                <p className="mt-0.5 text-xs font-semibold leading-snug text-[#141517]/90">
                  {apiError}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {capturedImage && (
                <button
                  type="button"
                  onClick={handleRetryError}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#141517] bg-[#F7F7F5] px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#141517]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Scan
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setApiError(null);
                  setCapturedImage(null);
                }}
                className="inline-flex items-center justify-center rounded-full border-2 border-[#141517] bg-[#141517] px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#F7F7F5]"
              >
                Dismiss
              </button>
            </div>
          </section>
        )}

        {/* 4. Active View: Scanning Overlay OR Verdict Card OR Live Camera + Demo Stack */}
        {isAnalyzing && capturedImage ? (
          <section
            aria-label="Analyzing Pune transit sign"
            className="animate-slide-up rounded-[28px] border border-[#2C2F33] bg-[#1F2124] p-4"
          >
            <div className="relative overflow-hidden rounded-[22px] border border-[#2C2F33] bg-[#141517]">
              {/* Frozen snapshot */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={capturedImage.previewDataUrl}
                alt="Frozen transit board snapshot"
                className="h-64 w-full object-cover opacity-80"
              />
              {/* Animated laser scan beam */}
              <div className="animate-scan-beam pointer-events-none absolute inset-x-3 h-1 rounded-full bg-[#F7C948] shadow-[0_0_20px_4px_rgba(247,201,72,0.85)]" />
              <div className="absolute left-3 top-3 rounded-full border border-[#2C2F33] bg-[#141517]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[#F7C948]">
                {capturedImage.sizeKb} KB JPEG • {capturedImage.width}px
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-[20px] border border-[#2C2F33] bg-[#141517] p-3.5">
              {SCAN_TICKER_STEPS.map((step, idx) => {
                const active = idx === scanStepIndex;
                const done = idx < scanStepIndex;
                return (
                  <div
                    key={step}
                    className={`flex items-center justify-between font-mono text-xs transition ${
                      active
                        ? "font-bold text-[#F7C948]"
                        : done
                          ? "text-[#10B981]"
                          : "text-[#C8D6CE]/45"
                    }`}
                  >
                    <span>{step}</span>
                    <span>{done ? "OK" : active ? "LIVE" : "..."}</span>
                  </div>
                );
              })}
            </div>
          </section>
        ) : analysis ? (
          <div className="space-y-3">
            <VerdictCard
              response={analysis}
              previewDataUrl={capturedImage?.previewDataUrl}
              onScanAnother={handleScanAnother}
              onOpenTapPlay={() => setTapPlayOpen(true)}
            />

            {tapPlayOpen && (
              <TapPlayModal
                result={analysis.result}
                userLang={userLang}
                onClose={() => setTapPlayOpen(false)}
              />
            )}
          </div>
        ) : (
          <>
            {/* Live Camera Scan Card */}
            <section className="mb-4 rounded-[28px] border border-[#2C2F33] bg-[#1F2124] p-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />

              <div className="relative overflow-hidden rounded-[22px] border border-[#2C2F33] bg-[#141517]">
                {cameraState !== "unavailable" ? (
                  <div className="relative h-64 w-full bg-[#141517]">
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />

                    {/* Corner scan brackets */}
                    <div className="pointer-events-none absolute inset-4">
                      <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-xl border-l-4 border-t-4 border-[#F7C948]" />
                      <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-xl border-r-4 border-t-4 border-[#F7C948]" />
                      <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-xl border-b-4 border-l-4 border-[#F7C948]" />
                      <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-xl border-b-4 border-r-4 border-[#F7C948]" />
                    </div>

                    <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#141517]/80 px-2.5 py-1 font-mono text-[10px] font-bold text-[#F7F7F5]">
                      {cameraState === "ready"
                        ? "ALIGN BOARD INSIDE FRAME"
                        : "STARTING REAR CAMERA..."}
                    </div>
                  </div>
                ) : (
                  <div className="flex h-56 flex-col items-center justify-center p-5 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#2C2F33] bg-[#1F2124] text-[#F7C948]">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="font-display text-sm font-bold text-[#F7F7F5]">
                      Upload Bus Board or Metro Sign
                    </p>
                    <p className="mt-1 max-w-[240px] font-mono text-[11px] leading-relaxed text-[#C8D6CE]/75">
                      {cameraMessage ||
                        "Rear camera unavailable. Choose a street photo from your device."}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-full bg-[#F7C948] px-4 py-2 font-mono text-xs font-bold uppercase text-[#141517]"
                      >
                        Choose Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        className="inline-flex items-center gap-1 rounded-full border border-[#2C2F33] bg-[#1F2124] px-3 py-2 font-mono text-xs font-bold text-[#C8D6CE]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Retry Cam
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Shutter + Upload Photo Controls */}
              <div className="mt-3.5 flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={cameraState !== "ready"}
                  onClick={handleSnapShutter}
                  className="flex flex-1 items-center justify-center gap-2.5 rounded-full border-2 border-[#141517] bg-[#F7F7F5] py-3 font-display text-sm font-bold uppercase tracking-tight text-[#141517] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F66B53] text-[#141517]">
                    <Camera className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                  Snap &amp; Check
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#2C2F33] bg-[#141517] px-4 py-3 font-mono text-xs font-bold uppercase text-[#C8D6CE] transition hover:border-[#F7C948] hover:text-[#F7F7F5]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload
                </button>
              </div>
            </section>

            {/* 5. 3 Stacked Demo Sample Cards (Periwinkle, Coral, Mustard) */}
            <section aria-label="Pune Demo Samples" className="pt-1">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <h2 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C8D6CE]">
                  INSTANT PUNE DEMO SCANS (LIVE GEMINI)
                </h2>
                <span className="font-mono text-[10px] text-[#C8D6CE]/65">
                  3 CARDS
                </span>
              </div>

              <div className="flex flex-col">
                {DEMO_SAMPLES.map((sample, idx) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => void handleDemoSample(sample)}
                    style={{ zIndex: idx + 1 }}
                    className={`group relative flex w-full items-center justify-between rounded-[24px] border-2 border-[#141517] p-4 text-left text-[#141517] shadow-lg transition hover:-translate-y-1 active:scale-[0.99] ${
                      sample.bgClass
                    } ${idx > 0 ? "-mt-3 pt-5" : ""}`}
                  >
                    <div className="min-w-0 pr-3">
                      <span className="inline-block rounded-full border border-[#141517]/40 bg-[#F7F7F5]/80 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#141517]">
                        {sample.tag}
                      </span>
                      <p className="mt-1.5 font-display text-base font-bold leading-tight">
                        {sample.title}
                      </p>
                      <p className="truncate font-mono text-[11px] font-medium text-[#141517]/80">
                        {sample.subtitle}
                      </p>
                    </div>

                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#141517] text-[#F7F7F5] transition group-hover:scale-105">
                      <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
