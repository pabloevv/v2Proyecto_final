import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { Icon } from '../ui/Icon.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import * as api from '../api/client.ts';

export function AccountPage() {
  const navigate = useNavigate();
  const { t, accent } = useTheme();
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

  return (
    <PortalShell active="" user={user} onSignOut={() => { signOut(); navigate('/login'); }}>
      <div style={{ padding: '40px 56px', maxWidth: 620, margin: '0 auto' }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 28, fontWeight: 600,
          color: t.text, letterSpacing: '-0.02em', marginBottom: 6,
        }}>Account</div>
        <div style={{ fontSize: 14, color: t.text2, marginBottom: 28 }}>
          Update your display name. Changes are saved to the server.
        </div>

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
            }}>{user?.name || 'Guest'}</div>
            <div style={{ fontSize: 12.5, color: t.text3 }}>{user?.email || 'Not signed in'}</div>
          </div>
        </div>

        <label style={{
          display: 'block', fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 12.5, fontWeight: 600, color: t.text2, marginBottom: 6,
        }}>Display name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); }}
          maxLength={80}
          placeholder="Your name"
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
        }}>Email (sign-in)</label>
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

        <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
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
            {saving ? 'Saving…' : saved ? 'Saved' : 'Save changes'}
          </button>
          {dirty && !saving && (
            <button
              onClick={() => setName(user?.name ?? '')}
              style={{
                height: 44, padding: '0 16px', borderRadius: 10,
                background: 'transparent', border: `1px solid ${t.border}`, color: t.text2,
                fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13.5, cursor: 'pointer',
              }}
            >Cancel</button>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
