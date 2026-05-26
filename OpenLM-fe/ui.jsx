// ui.jsx — shared visual components for the OpenLM product film
// All values follow the spec's enterprise palette + an indigo Legal accent.

// ── theme tokens ────────────────────────────────────────────────────────────
const Theme = {
  light: {
    bg:        '#F7F8FA',
    surface:   '#FFFFFF',
    muted:     '#F1F3F6',
    border:    '#E5E7EB',
    text:      '#111827',
    text2:     '#6B7280',
    text3:     '#9CA3AF',
    success:   '#16A34A',
    warning:   '#F59E0B',
    error:     '#DC2626',
    info:      '#2563EB',
  },
  dark: {
    bg:        '#0B1120',
    surface:   '#111827',
    muted:     '#1F2937',
    border:    '#374151',
    text:      '#F9FAFB',
    text2:     '#9CA3AF',
    text3:     '#6B7280',
    success:   '#22C55E',
    warning:   '#FBBF24',
    error:     '#F87171',
    info:      '#60A5FA',
  },
};

// notebook accent palettes
const Accents = {
  legal:    { name: 'Legal Compliance',  hue: '#4F46E5', soft: '#EEF0FF', text: '#3730A3', glow: 'rgba(79,70,229,0.35)' },
  finance:  { name: 'Finance',           hue: '#059669', soft: '#ECFDF5', text: '#065F46', glow: 'rgba(5,150,105,0.35)' },
  hr:       { name: 'People & Culture',  hue: '#7C3AED', soft: '#F5F3FF', text: '#5B21B6', glow: 'rgba(124,58,237,0.35)' },
  eng:      { name: 'Engineering',       hue: '#0891B2', soft: '#ECFEFF', text: '#155E75', glow: 'rgba(8,145,178,0.35)' },
  ops:      { name: 'Operations',        hue: '#D97706', soft: '#FFFBEB', text: '#92400E', glow: 'rgba(217,119,6,0.35)' },
  marketing:{ name: 'Marketing',         hue: '#DB2777', soft: '#FDF2F8', text: '#9D174D', glow: 'rgba(219,39,119,0.35)' },
};

// ── ThemeContext: provides current { mode, t, accent } to everything ────────
const ThemeContext = React.createContext({ mode: 'light', t: Theme.light, accent: Accents.legal });
const useTheme = () => React.useContext(ThemeContext);

// ── Icons (24×24 stroke 1.5 grid, currentColor) ─────────────────────────────
const Icon = ({ name, size = 18, stroke = 1.5, color = 'currentColor', style }) => {
  const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
    stroke: color, strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round',
    style: { display: 'block', flexShrink: 0, ...style } };
  switch (name) {
    case 'search':
      return <svg {...props}><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>;
    case 'plus':
      return <svg {...props}><path d="M12 5v14M5 12h14"/></svg>;
    case 'arrow-up':
      return <svg {...props}><path d="M12 19V5M5 12l7-7 7 7"/></svg>;
    case 'arrow-right':
      return <svg {...props}><path d="M5 12h14M13 5l7 7-7 7"/></svg>;
    case 'check':
      return <svg {...props}><path d="M4 12l5 5L20 6"/></svg>;
    case 'lock':
      return <svg {...props}><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>;
    case 'mail':
      return <svg {...props}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>;
    case 'sparkle':
      return <svg {...props}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/></svg>;
    case 'upload':
      return <svg {...props}><path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3"/></svg>;
    case 'file':
      return <svg {...props}><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/><path d="M14 3v5h5"/></svg>;
    case 'file-text':
      return <svg {...props}><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>;
    case 'folder':
      return <svg {...props}><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>;
    case 'scale':
      return <svg {...props}><path d="M12 4v16M6 4h12M5 19h4M15 19h4"/><path d="M9 12L6 6 3 12a3 3 0 006 0zM21 12l-3-6-3 6a3 3 0 006 0z"/></svg>;
    case 'chart':
      return <svg {...props}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>;
    case 'users':
      return <svg {...props}><path d="M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>;
    case 'cpu':
      return <svg {...props}><rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/></svg>;
    case 'workflow':
      return <svg {...props}><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M9 6h6a3 3 0 013 3v6"/></svg>;
    case 'megaphone':
      return <svg {...props}><path d="M3 11v2a2 2 0 002 2h2l8 4V5L7 9H5a2 2 0 00-2 2zM21 8a4 4 0 010 8"/></svg>;
    case 'sun':
      return <svg {...props}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>;
    case 'moon':
      return <svg {...props}><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>;
    case 'dots':
      return <svg {...props}><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>;
    case 'home':
      return <svg {...props}><path d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h12a1 1 0 001-1V10"/></svg>;
    case 'clock':
      return <svg {...props}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>;
    case 'settings':
      return <svg {...props}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06A1.6 1.6 0 0015 19.4a1.6 1.6 0 00-1 1.46V21a2 2 0 11-4 0v-.1A1.6 1.6 0 009 19.4a1.6 1.6 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.6 1.6 0 004.6 15a1.6 1.6 0 00-1.46-1H3a2 2 0 110-4h.1A1.6 1.6 0 004.6 9a1.6 1.6 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.6 1.6 0 009 4.6a1.6 1.6 0 001-1.46V3a2 2 0 114 0v.1A1.6 1.6 0 0015 4.6a1.6 1.6 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.6 1.6 0 0019.4 9a1.6 1.6 0 001.46 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z"/></svg>;
    case 'quote':
      return <svg {...props}><path d="M7 11H4a1 1 0 01-1-1V7a3 3 0 013-3M17 11h-3a1 1 0 01-1-1V7a3 3 0 013-3M3 11v3a3 3 0 003 3h1M13 11v3a3 3 0 003 3h1"/></svg>;
    default:
      return null;
  }
};

