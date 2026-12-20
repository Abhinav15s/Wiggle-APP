import React from "react";

export const WREmblem = ({ className = "size-6" }) => {
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="64" height="64" rx="12" className="fill-primary" />
      <path
        d="M10 38c6 0 6-14 12-14s6 18 12 18 6-22 12-22 4 10 8 10"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        className="stroke-signal"
      />
    </svg>
  );
};

export default WREmblem;
