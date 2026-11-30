import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSettings, type ThemeChoice } from '../state/settings';
import { sfx } from '../audio/sfx';
import { bowlBus } from '../state/bowlBus';
import { exportData, importData, resetAll } from '../state/storage';

const APP_VERSION = '0.2 · etap 2';

// ---------- drobne kontrolki ----------

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sp-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Slider({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.05,
  format = (v: number) => `${Math.round(v * 100)}%`,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="sp-slider">
      <label htmlFor={id}>
        <span>{label}</span>
        <output htmlFor={id}>{format(value)}</output>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ['--pct' as string]: `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={() => sfx.crunch(0.6)}
      />
    </div>
  );
}

function Toggle({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="sp-toggle">
      <div>
        <label htmlFor={id}>{label}</label>
        {hint && <small>{hint}</small>}
      </div>
      <button id={id} role="switch" aria-checked={checked} className={`switch ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
        <span className="switch__knob" />
      </button>
    </div>
  );
}

const ThemeIcon = ({ t }: { t: ThemeChoice }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="theme-ico">
    {t === 'morning' && (
      <>
        <circle cx="16" cy="16" r="7" className="ico-fill-sun" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M16 3 V7" transform={`rotate(${a} 16 16)`} className="ico-stroke" />
        ))}
      </>
    )}
    {t === 'night' && <path d="M20 5 A11 11 0 1 0 27 20 A9 9 0 1 1 20 5 Z" className="ico-fill-moon" />}
    {t === 'auto' && (
      <>
        <circle cx="16" cy="16" r="11" className="ico-fill-none" />
        <path d="M16 9 V16 L21 19" className="ico-stroke" />
      </>
    )}
  </svg>
);

// ---------- panel ----------

