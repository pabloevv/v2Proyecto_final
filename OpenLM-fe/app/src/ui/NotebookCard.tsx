import type { AccentColors, IconName, UiStatus } from '../types/index.ts';
import { Theme, type ThemeMode } from '../theme/tokens.ts';
import { Icon } from './Icon.tsx';
import { StatusPill } from './StatusPill.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

interface Props {
  title: string;
  description: string;
  icon?: IconName;
  accent: AccentColors;
  docCount?: number;
  updated?: string;
  status?: UiStatus;
  width?: number | string;
  height?: number | string;
  elevated?: boolean;
  mode?: ThemeMode;
}

export function NotebookCard({
  title, description, icon = 'folder', accent,
  docCount = 0, updated, status = 'Ready',
  width = '100%', height = 220, elevated = false, mode = 'light',
}: Props) {
  const { T } = useLanguage();
  const t = Theme[mode];
  const isDark = mode === 'dark';

  return (
    <div style={{
      width, height,
      background: t.surface,
      borderRadius: 18,
      border: `1px solid ${t.border}`,
      padding: 22,
      display: 'flex', flexDirection: 'column',
      position: 'relative', overflow: 'hidden',
      boxShadow: elevated
        ? `0 20px 40px ${accent.glow}, 0 0 0 1.5px ${accent.hue}`
        : (isDark ? '0 1px 3px rgba(0,0,0,0.4)' : '0 1px 3px rgba(15,23,42,0.04)'),
      transition: 'all 250ms cubic-bezier(0.22, 1, 0.36, 1)',
    }}>
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
        background: accent.hue,
        opacity: elevated ? 1 : 0.85,
      }} />
      <div style={{
        position: 'absolute', right: -40, top: -40,
        width: 140, height: 140, borderRadius: 70,
        background: `radial-gradient(circle, ${accent.glow} 0%, transparent 70%)`,
        opacity: elevated ? 1 : 0.6,
        pointerEvents: 'none',
      }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, position: 'relative' }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: isDark ? 'rgba(99,102,241,0.18)' : accent.soft,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${accent.hue}33`,
        }}>
          <Icon name={icon} size={20} color={accent.hue} stroke={1.8} />
        </div>
        <StatusPill status={status} mode={mode} />
      </div>
      <div style={{
        fontFamily: 'Geist, system-ui, sans-serif',
        fontWeight: 600, fontSize: 17, color: t.text, marginBottom: 4,
        letterSpacing: '-0.01em',
        position: 'relative',
      }}>{title}</div>
      <div style={{
        fontSize: 13, color: t.text2, lineHeight: 1.45,
        position: 'relative',
        marginBottom: 'auto',
      }}>{description}</div>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        paddingTop: 14, marginTop: 14,
        borderTop: `1px solid ${t.border}`,
        fontSize: 12, color: t.text3, fontWeight: 500,
        position: 'relative',
      }}>
        <span>{T.notebookCard.docCount(docCount)}</span>
        <span>{updated ?? T.notebookCard.updatedToday}</span>
      </div>
    </div>
  );
}
