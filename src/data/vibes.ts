export interface Vibe {
  id: string;
  name: string;
  icon: string;
  color: string;
  hint: string;
}

/** 8 domyślnych pudełek vibe'ów – na start puste, użytkownik wrzuca do nich filmy. */
export const VIBES: Vibe[] = [
  { id: 'luminal', name: 'Luminalne', icon: '💡', color: '#d9c86a', hint: 'puste korytarze, sztuczne światło, sen na jawie' },
  { id: 'uneasy', name: 'Niepokojące', icon: '🕷️', color: '#8a6aa8', hint: 'coś jest nie tak i czujesz to pod skórą' },
  { id: 'spiritual', name: 'Uduchowione', icon: '🕯️', color: '#e0b070', hint: 'ciche, kontemplacyjne, poruszające' },
  { id: 'dark', name: 'Mroczne', icon: '🌑', color: '#5d6470', hint: 'ciężkie, ciemne, bezlitosne' },
  { id: 'trippy', name: 'Odjechane', icon: '🍄', color: '#c0573f', hint: 'surrealistyczne, mózg się przegrzewa' },
  { id: 'cozy', name: 'Przytulne', icon: '🛋️', color: '#b9773a', hint: 'koc, kakao, ciepło na sercu' },
  { id: 'silly', name: 'Głupkowate', icon: '🤪', color: '#7fa86a', hint: 'absurd i czysta zabawa' },
  { id: 'melancholy', name: 'Melancholijne', icon: '🌧️', color: '#5f9ea0', hint: 'słodko-gorzkie, deszcz za oknem' },
];

export const vibeById = (id: string) => VIBES.find((v) => v.id === id);
