import { useEffect, useMemo, useRef, useState } from 'react';
import { Bowl } from './Bowl';
import { sfx } from '../audio/sfx';
import { bowlBus } from '../state/bowlBus';
import { useSettings } from '../state/settings';

type Phase = 'idle' | 'pour' | 'roll' | 'zoom';

interface Props {
  /** Wołane, gdy kamera „wjedzie” w projekcję. */
  onEnter: () => void;
}

/** Na wąskich ekranach kadrujemy pionowo: ekran projekcyjny + stolik z miską. */
function usePortrait() {
  const q = '(max-aspect-ratio: 4/5)';
  const [p, setP] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setP(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return p;
}

/** Drobinki kurzu w wiązce projektora (stałe dla sesji). */
function useMotes(count: number) {
  return useMemo(
    () =>
      Array.from({ length: count }, () => {
        const t = Math.random();
        const x = 1220 - t * 720;
        const spread = 30 + t * 360;
        const y = 735 - t * 400 + (Math.random() - 0.5) * spread;
        return { x, y, r: 1.4 + Math.random() * 2.8, d: -Math.random() * 12, s: 8 + Math.random() * 9 };
      }),
    [count],
  );
}

const FAIRY = Array.from({ length: 19 }, (_, i) => {
  const x = -20 + i * 91;
  const y = 34 + Math.sin(i * 0.9) * 5 + ((i % 2) * 2 - 1) * 3 + 12 * Math.sin((i / 18) * Math.PI);
  return { x, y, c: ['#ffd27a', '#ff8fb1', '#7fe0a8', '#ffd27a', '#6ec6ff'][i % 5], d: -(i * 0.37) % 3 };
});

export function StartScreen({ onEnter }: Props) {
  const { settings } = useSettings();
  const [phase, setPhase] = useState<Phase>('idle');
  const [milk, setMilk] = useState(0);
  const timers = useRef<number[]>([]);
  const camRef = useRef<HTMLDivElement>(null);
  const clothRef = useRef<SVGRectElement>(null);
  const motes = useMotes(34);
  const portrait = usePortrait();

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  /** Kamera wjeżdża dokładnie w ekran projekcyjny – liczone z prawdziwego położenia ekranu. */
  const zoomIntoScreen = () => {
    const cam = camRef.current;
    const cloth = clothRef.current;
    if (!cam || !cloth) return;
    const r = cloth.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.max(vw / r.width, vh / r.height) * 1.06;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    cam.style.transformOrigin = '0 0';
    cam.style.transform = `translate(${vw / 2 - s * cx}px, ${vh / 2 - s * cy}px) scale(${s})`;
  };

  const start = () => {
    if (phase !== 'idle') return;
    sfx.unlock();
    const rm = settings.reducedMotion;
    setPhase('pour');
    sfx.clink();
    bowlBus.emit('bounce');
    later(rm ? 50 : 420, () => {
      sfx.pour(rm ? 0.6 : 1.15);
      setMilk(1);
    });
    later(rm ? 400 : 1200, () => bowlBus.emit('slosh'));
    // projektor się rozkręca
    later(rm ? 700 : 1700, () => {
      setPhase('roll');
      sfx.projector(rm ? 0.8 : 1.6);
    });
    // wjazd w projekcję
    later(rm ? 1000 : 2500, () => {
      setPhase('zoom');
      zoomIntoScreen();
    });
    later(rm ? 1250 : 3450, () => onEnter());
  };

  return (
    <div
      className={`start start--${phase}`}
      onClick={start}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          start();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label="Cereall. Kliknij, by zalać płatki i włączyć projektor."
    >
      <div className="start__camera" ref={camRef}>
        <svg
          className="scene"
          viewBox={portrait ? '420 -300 760 1580' : '0 0 1600 1000'}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="rm-wall" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--room-wall-top)' }} />
              <stop offset="1" style={{ stopColor: 'var(--room-wall)' }} />
            </linearGradient>
            <pattern id="rm-paper" width="80" height="80" patternUnits="userSpaceOnUse" patternTransform="rotate(-3)">
              <path d="M10 0 Q16 40 10 80" fill="none" style={{ stroke: 'var(--room-stripe)' }} strokeWidth="8" />
              <path d="M50 30 l5 -9 l5 9 l-5 9 z" style={{ fill: 'var(--room-stripe)' }} />
            </pattern>
            <linearGradient id="rm-beam" x1="1" x2="0" y1="1" y2="0">
              <stop offset="0" style={{ stopColor: 'var(--beam)', stopOpacity: 0.95 }} />
              <stop offset="0.55" style={{ stopColor: 'var(--beam)', stopOpacity: 0.28 }} />
              <stop offset="1" style={{ stopColor: 'var(--beam)', stopOpacity: 0.12 }} />
            </linearGradient>
            <radialGradient id="rm-proj" cx="0.5" cy="0.48" r="0.72">
              <stop offset="0" style={{ stopColor: 'var(--proj-a)' }} />
              <stop offset="0.7" style={{ stopColor: 'var(--proj-b)' }} />
              <stop offset="1" style={{ stopColor: 'var(--proj-c)' }} />
            </radialGradient>
            <radialGradient id="rm-screenglow">
              <stop offset="0" style={{ stopColor: 'var(--beam)', stopOpacity: 0.7 }} />
              <stop offset="1" style={{ stopColor: 'var(--beam)', stopOpacity: 0 }} />
            </radialGradient>
            <radialGradient id="rm-lamp">
              <stop offset="0" style={{ stopColor: 'var(--lamp)', stopOpacity: 0.85 }} />
              <stop offset="1" style={{ stopColor: 'var(--lamp)', stopOpacity: 0 }} />
            </radialGradient>
            <radialGradient id="rm-fairy">
              <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" />
              <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="rm-dim" cx="0.5" cy="0.42" r="0.7">
              <stop offset="0" style={{ stopColor: 'var(--dim)', stopOpacity: 0 }} />
              <stop offset="0.5" style={{ stopColor: 'var(--dim)', stopOpacity: 0.3 }} />
              <stop offset="1" style={{ stopColor: 'var(--dim)', stopOpacity: 0.85 }} />
            </radialGradient>
            <radialGradient id="rm-bowlglow">
              <stop offset="0" style={{ stopColor: 'var(--lamp)', stopOpacity: 0.55 }} />
              <stop offset="1" style={{ stopColor: 'var(--lamp)', stopOpacity: 0 }} />
            </radialGradient>
            <filter id="rm-glow" x="-30%" y="-60%" width="160%" height="220%">
              <feGaussianBlur stdDeviation="7" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id="rm-cloth">
              <path d="M446 112 L1156 104 L1162 524 L442 532 Z" />
            </clipPath>
          </defs>

          {/* ściana i podłoga */}
          <rect x="-200" y="-400" width="2000" height="1170" fill="url(#rm-wall)" />
          <rect x="-200" y="-400" width="2000" height="1170" fill="url(#rm-paper)" />
          <path d="M-200 640 L1800 632 L1800 770 L-200 770 Z" style={{ fill: 'var(--wainscot)' }} />
          <path d="M-200 640 L1800 632" style={{ stroke: 'var(--trim)' }} strokeWidth="14" />
          <path d="M-200 640 L1800 632" stroke="currentColor" strokeWidth="4" />
          <rect x="-200" y="770" width="2000" height="700" style={{ fill: 'var(--floor)' }} />
          <path d="M-200 770 L1800 770" stroke="currentColor" strokeWidth="6" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path key={i} d={`M${-150 + i * 260} 770 L${-420 + i * 330} 1400`} style={{ stroke: 'var(--floor-line)' }} strokeWidth="4" />
          ))}
          {/* dywan */}
          <ellipse cx="800" cy="1010" rx="620" ry="120" style={{ fill: 'var(--rug)' }} stroke="currentColor" strokeWidth="6" />
          <ellipse cx="800" cy="1010" rx="560" ry="96" fill="none" style={{ stroke: 'var(--rug-2)' }} strokeWidth="10" strokeDasharray="4 18" strokeLinecap="round" />

          {/* lampki na sznurku */}
          <g className="fairy">
            <path d={'M-40 26 ' + FAIRY.map((f) => `L${f.x} ${f.y - 6}`).join(' ') + ' L1660 26'} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
            {FAIRY.map((f, i) => (
              <g key={i} transform={`translate(${f.x} ${f.y})`}>
                <circle r="34" fill="url(#rm-fairy)" className="fairy__glow" style={{ animationDelay: `${f.d}s` }} />
                <rect x="-4" y="-10" width="8" height="7" rx="2" style={{ fill: 'var(--trim)' }} stroke="currentColor" strokeWidth="2" />
                <ellipse cy="4" rx="7" ry="10" style={{ fill: f.c }} stroke="currentColor" strokeWidth="2.5" className="fairy__bulb" />
              </g>
            ))}
          </g>

          {/* plakaty */}
          <g transform="rotate(-4 255 260)">
            <rect x="170" y="160" width="170" height="220" rx="8" style={{ fill: 'var(--frame-dark)' }} stroke="currentColor" strokeWidth="6" />
            <rect x="186" y="176" width="138" height="188" style={{ fill: 'var(--poster-a)' }} />
            <circle cx="255" cy="246" r="40" style={{ fill: 'var(--poster-moon)' }} />
            <path d="M186 330 Q220 296 255 324 T324 312 L324 364 L186 364 Z" style={{ fill: 'var(--poster-hill)' }} />
          </g>
          <g transform="rotate(5 1345 250)">
            <rect x="1270" y="150" width="150" height="200" rx="8" style={{ fill: 'var(--frame-dark)' }} stroke="currentColor" strokeWidth="6" />
            <rect x="1284" y="164" width="122" height="172" style={{ fill: 'var(--poster-b)' }} />
            <path d="M1300 300 L1345 200 L1390 300 Z" style={{ fill: 'var(--poster-moon)' }} />
            <circle cx="1345" cy="186" r="9" style={{ fill: 'var(--poster-hill)' }} />
          </g>

          {/* lampa stojąca */}
          <g className="lamp">
            <circle className="lamp__glow" cx="130" cy="300" r="260" fill="url(#rm-lamp)" />
            <path d="M130 330 L126 900" stroke="currentColor" strokeWidth="9" />
            <ellipse cx="126" cy="904" rx="64" ry="14" style={{ fill: 'var(--trim)' }} stroke="currentColor" strokeWidth="5" />
            <path d="M74 230 L188 226 L222 336 L40 342 Z" style={{ fill: 'var(--lampshade)' }} stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
            <path d="M60 300 L206 296" style={{ stroke: 'var(--lampshade-2)' }} strokeWidth="10" />
          </g>

          {/* poświata od ekranu */}
          <ellipse className="screen-glow" cx="800" cy="320" rx="560" ry="360" fill="url(#rm-screenglow)" />

          {/* ekran projekcyjny */}
          <g className="pscreen">
            <path d="M1166 92 L1164 104" stroke="currentColor" strokeWidth="5" />
            <rect x="418" y="84" width="768" height="26" rx="13" style={{ fill: 'var(--frame-dark)' }} stroke="currentColor" strokeWidth="6" transform="rotate(-0.6 800 97)" />
            <path d="M446 112 L1156 104 L1162 524 L442 532 Z" style={{ fill: 'var(--cloth)' }} stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
            <rect ref={clothRef} x="446" y="108" width="714" height="422" fill="transparent" />
            <g clipPath="url(#rm-cloth)" className="proj">
              <g className="proj__weave">
                <rect x="430" y="96" width="740" height="450" fill="url(#rm-proj)" className="proj__img" />
                <g className="proj__logo" filter="url(#rm-glow)">
                  {'CEREALL'.split('').map((ch, i) => (
                    <g key={i} transform={`translate(${582 + i * 72} 362) rotate(${[-6, 4, -3, 5, -4, 3, -5][i]})`}>
                      <text className="proj__letter" textAnchor="middle" style={{ animationDelay: `${i * 0.12}s` }}>
                        {ch}
                      </text>
                    </g>
                  ))}
                </g>
                {/* płatki-ozdobniki */}
                <g className="proj__garnish">
                  <path d="M520 190 C524 176 542 172 552 180 C562 188 558 202 546 206 C532 210 516 202 520 190 Z" style={{ fill: '#d9a441' }} stroke="currentColor" strokeWidth="3.5" />
                  <circle cx="1084" cy="200" r="14" fill="none" stroke="currentColor" strokeWidth="13" />
                  <circle cx="1084" cy="200" r="14" fill="none" stroke="#c0573f" strokeWidth="8" />
                  <circle cx="1060" cy="456" r="11" style={{ fill: '#6b3e26' }} stroke="currentColor" strokeWidth="3.5" />
                  <circle cx="1064" cy="452" r="3" style={{ fill: '#a8704f' }} />
                  <circle cx="540" cy="460" r="12" fill="none" stroke="currentColor" strokeWidth="11" />
                  <circle cx="540" cy="460" r="12" fill="none" stroke="#5f9ea0" strokeWidth="6.5" />
                </g>
              </g>
              <g className="proj__scratches">
                <path d="M612 100 L608 540" />
                <path d="M948 100 L951 540" />
              </g>
              <rect x="430" y="96" width="740" height="450" className="proj__flash" />
            </g>
            {/* sznurek do zwijania */}
            <path d="M800 529 L800 574" stroke="currentColor" strokeWidth="3" />
            <circle cx="800" cy="584" r="10" fill="none" stroke="currentColor" strokeWidth="4" className="pscreen__ring" />
          </g>

          {/* roślina */}
          <g className="plant">
            <path d="M1520 640 C1480 560 1470 500 1500 440 M1528 640 C1540 540 1580 500 1610 470 M1524 640 C1510 590 1450 590 1420 560" fill="none" stroke="currentColor" strokeWidth="5" />
            {[
              [1500, 450, -30],
              [1606, 474, 40],
              [1424, 562, -70],
              [1478, 520, -50],
              [1570, 520, 30],
            ].map(([x, y, r], i) => (
              <ellipse key={i} cx={x} cy={y} rx="16" ry="38" transform={`rotate(${r} ${x} ${y})`} style={{ fill: 'var(--leaf)' }} stroke="currentColor" strokeWidth="4" className="plant__leaf" />
            ))}
            <path d="M1478 630 L1574 630 L1560 720 L1492 720 Z" style={{ fill: 'var(--pot)' }} stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
          </g>

          {/* wiązka projektora */}
          <path className="beam" d="M1236 724 L1160 108 L444 116 L440 532 L1236 746 Z" fill="url(#rm-beam)" />
          <g className="motes">
            {motes.map((m, i) => (
              <circle key={i} cx={m.x} cy={m.y} r={m.r} className="mote" style={{ animationDelay: `${m.d}s`, animationDuration: `${m.s}s` }} />
            ))}
          </g>

          {/* stolik z projektorem */}
          <g className="projector">
            <path d="M1222 790 L1462 784 L1462 806 L1222 812 Z" style={{ fill: 'var(--table)' }} stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <path d="M1246 810 L1236 960 M1440 806 L1452 958" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
            <path d="M1252 706 C1252 694 1260 688 1272 688 L1410 686 C1422 686 1430 694 1430 706 L1432 778 C1432 788 1426 792 1416 792 L1268 794 C1258 794 1252 788 1252 778 Z" style={{ fill: 'var(--proj-body)' }} stroke="currentColor" strokeWidth="6" />
            <path d="M1266 760 h46 M1266 774 h46" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <circle cx="1398" cy="740" r="11" style={{ fill: 'var(--trim)' }} stroke="currentColor" strokeWidth="4" />
            {/* obiektyw */}
            <path d="M1252 716 L1222 712 L1220 758 L1252 754 Z" style={{ fill: 'var(--chrome)' }} stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <ellipse className="lens" cx="1220" cy="735" rx="8" ry="24" stroke="currentColor" strokeWidth="4" />
            {/* szpule */}
            <path d="M1300 640 L1300 690 M1384 630 L1384 690" stroke="currentColor" strokeWidth="6" />
            <path d="M1260 640 C1250 700 1300 740 1340 700 C1370 670 1420 690 1426 640" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="6 4" className="film" />
            {[
              [1300, 640, 46],
              [1384, 630, 40],
            ].map(([x, y, r], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <g className="reel" style={{ animationDelay: `${-i * 0.4}s` }}>
                  <circle r={r} style={{ fill: 'var(--reel)' }} stroke="currentColor" strokeWidth="6" />
                  {[0, 120, 240].map((a) => (
                    <circle key={a} cx={r * 0.52 * Math.cos((a * Math.PI) / 180)} cy={r * 0.52 * Math.sin((a * Math.PI) / 180)} r={r * 0.24} style={{ fill: 'var(--proj-body)' }} stroke="currentColor" strokeWidth="3.5" />
                  ))}
                  <circle r="7" style={{ fill: 'var(--chrome)' }} stroke="currentColor" strokeWidth="3" />
                </g>
              </g>
            ))}
          </g>

          {/* stolik kawowy z miską */}
          <ellipse className="bowl-glow" cx="800" cy="810" rx="260" ry="150" fill="url(#rm-bowlglow)" />
          <path d="M520 884 C520 872 534 866 552 866 L1048 862 C1068 862 1080 870 1080 882 L1084 904 L516 908 Z" style={{ fill: 'var(--table)' }} stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
          <path d="M516 908 L1084 904 L1080 930 L520 934 Z" style={{ fill: 'var(--table-2)' }} stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
          <path d="M560 934 L552 1040 M1040 930 L1050 1036" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />

          {/* karton mleka */}
          <g transform="translate(1010 800)">
            <g className="carton">
              <path d="M-42 -40 L-42 88 L42 88 L42 -40 Z" style={{ fill: '#ffffff' }} stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
              <path d="M-42 -40 L-24 -86 L24 -86 L42 -40 Z" style={{ fill: '#e9f6ff' }} stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
              <rect x="-26" y="-100" width="52" height="16" rx="3" style={{ fill: '#e9f6ff' }} stroke="currentColor" strokeWidth="5" />
              <rect x="-42" y="2" width="84" height="40" style={{ fill: '#6ec6ff' }} stroke="currentColor" strokeWidth="4" />
              <circle cx="0" cy="22" r="11" style={{ fill: '#fff6e6' }} stroke="currentColor" strokeWidth="3" />
              <path d="M-30 -22 C-22 -30 -10 -26 -14 -16 C-20 -10 -30 -14 -30 -22 Z" style={{ fill: '#2a1d3a' }} />
              <path d="M18 64 C24 58 34 62 32 70 C28 76 18 74 18 64 Z" style={{ fill: '#2a1d3a' }} />
            </g>
          </g>
          <path className="stream stream--ink" d="M820 690 C814 730 808 760 806 792" fill="none" stroke="currentColor" strokeWidth="22" strokeLinecap="round" />
          <path className="stream" d="M820 690 C814 730 808 760 806 792" fill="none" stroke="#ffffff" strokeWidth="13" strokeLinecap="round" />

          <Bowl embed={{ x: 650, y: 690, w: 300 }} milk={milk} label="Miska płatków na stoliku" />

          <g transform="translate(872 770)">
            <g className="spoon">
              <g transform="rotate(34)">
                <rect x="-9" y="-140" width="18" height="140" rx="9" style={{ fill: 'var(--chrome)' }} stroke="currentColor" strokeWidth="5" />
                <path d="M-4 -130 L-3 -24" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="4" strokeLinecap="round" />
              </g>
              <ellipse cx="0" cy="2" rx="18" ry="6" className="spoon__milk" />
            </g>
          </g>

          {/* oparcia foteli na pierwszym planie */}
          <g className="armchairs">
            <path d="M-120 1010 C-120 900 -60 850 40 846 C150 842 230 880 250 960 L262 1400 L-120 1400 Z" style={{ fill: 'var(--sofa)' }} stroke="currentColor" strokeWidth="7" />
            <path d="M-80 900 C0 880 120 870 200 920 C160 960 140 1040 150 1120 L-60 1120 Z" style={{ fill: 'var(--blanket)' }} stroke="currentColor" strokeWidth="5" />
            <path d="M-60 930 C20 910 110 904 180 940 M-56 970 C20 950 100 946 166 980 M-50 1010 C24 992 96 990 156 1020" fill="none" style={{ stroke: 'var(--blanket-2)' }} strokeWidth="6" strokeDasharray="10 8" strokeLinecap="round" />
            <path d="M1720 1010 C1720 900 1660 850 1560 846 C1450 842 1370 880 1350 960 L1338 1400 L1720 1400 Z" style={{ fill: 'var(--sofa)' }} stroke="currentColor" strokeWidth="7" />
            <ellipse cx="1470" cy="890" rx="70" ry="44" transform="rotate(-12 1470 890)" style={{ fill: 'var(--cushion)' }} stroke="currentColor" strokeWidth="5" />
          </g>

          {/* półmrok */}
          <rect className="dim" x="-200" y="-400" width="2000" height="1800" fill="url(#rm-dim)" />
        </svg>
      </div>
    </div>
  );
}
