import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { Icon } from '../ui/Icon.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import * as api from '../api/client.ts';
import { loadFiles, formatRelative, type FileRow } from '../data/aggregate.ts';
import { EmptyState } from './AllNotebooks.tsx';

export function FilesPage() {
  const navigate = useNavigate();
  const { t, accent } = useTheme();
  const { user, signOut } = useSession();
  const [files, setFiles] = useState<FileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadFiles().then(setFiles).catch(() => setFiles([])).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter(({ doc, project }) =>
      doc.name.toLowerCase().includes(q) || project.name.toLowerCase().includes(q));
  }, [files, search]);

  const openFile = (row: FileRow) => {
    if (!row.doc.storedFilename) return;
    const page = row.doc.kind === 'pdf' ? 1 : undefined;
    window.open(api.documentFileUrl(row.project.id, row.doc.id, page), '_blank', 'noopener');
  };

  return (
    <PortalShell active="files" user={user} onSignOut={() => { signOut(); navigate('/login'); }}>
      <div style={{ padding: '40px 56px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 28, fontWeight: 600,
          color: t.text, letterSpacing: '-0.02em', marginBottom: 6,
        }}>Files</div>
        <div style={{ fontSize: 14, color: t.text2, marginBottom: 24 }}>
          {loading ? 'Loading…' : `${files.length} file${files.length === 1 ? '' : 's'} across all notebooks`}
        </div>

        <div style={{
          maxWidth: 460, height: 44, borderRadius: 10, marginBottom: 22,
          background: t.surface, border: `1px solid ${t.border}`,
          display: 'flex', alignItems: 'center', padding: '0 14px', gap: 10,
        }}>
          <Icon name="search" size={17} color={t.text2} />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files or notebooks…"
            style={{
              flex: 1, border: 'none', outline: 'none', background: 'transparent',
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13.5, color: t.text,
            }}
          />
        </div>

        {!loading && files.length === 0 && (
          <EmptyState t={t} title="No files yet" body="Upload sources inside a notebook to see them here." />
        )}

        {filtered.length > 0 && (
          <div style={{ border: `1px solid ${t.border}`, borderRadius: 12, overflow: 'hidden' }}>
            {filtered.map((row, i) => {
              const badgeColor = row.doc.status === 'processed' ? '#16A34A'
                : row.doc.status === 'error' ? '#DC2626' : '#F59E0B';
              return (
                <div key={row.doc.id} style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '12px 16px',
                  borderTop: i === 0 ? 'none' : `1px solid ${t.border}`,
                  background: t.surface,
                }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                    background: accent.soft, border: `1px solid ${accent.hue}33`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon name="file-text" size={16} color={accent.hue} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13.5, fontWeight: 600,
                      color: t.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>{row.doc.name}</div>
                    <div style={{ fontSize: 11.5, color: t.text3, display: 'flex', gap: 8, marginTop: 2 }}>
                      <span style={{ textTransform: 'uppercase' }}>{row.doc.kind || 'file'}</span>
                      <span>·</span>
                      <span>{row.doc.pageCount || 0} sections</span>
                      <span>·</span>
                      <span style={{ color: badgeColor, fontWeight: 600 }}>{row.doc.status}</span>
                      <span>·</span>
                      <span>{formatRelative(row.doc.createdAt)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/notebook/${row.project.id}`)}
                    title="Open notebook"
                    style={{
                      padding: '6px 12px', borderRadius: 8,
                      background: 'transparent', border: `1px solid ${t.border}`,
                      color: t.text2, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                      fontFamily: 'Geist, system-ui, sans-serif',
                      whiteSpace: 'nowrap',
                    }}
                  >{row.project.name}</button>
                  {row.doc.storedFilename && (
                    <button
                      onClick={() => openFile(row)}
                      title="Open file"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '6px 12px', borderRadius: 8,
                        background: accent.hue, color: '#fff', border: 'none',
                        fontSize: 12, fontWeight: 600, cursor: 'pointer',
                        fontFamily: 'Geist, system-ui, sans-serif',
                      }}
                    >
                      Open
                      <Icon name="arrow-right" size={12} color="#fff" style={{ transform: 'rotate(-45deg)' }} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