export function SettingsPanel({ open, onClose, onReplayIntro }: { open: boolean; onClose: () => void; onReplayIntro: () => void }) {
  const { settings, update, applyPreset, reset, theme } = useSettings();
  const closeRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetStep, setResetStep] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [backup, setBackup] = useState<string | null>(null);
  const [logoOk, setLogoOk] = useState(true);

  useEffect(() => {
    if (!open) {
      setResetStep(0);
      setBackup(null);
      return;
    }
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(() => setNote(null), 3200);
    return () => window.clearTimeout(id);
  }, [note]);

  const doExport = () => {
    const json = exportData();
    setBackup(json);
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cereall-kopia-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      update({ lastBackupReminder: Date.now() });
      setNote('Kopia zapakowana do pudełka (plik JSON).');
    } catch {
      setNote('Nie udało się pobrać pliku – skopiuj tekst poniżej.');
    }
  };

  const copyBackup = async () => {
    if (!backup) return;
    try {
      await navigator.clipboard.writeText(backup);
      setNote('Skopiowano do schowka.');
    } catch {
      setNote('Schowek niedostępny – zaznacz tekst i skopiuj ręcznie.');
    }
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    const res = importData(await file.text());
    if (res.ok) {
      sfx.ding();
      setNote(`Wsypano ${res.count} pozycji. Odświeżam…`);
      window.setTimeout(() => window.location.reload(), 900);
    } else {
      setNote(res.error ?? 'Nie udało się wczytać kopii.');
    }
  };

  const doReset = () => {
    if (resetStep < 2) {
      setResetStep(resetStep + 1);
      return;
    }
    resetAll();
    reset();
    setResetStep(0);
    sfx.pour(0.8);
    bowlBus.emit('splash');
    setNote('Wszystko wylane. Czysta miska!');
  };

  return (
    <>
      <div className={`sp-backdrop ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside id="settings-panel" className={`sp ${open ? 'is-open' : ''}`} aria-label="Ustawienia" aria-hidden={!open} inert={!open}>
        <div className="sp__door">
          <header className="sp__head">
            <h2>Szafka z ustawieniami</h2>
            <button ref={closeRef} className="sp__close" onClick={onClose} aria-label="Zamknij ustawienia">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path d="M8 9 C14 14 18 18 24 23 M24 8 C18 14 14 18 8 24" />
              </svg>
            </button>
          </header>

          <div className="sp__body">
            <Section title="Wygląd">
              <div className="seg" role="radiogroup" aria-label="Motyw">
                {(
                  [
                    ['morning', 'Poranek'],
                    ['night', 'Nocna przekąska'],
                    ['auto', 'Wg pory dnia'],
                  ] as [ThemeChoice, string][]
                ).map(([v, l]) => (
                  <button key={v} role="radio" aria-checked={settings.theme === v} className={settings.theme === v ? 'is-on' : ''} onClick={() => update({ theme: v })}>
                    <ThemeIcon t={v} />
                    <span>{l}</span>
                  </button>
                ))}
              </div>
              {settings.theme === 'auto' && <p className="sp-note">Teraz: {theme === 'morning' ? 'poranek' : 'nocna przekąska'}.</p>}
            </Section>

            <Section title="Dźwięk">
              <Slider id="vol-sfx" label="Efekty" value={settings.sfxVolume} onChange={(v) => update({ sfxVolume: v })} />
              <Slider id="vol-amb" label="Tło (szum projektora)" value={settings.ambientVolume} onChange={(v) => update({ ambientVolume: v })} />
              <Toggle id="mute" label="Wycisz wszystko" checked={settings.muted} onChange={(v) => update({ muted: v })} />
            </Section>

            <Section title="Efekty">
              <div className="presets">
                {(
                  [
                    ['full', 'Pełna miska', 'wszystko świeci i chrupie'],
                    ['light', 'Lekkie śniadanie', 'spokojniej, ale z charakterem'],
                    ['milk', 'Same mleko', 'minimum efektów'],
                  ] as const
                ).map(([k, l, d]) => (
                  <button key={k} className={`preset ${settings.preset === k ? 'is-on' : ''}`} onClick={() => applyPreset(k)} aria-pressed={settings.preset === k}>
                    <strong>{l}</strong>
                    <small>{d}</small>
                  </button>
                ))}
              </div>
                            <Toggle
                id="rm"
                label="Ogranicz ruch"
                hint="Mniej animacji, krótsze przejścia."
                checked={settings.reducedMotion}
                onChange={(v) => update({ reducedMotion: v })}
              />
            </Section>

            <Section title="Ogólne">
              <Toggle id="skip" label="Pomijaj ekran startowy" hint="Od razu do ekranu głównego." checked={settings.skipIntro} onChange={(v) => update({ skipIntro: v })} />
              <Toggle id="adult" label="Ukrywaj filmy dla dorosłych" checked={settings.hideAdult} onChange={(v) => update({ hideAdult: v })} />
              <button className="chip" onClick={onReplayIntro}>
                Zobacz ekran startowy jeszcze raz
              </button>
            </Section>

            <Section title="Dane">
              <p className="sp-note">Oceny, opinie, ulubione i vibe'y są zapisane tylko w tej przeglądarce. Rób czasem kopię.</p>
              <div className="sp-row">
                <button className="chip" onClick={doExport}>
                  Eksportuj kopię
                </button>
                <button className="chip" onClick={() => fileRef.current?.click()}>
                  Wczytaj kopię
                </button>
                <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
              </div>
              {backup && (
                <div className="sp-backup">
                  <textarea readOnly value={backup} aria-label="Kopia danych w formacie JSON" rows={4} />
                  <button className="chip" onClick={copyBackup}>
                    Kopiuj
                  </button>
                </div>
              )}
              <button className={`chip chip--danger ${resetStep ? 'is-armed' : ''}`} onClick={doReset} onBlur={() => setResetStep(0)}>
                {resetStep === 0 && 'Wylej wszystkie dane'}
                {resetStep === 1 && 'Na pewno? Kliknij jeszcze raz'}
                {resetStep === 2 && 'Ostatnia szansa – wylewamy!'}
              </button>
            </Section>

            <Section title="O aplikacji">
              <div className="about">
                {logoOk ? (
                  <img src="/tmdb-logo.svg" alt="Logo TMDB" className="about__tmdb" onError={() => setLogoOk(false)} />
                ) : (
                  <span className="about__tmdb-text">TMDB</span>
                )}
                <p>Ta aplikacja korzysta z API TMDB, ale nie jest przez TMDB popierana ani certyfikowana. Dane o dostępności w serwisach: JustWatch.</p>
              </div>
              <p className="sp-note">Cereall {APP_VERSION}</p>
            </Section>
          </div>
        </div>
        <div className={`sp-toast ${note ? 'is-on' : ''}`} role="status">
          {note}
        </div>
      </aside>
    </>
  );
}
