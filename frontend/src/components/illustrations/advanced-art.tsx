import { useId } from "react";

/** Decorative. Drawn for this site; the text next to it carries the meaning. */
export function AdvancedArt({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5DBDBB" />
          <stop offset="1" stopColor="#1F8F90" />
        </linearGradient>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#127879" />
          <stop offset="1" stopColor="#005556" />
        </linearGradient>
      </defs>
      <path
        fill="#DDF1EF"
        d="M40 122c-10-38 26-60 62-64 30-4 40-30 82-30 54 0 100 34 98 84s-46 72-114 72-116-18-128-62z"
      />
      <path fill="#9BD3D0" d="M36 182l44-52 22 24 14-14 38 42zM292 182l-48-50-20 22-16-12-34 40z" />
      <path fill={`url(#${id}-l)`} d="M166 48L82 182h84z" />
      <path fill={`url(#${id}-r)`} d="M166 48l88 134h-88z" />
      <path fill="#fff" d="M166 48l-29 46 11-5 10 11 8-9z" />
      <path fill="#D6E9E9" d="M166 48l31 47-11-6-9 10-11-8z" />
      <path fill="#3FA5A4" d="M148 89l-24 93h42V91l-8 9z" opacity=".55" />
      <path
        fill="none"
        stroke="#FFF8EC"
        strokeWidth="3.400"
        strokeLinecap="round"
        strokeDasharray="1 8"
        d="M128 178c14-10 44-8 48-22s-24-16-20-30 16-10 14-24"
      />
      <path stroke="#3B1A6B" strokeWidth="4" strokeLinecap="round" d="M166 50V12" />
      <path fill="#7138B8" d="M168 12c12-6 20 6 38 0l-7 11 7 12c-18 6-26-6-38 0z" />
      <path fill="#5A2A9B" d="M168 27c10-5 17 3 31 3l3 5c-16 5-23-6-34 0z" />
      <g fill="#fff">
        <path
          transform="translate(38 14)"
          d="M58 70c1-7 11-9 15-3 7-3 13 2 12 8H52c-1-3 2-6 6-5z"
          opacity=".95"
        />
        <path d="M236 60c1-6 9-8 13-3 6-2 11 2 10 7h-28c-1-3 1-5 5-4z" opacity=".95" />
      </g>
      <ellipse cx="166" cy="184" rx="122" ry="5" fill="#8CC9C6" opacity=".6" />
    </svg>
  );
}
