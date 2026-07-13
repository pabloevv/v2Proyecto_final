import type { UiStatus } from '../types/index.ts';
import type { ThemeMode } from '../theme/tokens.ts';
import { useLanguage } from '../context/LanguageContext.tsx';

const map: Record<UiStatus, { bg: string; fg: string; dot: string }> = {
  Ready: { bg: '#ECFDF5', fg: '#047857', dot: '#10B981' },
  Processing: { bg: '#FEF3C7', fg: '#92400E', dot: '#F59E0B' },
  Failed: { bg: '#FEE2E2', fg: '#991B1B', dot: '#DC2626' },
  Empty: { bg: '#F3F4F6', fg: '#6B7280', dot: '#9CA3AF' },
};

interface Props {
  status: UiStatus;
  mode?: ThemeMode;
}

export function StatusPill({ status, mode = 'light' }: Props) {
  const { T } = useLanguage();
  const c = map[status];
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '4px 10px', borderRadius: 999,
      background: mode === 'dark' ? 'rgba(255,255,255,0.06)' : c.bg,
      color: mode === 'dark' ? '#fff' : c.fg,
      fontSize: 11, fontWeight: 600,
      fontFamily: 'Geist, system-ui, sans-serif',
      letterSpacing: '0.01em',
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: 3,
        background: c.dot,
        boxShadow: status === 'Processing' ? `0 0 0 3px ${c.dot}22` : 'none',
      }} />
      {T.statusPill[status]}
    </div>
  );
}
