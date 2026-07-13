import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { Icon } from '../ui/Icon.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import { Accents } from '../theme/tokens.ts';
import type { AccentPalette } from '../types/index.ts';
import type { Lang } from '../i18n/translations.ts';
import * as api from '../api/client.ts';

export function AccountPage() {
  const navigate = useNavigate();
  const { t, accent, mode, setMode, accentKey, setAccent } = useTheme();
  const { T, lang, setLang } = useLanguage();
  const { user, signIn, signOut } = useSession();
  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = !!user && name.trim().length > 0 && name.trim() !== user.name;

  const save = async () => {
    if (!user || !dirty || saving) return;
    setSaving(true);
    setError(null);
    try {
      const profile = await api.updateProfile(user.email, name.trim());
      signIn({ email: user.email, name: profile.name }); // refresh session everywhere
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.name || 'GU').split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();

  const sectionTitleStyle = {
    fontFamily: 'Geist, system-ui, sans-serif', fontSize: 16, fontWeight: 600,
    color: t.text, marginBottom: 4,
  } as const;
  const sectionSubtitleStyle = { fontSize: 13, color: t.text2, marginBottom: 16 } as const;

  return (
    <PortalShell active="" user={user} onSignOut={() => { signOut(); navigate('/login'); }}>
      <div style={{ padding: '40px 56px', maxWidth: 620, margin: '0 auto' }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 28, fontWeight: 600,
          color: t.text, letterSpacing: '-0.02em', marginBottom: 6,
        }}>{T.account.pageTitle}</div>
        <div style={{ fontSize: 14, color: t.text2, marginBottom: 32 }}>
          {T.account.pageSubtitle}
        </div>

        {/* Profile */}
        <div style={sectionTitleStyle}>{T.account.profileSectionTitle}</div>
        <div style={sectionSubtitleStyle}>{T.account.profileSectionSubtitle}</div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24,
          padding: '16px', borderRadius: 12, background: t.surface, border: `1px solid ${t.border}`,
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 24, flexShrink: 0,
            background: 'linear-gradient(135deg, #6366F1, #A855F7)',
            color: '#fff', fontSize: 16, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Geist, system-ui, sans-serif',
          }}>{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 15, fontWeight: 600, color: t.text,
            }}>{user?.name || T.common.guest}</div>
            <div style={{ fontSize: 12.5, color: t.text3 }}>{user?.email || T.common.notSignedIn}</div>
          </div>
        </div>

        <label style={{
          display: 'block', fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 12.5, fontWeight: 600, color: t.text2, marginBottom: 6,
        }}>{T.account.displayNameLabel}</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); }}
          maxLength={80}
          placeholder={T.account.namePlaceholder}
          style={{
            width: '100%', boxSizing: 'border-box', height: 44,
            border: `1.5px solid ${t.border}`, borderRadius: 10,
            background: t.surface, padding: '0 14px',
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14, color: t.text,
            outline: 'none', marginBottom: 8,
          }}
        />

        <label style={{
          display: 'block', fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 12.5, fontWeight: 600, color: t.text2, margin: '16px 0 6px',
        }}>{T.account.emailLabel}</label>
        <input
          value={user?.email ?? ''}
          disabled
          style={{
            width: '100%', boxSizing: 'border-box', height: 44,
            border: `1.5px solid ${t.border}`, borderRadius: 10,
            background: t.muted, padding: '0 14px',
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14, color: t.text3,
            outline: 'none',
          }}
        />

        {error && (
          <div style={{
            marginTop: 16, padding: '10px 14px', borderRadius: 10,
            background: '#FEE2E2', color: '#991B1B', fontSize: 13,
          }}>{error}</div>
        )}

        <div style={{ marginTop: 24, marginBottom: 40, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={save}
            disabled={!dirty || saving}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              height: 44, padding: '0 20px', borderRadius: 10,
              background: dirty && !saving ? accent.hue : t.border,
              color: '#fff', border: 'none',
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14, fontWeight: 600,
              cursor: dirty && !saving ? 'pointer' : 'default',
            }}
          >
            {saved && <Icon name="check" size={16} color="#fff" stroke={2.5} />}
            {saving ? T.account.saving : saved ? T.account.saved : T.account.saveChanges}
          </button>
          {dirty && !saving && (
            <button
              onClick={() => setName(user?.name ?? '')}
              style={{
                height: 44, padding: '0 16px', borderRadius: 10,
                background: 'transparent', border: `1px solid ${t.border}`, color: t.text2,
                fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13.5, cursor: 'pointer',
              }}
            >{T.common.cancel}</button>
          )}
        </div>

        {/* Appearance */}
        <div style={sectionTitleStyle}>{T.account.appearanceSectionTitle}</div>
        <div style={sectionSubtitleStyle}>{T.account.appearanceSectionSubtitle}</div>

        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 12.5, fontWeight: 600,
          color: t.text2, marginBottom: 8,
        }}>{T.account.themeLabel}</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {(['light', 'dark'] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '9px 16px', borderRadius: 10,
              background: mode === m ? accent.soft : t.surface,
              border: `1.5px solid ${mode === m ? accent.hue : t.border}`,
              color: mode === m ? (accent.text || accent.hue) : t.text2,
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13, fontWeight: 500,
              cursor: 'pointer',
            }}>
              <Icon name={m === 'dark' ? 'moon' : 'sun'} size={15} color={mode === m ? accent.hue : t.text2} />
              {m === 'dark' ? T.account.darkMode : T.account.lightMode}
            </button>
          ))}
        </div>

        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 12.5, fontWeight: 600,
          color: t.text2, marginBottom: 8,
        }}>{T.account.accentLabel}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 40 }}>
          {(Object.entries(Accents) as [AccentPalette, typeof Accents.legal][]).map(([k, a]) => (
            <button key={k} onClick={() => setAccent(k)} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '7px 12px 7px 7px', borderRadius: 999,
              background: accentKey === k ? a.soft : 'transparent',
              border: `1.5px solid ${accentKey === k ? a.hue : t.border}`,
              cursor: 'pointer',
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 12, fontWeight: 500,
              color: accentKey === k ? (a.text || a.hue) : t.text2,
            }}>
              <span style={{ width: 18, height: 18, borderRadius: 9, background: a.hue, flexShrink: 0 }} />
              {T.accentNames[k]}
            </button>
          ))}
        </div>

        {/* Language */}
        <div style={sectionTitleStyle}>{T.account.languageSectionTitle}</div>
        <div style={sectionSubtitleStyle}>{T.account.languageSectionSubtitle}</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {(['en', 'es'] as Lang[]).map((l) => (
            <button key={l} onClick={() => setLang(l)} style={{
              padding: '9px 16px', borderRadius: 10,
              background: lang === l ? accent.soft : t.surface,
              border: `1.5px solid ${lang === l ? accent.hue : t.border}`,
              color: lang === l ? (accent.text || accent.hue) : t.text2,
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13, fontWeight: 500,
              cursor: 'pointer',
            }}>
              {l === 'en' ? T.account.english : T.account.spanish}
            </button>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
