import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalShell } from '../components/PortalShell.tsx';
import { Icon } from '../ui/Icon.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useSession } from '../context/SessionContext.tsx';
import { loadRecentQuestions, formatRelative, type RecentQuestion } from '../data/aggregate.ts';
import { EmptyState } from './AllNotebooks.tsx';

export function RecentPage() {
  const navigate = useNavigate();
  const { t, accent } = useTheme();
  const { T } = useLanguage();
  const { user, signOut } = useSession();
  const [items, setItems] = useState<RecentQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecentQuestions().then(setItems).catch(() => setItems([])).finally(() => setLoading(false));
  }, []);

  return (
    <PortalShell active="recent" user={user} onSignOut={() => { signOut(); navigate('/login'); }}>
      <div style={{ padding: '40px 56px', maxWidth: 900, margin: '0 auto' }}>
        <div style={{
          fontFamily: 'Geist, system-ui, sans-serif', fontSize: 28, fontWeight: 600,
          color: t.text, letterSpacing: '-0.02em', marginBottom: 6,
        }}>{T.recent.title}</div>
        <div style={{ fontSize: 14, color: t.text2, marginBottom: 24 }}>
          {loading ? T.common.loading : T.recent.subtitle(items.length)}
        </div>

        {!loading && items.length === 0 && (
          <EmptyState
            t={t}
            title={T.recent.emptyTitle}
            body={T.recent.emptyBody}
            action={() => navigate('/notebooks')}
            actionLabel={T.recent.browseNotebooks}
          />
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((q, i) => (
            <button
              key={i}
              onClick={() => navigate(`/notebook/${q.projectId}`)}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 12,
                padding: '14px 16px', borderRadius: 10,
                background: t.surface, border: `1px solid ${t.border}`,
                cursor: 'pointer', textAlign: 'left', width: '100%',
              }}
            >
              <div style={{
                width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                background: accent.soft, border: `1px solid ${accent.hue}33`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon name="quote" size={14} color={accent.hue} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontFamily: 'Geist, system-ui, sans-serif', fontSize: 14, fontWeight: 500,
                  color: t.text, lineHeight: 1.45,
                }}>{q.question}</div>
                <div style={{ fontSize: 11.5, color: t.text3, marginTop: 4, display: 'flex', gap: 8 }}>
                  <span style={{ color: accent.hue, fontWeight: 600 }}>{q.projectName}</span>
                  {q.ts > 0 && (<><span>·</span><span>{formatRelative(q.ts, T)}</span></>)}
                </div>
              </div>
              <Icon name="arrow-right" size={15} color={t.text3} />
            </button>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
