import { useState } from "react";

// =============================================================
// Logo de la casa.
// Orden de fuentes:
//   1) /logo.jpg  → tu archivo: dejalo en public/logo.jpg
//   2) Emblema generado (respaldo si no hay logo.jpg)
//   3) Pollo SVG dibujado a mano (respaldo final, nunca se rompe)
// =============================================================

const EMBLEM_URL =
  "https://image.qwenlm.ai/generated-images/9124737c-f491-4c14-b1fd-3d0e2c550e1b/_result.png";

function ChickenFallback({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M17 41 C7 38 4 26 9 16 C12 24 16 29 21 31 Z" fill="#eab308" />
      <path d="M19 46 C7 46 1 36 3 25 C9 31 15 35 21 36 Z" fill="#ca8a04" />
      <ellipse cx="33" cy="41" rx="18" ry="13" fill="#facc15" />
      <path d="M24 40 q9 -7 18 -1 q-9 9 -18 1Z" fill="#eab308" />
      <ellipse cx="33" cy="56" rx="16" ry="2.6" fill="#000" opacity="0.15" />
      <circle cx="50" cy="21" r="8.6" fill="#facc15" />
      <circle cx="45" cy="11.5" r="2.6" fill="#dc2626" />
      <circle cx="50" cy="9.5" r="2.9" fill="#dc2626" />
      <circle cx="55" cy="11.5" r="2.6" fill="#dc2626" />
      <path d="M58 20 L64 22.5 L58 25 Z" fill="#dc2626" />
      <circle cx="51.5" cy="19.5" r="1.7" fill="#26160e" />
    </svg>
  );
}

export default function Logo({ className = "w-10 h-10" }) {
  const [srcIdx, setSrcIdx] = useState(0);
  const sources = ["/logo.jpg", EMBLEM_URL];

  if (srcIdx >= sources.length) {
    return <ChickenFallback className={className} />;
  }

  return (
    <img
      src={sources[srcIdx]}
      alt="Pollos Joel"
      className={`${className} rounded-full object-cover`}
      onError={() => setSrcIdx((i) => i + 1)}
      draggable={false}
    />
  );
}
