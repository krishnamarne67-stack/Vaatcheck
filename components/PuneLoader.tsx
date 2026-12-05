"use client";

import React, { useEffect, useState } from "react";
import { VaatCheckLogo } from "./VaatCheckLogo";

interface PuneLoaderProps {
  onComplete: () => void;
}

export function PuneLoader({ onComplete }: PuneLoaderProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const startExitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 2200);

    const finishTimer = window.setTimeout(() => {
      onComplete();
    }, 2550);

    return () => {
      window.clearTimeout(startExitTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 280);
  };

  return (
    <div
      onClick={handleSkip}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handleSkip();
      }}
      aria-label="Skip Pune Co-Pilot intro"
      className={`fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-[#141517] px-4 py-6 transition-all duration-300 ease-out ${
        exiting ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100"
      }`}
    >
      <div className="w-full max-w-md rounded-[28px] border-2 border-[#141517] bg-[#C8D6CE] p-6 text-[#141517] shadow-2xl">
        {/* Top cultural tag + Puneri Pagadi crest */}
        <div className="mb-5 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#141517] bg-[#F7F7F5] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#141517]">
            <span className="h-2 w-2 rounded-full bg-[#F66B53]" />
            पुणे • PUNE STREET CO-PILOT
          </span>

          {/* Puneri Pagadi flat accent */}
          <svg
            viewBox="0 0 64 36"
            className="h-8 w-14 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 26C10 15 20 8 34 8C46 8 54 14 54 22C54 25 50 28 44 28H14C11.5 28 10 27 10 26Z"
              fill="#F66B53"
              stroke="#141517"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M14 21C22 16 38 14 50 18"
              stroke="#F7C948"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M42 9C47 5 53 6 54 11C55 14 51 16 47 16"
              fill="#F7C948"
              stroke="#141517"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M12 28H50"
              stroke="#141517"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Main Mixed Logo */}
        <div className="mb-5 flex flex-col items-start">
          <VaatCheckLogo size="lg" variant="light" />
          <p className="mt-2 font-mono text-xs font-medium text-[#141517]/80">
            Zero-form Marathi transit &amp; fare decoder
          </p>
        </div>

        {/* Ink-outlined flat vector illustration: Shaniwar Wada + Metro + PMPML + Auto */}
        <div className="mb-5 overflow-hidden rounded-[22px] border-2 border-[#141517] bg-[#F7F7F5] p-3">
          <svg
            viewBox="0 0 360 164"
            fill="none"
            className="h-auto w-full"
            aria-label="Pune Shaniwar Wada, Metro, PMPML Bus, and Auto Illustration"
          >
            {/* Sky & sun */}
            <rect width="360" height="164" rx="14" fill="#F7F7F5" />
            <circle
              cx="306"
              cy="34"
              r="18"
              fill="#F7C948"
              stroke="#141517"
              strokeWidth="2.5"
            />

            {/* Elevated Metro Viaduct */}
            <rect
              x="8"
              y="52"
              width="344"
              height="9"
              fill="#C8D6CE"
              stroke="#141517"
              strokeWidth="2.2"
            />
            <rect
              x="46"
              y="61"
              width="12"
              height="68"
              fill="#9AA8A0"
              stroke="#141517"
              strokeWidth="2"
            />
            <rect
              x="298"
              y="61"
              width="12"
              height="68"
              fill="#9AA8A0"
              stroke="#141517"
              strokeWidth="2"
            />

            {/* Pune Metro Train */}
            <g>
              <path
                d="M174 28H318C326 28 332 34 334 42L336 52H170V34C170 30.7 172 28 174 28Z"
                fill="#7D8BF9"
                stroke="#141517"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <rect
                x="182"
                y="34"
                width="26"
                height="10"
                rx="3"
                fill="#F7F7F5"
                stroke="#141517"
                strokeWidth="2"
              />
              <rect
                x="216"
                y="34"
                width="26"
                height="10"
                rx="3"
                fill="#F7F7F5"
                stroke="#141517"
                strokeWidth="2"
              />
              <rect
                x="250"
                y="34"
                width="26"
                height="10"
                rx="3"
                fill="#F7F7F5"
                stroke="#141517"
                strokeWidth="2"
              />
              <path
                d="M286 34H321L325 44H286V34Z"
                fill="#F7C948"
                stroke="#141517"
                strokeWidth="2"
              />
            </g>

            {/* Shaniwar Wada Dilli Darwaza Silhouette */}
            <g>
              <rect
                x="18"
                y="68"
                width="108"
                height="62"
                fill="#E8DFD1"
                stroke="#141517"
                strokeWidth="2.5"
              />
              {/* Battlements */}
              <path
                d="M18 68V60H30V68H42V60H54V68H66V60H78V68H90V60H102V68H114V60H126V68"
                fill="#F66B53"
                stroke="#141517"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* Left & Right Bastions */}
              <rect
                x="14"
                y="72"
                width="20"
                height="58"
                rx="4"
                fill="#D7C8B4"
                stroke="#141517"
                strokeWidth="2.3"
              />
              <rect
                x="110"
                y="72"
                width="20"
                height="58"
                rx="4"
                fill="#D7C8B4"
                stroke="#141517"
                strokeWidth="2.3"
              />
              {/* Pointed Maratha Arch */}
              <path
                d="M52 130V100C52 90 61 84 72 79C83 84 92 90 92 100V130H52Z"
                fill="#F66B53"
                stroke="#141517"
                strokeWidth="2.4"
              />
              <path
                d="M60 130V104C60 97 65 92 72 88.5C79 92 84 97 84 104V130H60Z"
                fill="#141517"
              />
            </g>

            {/* Street baseline */}
            <line
              x1="8"
              y1="130"
              x2="352"
              y2="130"
              stroke="#141517"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <line
              x1="28"
              y1="145"
              x2="86"
              y2="145"
              stroke="#C8D6CE"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="10 10"
            />
            <line
              x1="150"
              y1="145"
              x2="330"
              y2="145"
              stroke="#C8D6CE"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="10 10"
            />

            {/* PMPML Bus */}
            <g>
              <rect
                x="138"
                y="74"
                width="116"
                height="50"
                rx="10"
                fill="#F66B53"
                stroke="#141517"
                strokeWidth="2.5"
              />
              <rect
                x="138"
                y="96"
                width="116"
                height="9"
                fill="#F7C948"
                stroke="#141517"
                strokeWidth="2"
              />
              <rect
                x="146"
                y="81"
                width="24"
                height="13"
                rx="3"
                fill="#F7F7F5"
                stroke="#141517"
                strokeWidth="2"
              />
              <rect
                x="175"
                y="81"
                width="24"
                height="13"
                rx="3"
                fill="#F7F7F5"
                stroke="#141517"
                strokeWidth="2"
              />
              <rect
                x="204"
                y="81"
                width="18"
                height="13"
                rx="3"
                fill="#F7F7F5"
                stroke="#141517"
                strokeWidth="2"
              />
              {/* Front Marathi route board */}
              <rect
                x="227"
                y="80"
                width="22"
                height="15"
                rx="3"
                fill="#141517"
              />
              <rect
                x="230"
                y="84"
                width="16"
                height="3"
                rx="1.5"
                fill="#F7C948"
              />
              <rect
                x="230"
                y="89"
                width="11"
                height="2.5"
                rx="1.2"
                fill="#10B981"
              />
              <circle
                cx="166"
                cy="126"
                r="8"
                fill="#141517"
                stroke="#F7F7F5"
                strokeWidth="2"
              />
              <circle
                cx="228"
                cy="126"
                r="8"
                fill="#141517"
                stroke="#F7F7F5"
                strokeWidth="2"
              />
            </g>

            {/* Yellow-Black Pune Auto-Rickshaw */}
            <g>
              <path
                d="M270 112L277 92C279 87 284 84 290 84H314C320 84 326 88 328 94L333 112V124H270V112Z"
                fill="#F7C948"
                stroke="#141517"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Black canopy roof */}
              <path
                d="M276 94C278 87 284 84 290 84H314C320 84 325 88 327 94H276Z"
                fill="#141517"
              />
              {/* Windshield */}
              <rect
                x="306"
                y="95"
                width="18"
                height="13"
                rx="3"
                fill="#C8D6CE"
                stroke="#141517"
                strokeWidth="2"
              />
              <circle
                cx="283"
                cy="126"
                r="7"
                fill="#141517"
                stroke="#F7F7F5"
                strokeWidth="2"
              />
              <circle
                cx="322"
                cy="126"
                r="7"
                fill="#141517"
                stroke="#F7F7F5"
                strokeWidth="2"
              />
            </g>
          </svg>
        </div>

        {/* 2.5s Route-Dot Progress Bar */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[#141517]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#7D8BF9] ring-2 ring-[#141517]" />
              Civil Court
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F66B53] ring-2 ring-[#141517]" />
              Swargate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F7C948] ring-2 ring-[#141517]" />
              Hinjewadi
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#141517] bg-[#F7F7F5]">
            <div className="animate-loader-sweep h-full rounded-full bg-[#141517]" />
          </div>

          <p className="pt-1 text-center font-mono text-[11px] font-medium text-[#141517]/70">
            Tap anywhere to enter
          </p>
        </div>
      </div>
    </div>
  );
}
