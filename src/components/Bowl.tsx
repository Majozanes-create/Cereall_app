import { useEffect, useId, useState } from 'react';
import { bowlBus, type BowlEvent } from '../state/bowlBus';

/** Płatki: x, y (na powierzchni mleka), rozmiar, typ, obrót. */
const FLAKES: { x: number; y: number; s: number; t: 'corn' | 'ring' | 'ball'; r: number; c?: string }[] = [
  { x: 52, y: 60, s: 1.05, t: 'corn', r: -20 },
  { x: 78, y: 70, s: 0.9, t: 'ball', r: 0 },
  { x: 96, y: 56, s: 1, t: 'ring', r: 10, c: '#c0573f' },
  { x: 122, y: 68, s: 1.15, t: 'corn', r: 35 },
  { x: 146, y: 55, s: 0.95, t: 'ring', r: -15, c: '#5f9ea0' },
  { x: 168, y: 70, s: 0.85, t: 'ball', r: 0 },
  { x: 188, y: 59, s: 1, t: 'corn', r: 70 },
  { x: 70, y: 52, s: 0.8, t: 'ring', r: 0, c: '#7fa86a' },
  { x: 134, y: 49, s: 0.8, t: 'corn', r: -50 },
  { x: 110, y: 76, s: 0.75, t: 'ring', r: 25, c: '#d9a441' },
  { x: 158, y: 76, s: 0.8, t: 'corn', r: 5 },
];

function Flake({ t, c }: { t: string; c?: string }) {
  if (t === 'ball')
    return (
      <g>
        <circle r="7" fill="#6b3e26" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="-2.4" cy="-2.6" r="2" fill="#a8704f" />
      </g>
    );
  if (t === 'ring')
    return (
      <g>
        <circle r="8" fill="none" stroke="currentColor" strokeWidth="8.5" />
        <circle r="8" fill="none" stroke={c} strokeWidth="5" />
      </g>
    );
  return (
    <path
      d="M-10 -3 C-8 -9 2 -10 8 -6 C12 -2 11 5 5 8 C-1 10 -9 7 -11 2 Z"
      fill="#d9a441"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  );
}

interface Props {
  /** 0 = suche płatki, 1 = pełna miska mleka */
  milk?: number;
  className?: string;
  label?: string;
  /** Osadzenie wewnątrz większej sceny SVG (współrzędne sceny). */
  embed?: { x: number; y: number; w: number };
}

export function Bowl({ milk = 1, className = '', label = 'Miska płatków', embed }: Props) {
  const [anim, setAnim] = useState<{ e: BowlEvent; k: number } | null>(null);

  useEffect(
    () =>
      bowlBus.on((e) => {
        // zdejmij klasę, a w kolejnych klatkach nałóż – restart animacji bez przemontowania SVG
        setAnim(null);
        requestAnimationFrame(() => requestAnimationFrame(() => setAnim({ e, k: Date.now() })));
      }),
    [],
  );

  useEffect(() => {
    if (!anim) return;
    const id = window.setTimeout(() => setAnim(null), 900);
    return () => window.clearTimeout(id);
  }, [anim]);

  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const milkOpacity = Math.min(1, milk * 1.4);

  const inner = (
      <>
        <defs>
          <clipPath id={`bowl-inner-${uid}`}>
            <ellipse cx="120" cy="64" rx="98" ry="22" />
            <path d="M22 64 Q26 140 120 148 Q214 140 218 64 Z" />
          </clipPath>
          <linearGradient id={`bowl-body-${uid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--bowl-a)" }} />
            <stop offset="1" style={{ stopColor: "var(--bowl-b)" }} />
          </linearGradient>
          <radialGradient id={`milk-grad-${uid}`} cx="0.4" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" style={{ stopColor: "var(--milk-edge)" }} />
          </radialGradient>
        </defs>

        {/* cień pod miską */}
        <ellipse cx="122" cy="166" rx="92" ry="10" className="bowl__shadow" />

        {/* tył wnętrza */}
        <ellipse cx="120" cy="64" rx="100" ry="23" style={{ fill: "var(--bowl-inside)" }} />

        {/* mleko + płatki */}
        <g clipPath={`url(#bowl-inner-${uid})`}>
          <g className="bowl__milk" style={{ opacity: milkOpacity, transform: `translateY(${(1 - milk) * 26}px)` }}>
            <ellipse cx="120" cy="66" rx="98" ry="19" fill={`url(#milk-grad-${uid})`} />
            <path className="bowl__ripple" d="M40 66 Q70 60 100 66 T160 66 T210 64" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
          </g>
          <g className="bowl__flakes" style={{ transform: `translateY(${(1 - milk) * 10}px)` }}>
            {FLAKES.map((f, i) => (
              <g key={i} transform={`translate(${f.x} ${f.y})`}>
                <g className="bowl__flake" style={{ animationDelay: `${-i * 0.37}s`, ['--i' as string]: i }}>
                  <g transform={`rotate(${f.r}) scale(${f.s})`}>
                    <Flake t={f.t} c={f.c} />
                  </g>
                </g>
              </g>
            ))}
          </g>
        </g>

        {/* korpus miski (przód) */}
        <path
          d="M14 64 C14 64 18 152 120 158 C222 152 227 62 227 62 C200 86 40 88 14 64 Z"
          fill={`url(#bowl-body-${uid})`}
          stroke="currentColor"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* pasek dekoracyjny */}
        <path d="M24 96 C70 116 170 116 218 94" fill="none" style={{ stroke: "var(--bowl-stripe)" }} strokeWidth="9" strokeLinecap="round" />
        <path d="M30 96 C72 113 168 113 212 95" fill="none" style={{ stroke: "var(--bowl-dots)" }} strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
        {/* odblask */}
        <path d="M38 80 C44 112 64 132 88 140" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" />
        {/* krawędź */}
        <ellipse cx="120" cy="63" rx="106" ry="24" fill="none" stroke="currentColor" strokeWidth="5" />
        {/* stopka */}
        <path d="M84 156 Q120 166 158 156" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />

        {/* serduszko */}
        <g transform="translate(120 40)">
          <g className="bowl__heart">
          <path d="M0 8 C-14 -2 -12 -16 -3 -14 C0 -13 0 -10 0 -9 C0 -10 0 -13 3 -14 C12 -16 14 -2 0 8 Z" fill="#c0573f" stroke="currentColor" strokeWidth="2.4" />
          </g>
        </g>
        {/* rozbryzg */}
        <g className="bowl__splash">
          {[-60, -30, 0, 30, 60].map((a, i) => (
            <circle key={i} cx={120 + a} cy={50 - Math.abs(a) / 4} r={5 - Math.abs(a) / 30} fill="#ffffff" stroke="currentColor" strokeWidth="1.6" style={{ ['--dx' as string]: `${a / 3}px` }} />
          ))}
        </g>
      </>
  );

  const cls = `bowl ${anim ? 'bowl--' + anim.e : ''} ${className}`;
  if (embed) {
    return (
      <svg x={embed.x} y={embed.y} width={embed.w} height={(embed.w * 180) / 240} viewBox="0 0 240 180" className={cls + ' bowl__svg'} role="img" aria-label={label} overflow="visible">
        {inner}
      </svg>
    );
  }
  return (
    <div className={cls} role="img" aria-label={label}>
      <svg viewBox="0 0 240 180" className="bowl__svg" overflow="visible">
        {inner}
      </svg>
    </div>
  );
}
