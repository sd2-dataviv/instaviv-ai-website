import { Anek_Devanagari, Plus_Jakarta_Sans } from "next/font/google";

/** Typeface from the proposal. Downloaded at build time and served from this site. */
export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

/** Hindi script, which Jakarta lacks. Only Hindi pages ask for it (globals.css), so only they load it. */
export const devanagari = Anek_Devanagari({
  variable: "--font-devanagari",
  display: "swap",
  preload: false,
});
