import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { Icon } from '../ui/Icon.tsx';
import { OpenLMWordmark } from '../ui/Logo.tsx';
import type { IconName, SessionUser } from '../types/index.ts';

interface NavSpec {
  icon: IconName;
  label: string;
  id: string;
  path: string;
}

interface Props {
  children: ReactNode;
  active: string;
  user: SessionUser | null;
  onBack?: () => void;
  breadcrumb?: ReactNode;
  onSignOut?: () => void;
}

export function PortalShell({ children, active, user, breadcrumb, onSignOut }: Props) {
  const { t, mode, accent, toggleMode } = useTheme();
  const { T } = useLanguage();
  const navigate = useNavigate();
  const isDark = mode === 'dark';

  const items: NavSpec[] = [
    { icon: 'home', label: T.nav.dashboard, id: 'dashboard', path: '/dashboard' },
    { icon: 'folder', label: T.nav.notebooks, id: 'notebooks', path: '/notebooks' },
    { icon: 'clock', label: T.nav.recent, id: 'recent', path: '/recent' },
    { icon: 'file-text', label: T.nav.files, id: 'files', path: '/files' },
    { icon: 'users', label: T.nav.teams, id: 'teams', path: '/teams' },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', background: t.bg, color: t.text }}>
      <div style={{
        width: 248,
        background: isDark ? '#0a1020' : '#fff',
        borderRight: `1px solid ${t.border}`,
        padding: '20px 14px',
        display: 'flex', flexDirection: 'column', gap: 2,
        flexShrink: 0,
      }}>
        <div style={{ padding: '6px 10px 18px' }}>
          <OpenLMWordmark size={20} color={t.text} accent={accent.hue} gap={10} />
        </div>

        {items.map((it) => {
          const isActive = it.id === active;
          return (
            <button key={it.id} onClick={() => navigate(it.path)} style={{
              display: 'flex', alignItems: 'center', gap: 11,
              padding: '9px 12px', borderRadius: 8,
              color: isActive ? (isDark ? '#fff' : t.text) : t.text2,
              background: isActive ? (isDark ? 'rgba(99,102,241,0.16)' : accent.soft) : 'transparent',
              fontWeight: isActive ? 600 : 500,
              fontSize: 13.5, fontFamily: 'Geist, system-ui, sans-serif',
              position: 'relative', width: '100%', border: 'none',
              cursor: 'pointer', textAlign: 'left',
              transition: 'background 120ms',
            }}>
              {isActive && (
                <span style={{
                  position: 'absolute', left: 0, top: 7, bottom: 7, width: 3,
                  background: accent.hue, borderRadius: 2,
                }} />
              )}
              <Icon name={it.icon} size={16} color={isActive ? accent.hue : t.text2} />
              {it.label}
            </button>
          );
        })}

        {breadcrumb && (
          <>
            <div style={{ height: 1, background: t.border, margin: '14px 6px' }} />
            <div style={{
              padding: '0 8px', fontSize: 10, letterSpacing: '0.1em',
              textTransform: 'uppercase', color: t.text3, marginBottom: 8, fontWeight: 600,
            }}>
              {T.nav.inThisNotebook}
            </div>
            {breadcrumb}
          </>
        )}

        <div style={{ flex: 1 }} />

        <button onClick={toggleMode} style={{
          display: 'flex', alignItems: 'center', gap: 11,
          padding: '9px 12px', borderRadius: 8,
          color: t.text2, background: 'transparent',
          fontSize: 13, border: 'none', cursor: 'pointer', textAlign: 'left',
          width: '100%', fontFamily: 'Geist, system-ui, sans-serif',
        }}>
          <Icon name={mode === 'dark' ? 'sun' : 'moon'} size={15} color={t.text2} />
          {mode === 'dark' ? T.nav.lightMode : T.nav.darkMode}
        </button>

        {onSignOut && (
          <button onClick={onSignOut} style={{
            display: 'flex', alignItems: 'center', gap: 11,
            padding: '9px 12px', borderRadius: 8,
            color: t.text2, background: 'transparent',
            fontSize: 13, border: 'none', cursor: 'pointer', textAlign: 'left',
            width: '100%', fontFamily: 'Geist, system-ui, sans-serif',
          }}>
            <Icon name="lock" size={15} color={t.text2} />
            {T.nav.signOut}
          </button>
        )}

        <div
          onClick={() => navigate('/settings')}
          title={T.nav.accountSettings}
          style={{
            padding: '10px 10px', display: 'flex', alignItems: 'center', gap: 10,
            borderTop: `1px solid ${t.border}`,
            marginTop: 6, cursor: 'pointer',
          }}
        >
          <div style={{
            width: 30, height: 30, borderRadius: 15,
            background: 'linear-gradient(135deg, #6366F1, #A855F7)',
            color: '#fff', fontSize: 11, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Geist, system-ui, sans-serif',
          }}>
            {(user?.name || 'GU').split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 12.5, fontWeight: 600, color: t.text,
              fontFamily: 'Geist, system-ui, sans-serif',
            }}>{user?.name || T.common.guest}</div>
            <div style={{
              fontSize: 10.5, color: t.text3,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{user?.email || T.nav.signInPrompt}</div>
          </div>
          <Icon name="settings" size={14} color={t.text3} />
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </div>
  );
}
