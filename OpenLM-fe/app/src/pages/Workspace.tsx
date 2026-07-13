import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { SourcesPanel } from '../components/SourcesPanel.tsx';
import { ChatPanel } from '../components/ChatPanel.tsx';
import { NotebookBackground } from '../ui/NotebookBackground.tsx';
import { Icon } from '../ui/Icon.tsx';
import { StatusPill } from '../ui/StatusPill.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import * as api from '../api/client.ts';
import { getMeta, readChat } from '../data/notebookMeta.ts';
import type { BackendDocument, BackendProject, UiStatus } from '../types/index.ts';

export function WorkspacePage() {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { t, mode, accent, setAccent } = useTheme();
  const { T } = useLanguage();
  const { user, signOut } = useSession();

  const [project, setProject] = useState<BackendProject | null>(null);
  const [documents, setDocuments] = useState<BackendDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const cancelEditRef = useRef(false);

  const meta = useMemo(() => getMeta(projectId), [projectId]);

  const beginEditName = useCallback(() => {
    if (!project) return;
    setNameDraft(project.name);
    cancelEditRef.current = false;
    setEditingName(true);
  }, [project]);

  const commitName = useCallback(async () => {
    if (!editingName) return;
    setEditingName(false);
    if (cancelEditRef.current) return;
    const next = nameDraft.trim();
    if (!project || next.length === 0 || next === project.name) return;
    const prev = project;
    setProject({ ...project, name: next }); // optimistic
    try {
      const updated = await api.updateProject(projectId, { name: next });
      setProject(updated);
    } catch (err) {
      setProject(prev); // rollback
      setError((err as Error).message);
    }
  }, [editingName, nameDraft, project, projectId]);

  useEffect(() => {
    setAccent(meta.accent);
  }, [meta.accent, setAccent]);

  const reload = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const [p, docs] = await Promise.all([
        api.getProject(projectId),
        api.listDocuments(projectId),
      ]);
      setProject(p);
      setDocuments(docs);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { reload(); }, [reload]);

  // poll while any document is processing
  useEffect(() => {
    const stillProcessing = documents.some((d) => d.status === 'processing');
    if (!stillProcessing) return;
    const id = window.setInterval(reload, 2500);
    return () => window.clearInterval(id);
  }, [documents, reload]);

  if (!projectId) return null;

  const status: UiStatus = documents.length === 0
    ? 'Empty'
    : documents.every((d) => d.status === 'processed') ? 'Ready'
    : documents.some((d) => d.status === 'error') ? 'Failed'
    : 'Processing';

  const sectionCount = documents.reduce((acc, d) => acc + (d.pageCount || 0), 0);

  const chatMessages = readChat(projectId);
  const recentQs = chatMessages.filter((m) => m.role === 'user').slice(-4).reverse();

  const breadcrumb = (
    <div>
      {recentQs.length === 0 && (
        <div style={{
          padding: '0 10px', fontSize: 11.5, color: t.text3, lineHeight: 1.4, fontStyle: 'italic',
        }}>{T.workspace.recentQuestionsPlaceholder}</div>
      )}
      {recentQs.map((m) => (
        <div key={m.id} style={{
          padding: '7px 10px', marginBottom: 2, borderRadius: 6,
          fontSize: 12, color: t.text2,
          fontFamily: 'Geist, system-ui, sans-serif',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <Icon name="quote" size={12} color={t.text3} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.content}</span>
        </div>
      ))}
    </div>
  );

  return (
    <PortalShell
      active="notebooks"
      user={user}
      onBack={() => navigate('/dashboard')}
      breadcrumb={breadcrumb}
      onSignOut={() => { signOut(); navigate('/login'); }}
    >
      <NotebookBackground accent={accent} mode={mode} intensity={0.55} />
      <div style={{
        position: 'relative', padding: '28px 40px', flex: 1,
        display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <button onClick={() => navigate('/dashboard')} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 10px', borderRadius: 7,
            background: 'transparent', border: `1px solid ${t.border}`,
            color: t.text2, fontSize: 12,
            fontFamily: 'Geist, system-ui, sans-serif',
            fontWeight: 500, cursor: 'pointer',
          }}>
            <Icon name="arrow-right" size={13} color={t.text2} style={{ transform: 'rotate(180deg)' }} />
            {T.workspace.dashboard}
          </button>
          <div style={{ color: t.text3, fontSize: 12, fontFamily: 'Geist Mono, monospace' }}>/</div>
          <div style={{
            width: 36, height: 36, borderRadius: 9,
            background: accent.soft, border: `1px solid ${accent.hue}33`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon name={meta.icon} size={18} color={accent.hue} stroke={1.8} />
          </div>
          <div>
            {editingName ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
                  else if (e.key === 'Escape') { cancelEditRef.current = true; e.currentTarget.blur(); }
                }}
                onFocus={(e) => e.currentTarget.select()}
                maxLength={120}
                style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 18, fontWeight: 600, color: t.text, letterSpacing: '-0.015em',
                  background: t.muted, border: `1px solid ${accent.hue}`,
                  borderRadius: 6, padding: '1px 6px', margin: '-2px -7px',
                  outline: 'none', width: 'auto', minWidth: 220,
                }}
              />
            ) : (
              <div
                onClick={project ? beginEditName : undefined}
                title={project ? T.workspace.renameTooltip : undefined}
                style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 18, fontWeight: 600, color: t.text, letterSpacing: '-0.015em',
                  cursor: project ? 'text' : 'default',
                  borderRadius: 6, padding: '1px 6px', margin: '-2px -7px',
                  display: 'inline-block',
                }}
              >{project?.name ?? T.workspace.loadingName}</div>
            )}
            <div style={{ fontSize: 11.5, color: t.text2 }}>
              {T.workspace.documentsIndexed(documents.length, sectionCount)}
            </div>
          </div>
          <div style={{ flex: 1 }} />
          <StatusPill status={status} mode={mode} />
        </div>

        {error && (
          <div style={{
            padding: '10px 14px', borderRadius: 10,
            background: '#FEE2E2', color: '#991B1B', marginBottom: 18, fontSize: 13,
          }}>
            {error}
          </div>
        )}

        {loading && !project ? (
          <div style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: t.text2, fontSize: 13,
          }}>
            {T.workspace.loadingNotebook}
          </div>
        ) : (
          <div style={{
            flex: 1, display: 'grid',
            gridTemplateColumns: '320px 1fr', gap: 18,
            minHeight: 0,
          }}>
            <SourcesPanel projectId={projectId} documents={documents} onChange={reload} />
            <ChatPanel
              projectId={projectId}
              notebookTitle={project?.name ?? T.workspace.notebookFallback}
              accentKey={meta.accent}
              documents={documents}
            />
          </div>
        )}
      </div>
    </PortalShell>
  );
}
