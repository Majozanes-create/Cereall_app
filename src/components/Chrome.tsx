import { useMemo } from 'react';

/** Hamburger: trzy krzywe paluszki zbożowe. */
export function Hamburger({ onClick, open }: { onClick: () => void; open: boolean }) {
  return (
    <button
      className={`hamburger ${open ? 'is-open' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={open ? 'Zamknij ustawienia' : 'Otwórz ustawienia'}
      aria-expanded={open}
      aria-controls="settings-panel"
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path className="stick stick--1" d="M9 14 C18 11 30 16 39 12" />
        <path className="stick stick--2" d="M10 24.5 C20 26 28 22 38 25" />
        <path className="stick stick--3" d="M9 35 C19 33 29 37 39 34" />
      </svg>
    </button>
  );
}

/** Ziarno, winieta i unoszące się okruszki – nad wszystkim, bez przechwytywania kliknięć. */
export function Atmosphere() {
  const crumbs = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: Math.random() * 100,
        size: 3 + Math.random() * 5,
        dur: 14 + Math.random() * 16,
        delay: -Math.random() * 30,
        hue: ['#f2b33d', '#ff5d8f', '#6ec6ff', '#7fe0a8', '#d9822b'][i % 5],
      })),
    [],
  );
  return (
    <div className="atmo" aria-hidden="true">
      <div className="atmo__crumbs">
        {crumbs.map((c, i) => (
          <span
            key={i}
            style={{
              left: `${c.left}%`,
              width: c.size,
              height: c.size,
              background: c.hue,
              animationDuration: `${c.dur}s`,
              animationDelay: `${c.delay}s`,
            }}
          />
        ))}
      </div>
      <div className="atmo__vignette" />
      <div className="atmo__grain" />
    </div>
  );
}

/** Fala mleka przechodząca przez ekran (przejście między widokami). */
export function MilkWave({ run }: { run: number }) {
  if (!run) return null;
  return (
    <div className="milkwave" key={run} aria-hidden="true">
      <div className="milkwave__body">
        <svg className="milkwave__edge milkwave__edge--top" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path className="fill" d="M0 122 L0 60 C100 10 200 100 300 60 C400 20 500 90 600 55 C700 20 800 100 900 60 C1000 25 1100 90 1200 50 L1200 122 Z" />
          <path className="line" d="M0 60 C100 10 200 100 300 60 C400 20 500 90 600 55 C700 20 800 100 900 60 C1000 25 1100 90 1200 50" />
        </svg>
        <div className="milkwave__fill">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={{ left: `${8 + i * 11}%`, animationDelay: `${i * 0.05}s` }} />
          ))}
        </div>
        <svg className="milkwave__edge milkwave__edge--bottom" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path className="fill" d="M0 -2 L0 60 C120 110 240 20 360 64 C480 104 600 24 720 66 C840 104 960 30 1080 70 C1140 88 1170 80 1200 70 L1200 -2 Z" />
          <path className="line" d="M0 60 C120 110 240 20 360 64 C480 104 600 24 720 66 C840 104 960 30 1080 70 C1140 88 1170 80 1200 70" />
        </svg>
      </div>
    </div>
  );
}
