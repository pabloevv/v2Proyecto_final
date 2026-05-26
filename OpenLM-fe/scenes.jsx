// scenes.jsx — the eight scenes of the OpenLM product film.
// Each scene is a self-contained sprite that renders inside its time window.

// ── helpers ─────────────────────────────────────────────────────────────────
const W = 1920, H = 1080;

// Animated cursor that travels between waypoints (local-time based).
function Cursor({ waypoints, color = '#111', size = 22 }) {
  const { localTime } = useSprite();
  // waypoints: [{ t, x, y, click? }]
  let x = waypoints[0].x, y = waypoints[0].y, clicking = false;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i], b = waypoints[i + 1];
    if (localTime >= a.t && localTime <= b.t) {
      const local = (localTime - a.t) / (b.t - a.t);
      const e = Easing.easeInOutCubic(local);
      x = a.x + (b.x - a.x) * e;
      y = a.y + (b.y - a.y) * e;
      break;
    } else if (localTime > b.t) {
      x = b.x; y = b.y;
    }
  }
  // click pulse at waypoints flagged click
  for (const w of waypoints) {
    if (w.click && localTime > w.t && localTime < w.t + 0.35) {
      clicking = true;
    }
  }
  return (
    <div style={{
      position: 'absolute', left: x, top: y,
      width: size, height: size,
      pointerEvents: 'none',
      transform: 'translate(-2px, -2px)',
      zIndex: 100,
    }}>
      <svg viewBox="0 0 24 24" width={size} height={size} style={{
        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))',
      }}>
        <path d="M5 3 L5 19 L9 15 L11.5 21 L14 20 L11.5 14 L17 14 Z"
          fill="#fff" stroke="#111" strokeWidth="1.2" strokeLinejoin="round"/>
      </svg>
      {clicking && (
        <div style={{
          position: 'absolute', left: 2, top: 2,
          width: 30, height: 30, marginLeft: -15, marginTop: -15,
          borderRadius: 15,
          border: `2px solid ${color}`,
          opacity: 0.5,
          transform: 'scale(1.4)',
          animation: 'none',
        }}/>
      )}
    </div>
  );
}

