import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { CreateNotebookModal } from '../components/CreateNotebookModal.tsx';
import { NotebookCard } from '../ui/NotebookCard.tsx';
import { Icon } from '../ui/Icon.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import { Accents } from '../theme/tokens.ts';
import * as api from '../api/client.ts';
import { autoAssign, getMeta, removeMeta, setMeta } from '../data/notebookMeta.ts';
import type { BackendDocument, BackendProject, UiStatus } from '../types/index.ts';

interface DashRow {
  project: BackendProject;
  accentKey: keyof typeof Accents;
  icon: ReturnType<typeof getMeta>['icon'];
  documentCount: number;
  status: UiStatus;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { t, mode } = useTheme();
  const { user, signOut } = useSession();
  const [rows, setRows] = useState<DashRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const projects = await api.listProjects();
      const enriched: DashRow[] = await Promise.all(projects.map(async (p) => {
        const meta = getMeta(p.id);
        let docs: BackendDocument[];
        try { docs = await api.listDocuments(p.id); }
        catch { docs = []; }
        const status: UiStatus = docs.length === 0
          ? 'Empty'
          : docs.every((d) => d.status === 'processed') ? 'Ready'
          : docs.some((d) => d.status === 'error') ? 'Failed'
          : 'Processing';
        return { project: p, accentKey: meta.accent, icon: meta.icon, documentCount: docs.length, status };
      }));
      // newest first
      enriched.sort((a, b) => b.project.createdAt.localeCompare(a.project.createdAt));
      setRows(enriched);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(({ project }) =>
      project.name.toLowerCase().includes(q) ||
      project.description.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const totalDocs = rows.reduce((acc, r) => acc + r.documentCount, 0);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = (user?.name || 'there').split(' ')[0];

  const onCreate = async (payload: {
    name: string; description: string;
    accent: keyof typeof Accents; icon: ReturnType<typeof getMeta>['icon']; department: string;
  }) => {
    setCreating(true);
    try {
      const created = await api.createProject({ name: payload.name, description: payload.description });
      setMeta(created.id, { accent: payload.accent, icon: payload.icon, department: payload.department });
      setShowModal(false);
      navigate(`/notebook/${created.id}`);
    } catch (err) {
      window.alert(`Could not create notebook: ${(err as Error).message}`);
    } finally {
      setCreating(false);
    }
  };

  const onOpen = (id: string) => navigate(`/notebook/${id}`);

  const onSignOut = () => {
    signOut();
    navigate('/login');
  };

  // sweep meta entries that no longer match a backend project
  useEffect(() => {
    if (loading) return;
    const seen = new Set(rows.map((r) => r.project.id));
    try {
      const raw = localStorage.getItem('openlm-notebook-meta');
      if (!raw) return;
      const map = JSON.parse(raw) as Record<string, unknown>;
      for (const k of Object.keys(map)) {
        if (!seen.has(k)) removeMeta(k);
      }
    } catch { /* ignore */ }
  }, [rows, loading]);

  return (
    <PortalShell active="dashboard" user={user} onBack={() => undefined} onSignOut={onSignOut}>
      <div style={{ padding: '40px 56px', maxWidth: 1280, margin: '0 auto' }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 32, fontWeight: 600,
          color: t.text, letterSpacing: '-0.025em', marginBottom: 6,
        }}>{greet}, {firstName}</div>
        <div style={{ fontSize: 14, color: t.text2, marginBottom: 28 }}>
          {loading
            ? 'Loading notebooks…'
            : `${rows.length} notebook${rows.length === 1 ? '' : 's'} · ${totalDocs} document${totalDocs === 1 ? '' : 's'} indexed across your workspace`}
        </div>

        {error && (
          <div style={{
            padding: '10px 14px', borderRadius: 10,
            background: '#FEE2E2', color: '#991B1B', marginBottom: 18, fontSize: 13,
          }}>
            Failed to load notebooks: {error}. Is the backend running on http://localhost:4000?
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginBottom: 28, alignItems: 'center' }}>
          <div style={{
            flex: 1, maxWidth: 460, height: 44, borderRadius: 10,
            background: t.surface, border: `1px solid ${t.border}`,
            display: 'flex', alignItems: 'center', padding: '0 14px', gap: 10,
          }}>
            <Icon name="search" size={17} color={t.text2} />
            <input
              type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notebooks…"
              style={{
                flex: 1, border: 'none', outline: 'none', background: 'transparent',
                fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13.5,
                color: t.text,
              }}
            />
            <span style={{
              fontFamily: 'Geist Mono, monospace', fontSize: 10.5,
              color: t.text3, padding: '3px 6px',
              border: `1px solid ${t.border}`, borderRadius: 4,
            }}>⌘ K</span>
          </div>

          <button onClick={() => setShowModal(true)} style={{
            height: 44, padding: '0 18px', borderRadius: 10,
            background: '#4F46E5', color: '#fff', border: 'none',
            fontFamily: 'Geist, system-ui, sans-serif',
            fontSize: 13.5, fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(79,70,229,0.22)',
            whiteSpace: 'nowrap', flexShrink: 0,
          }}>
            <Icon name="plus" size={16} color="#fff" stroke={2.2} />
            New notebook
          </button>
          <div style={{ flex: 1 }} />
          <button onClick={reload} title="Refresh" style={{
            height: 44, padding: '0 12px', borderRadius: 10,
            background: t.surface, border: `1px solid ${t.border}`, color: t.text2,
            display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer',
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 12.5,
          }}>
            <Icon name="arrow-right" size={14} color={t.text2} style={{ transform: 'rotate(45deg)' }} />
            Refresh
          </button>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: 18,
        }}>
          {filtered.map((row) => {
            const meta = autoAssign(row.project.id); // fallback if accent missing
            const accentKey = row.accentKey ?? meta.accent;
            return (
              <ClickableCard key={row.project.id} onClick={() => onOpen(row.project.id)}>
                <NotebookCard
                  title={row.project.name}
                  description={row.project.description || 'No description provided.'}
                  icon={row.icon}
                  accent={Accents[accentKey]}
                  docCount={row.documentCount}
                  updated={formatRelative(row.project.updatedAt)}
                  status={row.status}
                  mode={mode}
                  width="100%"
                  height={210}
                />
              </ClickableCard>
            );
          })}

          <button onClick={() => setShowModal(true)} style={{
            width: '100%', height: 210,
            background: 'transparent',
            border: `1.5px dashed ${t.border}`,
            borderRadius: 18,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 12,
            color: t.text2, cursor: 'pointer',
            fontFamily: 'Geist, system-ui, sans-serif',
            transition: 'all 200ms',
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 22,
              background: '#EEF0FF',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="plus" size={22} color="#4F46E5" stroke={2} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>Create new notebook</div>
            <div style={{ fontSize: 11.5, color: t.text3, maxWidth: 200, textAlign: 'center' }}>
              Upload files and ask grounded questions
            </div>
          </button>
        </div>

        {!loading && rows.length === 0 && !error && (
          <div style={{
            marginTop: 32, padding: '32px 24px', borderRadius: 16,
            background: t.surface, border: `1px dashed ${t.border}`, textAlign: 'center',
          }}>
            <div style={{
              fontSize: 16, fontWeight: 600, color: t.text, marginBottom: 8,
              fontFamily: 'Geist, system-ui, sans-serif',
            }}>No notebooks yet</div>
            <div style={{ fontSize: 13, color: t.text2, marginBottom: 18 }}>
              Create your first notebook to start organizing company knowledge.
            </div>
            <button onClick={() => setShowModal(true)} style={{
              padding: '10px 18px', borderRadius: 10,
              background: '#4F46E5', color: '#fff', border: 'none', fontWeight: 600,
              cursor: 'pointer', fontFamily: 'Geist, system-ui, sans-serif',
            }}>Create notebook</button>
          </div>
        )}
      </div>

      {showModal && (
        <CreateNotebookModal
          busy={creating}
          onCreate={onCreate}
          onClose={() => (creating ? undefined : setShowModal(false))}
        />
      )}
    </PortalShell>
  );
}

function ClickableCard({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        cursor: 'pointer',
        transform: hover ? 'translateY(-3px)' : 'translateY(0)',
        transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {children}
    </div>
  );
}

function formatRelative(iso: string): string {
  try {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    const min = Math.round(diff / 60000);
    if (min < 1) return 'Just now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.round(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.round(hr / 24);
    if (day < 7) return `${day}d ago`;
    return d.toLocaleDateString();
  } catch {
    return iso;
  }
}
