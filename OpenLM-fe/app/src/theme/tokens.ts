/* Theme tokens used by inline-styled components (matches design spec). */

import type { AccentColors, AccentPalette } from '../types/index.ts';

export type ThemeMode = 'light' | 'dark';

export interface ThemeTokens {
  bg: string;
  surface: string;
  muted: string;
  border: string;
  text: string;
  text2: string;
  text3: string;
  success: string;
  warning: string;
  error: string;
  info: string;
}

export const Theme: Record<ThemeMode, ThemeTokens> = {
  light: {
    bg: '#F7F8FA',
    surface: '#FFFFFF',
    muted: '#F1F3F6',
    border: '#E5E7EB',
    text: '#111827',
    text2: '#6B7280',
    text3: '#9CA3AF',
    success: '#16A34A',
    warning: '#F59E0B',
    error: '#DC2626',
    info: '#2563EB',
  },
  dark: {
    bg: '#0B1120',
    surface: '#111827',
    muted: '#1F2937',
    border: '#374151',
    text: '#F9FAFB',
    text2: '#9CA3AF',
    text3: '#6B7280',
    success: '#22C55E',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#60A5FA',
  },
};

export const Accents: Record<AccentPalette, AccentColors> = {
  legal:     { name: 'Legal Compliance', hue: '#4F46E5', soft: '#EEF0FF', text: '#3730A3', glow: 'rgba(79,70,229,0.35)' },
  finance:   { name: 'Finance',          hue: '#059669', soft: '#ECFDF5', text: '#065F46', glow: 'rgba(5,150,105,0.35)' },
  hr:        { name: 'People & Culture', hue: '#7C3AED', soft: '#F5F3FF', text: '#5B21B6', glow: 'rgba(124,58,237,0.35)' },
  eng:       { name: 'Engineering',      hue: '#0891B2', soft: '#ECFEFF', text: '#155E75', glow: 'rgba(8,145,178,0.35)' },
  ops:       { name: 'Operations',       hue: '#D97706', soft: '#FFFBEB', text: '#92400E', glow: 'rgba(217,119,6,0.35)' },
  marketing: { name: 'Marketing',        hue: '#DB2777', soft: '#FDF2F8', text: '#9D174D', glow: 'rgba(219,39,119,0.35)' },
};

export function getAccent(key: AccentPalette | string | undefined): AccentColors {
  if (key && key in Accents) return Accents[key as AccentPalette];
  return Accents.legal;
}
