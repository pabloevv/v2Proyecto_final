import { useCallback, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { Theme } from '../theme/tokens.ts';
import { Icon } from '../ui/Icon.tsx';
import { MiniSpinner } from '../ui/Spinner.tsx';
import * as api from '../api/client.ts';
import type { BackendDocument, BackendDocumentKind, UploadEntry } from '../types/index.ts';
import type { Translations } from '../i18n/translations.ts';

const STAGES = ['Uploading', 'Extracting', 'Chunking', 'Indexing'] as const;
const ACCEPT_ATTR = '.pdf,.md,.markdown,.mdx,.txt,.docx,.xlsx,.xls,.csv,.png,.jpg,.jpeg,.webp,.gif';
const SUPPORTED_EXTENSIONS = new Set(
  ACCEPT_ATTR.split(',').map((item) => item.trim().toLowerCase()),
);
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);

interface Props {
  projectId: string;
  documents: BackendDocument[];
  onChange: () => void;
}

export function SourcesPanel({ projectId, documents, onChange }: Props) {
  const { t, mode, accent } = useTheme();
  const { T } = useLanguage();
  void mode;
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState<UploadEntry[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageCount = documents.filter((doc) => doc.kind === 'image').length;

  const startUpload = useCallback(async (file: File) => {
    const ext = getExtension(file.name);
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      window.alert(T.sourcesPanel.unsupportedFileType);
      return;
    }
    if (IMAGE_EXTENSIONS.has(ext) && imageCount >= 3) {
      window.alert(T.sourcesPanel.imageLimit);
      return;
    }
    const id = 'u' + Date.now() + Math.random().toString(36).slice(2, 6);
    setUploading((prev) => [...prev, { id, name: file.name, stage: 0, progress: 0 }]);
    try {
      await api.uploadDocument(projectId, file, (pct) => {
        setUploading((prev) => prev.map((u) =>
          u.id === id ? { ...u, progress: pct / 100, stage: pct >= 100 ? 1 : 0 } : u
        ));
      });
      // BE processes synchronously; simulate stage walk during the round-trip
      setUploading((prev) => prev.map((u) =>
        u.id === id ? { ...u, stage: STAGES.length - 1, progress: 1 } : u
      ));
    } catch (err) {
      console.error('Upload failed:', err);
      window.alert(T.sourcesPanel.uploadFailed((err as Error).message));
    } finally {
      setUploading((prev) => prev.filter((u) => u.id !== id));
      onChange();
    }
  }, [imageCount, projectId, onChange, T]);

  const startUrlImport = useCallback(async () => {
    const url = window.prompt(T.sourcesPanel.urlPrompt)?.trim();
    if (!url) return;
    const id = 'u' + Date.now() + Math.random().toString(36).slice(2, 6);
    setUploading((prev) => [...prev, { id, name: url, stage: 1, progress: 0.2 }]);
    try {
      await api.importUrlDocument(projectId, url);
      setUploading((prev) => prev.map((u) =>
        u.id === id ? { ...u, stage: STAGES.length - 1, progress: 1 } : u
      ));
    } catch (err) {
      console.error('URL import failed:', err);
      window.alert(T.sourcesPanel.urlImportFailed((err as Error).message));
    } finally {
      setUploading((prev) => prev.filter((u) => u.id !== id));
      onChange();
    }
  }, [projectId, onChange, T]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    files.forEach((f) => startUpload(f));
  };

  const onPick = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((f) => startUpload(f));
  };

  const onRemove = async (docId: string) => {
    if (!window.confirm(T.sourcesPanel.removeConfirm)) return;
    try {
      await api.deleteDocument(projectId, docId);
      onChange();
    } catch (err) {
      window.alert(T.sourcesPanel.deleteFailed((err as Error).message));
    }
  };

  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${t.border}`,
      borderRadius: 14,
      padding: 16,
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Icon name="folder" size={15} color={accent.hue} />
        <div style={{
          fontSize: 13, fontWeight: 600, color: t.text,
          fontFamily: 'Geist, system-ui, sans-serif',
          letterSpacing: '0.02em', textTransform: 'uppercase',
        }}>{T.sourcesPanel.title}</div>
        <div style={{
          marginLeft: 'auto', fontSize: 11, color: t.text3,
          fontFamily: 'Geist Mono, monospace',
        }}>{documents.length}</div>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: `1.5px dashed ${dragOver ? accent.hue : `${accent.hue}50`}`,
          background: dragOver ? `${accent.hue}10` : `${accent.hue}06`,
          borderRadius: 10,
          padding: '14px 12px',
          display: 'flex', alignItems: 'center', gap: 10,
          cursor: 'pointer',
          transition: 'all 200ms',
          marginBottom: 12,
        }}
      >
        <input
          ref={fileInputRef}
          type="file" accept={ACCEPT_ATTR} multiple
          style={{ display: 'none' }}
          onChange={(e) => { onPick(e.target.files); e.target.value = ''; }}
        />
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: accent.soft,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
          transform: dragOver ? 'translateY(-2px)' : 'translateY(0)',
          transition: 'transform 200ms',
        }}>
          <Icon name="upload" size={16} color={accent.hue} stroke={1.8} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 12.5, fontWeight: 600, color: t.text,
            fontFamily: 'Geist, system-ui, sans-serif',
          }}>
            {dragOver ? T.sourcesPanel.dropActive : T.sourcesPanel.dropDefault}
          </div>
          <div style={{ fontSize: 10.5, color: t.text3, marginTop: 1 }}>
            {T.sourcesPanel.supportedTypes}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button
          onClick={startUrlImport}
          style={{
            flex: 1,
            padding: '9px 12px',
            borderRadius: 9,
            border: `1px solid ${t.border}`,
            background: t.surface,
            color: t.text,
            fontSize: 12,
            fontWeight: 600,
            fontFamily: 'Geist, system-ui, sans-serif',
            cursor: 'pointer',
          }}
        >
          {T.sourcesPanel.importUrl}
        </button>
      </div>

      <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {documents.length === 0 && uploading.length === 0 && (
          <div style={{
            padding: '24px 12px', textAlign: 'center',
            fontSize: 11.5, color: t.text3, lineHeight: 1.5,
            fontFamily: 'Geist, system-ui, sans-serif',
          }}>
            {T.sourcesPanel.noSourcesYet}
          </div>
        )}
        {documents.map((doc) => (
          <SourceRow key={doc.id} doc={doc} projectId={projectId} onRemove={onRemove} onRenamed={onChange} />
        ))}
        {uploading.map((u) => (
          <UploadRow key={u.id} entry={u} />
        ))}
      </div>
    </div>
  );
}

function SourceRow({
  doc, projectId, onRemove, onRenamed,
}: {
  doc: BackendDocument;
  projectId: string;
  onRemove: (id: string) => void;
  onRenamed: () => void;
}) {
  const { t, mode, accent } = useTheme();
  const { T } = useLanguage();
  const tone = Theme[mode];
  void tone;
  const [hover, setHover] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(doc.name);
  const cancelRef = useRef(false);
  const badge = T.sourcesPanel.status[doc.status];
  const badgeColor = doc.status === 'processed' ? '#16A34A'
    : doc.status === 'error' ? '#DC2626'
    : '#F59E0B';
  const descriptor = getDocumentDescriptor(doc, T);

  const beginEdit = () => { setDraft(doc.name); cancelRef.current = false; setEditing(true); };
  const commit = async () => {
    if (!editing) return;
    setEditing(false);
    if (cancelRef.current) return;
    const next = draft.trim();
    if (next.length === 0 || next === doc.name) return;
    try {
      await api.renameDocument(projectId, doc.id, next);
      onRenamed();
    } catch (err) {
      window.alert(T.sourcesPanel.renameFailed((err as Error).message));
    }
  };

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 10px', borderRadius: 8,
        background: hover ? t.muted : 'transparent',
        position: 'relative',
      }}
    >
      <div style={{
        width: 28, height: 28, borderRadius: 6,
        background: accent.soft, border: `1px solid ${accent.hue}33`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Icon name="file-text" size={14} color={accent.hue} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
              else if (e.key === 'Escape') { cancelRef.current = true; e.currentTarget.blur(); }
            }}
            onFocus={(e) => e.currentTarget.select()}
            maxLength={160}
            style={{
              width: '100%', boxSizing: 'border-box',
              fontFamily: 'Geist Mono, monospace', fontSize: 11, fontWeight: 500,
              color: t.text, background: t.surface,
              border: `1px solid ${accent.hue}`, borderRadius: 5,
              padding: '2px 5px', marginBottom: 2, outline: 'none',
            }}
          />
        ) : (
          <div
            onClick={beginEdit}
            title={T.sourcesPanel.clickToRename}
            style={{
              fontFamily: 'Geist Mono, monospace', fontSize: 11, fontWeight: 500,
              color: t.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              marginBottom: 2, cursor: 'text',
            }}
          >{doc.name}</div>
        )}
        <div style={{
          fontSize: 10, color: t.text3,
          fontFamily: 'Geist, system-ui, sans-serif',
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <span>{descriptor}</span>
          <span>·</span>
          <span>{T.sourcesPanel.chunks(doc.chunksCreated)}</span>
          <span>·</span>
          <span style={{ color: badgeColor, fontWeight: 600 }}>{badge}</span>
        </div>
      </div>
      {hover && !editing && (
        <>
          <button
            onClick={beginEdit}
            title={T.sourcesPanel.renameSourceTooltip}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              padding: 4, color: t.text3,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 4,
            }}
          >
            <Icon name="settings" size={13} />
          </button>
          <button
            onClick={() => onRemove(doc.id)}
            title={T.sourcesPanel.removeSourceTooltip}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              padding: 4, color: t.text3,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 4,
            }}
          >
            <Icon name="trash" size={13} />
          </button>
        </>
      )}
    </div>
  );
}

function getExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

function getDocumentDescriptor(doc: BackendDocument, T: Translations): string {
  const count = doc.pageCount || 0;
  const label = getDocumentCountLabel(doc.kind, count, T);
  return `${count} ${label}`;
}

function getDocumentCountLabel(kind: BackendDocumentKind | undefined, count: number, T: Translations): string {
  switch (kind) {
    case 'xlsx':
      return T.sourcesPanel.countLabel.section(count);
    case 'image':
      return T.sourcesPanel.countLabel.image(count);
    case 'url':
    case 'markdown':
    case 'text':
    case 'docx':
      return T.sourcesPanel.countLabel.section(count);
    case 'pdf':
    default:
      return T.sourcesPanel.countLabel.page(count);
  }
}

function UploadRow({ entry }: { entry: UploadEntry }) {
  const { t, accent } = useTheme();
  const { T } = useLanguage();
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      padding: '8px 10px', borderRadius: 8,
      background: t.muted,
      gap: 6,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 28, height: 28, borderRadius: 6,
          background: accent.soft,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <MiniSpinner size={13} color={accent.hue} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontFamily: 'Geist Mono, monospace', fontSize: 11, fontWeight: 500,
            color: t.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            marginBottom: 2,
          }}>{entry.name}</div>
          <div style={{
            fontSize: 10, color: accent.hue, fontWeight: 500,
            fontFamily: 'Geist, system-ui, sans-serif',
          }}>{T.sourcesPanel.stages[Math.min(entry.stage, STAGES.length - 1)]}…</div>
        </div>
      </div>
      <div style={{ height: 3, background: t.border, borderRadius: 2, overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${entry.progress * 100}%`,
          background: accent.hue,
          transition: 'width 120ms linear',
        }} />
      </div>
    </div>
  );
}
