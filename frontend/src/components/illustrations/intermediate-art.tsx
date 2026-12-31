import { useId } from "react";

/** Decorative. Drawn for this site; the text next to it carries the meaning. */
export function IntermediateArt({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-bulb`} cx=".38" cy=".32" r=".8">
          <stop offset="0" stopColor="#FFF6D6" />
          <stop offset=".5" stopColor="#FFD774" />
          <stop offset="1" stopColor="#F0A93A" />
        </radialGradient>
      </defs>
      <path
        fill="#EFE6FA"
        d="M52 116c-10-36 26-54 58-60 34-6 44-32 88-28 50 4 86 40 78 88-8 46-46 66-100 66-52 0-112-14-124-66z"
      />
      <ellipse cx="160" cy="184" rx="100" ry="6" fill="#D9C8F0" opacity=".7" />
      <path fill="#7138B8" d="M94 154h124a13 13 0 0 1 0 28H94a5 5 0 0 1-5-5v-18a5 5 0 0 1 5-5z" />
      <path fill="#FFF8EC" d="M89 159h126a9 9 0 0 1 0 18H89z" />
      <path stroke="#E6D9C2" strokeWidth="1.400" d="M89 165h130M89 171h130" />
      <path fill="#006B6C" d="M112 128h100a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H112a13 13 0 0 1 0-26z" />
      <path fill="#FFF8EC" d="M115 132h102v17.500H115a8.700 8.700 0 0 1 0-17.500z" />
      <path stroke="#E6D9C2" strokeWidth="1.400" d="M111 138h106M111 144h106" />
      <path
        fill="#008A8B"
        d="M112 128h100a5 5 0 0 1 5 4H115a8.700 8.700 0 0 0-1 17.500h103a5 5 0 0 1-5 4.500H112a13 13 0 0 1 0-26z"
      />
      <path
        fill={`url(#${id}-bulb)`}
        d="M164 30c22 0 37 16 37 36 0 14-7 22-13 30-3 4-4 8-5 12h-38c-1-4-2-8-5-12-6-8-13-16-13-30 0-20 15-36 37-36z"
      />
      <path
        fill="none"
        stroke="#C97F1E"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M155 106V84l-7-9 8-4 8 6 8-6 8 4-7 9v22"
      />
      <path fill="#fff" opacity=".75" d="M139 62c1-11 8-19 17-21-6 5-10 12-11 21a3 3 0 0 1-6 0z" />
      <path fill="#5A2A9B" d="M146 108h36v5a3 3 0 0 1-3 3h-30a3 3 0 0 1-3-3z" />
      <path fill="#7138B8" d="M148 116h32v5a3 3 0 0 1-3 3h-26a3 3 0 0 1-3-3z" />
      <path fill="#3B1A6B" d="M154 124h20c0 3-4 5-10 5s-10-2-10-5z" />
      <g stroke="#F6B93B" strokeWidth="5" strokeLinecap="round">
        <path d="M164 8v8M114 28l6 6M214 28l-6 6M100 68h8M228 68h-8M112 104l5-4M216 104l-5-4" />
      </g>
    </svg>
  );
}
