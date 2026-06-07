import type { AccentColors } from '../types/index.ts';
import type { ThemeMode } from '../theme/tokens.ts';

interface Props {
  accent: AccentColors;
  mode: ThemeMode;
  intensity?: number;
}

export function NotebookBackground({ accent, mode, intensity = 1 }: Props) {
  const isDark = mode === 'dark';
  const patternId = `grid-${accent.hue.slice(1)}`;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute',
        left: '-10%', top: '-20%', width: '70%', height: '90%',
        background: `radial-gradient(ellipse at center, ${accent.hue}${isDark ? '33' : '22'} 0%, transparent 65%)`,
        opacity: intensity,
        filter: 'blur(20px)',
      }} />
      <div style={{
        position: 'absolute',
        right: '-15%', bottom: '-25%', width: '80%', height: '90%',
        background: `radial-gradient(ellipse at center, ${accent.hue}${isDark ? '22' : '14'} 0%, transparent 65%)`,
        opacity: intensity,
        filter: 'blur(30px)',
      }} />
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.4 * intensity }}>
        <defs>
          <pattern id={patternId} width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M56 0 L0 0 0 56" fill="none" stroke={isDark ? '#ffffff' : '#000000'} strokeOpacity={isDark ? 0.04 : 0.05} strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        background: isDark ? 'rgba(11,17,32,0.72)' : 'rgba(247,248,250,0.78)',
        backdropFilter: 'blur(12px)',
      }} />
    </div>
  );
}
