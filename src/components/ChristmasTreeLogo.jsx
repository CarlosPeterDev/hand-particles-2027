import React from 'react';

export default function ChristmasTreeLogo({ className = 'w-9 h-9' }) {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Hand Particles 2027 Christmas Tree Logo"
    >
      <rect width="128" height="128" rx="28" fill="#0b1121" stroke="rgba(255,255,255,0.16)" strokeWidth="3" />
      <rect x="57" y="94" width="14" height="16" rx="3" fill="#92562a" />
      <polygon points="64,34 36,64 92,64" fill="#10b981" />
      <polygon points="64,50 28,80 100,80" fill="#059669" />
      <polygon points="64,66 20,96 108,96" fill="#047857" />
      <polygon
        points="64,16 67.5,24.5 76.5,25 69.5,31 72,40 64,35 56,40 58.5,31 51.5,25 60.5,24.5"
        fill="#facc15"
      />
      <circle cx="58" cy="56" r="3.5" fill="#f43f5e" />
      <circle cx="71" cy="60" r="3.5" fill="#38bdf8" />
      <circle cx="52" cy="74" r="3.8" fill="#facc15" />
      <circle cx="74" cy="76" r="3.8" fill="#f43f5e" />
      <circle cx="44" cy="89" r="4" fill="#38bdf8" />
      <circle cx="64" cy="88" r="4" fill="#facc15" />
      <circle cx="83" cy="90" r="4" fill="#f43f5e" />
    </svg>
  );
}
