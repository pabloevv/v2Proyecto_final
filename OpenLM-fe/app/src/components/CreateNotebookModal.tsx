import { useState, type CSSProperties, type ReactNode } from 'react';
import { Accents } from '../theme/tokens.ts';
import { useTheme } from '../context/ThemeContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { Icon } from '../ui/Icon.tsx';
import type { AccentPalette, IconName } from '../types/index.ts';

interface CreatePayload {
  name: string;
  description: string;
  accent: AccentPalette;
  icon: IconName;
  department: string;
}

interface Props {
  onCreate: (payload: CreatePayload) => void;
  onClose: () => void;
  busy?: boolean;
}

const DEPARTMENTS = ['Legal', 'Finance', 'People Ops', 'Engineering', 'Operations', 'Marketing', 'Other'];
const ICONS: IconName[] = ['scale', 'chart', 'users', 'cpu', 'workflow', 'megaphone', 'folder', 'file-text'];

export function CreateNotebookModal({ onCreate, onClose, busy }: Props) {
  const { t } = useTheme();
  const { T } = useLanguage();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState('Legal');
  const [accentKey, setAccentKey] = useState<AccentPalette>('legal');
  const [icon, setIcon] = useState<IconName>('folder');
  const accent = Accents[accentKey];
  const canSubmit = name.trim().length > 0 && !busy;
  const submit = () => {
    if (!canSubmit) return;
    onCreate({
      name: name.trim(),
      description: description.trim() || T.createNotebookModal.defaultDescription,
      accent: accentKey,
      icon,
      department,
    });
  };
  const inputCss: CSSProperties = {
    width: '100%', height: 42,
    border: `1.5px solid ${t.border}`,
    borderRadius: 10,
    background: t.surface,
    padding: '0 14px',
    fontFamily: 'Geist, system-ui, sans-serif',
    fontSize: 14, color: t.text,
    outline: 'none', boxSizing: 'border-box',
  };
  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(7,8,15,0.55)', backdropFilter: 'blur(8px)',
        zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
        animation: 'fadeIn 200ms ease-out',
      }}
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} style={{
        width: '100%', maxWidth: 720,
        background: t.surface, borderRadius: 18,
        boxShadow: '0 30px 80px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.05)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        animation: 'modalIn 250ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}>
        <div style={{
          padding: '24px 28px 20px',
          background: `linear-gradient(135deg, ${accent.hue}18, ${accent.hue}04)`,
          borderBottom: `1px solid ${t.border}`,
          display: 'flex', alignItems: 'center', gap: 16,
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', right: -40, top: -40,
            width: 200, height: 200, borderRadius: '50%',
            background: `radial-gradient(circle, ${accent.glow} 0%, transparent 70%)`,
            pointerEvents: 'none',
          }} />
          <div style={{
            width: 56, height: 56, borderRadius: 14,
            background: accent.soft, border: `1px solid ${accent.hue}33`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative',
          }}>
            <Icon name={icon} size={28} color={accent.hue} stroke={1.8} />
          </div>
          <div style={{ flex: 1, position: 'relative' }}>
            <div style={{
              fontSize: 11, fontWeight: 600, letterSpacing: '0.06em',
              textTransform: 'uppercase', color: accent.text || accent.hue, marginBottom: 4,
            }}>{T.createNotebookModal.newNotebookLabel}</div>
            <div style={{
              fontFamily: 'Geist, system-ui, sans-serif',
              fontSize: 22, fontWeight: 600, color: t.text, letterSpacing: '-0.02em',
            }}>{name || T.createNotebookModal.untitledNotebook}</div>
            <div style={{ fontSize: 12.5, color: t.text2, marginTop: 4 }}>
              {description || T.createNotebookModal.descriptionFallback}
            </div>
          </div>
          <button onClick={onClose} style={{
            position: 'absolute', top: 14, right: 14,
            width: 28, height: 28, borderRadius: 6,
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: t.text2,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon name="x" size={14} />
          </button>
        </div>

        <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Field label={T.createNotebookModal.nameFieldLabel}>
            <input
              autoFocus
              value={name} onChange={(e) => setName(e.target.value)}
              placeholder={T.createNotebookModal.namePlaceholder}
              style={inputCss}
            />
          </Field>
          <Field label={T.createNotebookModal.descFieldLabel}>
            <textarea
              value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder={T.createNotebookModal.descPlaceholder}
              rows={2}
              style={{ ...inputCss, resize: 'vertical', minHeight: 64, padding: '10px 14px' }}
            />
          </Field>
          <Field label={T.createNotebookModal.departmentFieldLabel}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {DEPARTMENTS.map((d) => (
                <button key={d} onClick={() => setDepartment(d)} style={{
                  padding: '6px 12px', borderRadius: 999,
                  background: department === d ? accent.hue : 'transparent',
                  color: department === d ? '#fff' : t.text2,
                  border: `1px solid ${department === d ? accent.hue : t.border}`,
                  fontFamily: 'Geist, system-ui, sans-serif', fontSize: 12, fontWeight: 500,
                  cursor: 'pointer',
                }}>{T.createNotebookModal.departments[d] ?? d}</button>
              ))}
            </div>
          </Field>
          <Field label={T.createNotebookModal.accentFieldLabel}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(Object.entries(Accents) as [AccentPalette, typeof Accents.legal][]).map(([k, a]) => (
                <button key={k} onClick={() => setAccentKey(k)} style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '7px 12px 7px 7px', borderRadius: 999,
                  background: accentKey === k ? a.soft : 'transparent',
                  border: `1.5px solid ${accentKey === k ? a.hue : t.border}`,
                  cursor: 'pointer',
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 12, fontWeight: 500,
                  color: accentKey === k ? (a.text || a.hue) : t.text2,
                }}>
                  <span style={{ width: 18, height: 18, borderRadius: 9, background: a.hue, flexShrink: 0 }} />
                  {T.accentNames[k]}
                </button>
              ))}
            </div>
          </Field>
          <Field label={T.createNotebookModal.iconFieldLabel}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ICONS.map((i) => (
                <button key={i} onClick={() => setIcon(i)} style={{
                  width: 38, height: 38, borderRadius: 9,
                  background: icon === i ? accent.soft : 'transparent',
                  border: `1.5px solid ${icon === i ? accent.hue : t.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', transition: 'all 120ms',
                  color: icon === i ? accent.hue : t.text2,
                }}>
                  <Icon name={i} size={17} />
                </button>
              ))}
            </div>
          </Field>
        </div>

        <div style={{
          padding: '16px 28px',
          borderTop: `1px solid ${t.border}`,
          display: 'flex', alignItems: 'center', gap: 10,
          background: t.muted,
        }}>
          <div style={{ flex: 1, fontSize: 11.5, color: t.text3 }}>
            {T.createNotebookModal.footerNote}
          </div>
          <button onClick={onClose} style={{
            padding: '9px 16px', borderRadius: 8,
            background: 'transparent', border: `1px solid ${t.border}`,
            color: t.text, fontSize: 13, fontWeight: 500, cursor: 'pointer',
            fontFamily: 'Geist, system-ui, sans-serif',
          }}>{T.createNotebookModal.cancel}</button>
          <button onClick={submit} disabled={!canSubmit} style={{
            padding: '9px 18px', borderRadius: 8,
            background: canSubmit ? accent.hue : t.border,
            color: '#fff', border: 'none',
            fontSize: 13, fontWeight: 600, cursor: canSubmit ? 'pointer' : 'default',
            fontFamily: 'Geist, system-ui, sans-serif',
            boxShadow: canSubmit ? `0 4px 12px ${accent.glow}` : 'none',
          }}>{busy ? T.createNotebookModal.creating : T.createNotebookModal.create}</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTheme();
  return (
    <div>
      <div style={{
        fontFamily: 'Geist, system-ui, sans-serif', fontSize: 12, fontWeight: 500,
        color: t.text2, marginBottom: 8, letterSpacing: '0.01em',
      }}>{label}</div>
      {children}
    </div>
  );
}
