import { useId } from "react";

/** Decorative. Drawn for this site; the text next to it carries the meaning. */
export function BeginnerArt({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8FD19E" />
          <stop offset="1" stopColor="#3F9A63" />
        </linearGradient>
        <linearGradient id={`${id}-r`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A5DDB0" />
          <stop offset="1" stopColor="#4FA36C" />
        </linearGradient>
        <linearGradient id={`${id}-soil`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9A6A4A" />
          <stop offset="1" stopColor="#6E452D" />
        </linearGradient>
      </defs>
      <path
        fill="#EFE6FA"
        d="M46 134c-22-30 6-66 44-72 32-5 46-34 92-36 56-2 98 30 98 78s-34 78-98 78c-44 0-110-14-136-48z"
      />
      <ellipse cx="160" cy="180" rx="104" ry="6" fill="#D9C8F0" opacity=".7" />
      <path fill={`url(#${id}-soil)`} d="M96 180c4-22 34-36 64-36s60 14 64 36z" />
      <path
        fill="#B98561"
        opacity=".7"
        d="M118 162c10-10 26-14 42-14 12 0 24 2 34 8-14-3-24-3-36-1-16 2-28 4-40 7z"
      />
      <path
        fill="#7F5236"
        d="M70 180c1-9 10-15 19-15s17 6 18 15zM216 180c1-8 8-13 16-13s15 5 16 13z"
      />
      <path
        fill="none"
        stroke="#3F9A63"
        strokeWidth="7"
        strokeLinecap="round"
        d="M160 150c0-26 1-40 0-58"
      />
      <path fill={`url(#${id}-l)`} d="M160 104c-34 6-62-8-72-46 38-6 70 8 72 46z" />
      <path fill="#2F8557" opacity=".55" d="M160 104c-34 6-62-8-72-46 20 14 46 30 72 46z" />
      <path fill={`url(#${id}-r)`} d="M160 94c0-40 26-60 72-58 0 40-30 62-72 58z" />
      <path fill="#2F8557" opacity=".4" d="M160 94c24-18 50-36 72-58 0 40-30 62-72 58z" />
      <path
        fill="none"
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth="2"
        strokeLinecap="round"
        d="M102 66c18 12 36 22 52 34M222 46c-16 14-36 28-54 42"
      />
      <g fill="#7138B8">
        <circle cx="92" cy="122" r="5" />
        <circle cx="238" cy="112" r="4" />
      </g>
      <g fill="#008A8B">
        <circle cx="70" cy="104" r="3.500" />
        <circle cx="256" cy="134" r="5.500" />
      </g>
      <path fill="none" stroke="#9A6BD6" strokeWidth="1.600" d="M70 104l22 18M238 112l18 22" />
    </svg>
  );
}
