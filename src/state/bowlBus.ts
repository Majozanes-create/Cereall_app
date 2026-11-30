/** Prosta szyna zdarzeń: cała aplikacja może „szturchnąć” miskę. */
export type BowlEvent = 'bounce' | 'slosh' | 'heart' | 'splash';

type Listener = (e: BowlEvent) => void;
const listeners = new Set<Listener>();

export const bowlBus = {
  emit(e: BowlEvent) {
    listeners.forEach((l) => l(e));
  },
  on(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
