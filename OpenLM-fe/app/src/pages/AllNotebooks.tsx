import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { NotebookCard } from '../ui/NotebookCard.tsx';
import { Icon } from '../ui/Icon.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import { Accents } from '../theme/tokens.ts';
import { getMeta } from '../data/notebookMeta.ts';
import { loadNotebooks, formatRelative, type NotebookRow } from '../data/aggregate.ts';

export function AllNotebooksPage() {
  const navigate = useNavigate();
  const { t, mode } = useTheme();
  const { user, signOut } = useSession();
  const [rows, setRows] = useState<NotebookRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadNotebooks().then(setRows).catch(() => setRows([])).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(({ project }) =>
      project.name.toLowerCase().includes(q) || project.description.toLowerCase().includes(q));
  }, [rows, search]);

  return (
    <PortalShell active="notebooks" user={user} onSignOut={() => { signOut(); navigate('/login'); }}>
      <div style={{ padding: '40px 56px', maxWidth: 1280, margin: '0 auto' }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 28, fontWeight: 600,
          color: t.text, letterSpacing: '-0.02em', marginBottom: 6,
        }}>All notebooks</div>
        <div style={{ fontSize: 14, color: t.text2, marginBottom: 24 }}>
          {loading ? 'Loading…' : `${rows.length} notebook${rows.length === 1 ? '' : 's'} in your workspace`}
        </div>

        <div style={{
          maxWidth: 460, height: 44, borderRadius: 10, marginBottom: 26,
          background: t.surface, border: `1px solid ${t.border}`,
          display: 'flex', alignItems: 'center', padding: '0 14px', gap: 10,
        }}>
          <Icon name="search" size={17} color={t.text2} />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notebooks…"
            style={{
              flex: 1, border: 'none', outline: 'none', background: 'transparent',
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13.5, color: t.text,
            }}
          />
        </div>

        {!loading && rows.length === 0 && (
          <EmptyState
            t={t}
            title="No notebooks yet"
            body="Create your first notebook from the dashboard."
            action={() => navigate('/dashboard')}
            actionLabel="Go to dashboard"
          />
        )}

        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 18,
        }}>
          {filtered.map((row) => {
            const meta = getMeta(row.project.id);
            return (
              <div
                key={row.project.id}
                onClick={() => navigate(`/notebook/${row.project.id}`)}
                style={{ cursor: 'pointer' }}
              >
                <NotebookCard
                  title={row.project.name}
                  description={row.project.description || 'No description provided.'}
                  icon={meta.icon}
                  accent={Accents[meta.accent]}
                  docCount={row.documentCount}
                  updated={formatRelative(row.project.updatedAt)}
                  status={row.status}
                  mode={mode}
                  width="100%"
                  height={210}
                />
              </div>
            );
          })}
        </div>
      </div>
    </PortalShell>
  );
}

export function EmptyState({
  t, title, body, action, actionLabel,
}: {
  t: { surface: string; border: string; text: string; text2: string };
  title: string;
  body: string;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <div style={{
      marginBottom: 24, padding: '32px 24px', borderRadius: 16,
      background: t.surface, border: `1px dashed ${t.border}`, textAlign: 'center',
    }}>
      <div style={{
        fontSize: 16, fontWeight: 600, color: t.text, marginBottom: 8,
        fontFamily: 'Geist, system-ui, sans-serif',
      }}>{title}</div>
      <div style={{ fontSize: 13, color: t.text2, marginBottom: action ? 18 : 0 }}>{body}</div>
      {action && actionLabel && (
        <button onClick={action} style={{
          padding: '10px 18px', borderRadius: 10,
          background: '#4F46E5', color: '#fff', border: 'none', fontWeight: 600,
          cursor: 'pointer', fontFamily: 'Geist, system-ui, sans-serif',
        }}>{actionLabel}</button>
      )}
    </div>
  );
}
