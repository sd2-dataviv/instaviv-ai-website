import { type ReactNode } from "react";
import { type ShapeName } from "@/lib/activities/patterns";
import { Drawing } from "./drawing";

const drawings: Record<ShapeName, ReactNode> = {
  star: (
    <>
      <path
        d="M50 12l11.500 24.500 26.500 3.300-19.500 18.400 5.100 26.300L50 71.500 26.400 84.500l5.100-26.300L12 39.800l26.500-3.300z"
        fill="#F6B93B"
        stroke="#F6B93B"
        strokeWidth="6"
      />
      <path d="M50 12v59.500L26.400 84.500l5.100-26.300L12 39.800l26.500-3.300z" fill="#FFD774" />
    </>
  ),
  moon: (
    <>
      <path
        d="M60 12a40 40 0 1 0 28 56 34 34 0 0 1-28-56z"
        fill="#9A6BD6"
        stroke="#9A6BD6"
        strokeWidth="4"
      />
      <path d="M60 12a40 40 0 0 0-28 68c-10-26 0-52 28-68z" fill="#C9A9EE" />
      <circle cx="40" cy="62" r="5" fill="#7138B8" />
      <circle cx="54" cy="76" r="3.500" fill="#7138B8" />
      <circle cx="31" cy="44" r="3.500" fill="#7138B8" />
    </>
  ),
  rocket: (
    <g transform="rotate(35 50 50)">
      <path d="M40 74c0 10 5 16 10 22 5-6 10-12 10-22z" fill="#F39A4A" />
      <path
        d="M34 50c-11 5-15 14-14 26 5-5 10-7 17-8zM66 50c11 5 15 14 14 26-5-5-10-7-17-8z"
        fill="#5A2A9B"
      />
      <path
        d="M50 4c15 13 20 30 18 48-1 9-3 16-5 22H37c-2-6-4-13-5-22C30 34 35 17 50 4z"
        fill="#fff"
      />
      <path
        d="M50 4c15 13 20 30 18 48-1 9-3 16-5 22H37c-2-6-4-13-5-22C30 34 35 17 50 4z"
        stroke="#C9A9EE"
        strokeWidth="3"
      />
      <path d="M50 4c8 7 13 15 16 24-10 3-22 3-32 0C37 19 42 11 50 4z" fill="#7138B8" />
      <circle cx="50" cy="45" r="9" fill="#5A2A9B" />
      <circle cx="50" cy="45" r="6" fill="#3FB0AF" />
    </g>
  ),
  planet: (
    <>
      <path
        d="M20 66C8 74 2 82 6 87c6 8 36-5 60-24S98 20 92 13c-4-5-14-2-26 5"
        stroke="#F6B93B"
        strokeWidth="6"
      />
      <circle cx="50" cy="50" r="29" fill="#008A8B" />
      <path d="M63 24a29 29 0 0 1-30 49 29 29 0 0 0 30-49z" fill="#006B6C" />
      <path d="M28 40c12 3 24-2 34-9M24 55c18 4 36-4 50-16" stroke="#7CCAC6" strokeWidth="5" />
      <path d="M79 47c-4 5-9 10-15 15-12 10-26 18-37 22" stroke="#F6B93B" strokeWidth="6" />
    </>
  ),
};

export function ShapeArt({
  shape,
  alt,
  className,
}: {
  shape: ShapeName;
  alt: string;
  className?: string;
}) {
  return (
    <Drawing alt={alt} className={className}>
      {drawings[shape]}
    </Drawing>
  );
}
