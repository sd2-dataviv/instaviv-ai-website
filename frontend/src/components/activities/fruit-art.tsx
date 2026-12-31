import { type ReactNode } from "react";
import { type FruitName } from "@/lib/activities/fruits";
import { Drawing } from "./drawing";

const stem = "M50 32c-1-7 1-13 6-18";
const appleBody =
  "M50 32c-9-8-31-6-35 14-4 22 12 44 25 44 5 0 6-3 10-3s5 3 10 3c13 0 29-22 25-44-4-20-26-22-35-14z";

function apple(fill: string, shade: string): ReactNode {
  return (
    <>
      <path d={appleBody} fill={fill} />
      <path
        d="M66 28c10 1 17 7 19 18 4 22-12 44-25 44-4 0-5-2-8-3 22-6 32-36 14-59z"
        fill={shade}
      />
      <path d="M24 46c1-7 5-11 11-13" stroke="#fff" strokeOpacity=".7" strokeWidth="4" />
      <path d={stem} stroke="#6E452D" strokeWidth="4" />
      <path d="M56 22c4-9 13-12 22-10-2 9-11 14-22 10z" fill="#3F9A63" />
    </>
  );
}

function tomato(scale: number): ReactNode {
  return (
    <g transform={`translate(50 56) scale(${scale})`}>
      <ellipse rx="36" ry="31" fill="#E4442F" />
      <path d="M12-29c26 4 34 38 8 55C40 14 40-16 12-29z" fill="#C22F20" />
      <path d="M-25-8c2-6 6-10 12-12" stroke="#fff" strokeOpacity=".7" strokeWidth="4" />
      <path
        d="M0-26l-15-7 13 1 2-13 3 13 13-2-11 9 6 11-11-7-11 7z"
        fill="#3F9A63"
        stroke="#3F9A63"
        strokeWidth="2"
      />
    </g>
  );
}

const drawings: Record<FruitName, ReactNode> = {
  "red-apple": apple("#E0412F", "#B92C1F"),
  "green-apple": apple("#8CC152", "#6A9E38"),
  "pink-apple": apple("#EE8A76", "#DD6F5C"),
  banana: (
    <>
      <path
        d="M22 18c-6 34 14 66 56 65 8 0 9-7 3-9C54 66 39 48 35 19c-1-7-12-7-13-1z"
        fill="#F6C945"
      />
      <path d="M26 22c0 28 18 52 52 56-34 2-55-24-52-56z" fill="#E0A92B" />
      <path d="M22 19c0-6 12-6 13 0" stroke="#6E452D" strokeWidth="4" />
    </>
  ),
  orange: (
    <>
      <circle cx="50" cy="54" r="34" fill="#F59A3A" />
      <path d="M64 23c26 12 26 50-2 63 14-16 16-44 2-63z" fill="#DE7F22" />
      <path d="M27 46c2-7 6-11 12-14" stroke="#fff" strokeOpacity=".7" strokeWidth="4" />
      <path d="M50 22c4-9 13-12 22-9-3 9-12 13-22 9z" fill="#3F9A63" />
      <path d="M40 66h.1M54 72h.1M48 58h.1" stroke="#DE7F22" strokeWidth="4" />
    </>
  ),
  strawberry: (
    <g transform="translate(50 54) scale(.82)">
      <path
        d="M0-24c16-10 36-2 34 16C31 14 12 38 0 40-12 38-31 14-34-8c-2-18 18-26 34-16z"
        fill="#E4344A"
      />
      <path d="M12-27c18-4 24 8 22 19C31 14 12 38 0 40 20 24 28-6 12-27z" fill="#C2203A" />
      <path
        d="M-16-6h.1M0-2h.1M16-6h.1M-8 12h.1M9 12h.1M0 25h.1"
        stroke="#FFE3A3"
        strokeWidth="5"
      />
      <path d="M0-24l-20-6 14-4-4-12 10 8 10-8-4 12 14 4z" fill="#3F9A63" />
    </g>
  ),
  pear: (
    <>
      <path
        d="M50 20c10 0 13 11 14 22 1 10 14 16 14 29 0 13-13 19-28 19s-28-6-28-19c0-13 13-19 14-29 1-11 4-22 14-22z"
        fill="#C3CF4B"
      />
      <path d="M60 28c5 22 28 30 16 52-5 7-14 10-24 10 18-10 16-34 8-62z" fill="#A3B034" />
      <path d="M50 21c-1-5 1-9 4-13" stroke="#6E452D" strokeWidth="4" />
      <path d="M33 66c1-5 4-8 7-11" stroke="#fff" strokeOpacity=".7" strokeWidth="4" />
    </>
  ),
  lemon: (
    <g transform="translate(50 54) rotate(-18) scale(.92)">
      <path
        d="M-42 0c6-3 8-8 13-14 14-16 44-16 58 0 5 6 7 11 13 14-6 3-8 8-13 14-14 16-44 16-58 0-5-6-7-11-13-14z"
        fill="#F8D548"
      />
      <path d="M8-26c30 8 30 44-2 52 20-12 20-38 2-52z" fill="#E3B92B" />
      <path d="M-24-8c4-5 9-8 15-9" stroke="#fff" strokeOpacity=".7" strokeWidth="4" />
    </g>
  ),
  tomato: tomato(0.95),
  "cherry-tomato": tomato(0.55),
};

export function FruitArt({
  fruit,
  alt,
  className,
}: {
  fruit: FruitName;
  alt: string;
  className?: string;
}) {
  return (
    <Drawing alt={alt} className={className}>
      {drawings[fruit]}
    </Drawing>
  );
}
