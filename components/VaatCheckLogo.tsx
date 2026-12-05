import React from "react";

interface VaatCheckLogoProps {
  size?: "sm" | "lg";
  variant?: "dark" | "light";
  className?: string;
}

export function VaatCheckLogo({
  size = "sm",
  variant = "dark",
  className = "",
}: VaatCheckLogoProps) {
  const isLarge = size === "lg";
  const isLight = variant === "light";

  return (
    <div className={`inline-flex items-center ${isLarge ? "gap-3.5" : "gap-2.5"} ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={isLarge ? "h-14 w-14 shrink-0" : "h-9 w-9 shrink-0"}
      >
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="16"
          fill={isLight ? "#141517" : "#1F2124"}
          stroke="#141517"
          strokeWidth="2.5"
        />
        {/* Mustard camera viewfinder corners */}
        <path
          d="M12 21V14C12 12.8954 12.8954 12 14 12H21"
          stroke="#F7C948"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M43 12H50C51.1046 12 52 12.8954 52 14V21"
          stroke="#F7C948"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 43V50C12 51.1046 12.8954 52 14 52H21"
          stroke="#F7C948"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M43 52H50C51.1046 52 52 51.1046 52 50V43"
          stroke="#F7C948"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Shaniwar Wada pointed Maratha arch in Saffron-Coral */}
        <path
          d="M18 47V32C18 24.5 24 19.5 32 15C40 19.5 46 24.5 46 32V47H18Z"
          fill="#F66B53"
          stroke="#141517"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M22 47V33.5C22 28 26.5 24 32 20.8C37.5 24 42 28 42 33.5V47H22Z"
          fill="#C8D6CE"
          stroke="#141517"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Street path into checkmark */}
        <path
          d="M24 46C26 40 28.5 37 31 35"
          stroke="#141517"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M26 36.5L31.2 41.5L40.5 30.5"
          stroke="#141517"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M26 36.5L31.2 41.5L40.5 30.5"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="flex items-baseline leading-none tracking-tight">
        <span
          className={`font-devanagari font-extrabold ${
            isLarge ? "text-4xl" : "text-xl"
          } ${isLight ? "text-[#141517]" : "text-[#F7C948]"}`}
        >
          वाट
        </span>
        <span
          className={`font-display font-bold uppercase tracking-tight ${
            isLarge ? "text-[34px]" : "text-[19px]"
          } ${isLight ? "text-[#141517]" : "text-[#F7F7F5]"}`}
        >
          CHECK
        </span>
      </div>
    </div>
  );
}
