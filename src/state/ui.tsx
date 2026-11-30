import { createContext, useContext } from 'react';
import type { Movie } from '../api/types';

export type Screen = 'start' | 'home' | 'random' | 'shelf';

export interface UI {
  go: (s: Screen, opts?: { box?: string }) => void;
  openMovie: (m: Movie) => void;
  /** Pasek vibe'ów nad wskazanym miejscem (współrzędne ekranu). */
  openVibes: (m: Movie, at: { x: number; y: number }, pointerId?: number) => void;
}

export const UIContext = createContext<UI | null>(null);

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI poza UIContext');
  return ctx;
}
