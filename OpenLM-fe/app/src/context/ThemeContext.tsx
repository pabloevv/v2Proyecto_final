import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Theme, Accents, type ThemeMode, type ThemeTokens } from '../theme/tokens.ts';
import type { AccentColors, AccentPalette } from '../types/index.ts';

interface ThemeContextValue {
  mode: ThemeMode;
  t: ThemeTokens;
  accent: AccentColors;
  accentKey: AccentPalette;
  setMode: (m: ThemeMode) => void;
  toggleMode: () => void;
  setAccent: (a: AccentPalette) => void;
}

const ThemeCtx = createContext<ThemeContextValue | undefined>(undefined);

const MODE_KEY = 'openlm-theme';
const ACCENT_KEY = 'openlm-accent';

function initialMode(): ThemeMode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch { /* ignore */ }
  return 'light';
}

function initialAccent(): AccentPalette {
  try {
    const v = localStorage.getItem(ACCENT_KEY);
    if (v && v in Accents) return v as AccentPalette;
  } catch { /* ignore */ }
  return 'legal';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const [accentKey, setAccentState] = useState<AccentPalette>(initialAccent);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode);
    try { localStorage.setItem(MODE_KEY, mode); } catch { /* ignore */ }
  }, [mode]);

  useEffect(() => {
    try { localStorage.setItem(ACCENT_KEY, accentKey); } catch { /* ignore */ }
    document.documentElement.style.setProperty('--accent', Accents[accentKey].hue);
    document.documentElement.style.setProperty('--accent-soft', Accents[accentKey].soft);
    document.documentElement.style.setProperty('--accent-glow', Accents[accentKey].glow);
  }, [accentKey]);

  const value = useMemo<ThemeContextValue>(() => ({
    mode,
    t: Theme[mode],
    accent: Accents[accentKey],
    accentKey,
    setMode: setModeState,
    toggleMode: () => setModeState((m) => (m === 'dark' ? 'light' : 'dark')),
    setAccent: setAccentState,
  }), [mode, accentKey]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