// ── OpenLM wordmark ─────────────────────────────────────────────────────────
// A stacked "notebook" glyph (two leaves) + clean wordmark.
function OpenLMGlyph({ size = 28, color = 'currentColor', accent = '#4F46E5' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ display: 'block' }}>
      <rect x="3" y="5" width="12" height="22" rx="2" stroke={color} strokeWidth="1.8"/>
      <rect x="17" y="5" width="12" height="22" rx="2" fill={accent}/>
      <path d="M21 11h4M21 15h4M21 19h2" stroke="white" strokeWidth="1.4" strokeLinecap="round"/>
      <path d="M7 11h4M7 15h4M7 19h2" stroke={color} strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  );
}

function OpenLMWordmark({ size = 32, color = 'currentColor', accent = '#4F46E5', gap = 12 }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap, color }}>
      <OpenLMGlyph size={size} color={color} accent={accent}/>
      <span style={{
        fontFamily: 'Geist, system-ui, sans-serif',
        fontWeight: 600,
        fontSize: size * 0.95,
        letterSpacing: '-0.025em',
        lineHeight: 1,
      }}>
        Open<span style={{ color: accent }}>LM</span>
      </span>
    </div>
  );
}

// ── BrowserChrome: window frame with traffic lights + url ───────────────────
function BrowserChrome({ url = 'app.openlm.co', children, width = 1600, height = 980, mode = 'light' }) {
  const t = Theme[mode];
  const isDark = mode === 'dark';
  return (
    <div style={{
      width, height,
      background: t.surface,
      borderRadius: 18,
      overflow: 'hidden',
      boxShadow: isDark
        ? '0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)'
        : '0 30px 80px rgba(15,23,42,0.18), 0 0 0 1px rgba(15,23,42,0.06)',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{
        height: 44,
        background: isDark ? '#0a1020' : '#FAFBFC',
        borderBottom: `1px solid ${t.border}`,
        display: 'flex', alignItems: 'center', padding: '0 16px', gap: 8,
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', gap: 7 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: '#FF5F57' }}/>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: '#FEBC2E' }}/>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: '#28C840' }}/>
        </div>
        <div style={{
          marginLeft: 18,
          padding: '5px 14px',
          background: isDark ? 'rgba(255,255,255,0.06)' : '#fff',
          border: `1px solid ${t.border}`,
          borderRadius: 8,
          fontSize: 12,
          fontFamily: 'Geist Mono, ui-monospace, monospace',
          color: t.text2,
          minWidth: 320,
          textAlign: 'center',
          fontWeight: 500,
        }}>
          <span style={{ opacity: 0.6 }}>🔒  </span>{url}
        </div>
      </div>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: t.bg }}>
        {children}
      </div>
    </div>
  );
}

// ── AppShell: sidebar + main column ─────────────────────────────────────────
function AppShell({ children, active = 'notebooks', notebookHint = null }) {
  const { t, mode, accent } = useTheme();
  const isDark = mode === 'dark';

  const NavItem = ({ icon, label, id }) => {
    const isActive = active === id;
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 14px',
        borderRadius: 10,
        color: isActive ? (isDark ? '#fff' : t.text) : t.text2,
        background: isActive
          ? (isDark ? 'rgba(99,102,241,0.16)' : accent.soft)
          : 'transparent',
        fontWeight: isActive ? 600 : 500,
        fontSize: 14,
        position: 'relative',
      }}>
        {isActive && <span style={{
          position: 'absolute', left: 0, top: 8, bottom: 8, width: 3,
          background: accent.hue, borderRadius: 2,
        }}/>}
        <Icon name={icon} size={17} color={isActive ? accent.hue : t.text2} />
        {label}
      </div>
    );
  };

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', background: t.bg, color: t.text }}>
      {/* sidebar */}
      <div style={{
        width: 256,
        background: isDark ? '#0a1020' : '#fff',
        borderRight: `1px solid ${t.border}`,
        padding: '24px 16px',
        display: 'flex', flexDirection: 'column', gap: 4,
        flexShrink: 0,
      }}>
        <div style={{ padding: '4px 10px 22px' }}>
          <OpenLMWordmark size={22} color={t.text} accent={accent.hue} />
        </div>

        <NavItem icon="home" label="Dashboard" id="dashboard" />
        <NavItem icon="folder" label="Notebooks" id="notebooks" />
        <NavItem icon="clock" label="Recent" id="recent" />
        <NavItem icon="file-text" label="Files" id="files" />
        <NavItem icon="users" label="Teams" id="teams" />

        <div style={{ flex: 1 }}/>

        {notebookHint && (
          <div style={{
            margin: '0 4px 8px',
            padding: '10px 12px',
            background: isDark ? 'rgba(99,102,241,0.1)' : accent.soft,
            border: `1px solid ${isDark ? 'rgba(99,102,241,0.2)' : 'rgba(79,70,229,0.18)'}`,
            borderRadius: 10,
            fontSize: 11.5,
            color: isDark ? '#c7d2fe' : accent.text,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <Icon name="sparkle" size={14} color={accent.hue}/>
            <span style={{ fontWeight: 500 }}>{notebookHint}</span>
          </div>
        )}

        <NavItem icon="settings" label="Settings" id="settings" />
      </div>

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

// ── NotebookCard ────────────────────────────────────────────────────────────
function NotebookCard({
  title, description, dept, icon = 'folder', accent,
  docCount = 12, updated = 'Updated today', status = 'Ready',
  width = 320, height = 220, elevated = false, mode = 'light',
}) {
  const t = Theme[mode];
  const isDark = mode === 'dark';

  return (
    <div style={{
      width, height,
      background: t.surface,
      borderRadius: 18,
      border: `1px solid ${t.border}`,
      padding: 22,
      display: 'flex', flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      boxShadow: elevated
        ? `0 20px 40px ${accent.glow}, 0 0 0 1.5px ${accent.hue}`
        : (isDark ? '0 1px 3px rgba(0,0,0,0.4)' : '0 1px 3px rgba(15,23,42,0.04)'),
      transition: 'all 250ms cubic-bezier(0.22, 1, 0.36, 1)',
    }}>
      {/* accent ribbon */}
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
        background: accent.hue,
        opacity: elevated ? 1 : 0.85,
      }}/>

      {/* subtle accent glow in corner */}
      <div style={{
        position: 'absolute', right: -40, top: -40,
        width: 140, height: 140, borderRadius: 70,
        background: `radial-gradient(circle, ${accent.glow} 0%, transparent 70%)`,
        opacity: elevated ? 1 : 0.6,
      }}/>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, position: 'relative' }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: isDark ? 'rgba(99,102,241,0.18)' : accent.soft,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${accent.hue}33`,
        }}>
          <Icon name={icon} size={20} color={accent.hue} stroke={1.8}/>
        </div>
        <StatusPill status={status} accent={accent} mode={mode}/>
      </div>

      <div style={{
        fontFamily: 'Geist, system-ui, sans-serif',
        fontWeight: 600, fontSize: 17, color: t.text, marginBottom: 4,
        letterSpacing: '-0.01em',
        position: 'relative',
      }}>
        {title}
      </div>

      <div style={{
        fontSize: 13, color: t.text2, lineHeight: 1.45,
        position: 'relative',
        textWrap: 'pretty',
        marginBottom: 'auto',
      }}>
        {description}
      </div>

      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        paddingTop: 14, marginTop: 14,
        borderTop: `1px solid ${t.border}`,
        fontSize: 12, color: t.text3, fontWeight: 500,
        position: 'relative',
      }}>
        <span>{docCount} documents</span>
        <span>{updated}</span>
      </div>
    </div>
  );
}

// ── StatusPill ──────────────────────────────────────────────────────────────
function StatusPill({ status = 'Ready', accent, mode = 'light' }) {
  const t = Theme[mode];
  const map = {
    Ready:      { bg: '#ECFDF5', fg: '#047857', dot: '#10B981' },
    Processing: { bg: '#FEF3C7', fg: '#92400E', dot: '#F59E0B' },
    Failed:     { bg: '#FEE2E2', fg: '#991B1B', dot: '#DC2626' },
  };
  const c = map[status] || map.Ready;
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '4px 10px',
      borderRadius: 999,
      background: mode === 'dark' ? 'rgba(255,255,255,0.06)' : c.bg,
      color: mode === 'dark' ? '#fff' : c.fg,
      fontSize: 11, fontWeight: 600,
      fontFamily: 'Geist, system-ui, sans-serif',
      letterSpacing: '0.01em',
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: 3,
        background: c.dot,
        boxShadow: status === 'Processing' ? `0 0 0 3px ${c.dot}22` : 'none',
      }}/>
      {status}
    </div>
  );
}

// ── LegalBackground: subtle indigo gradient + document grid pattern ─────────
function NotebookBackground({ accent, mode, intensity = 1 }) {
  const isDark = mode === 'dark';
  return (
    <div style={{
      position: 'absolute', inset: 0,
      pointerEvents: 'none',
      overflow: 'hidden',
    }}>
      {/* gradient mesh */}
      <div style={{
        position: 'absolute',
        left: '-10%', top: '-20%', width: '70%', height: '90%',
        background: `radial-gradient(ellipse at center, ${accent.hue}${isDark ? '33' : '22'} 0%, transparent 65%)`,
        opacity: intensity,
        filter: 'blur(20px)',
      }}/>
      <div style={{
        position: 'absolute',
        right: '-15%', bottom: '-25%', width: '80%', height: '90%',
        background: `radial-gradient(ellipse at center, ${accent.hue}${isDark ? '22' : '14'} 0%, transparent 65%)`,
        opacity: intensity,
        filter: 'blur(30px)',
      }}/>
      {/* grid pattern */}
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.4 * intensity }}>
        <defs>
          <pattern id={`grid-${accent.hue.slice(1)}`} width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M56 0 L0 0 0 56" fill="none" stroke={isDark ? '#ffffff' : '#000000'} strokeOpacity={isDark ? 0.04 : 0.05} strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${accent.hue.slice(1)})`}/>
      </svg>
      {/* surface overlay so content stays readable */}
      <div style={{
        position: 'absolute', inset: 0,
        background: isDark ? 'rgba(11,17,32,0.72)' : 'rgba(247,248,250,0.78)',
        backdropFilter: 'blur(12px)',
      }}/>
    </div>
  );
}

