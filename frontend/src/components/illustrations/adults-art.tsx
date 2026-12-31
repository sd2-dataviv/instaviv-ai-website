import { useId } from "react";

/** Decorative. Drawn for this site; the text next to it carries the meaning. */
export function AdultsArt({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3FB0AF" />
          <stop offset="1" stopColor="#008A8B" />
        </linearGradient>
        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7CC58E" />
          <stop offset="1" stopColor="#2F8557" />
        </linearGradient>
        <linearGradient id={`${id}-pot`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFF8EC" />
          <stop offset="1" stopColor="#E3D3BC" />
        </linearGradient>
      </defs>
      <path
        fill="#DDF1EF"
        d="M44 120c-14-36 20-58 56-62 28-3 42-32 86-32 54 0 96 34 94 82s-44 76-112 76S60 166 44 120z"
      />
      <ellipse cx="164" cy="184" rx="118" ry="6" fill="#B4DAD7" opacity=".8" />
      <path fill="#3B1A6B" d="M100 70h122a8 8 0 0 1 8 8v84H92V78a8 8 0 0 1 8-8z" />
      <path fill="#fff" d="M100 77h122v78H100z" />
      <g fill={`url(#${id}-bar)`}>
        <path d="M116 134h12v14h-12zM136 122h12v26h-12zM156 110h12v38h-12zM176 98h12v50h-12z" />
      </g>
      <path
        fill="none"
        stroke="#7138B8"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M116 118l24-11 20-12 28-12"
      />
      <circle cx="188" cy="83" r="4" fill="#7138B8" />
      <path fill="#DCC8F5" d="M198 134h16v4h-16zM198 126h16v4h-16zM198 142h10v4h-10z" />
      <path fill="#5A2A9B" d="M78 162h166l8 14a6 6 0 0 1-5 7H75a6 6 0 0 1-5-7z" />
      <path fill="#9A6BD6" d="M142 162h38l3 6h-44z" />
      <path fill="none" stroke="#C99B72" strokeWidth="5" d="M44 152c-12-1-12 18 1 18" />
      <path fill="#DDB48C" d="M42 146h28v28a9 9 0 0 1-9 9H51a9 9 0 0 1-9-9z" />
      <path fill="#EBCBA9" d="M42 146h9v35a9 9 0 0 1-9-7z" />
      <ellipse cx="56" cy="146" rx="14" ry="3" fill="#7F5236" />
      <path
        fill="none"
        stroke="#C9B8A4"
        strokeWidth="2.400"
        strokeLinecap="round"
        d="M51 136c-4-5 4-7 0-13M61 136c-4-5 4-7 0-13"
      />
      <path
        fill="none"
        stroke="#2F8557"
        strokeWidth="4"
        strokeLinecap="round"
        d="M270 146c0-24 0-44 2-66M270 138c-6-14-12-22-20-30M271 128c6-12 12-18 20-26"
      />
      <path
        fill={`url(#${id}-leaf)`}
        d="M273 84c-18-14-20-36-6-56 16 18 20 40 6 56zM252 112c-13-2-19-11-19-27 13 2 19 12 19 27zM288 106c0-20 10-32 28-36 2 20-8 34-28 36z"
      />
      <path
        fill="#1F6B45"
        opacity=".45"
        d="M273 84c4-20 2-38-6-56 16 18 20 40 6 56zM252 112c-4-11-10-19-19-27 13 2 19 12 19 27zM288 106c8-14 18-24 28-36 2 20-8 34-28 36z"
      />
      <path fill={`url(#${id}-pot)`} d="M248 142h46l-5 36a6 6 0 0 1-6 5h-24a6 6 0 0 1-6-5z" />
      <path fill="#fff" d="M245 138h52v8h-52z" />
    </svg>
  );
}
