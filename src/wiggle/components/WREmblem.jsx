import React from "react";
export const WREmblem = ({ className = "h-7 sm:h-8 w-7 sm:w-8" }) => {
  return (
    <svg
      viewBox="40 40 600 600"
      xmlns="http://www.w3.org/2000/svg"
      className={`aspect-square ${className}`}
      aria-label="Wiggle Room Emblem"
    >
      {/* Hard Black Offset Shadow with Soft Rounded Edges */}
      <rect x="75" y="75" width="560" height="560" rx="115" fill="#000000" />
      {/* Soft Electric Yellow Squircle Container */}
      <rect
        x="50"
        y="50"
        width="560"
        height="560"
        rx="115"
        fill="#FACC15"
        stroke="#000000"
        strokeWidth="16"
      />

      {/* 3 Bold Undulating S-Waves (-12 deg tilt) */}
      <g transform="translate(330, 330) rotate(-12) translate(-330, -330)">
        {/* Wave 1 (Top) */}
        <path
          d="M 130 195 C 205 125, 270 125, 330 195 C 390 265, 455 265, 530 195"
          fill="none"
          stroke="#000000"
          strokeWidth="58"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Wave 2 (Middle) */}
        <path
          d="M 130 330 C 205 260, 270 260, 330 330 C 390 400, 455 400, 530 330"
          fill="none"
          stroke="#000000"
          strokeWidth="58"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Wave 3 (Bottom) */}
        <path
          d="M 130 465 C 205 395, 270 395, 330 465 C 390 535, 455 535, 530 465"
          fill="none"
          stroke="#000000"
          strokeWidth="58"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};
export default WREmblem;
