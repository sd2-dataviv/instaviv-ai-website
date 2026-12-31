/** Decorative: a lab bench with a small neural network on the screen. */
export function LabArt({ className }: { className?: string }) {
  const layers = [
    [128, 154, 180],
    [118, 144, 168, 192],
    [140, 170],
  ] as const;
  const xs = [212, 256, 300] as const;
  const links = layers
    .slice(0, -1)
    .flatMap((layer, index) =>
      layer.flatMap((from) =>
        (layers[index + 1] ?? []).map((to) => `M${xs[index]} ${from}L${xs[index + 1]} ${to}`),
      ),
    );
  return (
    <svg viewBox="0 0 480 340" className={className} aria-hidden="true" focusable="false">
      <path
        fill="#EFE6FA"
        d="M52 206c-26-62 26-104 86-114 46-8 60-62 138-66 88-4 168 54 170 136 2 78-60 128-178 132-112 4-190-26-216-88z"
      />
      <ellipse cx="240" cy="318" rx="180" ry="9" fill="#D9C8F0" opacity=".7" />
      <path stroke="#5A2A9B" strokeWidth="12" strokeLinecap="round" d="M108 268v46M372 268v46" />
      <rect x="64" y="252" width="352" height="18" rx="9" fill="#7138B8" />
      <rect x="180" y="92" width="152" height="124" rx="12" fill="#3B1A6B" />
      <rect x="189" y="101" width="134" height="106" rx="5" fill="#fff" />
      <path fill="#5A2A9B" d="M244 216h24l5 30h-34z" />
      <rect x="222" y="244" width="68" height="9" rx="4.500" fill="#3B1A6B" />
      <path d={links.join("")} stroke="#C9B3E8" strokeWidth="1.600" fill="none" />
      {layers.map((layer, index) =>
        layer.map((y) => (
          <circle
            key={`${index}-${y}`}
            cx={xs[index]}
            cy={y}
            r="7"
            fill={index === 1 ? "#7138B8" : "#008A8B"}
          />
        )),
      )}
      <path
        fill="#fff"
        stroke="#A9D8D4"
        strokeWidth="4"
        d="M106 168h22v30l22 44a7 7 0 0 1-6 10H90a7 7 0 0 1-6-10l22-44z"
      />
      <path fill="#3FB0AF" d="M99 216h36l13 27a5 5 0 0 1-4 7H90a5 5 0 0 1-4-7z" />
      <path stroke="#A9D8D4" strokeWidth="6" strokeLinecap="round" d="M102 167h30" />
      <g fill="#DDF1EF">
        <circle cx="110" cy="234" r="4" />
        <circle cx="124" cy="226" r="3" />
        <circle cx="120" cy="241" r="2.500" />
      </g>
      <path fill="#008A8B" d="M350 232h54v20h-54a10 10 0 0 1 0-20z" />
      <path fill="#FFF8EC" d="M352 236h52v12h-52a6 6 0 0 1 0-12z" />
      <path fill="#F6B93B" d="M344 212h52a10 10 0 0 1 0 20h-52z" />
      <path fill="#FFF8EC" d="M344 216h50a6 6 0 0 1 0 12h-50z" />
      <path fill="#7138B8" d="M356 178h18a7 7 0 1 1 12 0h16v14a7 7 0 1 0 0 12v8h-46z" />
      <g className="animate-drift">
        <path
          d="M70 92l52-34 60 14M330 54l54-18 34 46M182 72l74-34 74 16"
          stroke="#C9B3E8"
          strokeWidth="2"
          fill="none"
        />
        <circle cx="70" cy="92" r="9" fill="#008A8B" />
        <circle cx="122" cy="58" r="7" fill="#7138B8" />
        <circle cx="182" cy="72" r="5" fill="#3FB0AF" />
        <circle cx="256" cy="38" r="9" fill="#9A6BD6" />
        <circle cx="330" cy="54" r="6" fill="#008A8B" />
        <circle cx="384" cy="36" r="8" fill="#7138B8" />
        <circle cx="418" cy="82" r="6" fill="#3FB0AF" />
      </g>
    </svg>
  );
}