// ============================================================================
// SCENE 1 — BRAND INTRO (0 → 3.5s)
// ============================================================================
function S1_Brand() {
  const { progress, localTime, duration } = useSprite();

  // glyph halves slide together at 0.4s, settle at 1.0s
  const leftX  = interpolate([0, 0.3, 0.8],   [-200, -8, 0], Easing.easeOutCubic)(localTime / duration);
  const rightX = interpolate([0, 0.3, 0.8],   [200, 8, 0],  Easing.easeOutCubic)(localTime / duration);
  const halvesOpacity = clamp(localTime / 0.3, 0, 1);

  // wordmark reveal after glyph settles
  const wordRevealStart = 1.0;
  const wordProg = clamp((localTime - wordRevealStart) / 0.6, 0, 1);
  const wordmark = 'OpenLM';
  const revealed = wordmark.slice(0, Math.ceil(wordmark.length * Easing.easeOutCubic(wordProg)));

  // subline appears
  const subProg = clamp((localTime - 1.8) / 0.5, 0, 1);

  // exit fade after 2.9s
  const exitT = clamp((localTime - 2.9) / 0.6, 0, 1);
  const outO = 1 - exitT;

  return (
    <div style={{
      position: 'absolute', inset: 0,
      background: 'radial-gradient(ellipse at 50% 55%, #1a1d3a 0%, #07080f 70%)',
      overflow: 'hidden',
      opacity: outO,
    }}>
      {/* slowly drifting indigo blob */}
      <div style={{
        position: 'absolute',
        left: '30%', top: '20%',
        width: 900, height: 900, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.35) 0%, transparent 60%)',
        filter: 'blur(60px)',
        transform: `translate(${Math.sin(localTime * 0.4) * 30}px, ${Math.cos(localTime * 0.3) * 20}px)`,
      }}/>
      {/* particle stars */}
      {Array.from({ length: 60 }).map((_, i) => {
        const seed = (i * 1.7) % 1;
        const sx = (i * 137) % W;
        const sy = (i * 211) % H;
        const tw = (Math.sin(localTime * 1.2 + i) + 1) / 2;
        return (
          <div key={i} style={{
            position: 'absolute', left: sx, top: sy,
            width: 2 + (seed * 2), height: 2 + (seed * 2),
            background: 'rgba(199,210,254,0.7)', borderRadius: '50%',
            opacity: 0.2 + tw * 0.5,
          }}/>
        );
      })}

      {/* centered logo */}
      <div style={{
        position: 'absolute', left: '50%', top: '50%',
        transform: 'translate(-50%, -50%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28,
      }}>
        {/* glyph */}
        <div style={{ position: 'relative', width: 140, height: 140, opacity: halvesOpacity }}>
          <svg viewBox="0 0 140 140" width="140" height="140">
            <rect x={20 + leftX} y="20" width="48" height="100" rx="8"
              fill="none" stroke="#F9FAFB" strokeWidth="3"/>
            <rect x={72 + rightX} y="20" width="48" height="100" rx="8"
              fill="#4F46E5"/>
            {localTime > 0.9 && (
              <>
                <line x1={32 + leftX}  y1="48" x2={56 + leftX}  y2="48" stroke="#F9FAFB" strokeWidth="2.5" strokeLinecap="round" opacity={clamp((localTime - 0.9)/0.4, 0,1)}/>
                <line x1={32 + leftX}  y1="62" x2={56 + leftX}  y2="62" stroke="#F9FAFB" strokeWidth="2.5" strokeLinecap="round" opacity={clamp((localTime - 0.95)/0.4, 0,1)}/>
                <line x1={32 + leftX}  y1="76" x2={48 + leftX}  y2="76" stroke="#F9FAFB" strokeWidth="2.5" strokeLinecap="round" opacity={clamp((localTime - 1.0)/0.4, 0,1)}/>
                <line x1={84 + rightX} y1="48" x2={108 + rightX} y2="48" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity={clamp((localTime - 0.9)/0.4, 0,1)}/>
                <line x1={84 + rightX} y1="62" x2={108 + rightX} y2="62" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity={clamp((localTime - 0.95)/0.4, 0,1)}/>
                <line x1={84 + rightX} y1="76" x2={100 + rightX} y2="76" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity={clamp((localTime - 1.0)/0.4, 0,1)}/>
              </>
            )}
          </svg>
        </div>

        {/* wordmark */}
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 96, fontWeight: 600, letterSpacing: '-0.04em',
          color: '#F9FAFB',
          minHeight: 96,
        }}>
          {revealed.split('').map((c, i) => (
            <span key={i} style={{ color: i >= 4 ? '#818CF8' : '#F9FAFB' }}>{c}</span>
          ))}
          <span style={{
            display: 'inline-block', width: 4, height: 80, verticalAlign: 'middle',
            background: '#818CF8', marginLeft: 6,
            opacity: wordProg < 1 && wordProg > 0 ? (Math.floor(localTime * 3) % 2) : 0,
          }}/>
        </div>

        {/* subline */}
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 22, color: '#9CA3AF', letterSpacing: '0.04em',
          opacity: subProg, transform: `translateY(${(1 - subProg) * 8}px)`,
          fontWeight: 400,
        }}>
          Enterprise document intelligence
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SCENE 2 — LOGIN (3.5 → 10s)
// ============================================================================
function S2_Login() {
  const { localTime, duration } = useSprite();
  const { t, mode, accent } = useTheme();
  const isDark = mode === 'dark';

  // entry timings
  const brandFade  = clamp(localTime / 0.4, 0, 1);
  const cardSlide  = Easing.easeOutCubic(clamp((localTime - 0.25) / 0.5, 0, 1));
  const f1 = clamp((localTime - 0.55) / 0.3, 0, 1);
  const f2 = clamp((localTime - 0.65) / 0.3, 0, 1);
  const btn = clamp((localTime - 0.85) / 0.3, 0, 1);

  // typing email
  const emailText = 'sarah.chen@acme.co';
  const emailProg = clamp((localTime - 1.6) / 1.0, 0, 1);
  const emailShown = emailText.slice(0, Math.floor(emailText.length * emailProg));

  // typing password (dots)
  const pwShown = Math.floor(clamp((localTime - 2.8) / 0.8, 0, 1) * 12);
  const pwStr = '•'.repeat(pwShown);

  // sign-in click at 4.0s, loading 4.0-5.2s, success at 5.2s
  const clicking = localTime > 3.9 && localTime < 4.25;
  const loading  = localTime > 4.0 && localTime < 5.4;
  const success  = localTime > 5.4;

  // exit fade
  const exitT = clamp((localTime - (duration - 0.5)) / 0.5, 0, 1);
  const outO = 1 - exitT;

  // cursor waypoints (in 1920x1080 frame coords)
  const cursorPath = [
    { t: 0.0, x: 1750, y: 950 },
    { t: 1.2, x: 1280, y: 470 },  // email field
    { t: 2.4, x: 1280, y: 570 },  // password field
    { t: 3.8, x: 1280, y: 700, click: true },  // sign in
    { t: 6.0, x: 1280, y: 700 },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: outO, background: '#0a0a0a' }}>
      <div style={{ position: 'absolute', left: 80, top: 80, opacity: brandFade }}>
        <OpenLMWordmark size={26} color="#fff" accent="#818CF8"/>
      </div>

      <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
        {/* LEFT: animated brand panel */}
        <div style={{
          flex: 1, position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(135deg, #0F1F4A 0%, #1E1B4B 60%, #2E1065 100%)',
          opacity: brandFade,
        }}>
          {/* gradient blobs */}
          <div style={{
            position: 'absolute', left: '20%', top: '30%',
            width: 700, height: 700, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(129,140,248,0.35) 0%, transparent 65%)',
            filter: 'blur(40px)',
            transform: `translate(${Math.sin(localTime * 0.3) * 40}px, ${Math.cos(localTime * 0.2) * 30}px)`,
          }}/>
          <div style={{
            position: 'absolute', right: '10%', bottom: '20%',
            width: 500, height: 500, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(192,132,252,0.25) 0%, transparent 65%)',
            filter: 'blur(50px)',
            transform: `translate(${Math.cos(localTime * 0.4) * 30}px, ${Math.sin(localTime * 0.3) * 40}px)`,
          }}/>

          {/* grid */}
          <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.18 }}>
            <defs>
              <pattern id="lgrid" width="64" height="64" patternUnits="userSpaceOnUse">
                <path d="M64 0 L0 0 0 64" fill="none" stroke="#fff" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#lgrid)"/>
          </svg>

          {/* floating document cards */}
          {[
            { x: 200, y: 360, r: -8, d: 0.0, label: 'remote-work-policy.pdf' },
            { x: 460, y: 580, r: 6, d: 0.3, label: 'compliance-q4.pdf' },
            { x: 120, y: 720, r: -4, d: 0.6, label: 'handbook-2026.pdf' },
            { x: 580, y: 280, r: 10, d: 0.9, label: 'contracts.pdf' },
          ].map((doc, i) => {
            const floatY = Math.sin(localTime * 0.5 + doc.d * 4) * 8;
            const opa = clamp((localTime - 0.4 - doc.d * 0.15) / 0.6, 0, 1);
            return (
              <div key={i} style={{
                position: 'absolute', left: doc.x, top: doc.y + floatY,
                width: 200, height: 260,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: 12,
                padding: 16,
                backdropFilter: 'blur(8px)',
                transform: `rotate(${doc.r}deg)`,
                opacity: opa * 0.85,
                boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
              }}>
                <div style={{ width: 24, height: 24, borderRadius: 6, background: 'rgba(129,140,248,0.4)', marginBottom: 12 }}/>
                <div style={{ height: 6, background: 'rgba(255,255,255,0.25)', borderRadius: 3, marginBottom: 8 }}/>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 2, marginBottom: 6, width: '85%' }}/>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 2, marginBottom: 6, width: '70%' }}/>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 2, marginBottom: 6, width: '90%' }}/>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 2, marginBottom: 16, width: '60%' }}/>
                <div style={{
                  position: 'absolute', bottom: 14, left: 16, right: 16,
                  fontFamily: 'Geist Mono, monospace', fontSize: 9,
                  color: 'rgba(255,255,255,0.5)',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>{doc.label}</div>
              </div>
            );
          })}

          {/* connecting lines to a central AI node */}
          <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {[
              [300, 360, 700, 540],
              [560, 580, 700, 540],
              [220, 720, 700, 540],
              [680, 280, 700, 540],
            ].map(([x1, y1, x2, y2], i) => {
              const opa = clamp((localTime - 1.0 - i * 0.1) / 0.6, 0, 1) * 0.5;
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#818CF8" strokeWidth="1.5" strokeDasharray="4 6" opacity={opa}/>;
            })}
            <circle cx="700" cy="540" r={clamp((localTime - 1.1) / 0.4, 0, 1) * 32} fill="#818CF8" opacity="0.2"/>
            <circle cx="700" cy="540" r={clamp((localTime - 1.1) / 0.4, 0, 1) * 18} fill="#818CF8" opacity="0.4"/>
            <circle cx="700" cy="540" r={clamp((localTime - 1.1) / 0.4, 0, 1) * 8} fill="#fff"/>
          </svg>

          {/* tagline */}
          <div style={{
            position: 'absolute', left: 80, bottom: 100, maxWidth: 600,
            color: '#fff', opacity: clamp((localTime - 0.6) / 0.6, 0, 1),
          }}>
            <div style={{
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14,
              letterSpacing: '0.22em', textTransform: 'uppercase',
              color: '#A5B4FC', marginBottom: 16, fontWeight: 500,
            }}>OpenLM · Workspace</div>
            <div style={{
              fontFamily: 'Geist, system-ui, sans-serif', fontSize: 48,
              fontWeight: 500, lineHeight: 1.1, letterSpacing: '-0.025em',
              textWrap: 'balance',
            }}>
              Your documents,<br/>asked anything.
            </div>
            <div style={{ marginTop: 18, fontSize: 16, color: '#C7D2FE', lineHeight: 1.5, maxWidth: 420 }}>
              Notebooks that read your files and answer with citations — built for the way enterprise teams work.
            </div>
          </div>
        </div>

        {/* RIGHT: login card */}
        <div style={{
          width: 720, position: 'relative',
          background: '#FFFFFF',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: cardSlide,
          transform: `translateY(${(1 - cardSlide) * 24}px)`,
        }}>
          <div style={{ width: 440, display: 'flex', flexDirection: 'column', gap: 0 }}>
            <div style={{
              fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 600,
              fontSize: 36, color: '#111827', letterSpacing: '-0.025em',
              marginBottom: 8, opacity: cardSlide,
            }}>
              Sign in to OpenLM
            </div>
            <div style={{
              fontSize: 15, color: '#6B7280', marginBottom: 36,
              opacity: cardSlide,
            }}>
              Welcome back. Use your work account to continue.
            </div>

            <LoginField label="Work email" value={emailShown} icon="mail" focused={localTime > 1.2 && localTime < 2.3} opacity={f1} caret={emailProg > 0 && emailProg < 1}/>
            <LoginField label="Password" value={pwStr} icon="lock" focused={localTime > 2.5 && localTime < 3.9} opacity={f2} caret={pwShown > 0 && pwShown < 12} mono/>

            <div style={{ opacity: btn, marginTop: 8 }}>
              <button style={{
                width: '100%', height: 52, borderRadius: 12,
                background: success ? '#16A34A' : '#4F46E5',
                color: '#fff', border: 'none',
                fontFamily: 'Geist, system-ui, sans-serif',
                fontSize: 15, fontWeight: 600, letterSpacing: '-0.005em',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                transition: 'background 200ms',
                boxShadow: clicking ? '0 0 0 6px rgba(79,70,229,0.25)' : '0 4px 16px rgba(79,70,229,0.25)',
                transform: clicking ? 'scale(0.98)' : 'scale(1)',
              }}>
                {loading && <Spinner size={16}/>}
                {success && <Icon name="check" size={18} color="#fff" stroke={2.5}/>}
                {!loading && !success && 'Sign in'}
                {loading && !success && 'Signing in...'}
                {success && 'Welcome, Sarah'}
              </button>

              <div style={{
                margin: '24px 0', display: 'flex', alignItems: 'center', gap: 16,
                color: '#9CA3AF', fontSize: 12,
              }}>
                <div style={{ flex: 1, height: 1, background: '#E5E7EB' }}/>
                or
                <div style={{ flex: 1, height: 1, background: '#E5E7EB' }}/>
              </div>

              <button style={{
                width: '100%', height: 48, borderRadius: 12,
                background: '#fff', color: '#111827',
                border: '1px solid #E5E7EB',
                fontFamily: 'Geist, system-ui, sans-serif',
                fontSize: 14, fontWeight: 500,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              }}>
                <Icon name="lock" size={16}/>
                Continue with company SSO
              </button>
            </div>

            <div style={{
              marginTop: 32, fontSize: 12, color: '#9CA3AF',
              opacity: cardSlide, textAlign: 'center',
            }}>
              Protected by enterprise-grade encryption · SOC 2 Type II
            </div>
          </div>
        </div>
      </div>

      <Cursor waypoints={cursorPath}/>
    </div>
  );
}

