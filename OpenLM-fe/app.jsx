// app.jsx — root: Stage + scene sequencing + dark/light tweak panel.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "mode": "light",
  "accent": "legal"
}/*EDITMODE-END*/;

// scene timeline (seconds). order matters; each window is contiguous.
const TIMELINE = [
  { id: 'brand',     start: 0.0,  end: 3.5,  component: 'S1_Brand'     },
  { id: 'login',     start: 3.5,  end: 10.0, component: 'S2_Login'     },
  { id: 'dashboard', start: 10.0, end: 17.0, component: 'S3_Dashboard' },
  { id: 'enter',     start: 17.0, end: 22.0, component: 'S4_Enter'     },
  { id: 'upload',    start: 22.0, end: 30.0, component: 'S5_Upload'    },
  { id: 'ask',       start: 30.0, end: 36.0, component: 'S6_Ask'       },
  { id: 'answer',    start: 36.0, end: 43.5, component: 'S7_Answer'    },
  { id: 'end',       start: 43.5, end: 48.0, component: 'S8_End'       },
];

const DURATION = 48.0;

function TimestampLabel() {
  // updates the data-screen-label on the video root once per second so
  // chat comments at a timestamp map to a known second.
  const time = useTime();
  const sec = Math.floor(time);
  React.useEffect(() => {
    const root = document.getElementById('video-root');
    if (root) {
      const scene = TIMELINE.find(s => time >= s.start && time < s.end) || TIMELINE[TIMELINE.length - 1];
      root.setAttribute('data-screen-label', `t=${sec}s · ${scene.id}`);
    }
  }, [sec]);
  return null;
}

function App() {
  const [values, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const mode = values.mode;
  const accentKey = values.accent;
  const accent = Accents[accentKey] || Accents.legal;
  const t = Theme[mode];

  const themeValue = React.useMemo(() => ({ mode, t, accent }), [mode, accent, t]);

  return (
    <ThemeContext.Provider value={themeValue}>
      <div id="video-root" data-screen-label="t=0s · brand" style={{ position: 'absolute', inset: 0 }}>
        <Stage width={1920} height={1080} duration={DURATION} background="#000" persistKey="openlm-video">
          <TimestampLabel/>
          {TIMELINE.map(s => {
            const Comp = window[s.component];
            return (
              <Sprite key={s.id} start={s.start} end={s.end}>
                <Comp/>
              </Sprite>
            );
          })}
        </Stage>
      </div>

      <TweaksPanel title="Tweaks">
        <TweakSection label="Appearance">
          <TweakRadio
            label="Theme"
            value={mode}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark',  label: 'Dark'  },
            ]}
            onChange={(v) => setTweak('mode', v)}
          />
        </TweakSection>

        <TweakSection label="Notebook accent">
          <TweakSelect
            label="Accent"
            value={accentKey}
            options={[
              { value: 'legal',     label: 'Legal · Indigo'    },
              { value: 'finance',   label: 'Finance · Emerald' },
              { value: 'hr',        label: 'HR · Purple'       },
              { value: 'eng',       label: 'Engineering · Cyan'},
              { value: 'ops',       label: 'Operations · Amber'},
              { value: 'marketing', label: 'Marketing · Pink'  },
            ]}
            onChange={(v) => setTweak('accent', v)}
          />
          <div style={{
            display: 'flex', gap: 6, marginTop: 8,
            padding: '8px 4px',
          }}>
            {Object.entries(Accents).map(([k, a]) => (
              <button key={k} onClick={() => setTweak('accent', k)}
                title={a.name}
                style={{
                  width: 28, height: 28, borderRadius: 6,
                  background: a.hue,
                  border: k === accentKey ? '2px solid #fff' : '2px solid transparent',
                  boxShadow: k === accentKey ? `0 0 0 2px ${a.hue}` : 'none',
                  cursor: 'pointer',
                  padding: 0,
                }}/>
            ))}
          </div>
        </TweakSection>
      </TweaksPanel>
    </ThemeContext.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
