import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { Icon } from '../ui/Icon.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import { loadNotebooks } from '../data/aggregate.ts';

export function TeamsPage() {
  const navigate = useNavigate();
  const { t, accent } = useTheme();
  const { user, signOut } = useSession();
  const [stats, setStats] = useState({ notebooks: 0, files: 0 });

  useEffect(() => {
    loadNotebooks()
      .then((rows) => setStats({
        notebooks: rows.length,
        files: rows.reduce((acc, r) => acc + r.documentCount, 0),
      }))
      .catch(() => setStats({ notebooks: 0, files: 0 }));
  }, []);

  const initials = (user?.name || 'GU').split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();

  return (
    <PortalShell active="teams" user={user} onSignOut={() => { signOut(); navigate('/login'); }}>
      <div style={{ padding: '40px 56px', maxWidth: 900, margin: '0 auto' }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 28, fontWeight: 600,
          color: t.text, letterSpacing: '-0.02em', marginBottom: 6,
        }}>Teams</div>
        <div style={{ fontSize: 14, color: t.text2, marginBottom: 24 }}>
          Your workspace and its members.
        </div>

        {/* Workspace stats */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 28 }}>
          <StatCard t={t} accentHue={accent.hue} icon="folder" label="Notebooks" value={stats.notebooks} />
          <StatCard t={t} accentHue={accent.hue} icon="file-text" label="Files" value={stats.files} />
          <StatCard t={t} accentHue={accent.hue} icon="users" label="Members" value={1} />
        </div>

        {/* Members */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 15, fontWeight: 600, color: t.text,
          }}>Members</div>
          <button
            onClick={() => window.alert('Inviting teammates needs a backend account system — not connected yet.')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 9,
              background: accent.hue, color: '#fff', border: 'none',
              fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
              fontFamily: 'Geist, system-ui, sans-serif',
            }}
          >
            <Icon name="plus" size={14} color="#fff" stroke={2.2} />
            Invite member
          </button>
        </div>

        <div style={{ border: `1px solid ${t.border}`, borderRadius: 12, overflow: 'hidden' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', background: t.surface,
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: 19, flexShrink: 0,
              background: 'linear-gradient(135deg, #6366F1, #A855F7)',
              color: '#fff', fontSize: 13, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'Geist, system-ui, sans-serif',
            }}>{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14, fontWeight: 600, color: t.text,
              }}>{user?.name || 'Guest'}</div>
              <div style={{ fontSize: 12, color: t.text3 }}>{user?.email || 'Not signed in'}</div>
            </div>
            <span style={{
              padding: '4px 10px', borderRadius: 999,
              background: accent.soft, color: accent.hue,
              fontSize: 11, fontWeight: 600, fontFamily: 'Geist, system-ui, sans-serif',
            }}>Owner</span>
          </div>
        </div>

        <div style={{
          marginTop: 16, padding: '12px 14px', borderRadius: 10,
          background: t.muted, color: t.text3, fontSize: 12, lineHeight: 1.5,
          fontFamily: 'Geist, system-ui, sans-serif',
        }}>
          Team accounts are local to this workspace. Multi-user invites and roles require a backend
          auth system, which isn't connected yet.
        </div>
      </div>
    </PortalShell>
  );
}

function StatCard({
  t, accentHue, icon, label, value,
}: {
  t: { surface: string; border: string; text: string; text2: string };
  accentHue: string;
  icon: 'folder' | 'file-text' | 'users';
  label: string;
  value: number;
}) {
  return (
    <div style={{
      flex: 1, padding: '16px 18px', borderRadius: 12,
      background: t.surface, border: `1px solid ${t.border}`,
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      <Icon name={icon} size={18} color={accentHue} />
      <div style={{
        fontFamily: 'Geist, system-ui, sans-serif', fontSize: 26, fontWeight: 700, color: t.text,
      }}>{value}</div>
      <div style={{ fontSize: 12, color: t.text2 }}>{label}</div>
    </div>
  );
}