// ── Streaming text reveal helper ────────────────────────────────────────────
// Returns a substring of `text` revealed proportionally to progress (0..1).
function streamText(text, progress) {
  const n = Math.floor(text.length * clamp(progress, 0, 1));
  return text.slice(0, n);
}

// ── Caption: lower-third overlay for narration ──────────────────────────────
function Caption({ text, sub, x = 80, y = 880, color = '#fff' }) {
  const { localTime, duration } = useSprite();
  const entryDur = 0.45, exitDur = 0.4;
  const exitStart = Math.max(0, duration - exitDur);
  let opacity = 1, ty = 0;
  if (localTime < entryDur) {
    const t = Easing.easeOutCubic(clamp(localTime / entryDur, 0, 1));
    opacity = t; ty = (1 - t) * 12;
  } else if (localTime > exitStart) {
    const t = Easing.easeInCubic(clamp((localTime - exitStart) / exitDur, 0, 1));
    opacity = 1 - t; ty = -t * 6;
  }
  return (
    <div style={{
      position: 'absolute', left: x, top: y,
      opacity, transform: `translateY(${ty}px)`,
      color,
      fontFamily: 'Geist, system-ui, sans-serif',
    }}>
      {sub && <div style={{
        fontSize: 13, fontWeight: 500, letterSpacing: '0.18em',
        textTransform: 'uppercase', opacity: 0.55, marginBottom: 8,
      }}>{sub}</div>}
      <div style={{
        fontSize: 38, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.05,
        textWrap: 'balance', maxWidth: 760,
      }}>{text}</div>
    </div>
  );
}

// ── HUD timestamp label for comment context ─────────────────────────────────
function HudTimestamp() {
  const time = useTime();
  return (
    <div data-screen-label={`t=${time.toFixed(1)}s`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}/>
  );
}

// expose
Object.assign(window, {
  Theme, Accents, ThemeContext, useTheme,
  Icon, OpenLMGlyph, OpenLMWordmark,
  BrowserChrome, AppShell, NotebookCard, StatusPill, NotebookBackground,
  streamText, Caption, HudTimestamp,
});
