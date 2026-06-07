import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTheme } from '../context/ThemeContext.tsx';
import { Icon } from '../ui/Icon.tsx';
import * as api from '../api/client.ts';
import { readChat, writeChat } from '../data/notebookMeta.ts';
import { SUGGESTED_QUESTIONS, FALLBACK_SUGGESTIONS } from '../data/suggestedQuestions.ts';
import type { AccentPalette, AssistantMessage, BackendDocument, BackendSource, ChatMessage } from '../types/index.ts';

interface Props {
  projectId: string;
  notebookTitle: string;
  accentKey: AccentPalette;
  documents: BackendDocument[];
}

const STEPS = [
  'Searching notebook sources',
  'Finding relevant sections',
  'Checking document evidence',
  'Drafting grounded answer',
];

export function ChatPanel({ projectId, notebookTitle, accentKey, documents }: Props) {
  const { t, accent } = useTheme();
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
      setThinkingStage((s) => Math.min(STEPS.length - 1, s + 1));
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
        content: `I had trouble reaching the answer service. ${(err as Error).message}`,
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

  const suggestions = SUGGESTED_QUESTIONS[accentKey] ?? FALLBACK_SUGGESTIONS;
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
            isOpen={m.role === 'assistant' && m.id === openSourceMessageId}
            onToggleSources={() =>
              setOpenSourceMessageId((curr) => (curr === m.id ? null : m.id))
            }
          />
        ))}
        {pending && (
          <PendingBlock thinkingStage={thinkingStage} streamingText={streamingText} />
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
            Add a source to this notebook before asking questions.
          </InlineNote>
        )}
        {!noDocs && noReady && (
          <InlineNote tone="info">
            <Icon name="clock" size={13} color="#92400E" />
            Documents are still processing. You can ask once they show Ready.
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
              noDocs ? 'Add a source to start asking questions…'
              : pending ? 'Waiting for answer…'
              : `Ask a question about ${notebookTitle}…`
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
              send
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
        }}>Ask anything about {notebookTitle}</div>
        <div style={{ fontSize: 14, color: t.text2, maxWidth: 460, lineHeight: 1.5 }}>
          {hasReady
            ? 'Your answers will cite the specific source sections they came from. Try one of these to get started:'
            : 'Upload and process at least one source to start asking questions.'}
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
  message, documents, isOpen, onToggleSources,
}: {
  message: ChatMessage;
  documents: BackendDocument[];
  isOpen: boolean;
  onToggleSources: () => void;
}) {
  const { t } = useTheme();
  if (message.role === 'user') {
    return (
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <div style={{
          width: 30, height: 30, borderRadius: 15, flexShrink: 0,
          background: 'linear-gradient(135deg, #6366F1, #A855F7)',
          color: '#fff', fontSize: 11, fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'Geist, system-ui, sans-serif',
        }}>YO</div>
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
  return <AssistantBlock message={message} documents={documents} isOpen={isOpen} onToggleSources={onToggleSources} />;
}

function AssistantBlock({
  message, documents, isOpen,
}: {
  message: AssistantMessage;
  documents: BackendDocument[];
  isOpen: boolean;
  onToggleSources: () => void;
}) {
  void isOpen;
  const { t, accent } = useTheme();
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    try { navigator.clipboard.writeText(message.content); } catch { /* ignore */ }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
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
          }}>{message.blocked ? 'No grounded answer' : 'Grounded answer'}</div>
          {!message.blocked && message.sources.length > 0 && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 11, color: t.text3, fontFamily: 'Geist, system-ui, sans-serif',
            }}>
              <Icon name="check" size={11} color="#16A34A" stroke={2.5} />
              From {message.sources.length} source{message.sources.length === 1 ? '' : 's'}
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
              }}>{para}</p>
            ))}

            {!message.blocked && message.sources.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {message.sources.map((src, i) => (
                    <SourceChip key={i} idx={i + 1} src={src} doc={documents.find((d) => d.id === src.documentId)} />
                  ))}
                </div>
              </div>
            )}

            <div style={{
              marginTop: 14, paddingTop: 12,
              borderTop: `1px solid ${t.border}`,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <ActionBtn label={copied ? 'Copied' : 'Copy'} icon={copied ? 'check' : 'quote'} onClick={handleCopy} />
              <div style={{ flex: 1 }} />
              {!message.blocked && (
                <div style={{
                  fontSize: 10.5, color: t.text3,
                  fontFamily: 'Geist Mono, monospace',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <span style={{ color: accent.hue }}>●</span> grounded
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SourceChip({ idx, src, doc }: { idx: number; src: BackendSource; doc: BackendDocument | undefined }) {
  const { t, accent } = useTheme();
  const [open, setOpen] = useState(false);
  const relevance = src.score >= 0.6 ? 'High' : src.score >= 0.4 ? 'Med' : 'Low';
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '6px 10px 6px 6px', borderRadius: 999,
          background: open ? accent.soft : t.muted,
          border: `1px solid ${open ? accent.hue : t.border}`,
          fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 11.5, color: t.text2,
          cursor: 'pointer', maxWidth: 320,
          transition: 'all 120ms',
        }}
      >
        <span style={{
          width: 18, height: 18, borderRadius: 9, flexShrink: 0,
          background: accent.hue, color: '#fff',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 10, fontWeight: 700, fontFamily: 'Geist Mono, monospace',
        }}>{idx}</span>
        <span style={{
          fontFamily: 'Geist Mono, monospace', fontSize: 10.5,
          color: t.text, fontWeight: 500,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{doc?.name || src.documentName}</span>
        <span style={{ color: t.text3 }}>· {src.locationLabel}</span>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, marginTop: 6,
          width: 360, padding: 14, borderRadius: 10,
          background: t.surface, border: `1px solid ${t.border}`,
          boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
          zIndex: 10,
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
          <div style={{
            marginTop: 4, fontSize: 10.5, color: t.text3, fontWeight: 500,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ color: relevance === 'High' ? accent.hue : t.text2, fontWeight: 600 }}>
              {relevance} relevance · score {src.score.toFixed(2)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function PendingBlock({ thinkingStage, streamingText }: { thinkingStage: number; streamingText: string }) {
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
            {STEPS.map((s, i) => {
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