function LoginField({ label, value, icon, focused, opacity, caret, mono }) {
  return (
    <div style={{ opacity, marginBottom: 18 }}>
      <div style={{
        fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13, fontWeight: 500,
        color: '#374151', marginBottom: 8,
      }}>{label}</div>
      <div style={{
        height: 52, borderRadius: 12,
        border: `1.5px solid ${focused ? '#4F46E5' : '#E5E7EB'}`,
        background: '#fff',
        display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px',
        boxShadow: focused ? '0 0 0 4px rgba(79,70,229,0.1)' : 'none',
        transition: 'border-color 150ms, box-shadow 150ms',
      }}>
        <Icon name={icon} size={18} color="#9CA3AF"/>
        <div style={{
          flex: 1,
          fontFamily: mono ? 'Geist Mono, monospace' : 'Geist, system-ui, sans-serif',
          fontSize: 15, color: '#111827', letterSpacing: mono ? '0.18em' : '0',
        }}>
          {value || <span style={{ color: '#C7CAD1' }}>{label.toLowerCase()}</span>}
          {caret && <span style={{
            display: 'inline-block', width: 1.5, height: 18, background: '#4F46E5',
            marginLeft: 1, verticalAlign: 'middle',
            opacity: Math.floor(useSprite().localTime * 3) % 2,
          }}/>}
        </div>
      </div>
    </div>
  );
}

