import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../context/ThemeContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import { Icon } from '../ui/Icon.tsx';
import * as api from '../api/client.ts';
import { readChat, writeChat, clearChat } from '../data/notebookMeta.ts';
import { getSuggestedQuestions, getFallbackSuggestions } from '../data/suggestedQuestions.ts';
import type { AccentPalette, AssistantMessage, BackendDocument, BackendSource, ChatMessage } from '../types/index.ts';

interface Props {
  projectId: string;
  notebookTitle: string;
  accentKey: AccentPalette;
  documents: BackendDocument[];
}

export function ChatPanel({ projectId, notebookTitle, accentKey, documents }: Props) {
  const { t, accent } = useTheme();
  const { T, lang } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>(() => readChat(projectId));
  const [pending, setPending] = useState(false);
  const [thinkingStage, setThinkingStage] = useState(0);
  const [streamingText, setStreamingText] = useState('');
  const [openSourceMessageId, setOpenSourceMessageId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { writeChat(projectId, messages); }, [projectId, messages]);

  useEffect(() => {
    setMessages(readChat(projectId));
    setOpenSourceMessageId(null);
  }, [projectId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length, streamingText, pending]);

  const readyDocs = documents.filter((d) => d.status === 'processed');
  const noDocs = documents.length === 0;
  const noReady = !noDocs && readyDocs.length === 0;
  const disabled = pending || noDocs || noReady;

  const submit = async (raw?: string) => {
    const q = (raw ?? input).trim();
    if (!q || disabled) return;
    setInput('');
    const userMsg: ChatMessage = { id: 'm' + Date.now(), role: 'user', content: q };
    setMessages((prev) => [...prev, userMsg]);
    setPending(true);
    setThinkingStage(0);
    setStreamingText('');

    const stageTimer = window.setInterval(() => {
      setThinkingStage((s) => Math.min(T.chatPanel.steps.length - 1, s + 1));
    }, 550);

    try {
      const result = await api.askQuestion(projectId, q);
      window.clearInterval(stageTimer);
      await streamReveal(result.answer, setStreamingText);
      const assistantMsg: AssistantMessage = {
        id: 'm' + (Date.now() + 1),
        role: 'assistant',
        content: result.answer,
        sources: result.sources || [],
        blocked: result.status === 'blocked' || result.status === 'error',
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setOpenSourceMessageId(assistantMsg.id);
    } catch (err) {
      window.clearInterval(stageTimer);
      setMessages((prev) => [...prev, {
        id: 'm' + (Date.now() + 1),
        role: 'assistant',
        content: T.chatPanel.errorReachingService((err as Error).message),
        sources: [],
        blocked: true,
      }]);
    } finally {
      setPending(false);
      setStreamingText('');
      setThinkingStage(0);
      inputRef.current?.focus();
    }
  };

  const onKey: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const startNewChat = () => {
    if (pending) return;
    if (messages.length > 0 && !window.confirm(T.chatPanel.clearChatConfirm)) return;
    clearChat(projectId);
    setMessages([]);
    setOpenSourceMessageId(null);
    setStreamingText('');
    inputRef.current?.focus();
  };

  const suggestions = getSuggestedQuestions(lang)[accentKey] ?? getFallbackSuggestions(lang);
  const empty = messages.length === 0 && !pending;

  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${t.border}`,
      borderRadius: 14,
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
      minHeight: 0,
    }}>
      {!empty && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
          padding: '10px 16px', borderBottom: `1px solid ${t.border}`,
          background: t.surface, flexShrink: 0,
        }}>
          <button
            onClick={startNewChat}
            disabled={pending}
            title={T.chatPanel.newChat}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', borderRadius: 8,
              border: `1px solid ${t.border}`, background: t.surface,
              fontFamily: 'Geist, system-ui, sans-serif',
              fontSize: 12, fontWeight: 500, color: t.text2,
              cursor: pending ? 'default' : 'pointer', opacity: pending ? 0.5 : 1,
              transition: 'all 120ms',
            }}
          >
            <Icon name="plus" size={13} color={t.text2} stroke={2.2} />
            {T.chatPanel.newChat}
          </button>
        </div>
      )}
      <div ref={scrollRef} style={{
        flex: 1, overflow: 'auto', padding: empty ? 0 : '28px 32px',
        display: 'flex', flexDirection: 'column', gap: 24,
        minHeight: 0,
      }}>
        {empty && (
          <EmptyChat
            notebookTitle={notebookTitle}
            suggestions={suggestions}
            hasReady={readyDocs.length > 0}
            onPick={(s) => submit(s)}
          />
        )}
        {messages.map((m) => (
          <MessageBlock
            key={m.id}
            message={m}
            documents={documents}
            projectId={projectId}
            isOpen={m.role === 'assistant' && m.id === openSourceMessageId}
            onToggleSources={() =>
              setOpenSourceMessageId((curr) => (curr === m.id ? null : m.id))
            }
          />
        ))}
        {pending && (
          <PendingBlock thinkingStage={thinkingStage} streamingText={streamingText} steps={T.chatPanel.steps} />
        )}
      </div>

      <div style={{
        borderTop: `1px solid ${t.border}`,
        padding: '16px 20px 18px',
        background: t.surface,
      }}>
        {noDocs && (
          <InlineNote tone="warn">
            <Icon name="file-text" size={13} color="#92400E" />
            {T.chatPanel.addSourceNote}
          </InlineNote>
        )}
        {!noDocs && noReady && (
          <InlineNote tone="info">
            <Icon name="clock" size={13} color="#92400E" />
            {T.chatPanel.stillProcessingNote}
          </InlineNote>
        )}
        <div style={{
          display: 'flex', alignItems: 'flex-end', gap: 10,
          padding: 12, borderRadius: 12,
          border: `1.5px solid ${input ? accent.hue : t.border}`,
          background: disabled ? t.muted : t.surface,
          boxShadow: input ? `0 0 0 4px ${accent.hue}12` : 'none',
          transition: 'all 150ms',
        }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            disabled={disabled}
            placeholder={
              noDocs ? T.chatPanel.placeholderNoDocs
              : pending ? T.chatPanel.placeholderWaiting
              : T.chatPanel.placeholderAsk(notebookTitle)
            }
            rows={1}
            style={{
              flex: 1,
              minHeight: 24, maxHeight: 140,
              border: 'none', outline: 'none', resize: 'none',
              background: 'transparent',
              fontFamily: 'Geist, system-ui, sans-serif',
              fontSize: 14, lineHeight: 1.55,
              color: t.text,
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 2 }}>
            <div style={{
              fontSize: 10.5, color: t.text3, marginRight: 4,
              display: 'flex', alignItems: 'center', gap: 4,
            }}>
              <span style={{
                padding: '2px 5px', borderRadius: 4,
                border: `1px solid ${t.border}`,
                fontFamily: 'Geist Mono, monospace', fontSize: 9.5,
              }}>↵</span>
              {T.chatPanel.sendHint}
            </div>
            <button
              onClick={() => submit()}
              disabled={disabled || !input.trim()}
              style={{
                width: 36, height: 36, borderRadius: 8,
                background: input && !disabled ? accent.hue : t.border,
                color: '#fff', border: 'none',
                cursor: input && !disabled ? 'pointer' : 'default',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 150ms',
              }}
            >
              <Icon name="arrow-up" size={16} color="#fff" stroke={2.2} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InlineNote({ children, tone }: { children: ReactNode; tone: 'warn' | 'info' }) {
  const palette = tone === 'warn'
    ? { bg: '#FEF3C7', fg: '#92400E' }
    : { bg: '#DBEAFE', fg: '#1E40AF' };
  return (
    <div style={{
      marginBottom: 10, padding: '8px 12px', borderRadius: 8,
      background: palette.bg, color: palette.fg,
      fontSize: 12, display: 'flex', alignItems: 'center', gap: 8,
      fontFamily: 'Geist, system-ui, sans-serif',
    }}>
      {children}
    </div>
  );
}

function EmptyChat({
  notebookTitle, suggestions, hasReady, onPick,
}: {
  notebookTitle: string;
  suggestions: string[];
  hasReady: boolean;
  onPick: (s: string) => void;
}) {
  const { t, accent } = useTheme();
  const { T } = useLanguage();
  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '48px 40px', gap: 18, textAlign: 'center',
    }}>
      <div style={{
        width: 64, height: 64, borderRadius: 16,
        background: accent.soft,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: `0 8px 32px ${accent.glow}`,
      }}>
        <Icon name="sparkle" size={28} color={accent.hue} stroke={1.5} />
      </div>
      <div>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 22, fontWeight: 600, color: t.text, letterSpacing: '-0.02em',
          marginBottom: 8,
        }}>{T.chatPanel.askAnything(notebookTitle)}</div>
        <div style={{ fontSize: 14, color: t.text2, maxWidth: 460, lineHeight: 1.5 }}>
          {hasReady ? T.chatPanel.introReady : T.chatPanel.introNotReady}
        </div>
      </div>
      {hasReady && suggestions.length > 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 8,
          width: '100%', maxWidth: 520, marginTop: 8,
        }}>
          {suggestions.slice(0, 4).map((s, i) => (
            <button key={i} onClick={() => onPick(s)} style={{
              padding: '12px 16px', borderRadius: 10,
              border: `1px solid ${t.border}`,
              background: t.surface,
              fontFamily: 'Geist, system-ui, sans-serif',
              fontSize: 13.5, color: t.text, textAlign: 'left',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 10,
              transition: 'all 150ms',
            }}>
              <Icon name="arrow-up" size={14} color={accent.hue} style={{ transform: 'rotate(45deg)' }} />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageBlock({
  message, documents, projectId, isOpen, onToggleSources,
}: {
  message: ChatMessage;
  documents: BackendDocument[];
  projectId: string;
  isOpen: boolean;
  onToggleSources: () => void;
}) {
  const { t } = useTheme();
  const { T } = useLanguage();
  const { user } = useSession();
  if (message.role === 'user') {
    const initials = user?.name
      ? user.name.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase()
      : T.chatPanel.youAvatar;
    return (
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <div style={{
          width: 30, height: 30, borderRadius: 15, flexShrink: 0,
          background: 'linear-gradient(135deg, #6366F1, #A855F7)',
          color: '#fff', fontSize: 11, fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'Geist, system-ui, sans-serif',
        }}>{initials}</div>
        <div style={{ flex: 1, paddingTop: 5 }}>
          <div style={{
            fontFamily: 'Geist, system-ui, sans-serif',
            fontSize: 16, fontWeight: 500, color: t.text, lineHeight: 1.45,
            letterSpacing: '-0.01em',
          }}>{message.content}</div>
        </div>
      </div>
    );
  }
  return <AssistantBlock message={message} documents={documents} projectId={projectId} isOpen={isOpen} onToggleSources={onToggleSources} />;
}

function AssistantBlock({
  message, documents, projectId, isOpen,
}: {
  message: AssistantMessage;
  documents: BackendDocument[];
  projectId: string;
  isOpen: boolean;
  onToggleSources: () => void;
}) {
  void isOpen;
  const { t, accent } = useTheme();
  const { T } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const handleCopy = () => {
    try { navigator.clipboard.writeText(message.content); } catch { /* ignore */ }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  // Clicking an inline [Source N] citation opens that source's chip popover.
  const onCite = (n: number) => {
    if (n >= 1 && n <= message.sources.length) setOpenIdx((c) => (c === n - 1 ? null : n - 1));
  };
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <div style={{
        width: 30, height: 30, borderRadius: 8, flexShrink: 0,
        background: accent.hue,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name="sparkle" size={15} color="#fff" stroke={2} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <div style={{
            fontFamily: 'Geist, system-ui, sans-serif',
            fontSize: 11.5, fontWeight: 600, color: accent.hue,
            letterSpacing: '0.06em', textTransform: 'uppercase',
          }}>{message.blocked ? T.chatPanel.noGroundedAnswer : T.chatPanel.groundedAnswer}</div>
          {!message.blocked && message.sources.length > 0 && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 11, color: t.text3, fontFamily: 'Geist, system-ui, sans-serif',
            }}>
              <Icon name="check" size={11} color="#16A34A" stroke={2.5} />
              {T.chatPanel.fromSources(message.sources.length)}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 14 }}>
          <div style={{
            width: 3, borderRadius: 2,
            background: `linear-gradient(180deg, ${accent.hue}, ${accent.hue}66)`,
            flexShrink: 0,
          }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            {message.content.split('\n\n').map((para, i) => (
              <p key={i} style={{
                fontFamily: 'Geist, system-ui, sans-serif',
                fontSize: 15, lineHeight: 1.65, color: t.text,
                margin: '0 0 12px',
              }}>{renderWithCitations(para, accent.hue, onCite, T.chatPanel.viewSource)}</p>
            ))}

            {!message.blocked && message.sources.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {message.sources.map((src, i) => (
                    <SourceChip
                      key={i}
                      idx={i + 1}
                      src={src}
                      doc={documents.find((d) => d.id === src.documentId)}
                      projectId={projectId}
                      open={openIdx === i}
                      onToggle={() => setOpenIdx((c) => (c === i ? null : i))}
                    />
                  ))}
                </div>
              </div>
            )}

            <div style={{
              marginTop: 14, paddingTop: 12,
              borderTop: `1px solid ${t.border}`,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <ActionBtn label={copied ? T.chatPanel.copied : T.chatPanel.copy} icon={copied ? 'check' : 'quote'} onClick={handleCopy} />
              <div style={{ flex: 1 }} />
              {!message.blocked && (
                <div style={{
                  fontSize: 10.5, color: t.text3,
                  fontFamily: 'Geist Mono, monospace',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <span style={{ color: accent.hue }}>●</span> {T.chatPanel.groundedTag}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Render answer text, turning [Source N - ...] / [Fuente N ...] tokens into
   colored, clickable citations that open the matching source. */
function renderWithCitations(
  text: string,
  accentHue: string,
  onCite: (n: number) => void,
  viewSourceLabel: string,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /\[\s*(?:source|fuente)\s*(\d+)[^\]]*\]/gi;
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const n = parseInt(m[1], 10);
    nodes.push(
      <span
        key={`cite-${key++}`}
        onClick={() => onCite(n)}
        title={viewSourceLabel}
        style={{
          color: accentHue, fontWeight: 600, cursor: 'pointer',
          borderBottom: `1px dotted ${accentHue}`, padding: '0 1px',
          whiteSpace: 'nowrap',
        }}
      >{m[0]}</span>,
    );
    last = re.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function SourceChip({
  idx, src, doc, projectId, open, onToggle,
}: {
  idx: number;
  src: BackendSource;
  doc: BackendDocument | undefined;
  projectId: string;
  open: boolean;
  onToggle: () => void;
}) {
  const { t, accent } = useTheme();
  const { T } = useLanguage();
  const btnRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const relevance = src.score >= 0.6 ? T.chatPanel.relevance.high : src.score >= 0.4 ? T.chatPanel.relevance.med : T.chatPanel.relevance.low;
  const canOpenFile = !!doc?.storedFilename;
  const openFile = () => {
    const page = doc?.kind === 'pdf' ? src.pageNumber : undefined;
    window.open(api.documentFileUrl(projectId, src.documentId, page), '_blank', 'noopener');
  };

  // Position the popover in a body-level portal so the chat's overflow can't
  // clip it. Flip above the chip when there isn't room below.
  useLayoutEffect(() => {
    if (!open || !btnRef.current) { setCoords(null); return; }
    const r = btnRef.current.getBoundingClientRect();
    const W = 380, MAXH = 320, M = 8;
    const left = Math.max(M, Math.min(r.left, window.innerWidth - W - M));
    const spaceBelow = window.innerHeight - r.bottom;
    if (spaceBelow >= MAXH || spaceBelow >= r.top) {
      setCoords({ left, top: r.bottom + 6 });
    } else {
      setCoords({ left, bottom: window.innerHeight - r.top + 6 });
    }
  }, [open]);

  // Close on scroll (capture catches the inner chat scroll) or resize, so the
  // fixed popover never drifts away from its chip.
  useEffect(() => {
    if (!open) return;
    const close = () => onToggle();
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open, onToggle]);

  return (
    <div style={{ position: 'relative' }}>
      <button
        ref={btnRef}
        onClick={onToggle}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '6px 10px 6px 6px', borderRadius: 999,
          background: open ? accent.hue : accent.soft,
          border: `1px solid ${accent.hue}`,
          fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 11.5, color: open ? '#fff' : accent.hue,
          cursor: 'pointer', maxWidth: 320,
          transition: 'all 120ms',
        }}
      >
        <span style={{
          width: 18, height: 18, borderRadius: 9, flexShrink: 0,
          background: open ? '#fff' : accent.hue, color: open ? accent.hue : '#fff',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 10, fontWeight: 700, fontFamily: 'Geist Mono, monospace',
        }}>{idx}</span>
        <span style={{
          fontFamily: 'Geist Mono, monospace', fontSize: 10.5,
          color: open ? '#fff' : accent.hue, fontWeight: 600,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{doc?.name || src.documentName}</span>
        <span style={{ color: open ? '#ffffffcc' : `${accent.hue}aa` }}>· {src.locationLabel}</span>
      </button>
      {open && coords && createPortal(
        <>
          <div
            onClick={onToggle}
            style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'transparent' }}
          />
          <div style={{
            position: 'fixed', left: coords.left,
            ...(coords.top !== undefined ? { top: coords.top } : { bottom: coords.bottom }),
            width: 380, maxHeight: 320, overflow: 'auto',
            padding: 14, borderRadius: 10,
            background: t.surface, border: `1px solid ${accent.hue}55`,
            boxShadow: '0 12px 32px rgba(0,0,0,0.22)',
            zIndex: 9999,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Icon name="file-text" size={12} color={accent.hue} />
              <span style={{
                fontFamily: 'Geist Mono, monospace', fontSize: 11,
                color: t.text, fontWeight: 500,
                flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>{doc?.name || src.documentName}</span>
              <span style={{ fontSize: 10, color: t.text3 }}>{src.locationLabel}</span>
            </div>

            {src.content ? (
              <div style={{
                fontFamily: 'Geist, system-ui, sans-serif',
                fontSize: 12, lineHeight: 1.55, color: t.text2,
                maxHeight: 180, overflow: 'auto', whiteSpace: 'pre-wrap',
                padding: '8px 10px', borderRadius: 8, background: t.muted,
                borderLeft: `2px solid ${accent.hue}`,
              }}>{src.content}</div>
            ) : (
              <div style={{ fontSize: 11.5, color: t.text3, fontStyle: 'italic' }}>
                {T.chatPanel.cachedNotAvailable}
              </div>
            )}

            <div style={{
              marginTop: 10, display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{
                fontSize: 10.5, fontWeight: 600,
                color: relevance === T.chatPanel.relevance.high ? accent.hue : t.text2,
              }}>
                {T.chatPanel.relevanceLine(relevance, src.score.toFixed(2))}
              </span>
              <div style={{ flex: 1 }} />
              {canOpenFile && (
                <button
                  onClick={openFile}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '5px 10px', borderRadius: 7,
                    background: accent.hue, color: '#fff', border: 'none',
                    fontFamily: 'Geist, system-ui, sans-serif',
                    fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  <Icon name="file-text" size={11} color="#fff" />
                  {doc?.kind === 'pdf' ? T.chatPanel.openLocation(src.locationLabel) : T.chatPanel.openFile}
                  <Icon name="arrow-right" size={11} color="#fff" style={{ transform: 'rotate(-45deg)' }} />
                </button>
              )}
            </div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}

function PendingBlock({ thinkingStage, streamingText, steps }: { thinkingStage: number; streamingText: string; steps: readonly string[] }) {
  const { t, accent } = useTheme();
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <div style={{
        width: 30, height: 30, borderRadius: 8, flexShrink: 0,
        background: accent.hue,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'pulse 1.6s ease-in-out infinite',
      }}>
        <Icon name="sparkle" size={15} color="#fff" stroke={2} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {!streamingText && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {steps.map((s, i) => {
              const isDone = i < thinkingStage;
              const isActive = i === thinkingStage;
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  opacity: i > thinkingStage ? 0.4 : 1,
                }}>
                  <div style={{
                    width: 18, height: 18, borderRadius: 9,
                    background: isDone ? accent.hue : (isActive ? `${accent.hue}22` : t.muted),
                    border: isActive ? `2px solid ${accent.hue}` : `1px solid ${t.border}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {isDone && <Icon name="check" size={10} color="#fff" stroke={3} />}
                    {isActive && !isDone && (
                      <div style={{ width: 5, height: 5, borderRadius: 3, background: accent.hue }} />
                    )}
                  </div>
                  <div style={{
                    fontSize: 13, color: isDone ? t.text2 : t.text,
                    fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 500,
                  }}>{s}{isActive ? '…' : ''}</div>
                </div>
              );
            })}
          </div>
        )}
        {streamingText && (
          <div style={{ display: 'flex', gap: 14 }}>
            <div style={{
              width: 3, borderRadius: 2,
              background: `linear-gradient(180deg, ${accent.hue}, ${accent.hue}66)`,
              flexShrink: 0,
            }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {streamingText.split('\n\n').map((para, i, arr) => (
                <p key={i} style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 15, lineHeight: 1.65, color: t.text,
                  margin: '0 0 12px',
                }}>
                  {para}
                  {i === arr.length - 1 && <BlinkCursor />}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BlinkCursor() {
  const { accent } = useTheme();
  return (
    <span style={{
      display: 'inline-block', width: 8, height: 16, marginLeft: 2,
      background: accent.hue, verticalAlign: 'middle',
      animation: 'blink 1s steps(1) infinite',
    }} />
  );
}

function ActionBtn({ label, icon, onClick }: { label: string; icon: 'check' | 'quote' | 'sparkle' | 'arrow-right'; onClick?: () => void }) {
  const { t } = useTheme();
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        padding: '6px 10px', borderRadius: 7,
        background: hover ? t.muted : 'transparent',
        border: 'none',
        fontSize: 11.5, fontWeight: 500, color: t.text2,
        fontFamily: 'Geist, system-ui, sans-serif',
        display: 'inline-flex', alignItems: 'center', gap: 5,
        cursor: 'pointer',
      }}
    >
      <Icon name={icon} size={12} color={t.text2} />
      {label}
    </button>
  );
}

function streamReveal(full: string, setter: (s: string) => void): Promise<void> {
  return new Promise((resolve) => {
    if (!full) { setter(''); resolve(); return; }
    const total = full.length;
    const CHUNKS = 6;
    const CHUNK_MS = 180;
    let chunk = 0;
    const reveal = () => {
      chunk++;
      const frac = Math.min(1, chunk / CHUNKS);
      setter(full.slice(0, Math.floor(frac * total)));
      if (chunk >= CHUNKS) { setter(full); resolve(); }
      else window.setTimeout(reveal, CHUNK_MS);
    };
    window.setTimeout(reveal, 60);
  });
}
