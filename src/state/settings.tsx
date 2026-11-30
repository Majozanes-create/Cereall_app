import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { sfx } from '../audio/sfx';

export type ThemeChoice = 'morning' | 'night' | 'auto';
export type EffectsPreset = 'full' | 'light' | 'milk' | 'custom';

export interface Settings {
  theme: ThemeChoice;
  sfxVolume: number; // 0..1
  ambientVolume: number; // 0..1
  muted: boolean;
  glow: number; // 0..1
  grain: number;
  crt: number;
  wobble: number;
  bowlMotion: number;
  preset: EffectsPreset;
  reducedMotion: boolean;
  region: string;
  minRating: number;
  hideAdult: boolean;
  skipIntro: boolean;
  lastBackupReminder: number;
}

export const PRESETS: Record<Exclude<EffectsPreset, 'custom'>, Pick<Settings, 'glow' | 'grain' | 'crt' | 'wobble' | 'bowlMotion'>> = {
  full: { glow: 1, grain: 0.7, crt: 0.8, wobble: 1, bowlMotion: 1 },
  light: { glow: 0.6, grain: 0.35, crt: 0.4, wobble: 0.5, bowlMotion: 0.6 },
  milk: { glow: 0.25, grain: 0, crt: 0, wobble: 0, bowlMotion: 0.2 },
};

const prefersReduced =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const DEFAULT_SETTINGS: Settings = {
  theme: 'morning',
  sfxVolume: 0.7,
  ambientVolume: 0.25,
  muted: false,
  ...PRESETS.full,
  preset: 'full',
  reducedMotion: !!prefersReduced,
  region: 'PL',
  minRating: 7,
  hideAdult: true,
  skipIntro: false,
  lastBackupReminder: 0,
};

export const STORAGE_KEY = 'cereall.settings.v1';

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function resolveTheme(choice: ThemeChoice, date = new Date()): 'morning' | 'night' {
  if (choice !== 'auto') return choice;
  const h = date.getHours();
  return h >= 6 && h < 20 ? 'morning' : 'night';
}

interface Ctx {
  settings: Settings;
  theme: 'morning' | 'night';
  update: (patch: Partial<Settings>) => void;
  applyPreset: (p: Exclude<EffectsPreset, 'custom'>) => void;
  reset: () => void;
}

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);
  const [tick, setTick] = useState(0);

  // re-evaluate "auto" theme every 5 minutes
  useEffect(() => {
    if (settings.theme !== 'auto') return;
    const id = window.setInterval(() => setTick((t) => t + 1), 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [settings.theme]);

  const theme = useMemo(() => resolveTheme(settings.theme), [settings.theme, tick]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage may be unavailable – app still works */
    }
    sfx.configure({
      sfxVolume: settings.sfxVolume,
      ambientVolume: settings.ambientVolume,
      muted: settings.muted,
    });
  }, [settings]);

  useEffect(() => {
    sfx.setAmbientMode(theme);
  }, [theme]);

  // push visual settings into CSS variables
  useEffect(() => {
    const root = document.documentElement;
    const rm = settings.reducedMotion;
    root.dataset.app = theme;
    root.dataset.motion = rm ? 'reduced' : 'full';
    root.style.setProperty('--fx-glow', String(settings.glow));
    root.style.setProperty('--fx-grain', String(settings.grain));
    root.style.setProperty('--fx-crt', String(settings.crt));
    root.style.setProperty('--fx-wobble', String(rm ? 0 : settings.wobble));
    root.style.setProperty('--fx-bowl', String(rm ? 0 : settings.bowlMotion));
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', theme === 'night' ? '#0f0c1f' : '#ffe9c7');
  }, [settings, theme]);

  const value = useMemo<Ctx>(
    () => ({
      settings,
      theme,
      update: (patch) =>
        setSettings((s) => {
          const visual = ['glow', 'grain', 'crt', 'wobble', 'bowlMotion'] as const;
          const touchesVisual = visual.some((k) => k in patch);
          return { ...s, ...patch, ...(touchesVisual && !('preset' in patch) ? { preset: 'custom' as const } : {}) };
        }),
      applyPreset: (p) => setSettings((s) => ({ ...s, ...PRESETS[p], preset: p })),
      reset: () => setSettings(DEFAULT_SETTINGS),
    }),
    [settings, theme],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings poza SettingsProvider');
  return ctx;
}
