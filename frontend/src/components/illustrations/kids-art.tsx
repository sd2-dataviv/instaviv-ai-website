import { useId } from "react";

/** Decorative. Drawn for this site; the text next to it carries the meaning. */
export function KidsArt({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#F4EEFB" />
          <stop offset="1" stopColor="#CDBBE6" />
        </linearGradient>
        <linearGradient id={`${id}-nose`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9A6BD6" />
          <stop offset="1" stopColor="#5A2A9B" />
        </linearGradient>
        <linearGradient id={`${id}-cup`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C9A9EE" />
          <stop offset="1" stopColor="#8F5FCE" />
        </linearGradient>
      </defs>
      <path
        fill="#EFE6FA"
        d="M40 122c-14-34 22-50 52-56 30-7 38-36 82-42 52-7 104 14 112 62 7 42-20 88-74 92-48 4-150 8-172-56z"
      />
      <ellipse cx="164" cy="184" rx="104" ry="6" fill="#D9C8F0" opacity=".7" />
      <path fill="#006B6C" d="M88 158h110a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H88a12 12 0 0 1 0-24z" />
      <path fill="#FFF8EC" d="M92 162h106v16H92a8 8 0 0 1 0-16z" />
      <path stroke="#E6D9C2" strokeWidth="1.4" d="M94 167h104M94 172h104" />
      <path
        fill="#008A8B"
        d="M88 158h110a6 6 0 0 1 6 4H92a8 8 0 0 0-8 8c0 4 3 7 6 8h114a6 6 0 0 1-6 4H88a12 12 0 0 1 0-24z"
      />
      <path fill="#7138B8" d="M100 132h100a12 12 0 0 1 0 26H100a5 5 0 0 1-5-5v-16a5 5 0 0 1 5-5z" />
      <path fill="#FFF8EC" d="M95 137h102a8.500 8.500 0 0 1 0 16.500H95z" />
      <path stroke="#E6D9C2" strokeWidth="1.400" d="M95 142.500h106M95 148h106" />
      <g transform="translate(160 78) rotate(24)">
        <path fill="#FFD774" d="M-11 50c0 14 6 24 11 33 5-9 11-19 11-33z" />
        <path fill="#F39A4A" d="M-6 50c0 9 3 15 6 21 3-6 6-12 6-21z" />
        <path fill="#5A2A9B" d="M-18 18c-14 6-20 18-19 34 7-6 14-9 22-10z" />
        <path fill="#7138B8" d="M18 18c14 6 20 18 19 34-7-6-14-9-22-10z" />
        <path
          fill={`url(#${id}-body)`}
          d="M0-62c18 16 25 38 22 64-1 16-5 30-9 44h-26c-4-14-8-28-9-44-3-26 4-48 22-64z"
        />
        <path
          fill={`url(#${id}-nose)`}
          d="M0-62c10 9 17 20 20 32-13 4-27 4-40 0 3-12 10-23 20-32z"
        />
        <circle cy="-6" r="12.500" fill="#5A2A9B" />
        <circle cy="-6" r="9" fill="#3FB0AF" />
        <path fill="#A9DAD8" d="M-7-9a8 8 0 0 1 9-5c-5 1-8 4-9 8z" />
        <path fill="#7138B8" d="M-13 46h26l-2 7h-22z" />
        <path fill="#9A6BD6" d="M-3 20h6v26l-3 5-3-5z" />
      </g>
      <g>
        <path fill="#F08A6B" d="M232 112l5-12 5 12v30h-10z" />
        <path fill="#FCE3C5" d="M232 112l5-12 5 12z" />
        <path fill="#4A3B2E" d="M235.300 104l1.700-4 1.700 4z" />
        <path fill="#008A8B" d="M243 104l5-12 5 12v38h-10z" />
        <path fill="#FCE3C5" d="M243 104l5-12 5 12z" />
        <path fill="#00494A" d="M246.300 96l1.700-4 1.700 4z" />
        <path fill="#F6B93B" d="M254 114l5-12 5 12v28h-10z" />
        <path fill="#FCE3C5" d="M254 114l5-12 5 12z" />
        <path fill="#4A3B2E" d="M257.300 106l1.700-4 1.700 4z" />
        <path fill={`url(#${id}-cup)`} d="M227 134h42l-4 44a5 5 0 0 1-5 4h-24a5 5 0 0 1-5-4z" />
        <path fill="#DCC8F5" d="M227 134h42l-.6 6h-40.800z" />
      </g>
      <g fill="#F6B93B" stroke="#F6B93B" strokeWidth="4" strokeLinejoin="round">
        <path d="M97 42l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" />
        <path d="M66 84l2.600 5.500 6 .8-4.300 4.200 1 6-5.300-2.800-5.300 2.800 1-6-4.300-4.200 6-.8z" />
        <path d="M238 46l2 4.200 4.600.6-3.300 3.200.8 4.600-4.100-2.200-4.100 2.200.8-4.600-3.300-3.200 4.600-.6z" />
      </g>
    </svg>
  );
}