function Spinner({ size = 16, color = '#fff' }) {
  const time = useTime();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${time * 360}deg)` }}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="3" strokeOpacity="0.25" fill="none"/>
      <path d="M21 12a9 9 0 00-9-9" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none"/>
    </svg>
  );
}

// ============================================================================
// SCENE 3 — DASHBOARD (10 → 17s, duration 7s)
// ============================================================================

const NOTEBOOKS = [
  { id: 'legal',     title: 'Legal Compliance',   description: 'Internal policies, contracts, and regulatory filings.', accent: Accents.legal,     icon: 'scale',     docCount: 24, updated: 'Updated 2h ago' },
  { id: 'finance',   title: 'Finance & Audit',    description: 'Quarterly reports, audit memos, and forecasts.',        accent: Accents.finance,   icon: 'chart',     docCount: 18, updated: 'Updated today',  status: 'Ready' },
  { id: 'hr',        title: 'People & Culture',   description: 'Handbook, benefits, hiring docs, performance.',          accent: Accents.hr,        icon: 'users',     docCount: 12, updated: 'Updated 3d ago' },
  { id: 'eng',       title: 'Engineering Specs',  description: 'RFCs, runbooks, design docs, and architecture notes.',   accent: Accents.eng,       icon: 'cpu',       docCount: 47, updated: 'Updated 1h ago' },
  { id: 'ops',       title: 'Operations',         description: 'Vendor agreements, SOPs, incident reports.',             accent: Accents.ops,       icon: 'workflow',  docCount: 9,  updated: 'Updated yesterday', status: 'Processing' },
  { id: 'marketing', title: 'Brand & Marketing',  description: 'Brand guidelines, positioning, campaign briefs.',        accent: Accents.marketing, icon: 'megaphone', docCount: 15, updated: 'Updated 5d ago' },
];

function S3_Dashboard() {
  const { localTime, duration } = useSprite();
  const { t, mode, accent } = useTheme();

  // header fade
  const header = clamp(localTime / 0.5, 0, 1);

  // cards stagger in
  const cardOpacity = (i) => clamp((localTime - 0.4 - i * 0.07) / 0.5, 0, 1);
  const cardOffset  = (i) => (1 - cardOpacity(i)) * 18;

  // camera zoom toward Legal (top-left) — kicks in at 4.5s
  const zoomT = clamp((localTime - 4.5) / 1.8, 0, 1);
  const zoomE = Easing.easeInOutCubic(zoomT);
  // Legal card center sits at roughly (500, 470) in the 1920×1080 frame.
  // Anchor the zoom there and let scale do the rest.
  const scale = 1 + zoomE * 0.35;

  // hover/elevate at 5.2s
  const elevated = localTime > 5.0;

  // exit fade
  const exitT = clamp((localTime - (duration - 0.4)) / 0.4, 0, 1);
  const outO = 1 - exitT;

  // cursor moves toward Legal card
  const cursorPath = [
    { t: 0.0, x: 1860, y: 1000 },
    { t: 3.5, x: 1860, y: 1000 },
    { t: 5.0, x: 600, y: 470 },
    { t: 5.4, x: 600, y: 470, click: true },
    { t: 6.5, x: 600, y: 470 },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: outO, overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: 0,
        transformOrigin: '26% 43%',
        transform: `scale(${scale})`,
        transition: 'none',
      }}>
        <AppShell active="dashboard">
          <div style={{ padding: '40px 56px 32px', opacity: header }}>
            <div style={{
              fontFamily: 'Geist, system-ui, sans-serif',
              fontSize: 32, fontWeight: 600, color: t.text, letterSpacing: '-0.025em',
              marginBottom: 6,
            }}>
              Good morning, Sarah
            </div>
            <div style={{ fontSize: 15, color: t.text2, marginBottom: 28 }}>
              Six notebooks · 125 documents indexed across your workspace
            </div>

            {/* search + create row */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 32 }}>
              <div style={{
                flex: 1, maxWidth: 480,
                height: 48, borderRadius: 12,
                background: t.surface, border: `1px solid ${t.border}`,
                display: 'flex', alignItems: 'center', padding: '0 16px', gap: 10,
              }}>
                <Icon name="search" size={18} color={t.text2}/>
                <span style={{ color: t.text3, fontSize: 14 }}>Search notebooks, files, or questions…</span>
                <span style={{
                  marginLeft: 'auto', fontFamily: 'Geist Mono, monospace', fontSize: 11,
                  color: t.text3, padding: '3px 6px',
                  border: `1px solid ${t.border}`, borderRadius: 4,
                }}>⌘ K</span>
              </div>

              <button style={{
                height: 48, padding: '0 20px',
                borderRadius: 12,
                background: accent.hue, color: '#fff',
                border: 'none',
                fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14, fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: 8,
                boxShadow: '0 4px 12px rgba(79,70,229,0.25)',
              }}>
                <Icon name="plus" size={17} color="#fff" stroke={2.2}/>
                New notebook
              </button>

              <div style={{ flex: 1 }}/>

              <div style={{
                height: 48, padding: '0 16px',
                borderRadius: 12,
                background: t.surface, border: `1px solid ${t.border}`,
                display: 'flex', alignItems: 'center', gap: 10,
                fontSize: 13, color: t.text2,
              }}>
                <Icon name="dots" size={16}/>
                All departments
              </div>
            </div>

            {/* notebook grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, maxWidth: 1180 }}>
              {NOTEBOOKS.map((nb, i) => {
                const isLegal = nb.id === 'legal';
                return (
                  <div key={nb.id} style={{
                    opacity: cardOpacity(i),
                    transform: `translateY(${cardOffset(i)}px)`,
                  }}>
                    <NotebookCard
                      title={nb.title}
                      description={nb.description}
                      accent={nb.accent}
                      icon={nb.icon}
                      docCount={nb.docCount}
                      updated={nb.updated}
                      status={nb.status || 'Ready'}
                      elevated={isLegal && elevated}
                      mode={mode}
                      width="100%"
                      height={210}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </AppShell>
      </div>

      <Cursor waypoints={cursorPath}/>
    </div>
  );
}

// ============================================================================
// SCENE 4 — ENTER NOTEBOOK (17 → 22s)
// ============================================================================
function S4_Enter() {
  const { localTime, duration } = useSprite();
  const { t, mode, accent } = useTheme();

  // background fade-in
  const bgIntensity = clamp(localTime / 0.7, 0, 1);

  // header slides up
  const headerProg = Easing.easeOutCubic(clamp((localTime - 0.2) / 0.6, 0, 1));

  // empty state appears
  const empty = clamp((localTime - 0.8) / 0.7, 0, 1);

  // upload zone appears
  const upload = clamp((localTime - 1.4) / 0.7, 0, 1);

  // exit fade
  const exitT = clamp((localTime - (duration - 0.4)) / 0.4, 0, 1);
  const outO = 1 - exitT;

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: outO }}>
      <AppShell active="notebooks" notebookHint="Legal Compliance · indigo theme">
        <NotebookBackground accent={accent} mode={mode} intensity={bgIntensity}/>

        <div style={{ position: 'relative', padding: '36px 56px' }}>
          {/* notebook header */}
          <div style={{
            opacity: headerProg, transform: `translateY(${(1 - headerProg) * 12}px)`,
            display: 'flex', alignItems: 'flex-start', gap: 18,
            marginBottom: 32,
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: accent.soft, border: `1px solid ${accent.hue}33`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Icon name="scale" size={28} color={accent.hue} stroke={1.8}/>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4,
              }}>
                <div style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 30, fontWeight: 600, color: t.text, letterSpacing: '-0.025em',
                }}>Legal Compliance</div>
                <StatusPill status="Ready" accent={accent} mode={mode}/>
              </div>
              <div style={{ fontSize: 14, color: t.text2 }}>
                Internal policies, contracts, and regulatory filings · <span style={{ color: t.text2 }}>0 documents</span> · created just now
              </div>
            </div>

            <button style={{
              height: 40, padding: '0 16px',
              borderRadius: 10,
              background: t.surface, color: t.text,
              border: `1px solid ${t.border}`,
              fontSize: 13, fontWeight: 500,
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <Icon name="settings" size={15}/>
              Notebook settings
            </button>
          </div>

          {/* two-column: left = upload, right = empty Q&A */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, opacity: empty }}>
            <div style={{
              background: t.surface, borderRadius: 16,
              border: `1px solid ${t.border}`,
              padding: 28, minHeight: 520,
              opacity: upload, transform: `translateY(${(1 - upload) * 12}px)`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <Icon name="folder" size={18} color={accent.hue}/>
                <div style={{ fontFamily: 'Geist, system-ui, sans-serif', fontSize: 16, fontWeight: 600, color: t.text }}>
                  Sources
                </div>
                <div style={{ marginLeft: 'auto', fontSize: 12, color: t.text3 }}>0 files</div>
              </div>

              <div style={{
                border: `1.5px dashed ${accent.hue}66`,
                borderRadius: 14,
                background: `${accent.hue}08`,
                padding: '56px 28px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                textAlign: 'center', gap: 14,
                minHeight: 360,
              }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 16,
                  background: accent.soft, border: `1px solid ${accent.hue}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transform: `translateY(${Math.sin(localTime * 1.5) * 4}px)`,
                }}>
                  <Icon name="upload" size={28} color={accent.hue} stroke={1.8}/>
                </div>
                <div style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 19, fontWeight: 600, color: t.text, letterSpacing: '-0.01em',
                }}>Drop PDF files here</div>
                <div style={{ fontSize: 13, color: t.text2, maxWidth: 320 }}>
                  Or browse from your computer. PDF only, up to 20 MB per file.
                </div>
                <div style={{
                  marginTop: 6, padding: '6px 12px', borderRadius: 999,
                  background: t.muted, fontSize: 11, color: t.text3, fontWeight: 500,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <Icon name="lock" size={11} color={t.text3}/>
                  Files stay private to this notebook
                </div>
              </div>
            </div>

            {/* right: empty Q&A */}
            <div style={{
              background: t.surface, borderRadius: 16,
              border: `1px solid ${t.border}`,
              padding: 28, minHeight: 520,
              display: 'flex', flexDirection: 'column',
              opacity: upload, transform: `translateY(${(1 - upload) * 12}px)`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <Icon name="sparkle" size={18} color={accent.hue}/>
                <div style={{ fontFamily: 'Geist, system-ui, sans-serif', fontSize: 16, fontWeight: 600, color: t.text }}>
                  Ask
                </div>
              </div>

              <div style={{
                flex: 1, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                textAlign: 'center', gap: 12,
                opacity: 0.55,
              }}>
                <Icon name="quote" size={28} color={t.text3}/>
                <div style={{ fontSize: 15, color: t.text2, maxWidth: 320, lineHeight: 1.5 }}>
                  Upload PDF files to turn this notebook into a searchable knowledge source.
                </div>
              </div>

              <div style={{
                marginTop: 'auto',
                height: 56, borderRadius: 12,
                border: `1px solid ${t.border}`,
                background: t.muted,
                display: 'flex', alignItems: 'center', padding: '0 18px', gap: 12,
                opacity: 0.6,
              }}>
                <div style={{ flex: 1, fontSize: 14, color: t.text3 }}>
                  Ask a question about this notebook…
                </div>
                <div style={{
                  width: 36, height: 36, borderRadius: 8,
                  background: t.border, opacity: 0.6,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon name="arrow-up" size={16} color={t.text2}/>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AppShell>

      {/* caption */}
      {localTime > 1.3 && localTime < 4.0 && (
        <Sprite start={0} end={duration}>
          <div style={{
            position: 'absolute', left: 312, bottom: 60,
            opacity: clamp((localTime - 1.3) / 0.4, 0, 1) * (1 - clamp((localTime - 3.6) / 0.4, 0, 1)),
            background: 'rgba(17,24,39,0.92)',
            backdropFilter: 'blur(20px)',
            color: '#F9FAFB',
            padding: '12px 18px', borderRadius: 12,
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14,
            display: 'flex', alignItems: 'center', gap: 10,
            border: '1px solid rgba(255,255,255,0.08)',
            maxWidth: 520,
          }}>
            <div style={{ width: 6, height: 6, borderRadius: 3, background: accent.hue }}/>
            Each notebook is a focused workspace. Upload files, then ask questions grounded in those files only.
          </div>
        </Sprite>
      )}
    </div>
  );
}

// ============================================================================
// SCENE 5 — UPLOAD & PROCESSING (22 → 30s, duration 8s)
// ============================================================================

const UPLOAD_FILES = [
  { name: 'remote-work-policy-2026.pdf',  size: '1.4 MB', pages: 18 },
  { name: 'employment-handbook-v12.pdf',  size: '2.8 MB', pages: 64 },
  { name: 'compliance-q4-filings.pdf',    size: '892 KB', pages: 11 },
];

function S5_Upload() {
  const { localTime, duration } = useSprite();
  const { t, mode, accent } = useTheme();

  // exit fade
  const exitT = clamp((localTime - (duration - 0.5)) / 0.5, 0, 1);
  const outO = 1 - exitT;

  // drag overlay appears 0.0 → 0.8, files drop at ~1.0
  const dragActive = localTime < 1.0;
  const dragOpa = clamp((1.0 - localTime) / 0.3, 0, 1) * clamp(localTime / 0.2, 0, 1);

  // files land one by one starting at 0.9, 1.05, 1.2
  const fileStart = [0.9, 1.05, 1.2];

  // for each file, animate through stages
  // Stages: Upload (0.6s) -> Extract (0.6s) -> Chunk (0.5s) -> Index (0.6s) -> Ready
  const stageOffsets = [
    [0, 0.6, 1.2, 1.7, 2.3],   // file 1
    [0, 0.6, 1.3, 1.9, 2.6],   // file 2
    [0, 0.7, 1.4, 2.0, 2.8],   // file 3
  ];

  // doc count animation 0 -> 3 at end (~5.5s)
  const docCount = Math.floor(interpolate([4.5, 5.5, 5.5, 6.0], [0, 3, 3, 3])(localTime));

  // little "files coming in" anim — falling from above
  const fileDropY = (i) => {
    const start = fileStart[i];
    const local = localTime - start;
    if (local < 0) return -120;
    return interpolate([0, 0.5], [-120, 0], Easing.easeOutBack)(local);
  };
  const fileDropO = (i) => clamp((localTime - fileStart[i]) / 0.3, 0, 1);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: outO }}>
      <AppShell active="notebooks" notebookHint="Legal Compliance · indigo theme">
        <NotebookBackground accent={accent} mode={mode} intensity={1}/>

        <div style={{ position: 'relative', padding: '36px 56px' }}>
          {/* notebook header */}
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: 18, marginBottom: 32,
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: accent.soft, border: `1px solid ${accent.hue}33`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="scale" size={28} color={accent.hue} stroke={1.8}/>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <div style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 30, fontWeight: 600, color: t.text, letterSpacing: '-0.025em',
                }}>Legal Compliance</div>
                <StatusPill status={docCount === 3 && localTime > 5.5 ? 'Ready' : 'Processing'} accent={accent} mode={mode}/>
              </div>
              <div style={{ fontSize: 14, color: t.text2 }}>
                Internal policies, contracts, and regulatory filings · <span style={{
                  fontFamily: 'Geist Mono, monospace', fontVariantNumeric: 'tabular-nums',
                  color: docCount > 0 ? accent.hue : t.text2, fontWeight: 600,
                }}>{docCount} documents</span> · updated just now
              </div>
            </div>
          </div>

          {/* upload panel takes full width here */}
          <div style={{
            background: t.surface, borderRadius: 16,
            border: `1px solid ${t.border}`,
            padding: 28,
            position: 'relative', overflow: 'hidden',
          }}>
            {/* drop zone */}
            <div style={{
              border: `1.5px dashed ${dragActive ? accent.hue : `${accent.hue}44`}`,
              background: dragActive ? `${accent.hue}10` : `${accent.hue}05`,
              borderRadius: 14,
              padding: '24px 28px',
              display: 'flex', alignItems: 'center', gap: 18,
              transition: 'all 200ms',
              transform: dragActive ? 'scale(1.005)' : 'scale(1)',
              marginBottom: 22,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 12,
                background: accent.soft, border: `1px solid ${accent.hue}40`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transform: dragActive ? 'translateY(-4px)' : 'translateY(0)',
                transition: 'transform 200ms',
              }}>
                <Icon name="upload" size={22} color={accent.hue} stroke={1.8}/>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 16, fontWeight: 600, color: t.text, marginBottom: 2,
                }}>
                  {dragActive ? 'Release to upload to Legal Compliance' : 'Drop PDF files here or browse'}
                </div>
                <div style={{ fontSize: 13, color: t.text2 }}>
                  PDF only · Max 20 MB per file · Files stay private to this notebook
                </div>
              </div>
              {dragActive && (
                <div style={{
                  padding: '6px 12px', borderRadius: 999,
                  background: accent.hue, color: '#fff',
                  fontSize: 12, fontWeight: 600,
                  opacity: dragOpa,
                }}>
                  3 PDFs detected
                </div>
              )}
            </div>

            {/* file rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {UPLOAD_FILES.map((f, i) => (
                <div key={i} style={{
                  opacity: fileDropO(i),
                  transform: `translateY(${fileDropY(i)}px)`,
                }}>
                  <FileRow
                    file={f}
                    localTime={localTime - fileStart[i]}
                    stageOffsets={stageOffsets[i]}
                    accent={accent}
                    mode={mode}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </AppShell>

      {/* caption appears once all files are ready */}
      {localTime > 5.6 && (
        <Sprite start={0} end={duration}>
          <div style={{
            position: 'absolute', left: 312, bottom: 60,
            opacity: clamp((localTime - 5.6) / 0.4, 0, 1) * (1 - clamp((localTime - 7.5) / 0.5, 0, 1)),
            background: 'rgba(17,24,39,0.92)',
            backdropFilter: 'blur(20px)',
            color: '#F9FAFB',
            padding: '12px 18px', borderRadius: 12,
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14,
            display: 'flex', alignItems: 'center', gap: 10,
            border: '1px solid rgba(255,255,255,0.08)',
            maxWidth: 560,
          }}>
            <Icon name="check" size={14} color="#22C55E" stroke={2.5}/>
            Files are parsed, chunked and indexed. Now they're ready to be cited.
          </div>
        </Sprite>
      )}
    </div>
  );
}

function FileRow({ file, localTime, stageOffsets, accent, mode }) {
  const t = Theme[mode];
  const stages = ['Uploading', 'Extracting', 'Chunking', 'Indexing', 'Ready'];

  // determine current stage
  let stage = 0;
  for (let i = 0; i < stageOffsets.length; i++) {
    if (localTime >= stageOffsets[i]) stage = i;
  }
  const currentStageStart = stageOffsets[stage];
  const currentStageEnd = stage < stageOffsets.length - 1 ? stageOffsets[stage + 1] : currentStageStart + 0.3;
  const stageProg = clamp((localTime - currentStageStart) / (currentStageEnd - currentStageStart), 0, 1);

  // overall progress 0..1 across all stages (Ready = 1)
  const totalEnd = stageOffsets[stageOffsets.length - 1];
  const overall = clamp(localTime / totalEnd, 0, 1);

  const isReady = stage >= 4;
  const flashOpa = (isReady && localTime < totalEnd + 0.6) ? (1 - (localTime - totalEnd) / 0.6) : 0;

  return (
    <div style={{
      background: t.surface,
      border: `1px solid ${isReady ? `${accent.hue}33` : t.border}`,
      borderRadius: 12,
      padding: '14px 16px',
      display: 'flex', alignItems: 'center', gap: 14,
      position: 'relative', overflow: 'hidden',
    }}>
      {/* success flash overlay */}
      {flashOpa > 0 && (
        <div style={{
          position: 'absolute', inset: 0,
          background: `linear-gradient(90deg, ${accent.hue}18, transparent)`,
          opacity: flashOpa,
          pointerEvents: 'none',
        }}/>
      )}

      <div style={{
        width: 40, height: 40, borderRadius: 8,
        background: isReady ? accent.soft : t.muted,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative',
        flexShrink: 0,
      }}>
        <Icon name="file-text" size={20} color={isReady ? accent.hue : t.text2}/>
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14, fontWeight: 500,
          color: t.text, marginBottom: 4,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{file.name}</div>
        <div style={{
          fontSize: 11.5, color: t.text2,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span>{file.size}</span>
          <span style={{ color: t.text3 }}>·</span>
          <span>{file.pages} pages</span>
          <span style={{ color: t.text3 }}>·</span>
          <span style={{ color: isReady ? accent.hue : accent.hue, fontWeight: 500 }}>
            {isReady ? 'Ready' : stages[stage] + '…'}
          </span>
        </div>
      </div>

      {/* stage indicators */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        {stages.slice(0, 4).map((s, i) => {
          const done = stage > i;
          const active = stage === i;
          return (
            <React.Fragment key={i}>
              <div style={{
                width: 22, height: 22, borderRadius: 11,
                background: done ? accent.hue : (active ? `${accent.hue}33` : t.muted),
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'relative',
                transition: 'background 200ms',
              }}>
                {done && <Icon name="check" size={11} color="#fff" stroke={3}/>}
                {active && (
                  <div style={{
                    width: 6, height: 6, borderRadius: 3, background: accent.hue,
                    boxShadow: `0 0 0 4px ${accent.hue}22`,
                  }}/>
                )}
              </div>
              {i < 3 && (
                <div style={{
                  width: 18, height: 2,
                  background: stage > i ? accent.hue : t.muted,
                  transition: 'background 200ms',
                }}/>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* progress bar at bottom */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        height: 2, background: t.muted,
      }}>
        <div style={{
          height: '100%', width: `${overall * 100}%`,
          background: accent.hue,
          transition: 'width 200ms ease-out',
        }}/>
      </div>
    </div>
  );
}

// ============================================================================
// SCENE 6 — ASK QUESTION (30 → 36s, duration 6s)
// ============================================================================

const QUESTION = 'What are our remote work obligations under the new 2026 policy?';

function S6_Ask() {
  const { localTime, duration } = useSprite();
  const { t, mode, accent } = useTheme();

  // suggestions appear 0 → 0.5
  const suggOpa = clamp(localTime / 0.5, 0, 1);

  // start typing 0.8s
  const typeStart = 0.8;
  const typeDur = 2.6;
  const typeProg = clamp((localTime - typeStart) / typeDur, 0, 1);
  const typed = QUESTION.slice(0, Math.floor(QUESTION.length * Easing.easeInOutCubic(typeProg)));

  // click send at 3.6
  const sendClick = localTime > 3.5 && localTime < 3.9;
  const sentT = clamp((localTime - 3.7) / 0.3, 0, 1);

  // thinking checklist after send
  const thinkStart = 3.9;
  const steps = [
    { label: 'Searching notebook sources',     t: 0.0 },
    { label: 'Finding relevant sections',      t: 0.5 },
    { label: 'Checking document evidence',     t: 1.0 },
    { label: 'Drafting grounded answer',       t: 1.5 },
  ];

  // exit
  const exitT = clamp((localTime - (duration - 0.4)) / 0.4, 0, 1);
  const outO = 1 - exitT;

  const cursorPath = [
    { t: 0.0, x: 1860, y: 1000 },
    { t: 0.6, x: 1480, y: 980 },  // on suggestion
    { t: 3.5, x: 1820, y: 980 },
    { t: 3.7, x: 1820, y: 980, click: true },
    { t: 5.5, x: 1820, y: 980 },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: outO }}>
      <AppShell active="notebooks" notebookHint="Legal Compliance · indigo theme">
        <NotebookBackground accent={accent} mode={mode} intensity={1}/>

        <div style={{ position: 'relative', padding: '36px 56px' }}>
          {/* compact notebook header */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24,
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: accent.soft, border: `1px solid ${accent.hue}33`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="scale" size={22} color={accent.hue} stroke={1.8}/>
            </div>
            <div>
              <div style={{
                fontFamily: 'Geist, system-ui, sans-serif',
                fontSize: 22, fontWeight: 600, color: t.text, letterSpacing: '-0.02em',
              }}>Legal Compliance</div>
              <div style={{ fontSize: 12, color: t.text2 }}>
                3 documents · 93 pages indexed
              </div>
            </div>
            <div style={{ flex: 1 }}/>
            <StatusPill status="Ready" accent={accent} mode={mode}/>
          </div>

          {/* two-column: sources (compact) + ask */}
          <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 24 }}>
            {/* sources rail */}
            <div style={{
              background: t.surface, borderRadius: 16,
              border: `1px solid ${t.border}`,
              padding: 18,
              alignSelf: 'start',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Icon name="folder" size={15} color={accent.hue}/>
                <div style={{ fontSize: 13, fontWeight: 600, color: t.text }}>Sources</div>
                <div style={{ marginLeft: 'auto', fontSize: 11, color: t.text3 }}>3</div>
              </div>
              {UPLOAD_FILES.map((f, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 10px', borderRadius: 8,
                  background: i === 0 && localTime > 3.9 ? `${accent.hue}10` : 'transparent',
                  marginBottom: 2,
                  border: i === 0 && localTime > 3.9 ? `1px solid ${accent.hue}30` : '1px solid transparent',
                }}>
                  <Icon name="file-text" size={14} color={accent.hue}/>
                  <div style={{
                    flex: 1, minWidth: 0,
                    fontFamily: 'Geist Mono, monospace', fontSize: 10.5,
                    color: t.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{f.name}</div>
                  <div style={{ fontSize: 10, color: t.text3 }}>{f.pages}p</div>
                </div>
              ))}
            </div>

            {/* ask panel */}
            <div style={{
              background: t.surface, borderRadius: 16,
              border: `1px solid ${t.border}`,
              padding: 28,
              minHeight: 700,
              display: 'flex', flexDirection: 'column',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                <Icon name="sparkle" size={18} color={accent.hue}/>
                <div style={{ fontFamily: 'Geist, system-ui, sans-serif', fontSize: 16, fontWeight: 600, color: t.text }}>
                  Ask
                </div>
              </div>

              {/* before send: suggestions + empty */}
              {localTime < 3.7 && (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 20, opacity: 1 - sentT }}>
                  <div style={{
                    width: 64, height: 64, borderRadius: 16,
                    background: accent.soft, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transform: `scale(${1 + Math.sin(localTime * 1.5) * 0.03})`,
                  }}>
                    <Icon name="sparkle" size={28} color={accent.hue} stroke={1.5}/>
                  </div>
                  <div style={{ fontSize: 14, color: t.text2, textAlign: 'center', maxWidth: 380 }}>
                    Ask anything about your <strong style={{ color: t.text }}>3 documents</strong>. Answers will cite specific pages.
                  </div>
                  <div style={{
                    display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center',
                    maxWidth: 720, opacity: suggOpa,
                  }}>
                    {[
                      'Summarize the remote work policy',
                      'What are our compliance obligations?',
                      'Which deadlines appear in the filings?',
                      'What policies changed for 2026?',
                    ].map((s, i) => (
                      <div key={i} style={{
                        padding: '8px 14px', borderRadius: 999,
                        background: t.muted, border: `1px solid ${t.border}`,
                        fontSize: 12.5, color: t.text2,
                        opacity: clamp((localTime - 0.1 - i * 0.08) / 0.3, 0, 1),
                      }}>
                        {s}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* after send: thinking */}
              {localTime >= 3.7 && (
                <div style={{
                  display: 'flex', flexDirection: 'column', gap: 14,
                  padding: 22,
                  background: t.muted,
                  borderRadius: 14,
                  border: `1px solid ${t.border}`,
                  opacity: sentT,
                }}>
                  {/* user question echo */}
                  <div style={{
                    fontFamily: 'Geist, system-ui, sans-serif',
                    fontSize: 18, fontWeight: 500, color: t.text, letterSpacing: '-0.015em',
                    marginBottom: 8, paddingBottom: 14,
                    borderBottom: `1px solid ${t.border}`,
                  }}>
                    {QUESTION}
                  </div>

                  {steps.map((step, i) => {
                    const stepStart = thinkStart + step.t;
                    const stepProg = clamp((localTime - stepStart) / 0.4, 0, 1);
                    const isActive = localTime >= stepStart && localTime < stepStart + 0.5;
                    const isDone = localTime >= stepStart + 0.5;
                    return (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        opacity: stepProg,
                        transform: `translateY(${(1 - stepProg) * 8}px)`,
                      }}>
                        <div style={{
                          width: 20, height: 20, borderRadius: 10,
                          background: isDone ? accent.hue : (isActive ? `${accent.hue}22` : t.muted),
                          border: isActive ? `2px solid ${accent.hue}` : `1px solid ${t.border}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          {isDone && <Icon name="check" size={11} color="#fff" stroke={3}/>}
                          {isActive && !isDone && (
                            <div style={{ width: 6, height: 6, borderRadius: 3, background: accent.hue }}/>
                          )}
                        </div>
                        <div style={{
                          fontSize: 14, color: isDone ? t.text2 : t.text, fontWeight: 500,
                          fontFamily: 'Geist, system-ui, sans-serif',
                        }}>
                          {step.label}{isActive && !isDone ? '…' : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ flex: 1 }}/>

              {/* question input — always visible at bottom */}
              <div style={{
                marginTop: 18,
                borderRadius: 14,
                border: `1.5px solid ${typeProg > 0 ? accent.hue : t.border}`,
                background: t.surface,
                boxShadow: typeProg > 0 ? `0 0 0 4px ${accent.hue}10` : 'none',
                padding: 14,
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <div style={{
                  flex: 1, fontSize: 15, lineHeight: 1.5,
                  fontFamily: 'Geist, system-ui, sans-serif',
                  color: typed ? t.text : t.text3,
                }}>
                  {typed || 'Ask a question about this notebook…'}
                  {typeProg > 0 && typeProg < 1 && (
                    <span style={{
                      display: 'inline-block', width: 2, height: 18,
                      background: accent.hue, verticalAlign: 'middle', marginLeft: 1,
                      opacity: Math.floor(localTime * 3) % 2,
                    }}/>
                  )}
                </div>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  fontSize: 11, color: t.text3, marginRight: 4,
                }}>
                  <span style={{
                    padding: '2px 6px', borderRadius: 4,
                    border: `1px solid ${t.border}`,
                    fontFamily: 'Geist Mono, monospace', fontSize: 10,
                  }}>↵</span> to send
                </div>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: typed ? accent.hue : t.border,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: sendClick ? `0 0 0 6px ${accent.hue}33` : 'none',
                  transform: sendClick ? 'scale(0.96)' : 'scale(1)',
                  transition: 'all 150ms',
                }}>
                  <Icon name="arrow-up" size={18} color="#fff" stroke={2.2}/>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AppShell>

      <Cursor waypoints={cursorPath}/>
    </div>
  );
}

// ============================================================================
// SCENE 7 — STREAMING ANSWER (36 → 43.5s, duration 7.5s)
// ============================================================================

const ANSWER_PARAS = [
  "Under the 2026 policy, employees may request remote work for up to three days per week, subject to manager approval and the role's eligibility classification.",
  "Managers must respond to requests within ten business days, and any denial must reference the documented eligibility criteria from the employee handbook.",
  "Cross-border arrangements require additional review from People Ops and Legal, and are limited to the 14 countries listed in Appendix C.",
];

const CITATIONS = [
  { file: 'remote-work-policy-2026.pdf',  page: 4,  quote: '"…employees may request remote work for up to three working days per week, subject to manager approval…"', relevance: 'High' },
  { file: 'employment-handbook-v12.pdf',  page: 38, quote: '"Managers are required to respond to remote work requests within ten business days of submission…"',     relevance: 'High' },
  { file: 'compliance-q4-filings.pdf',    page: 9,  quote: '"Cross-border remote arrangements are limited to jurisdictions listed in Appendix C of the policy…"',     relevance: 'Med' },
];

function S7_Answer() {
  const { localTime, duration } = useSprite();
  const { t, mode, accent } = useTheme();

  // entry — answer card materializes 0 → 0.4
  const cardOpa = Easing.easeOutCubic(clamp(localTime / 0.4, 0, 1));

  // streaming paragraphs
  const paraStarts = [0.4, 1.8, 3.2];
  const paraDurs   = [1.4, 1.4, 1.4];
  const renderPara = (i) => {
    const start = paraStarts[i];
    const dur = paraDurs[i];
    const prog = clamp((localTime - start) / dur, 0, 1);
    return ANSWER_PARAS[i].slice(0, Math.floor(ANSWER_PARAS[i].length * prog));
  };

  // citations fade in after 4.7
  const citStart = 4.7;
  const citOpa = (i) => clamp((localTime - citStart - i * 0.18) / 0.5, 0, 1);

  // exit fade
  const exitT = clamp((localTime - (duration - 0.6)) / 0.6, 0, 1);
  const outO = 1 - exitT;

  // subtle camera zoom toward answer area
  const camS = 1 + clamp(localTime / 6, 0, 1) * 0.04;

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: outO }}>
      <AppShell active="notebooks" notebookHint="Legal Compliance · indigo theme">
        <NotebookBackground accent={accent} mode={mode} intensity={1}/>

        <div style={{
          position: 'relative', padding: '36px 56px',
          transform: `scale(${camS})`, transformOrigin: '60% 50%',
        }}>
          {/* compact header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: accent.soft, border: `1px solid ${accent.hue}33`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="scale" size={22} color={accent.hue} stroke={1.8}/>
            </div>
            <div>
              <div style={{
                fontFamily: 'Geist, system-ui, sans-serif',
                fontSize: 22, fontWeight: 600, color: t.text, letterSpacing: '-0.02em',
              }}>Legal Compliance</div>
              <div style={{ fontSize: 12, color: t.text2 }}>3 documents · 93 pages indexed</div>
            </div>
          </div>

          {/* answer panel */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24 }}>
            {/* answer card */}
            <div style={{
              background: t.surface, borderRadius: 16,
              border: `1px solid ${t.border}`,
              padding: 0,
              opacity: cardOpa,
              transform: `translateY(${(1 - cardOpa) * 12}px)`,
              overflow: 'hidden',
            }}>
              {/* user question header */}
              <div style={{
                padding: '20px 28px',
                background: t.muted,
                borderBottom: `1px solid ${t.border}`,
                display: 'flex', alignItems: 'flex-start', gap: 12,
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 14,
                  background: t.text, color: t.surface,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 600, flexShrink: 0,
                }}>S</div>
                <div style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 17, fontWeight: 500, color: t.text, lineHeight: 1.4,
                  letterSpacing: '-0.01em',
                  flex: 1,
                  paddingTop: 4,
                }}>{QUESTION}</div>
              </div>

              {/* answer body */}
              <div style={{ padding: '24px 28px' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18,
                }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 6,
                    background: accent.hue, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon name="sparkle" size={14} color="#fff" stroke={2}/>
                  </div>
                  <div style={{
                    fontFamily: 'Geist, system-ui, sans-serif',
                    fontSize: 13, fontWeight: 600, color: accent.hue,
                    letterSpacing: '0.04em', textTransform: 'uppercase',
                  }}>Grounded answer</div>
                  <div style={{
                    marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6,
                    fontSize: 11, color: t.text3,
                  }}>
                    <Icon name="check" size={11} color={t.success || '#16A34A'} stroke={2.5}/>
                    From 3 sources
                  </div>
                </div>

                {/* accent rail + paragraphs */}
                <div style={{ display: 'flex', gap: 18 }}>
                  <div style={{
                    width: 3, borderRadius: 2,
                    background: `linear-gradient(180deg, ${accent.hue}, ${accent.hue}66)`,
                    flexShrink: 0,
                  }}/>
                  <div style={{ flex: 1 }}>
                    {ANSWER_PARAS.map((p, i) => {
                      const shown = renderPara(i);
                      const isActive = localTime >= paraStarts[i] && localTime < paraStarts[i] + paraDurs[i];
                      return (
                        <p key={i} style={{
                          fontFamily: 'Geist, system-ui, sans-serif',
                          fontSize: 16, lineHeight: 1.65, color: t.text,
                          margin: i === 0 ? '0 0 14px' : '0 0 14px',
                          textWrap: 'pretty',
                        }}>
                          {shown}
                          {/* inline citation marker after each completed para */}
                          {shown.length === ANSWER_PARAS[i].length && (
                            <sup style={{
                              marginLeft: 4,
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              width: 18, height: 18, borderRadius: 9,
                              background: accent.soft, color: accent.hue,
                              fontSize: 10, fontWeight: 700,
                              fontFamily: 'Geist Mono, monospace',
                              border: `1px solid ${accent.hue}40`,
                            }}>{i + 1}</sup>
                          )}
                          {isActive && (
                            <span style={{
                              display: 'inline-block', width: 8, height: 16, marginLeft: 2,
                              background: accent.hue,
                              verticalAlign: 'middle',
                              opacity: Math.floor(localTime * 6) % 2 ? 1 : 0.3,
                            }}/>
                          )}
                        </p>
                      );
                    })}
                  </div>
                </div>

                {/* action row */}
                <div style={{
                  marginTop: 22, paddingTop: 18,
                  borderTop: `1px solid ${t.border}`,
                  display: 'flex', alignItems: 'center', gap: 10,
                  opacity: localTime > 4.5 ? 1 : 0,
                  transition: 'opacity 300ms',
                }}>
                  <ActionButton label="Copy"      icon="check" mode={mode}/>
                  <ActionButton label="Regenerate" icon="sparkle" mode={mode}/>
                  <ActionButton label="Follow up" icon="arrow-right" mode={mode}/>
                  <div style={{ flex: 1 }}/>
                  <div style={{ fontSize: 11, color: t.text3, fontFamily: 'Geist Mono, monospace' }}>
                    <span style={{ color: accent.hue }}>●</span> high confidence
                  </div>
                </div>
              </div>
            </div>

            {/* citations panel */}
            <div style={{
              background: t.surface, borderRadius: 16,
              border: `1px solid ${t.border}`,
              padding: 20,
              alignSelf: 'start',
              opacity: cardOpa,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16,
              }}>
                <Icon name="quote" size={15} color={accent.hue}/>
                <div style={{
                  fontFamily: 'Geist, system-ui, sans-serif',
                  fontSize: 13, fontWeight: 600, color: t.text,
                  letterSpacing: '0.04em', textTransform: 'uppercase',
                }}>Sources</div>
                <div style={{ marginLeft: 'auto', fontSize: 11, color: t.text3 }}>3 cited</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {CITATIONS.map((c, i) => {
                  const opa = citOpa(i);
                  return (
                    <div key={i} style={{
                      padding: '12px 14px',
                      background: t.muted,
                      border: `1px solid ${t.border}`,
                      borderRadius: 10,
                      opacity: opa,
                      transform: `translateY(${(1 - opa) * 10}px)`,
                    }}>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6,
                      }}>
                        <div style={{
                          width: 18, height: 18, borderRadius: 9,
                          background: accent.hue, color: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, fontWeight: 700,
                          fontFamily: 'Geist Mono, monospace',
                        }}>{i + 1}</div>
                        <div style={{
                          flex: 1, minWidth: 0,
                          fontFamily: 'Geist Mono, monospace', fontSize: 10.5, color: t.text,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500,
                        }}>{c.file}</div>
                      </div>
                      <div style={{
                        fontSize: 11.5, color: t.text2, lineHeight: 1.5,
                        marginBottom: 8, fontStyle: 'italic',
                      }}>{c.quote}</div>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        fontSize: 10.5, color: t.text3,
                      }}>
                        <span>page {c.page}</span>
                        <span>·</span>
                        <span style={{
                          color: c.relevance === 'High' ? accent.hue : t.text2,
                          fontWeight: 600,
                        }}>{c.relevance} relevance</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </AppShell>

      {/* persistent caption */}
      {localTime > 5.4 && (
        <Sprite start={0} end={duration}>
          <div style={{
            position: 'absolute', left: 312, bottom: 60,
            opacity: clamp((localTime - 5.4) / 0.4, 0, 1) * (1 - clamp((localTime - 7.0) / 0.5, 0, 1)),
            background: 'rgba(17,24,39,0.92)',
            backdropFilter: 'blur(20px)',
            color: '#F9FAFB',
            padding: '12px 18px', borderRadius: 12,
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14,
            display: 'flex', alignItems: 'center', gap: 10,
            border: '1px solid rgba(255,255,255,0.08)',
            maxWidth: 580,
          }}>
            <Icon name="quote" size={14} color={accent.hue}/>
            Every claim links to the exact page it came from. No hallucinations.
          </div>
        </Sprite>
      )}
    </div>
  );
}

function ActionButton({ label, icon, mode = 'light' }) {
  const t = Theme[mode];
  return (
    <div style={{
      padding: '7px 12px', borderRadius: 8,
      background: t.muted, border: `1px solid ${t.border}`,
      fontSize: 12, fontWeight: 500, color: t.text2,
      display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>
      <Icon name={icon} size={13} color={t.text2}/>
      {label}
    </div>
  );
}

// ============================================================================
// SCENE 8 — END CARD (43.5 → 48s, duration 4.5s)
// ============================================================================
function S8_End() {
  const { localTime, duration } = useSprite();
  const { accent } = useTheme();

  // entry: dark bg fades in then wordmark scales up
  const bg = Easing.easeOutCubic(clamp(localTime / 0.5, 0, 1));
  const wordIn = Easing.easeOutCubic(clamp((localTime - 0.3) / 0.7, 0, 1));
  const taglineIn = clamp((localTime - 0.9) / 0.6, 0, 1);
  const ctaIn = clamp((localTime - 1.6) / 0.5, 0, 1);

  // exit fade
  const exitT = clamp((localTime - (duration - 0.5)) / 0.5, 0, 1);
  const outO = (1 - exitT) * bg;

  return (
    <div style={{
      position: 'absolute', inset: 0, opacity: outO,
      background: 'radial-gradient(ellipse at 50% 50%, #1a1d3a 0%, #07080f 75%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    }}>
      {/* drifting glow */}
      <div style={{
        position: 'absolute',
        left: '50%', top: '50%',
        width: 1100, height: 700, borderRadius: '50%',
        background: 'radial-gradient(ellipse, rgba(129,140,248,0.35) 0%, transparent 60%)',
        filter: 'blur(60px)',
        transform: `translate(-50%, -50%) scale(${1 + Math.sin(localTime * 0.3) * 0.05})`,
        pointerEvents: 'none',
      }}/>

      {/* particle stars */}
      {Array.from({ length: 50 }).map((_, i) => {
        const sx = (i * 137) % W;
        const sy = (i * 211) % H;
        const tw = (Math.sin(localTime * 1.0 + i) + 1) / 2;
        return (
          <div key={i} style={{
            position: 'absolute', left: sx, top: sy,
            width: 2, height: 2,
            background: 'rgba(199,210,254,0.7)', borderRadius: '50%',
            opacity: 0.2 + tw * 0.4,
          }}/>
        );
      })}

      <div style={{
        position: 'relative', zIndex: 1,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        maxWidth: 1200, padding: '0 80px',
      }}>
        {/* glyph + wordmark */}
        <div style={{
          opacity: wordIn,
          transform: `scale(${0.94 + wordIn * 0.06})`,
          marginBottom: 40,
        }}>
          <OpenLMWordmark size={56} color="#F9FAFB" accent="#818CF8"/>
        </div>

        {/* tagline */}
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 56, fontWeight: 500, color: '#F9FAFB',
          letterSpacing: '-0.03em', lineHeight: 1.1,
          textAlign: 'center',
          opacity: taglineIn,
          transform: `translateY(${(1 - taglineIn) * 10}px)`,
          marginBottom: 24,
          whiteSpace: 'nowrap',
        }}>
          Every answer, <em style={{
            fontFamily: 'Instrument Serif, Georgia, serif',
            fontStyle: 'italic', fontWeight: 400,
            color: '#A5B4FC',
          }}>grounded</em> in your documents.
        </div>

        {/* sub */}
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif',
          fontSize: 17, color: '#9CA3AF', letterSpacing: '0.005em',
          opacity: taglineIn * 0.85,
          maxWidth: 640, textAlign: 'center', lineHeight: 1.55,
          marginBottom: 40,
        }}>
          The enterprise notebook portal for document-grounded intelligence.
        </div>

        {/* CTA strip */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          opacity: ctaIn,
          transform: `translateY(${(1 - ctaIn) * 8}px)`,
        }}>
          <div style={{
            padding: '14px 26px', borderRadius: 12,
            background: '#4F46E5', color: '#fff',
            fontFamily: 'Geist, system-ui, sans-serif',
            fontSize: 14, fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: 8,
            boxShadow: '0 8px 28px rgba(79,70,229,0.5)',
          }}>
            Start your first notebook
            <Icon name="arrow-right" size={16} color="#fff" stroke={2}/>
          </div>
          <div style={{
            padding: '14px 26px', borderRadius: 12,
            background: 'rgba(255,255,255,0.06)', color: '#F9FAFB',
            border: '1px solid rgba(255,255,255,0.12)',
            fontFamily: 'Geist, system-ui, sans-serif',
            fontSize: 14, fontWeight: 500,
          }}>
            Book a demo
          </div>
        </div>
      </div>

      {/* domain */}
      <div style={{
        position: 'absolute', bottom: 56, left: 0, right: 0,
        textAlign: 'center',
        fontFamily: 'Geist Mono, monospace', fontSize: 12,
        color: '#6B7280', letterSpacing: '0.22em',
        opacity: ctaIn,
        textTransform: 'uppercase',
      }}>
        openlm.co
      </div>
    </div>
  );
}

// ── expose all scenes ───────────────────────────────────────────────────────
Object.assign(window, {
  Cursor,
  S1_Brand, S2_Login, S3_Dashboard, S4_Enter, S5_Upload, S6_Ask, S7_Answer, S8_End,
});
