import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandPanelAnimation } from '../components/BrandPanelAnimation.tsx';
import { useSession } from '../context/SessionContext.tsx';
import * as api from '../api/client.ts';
import { Icon } from '../ui/Icon.tsx';
import { OpenLMWordmark } from '../ui/Logo.tsx';
import { MiniSpinner } from '../ui/Spinner.tsx';
import type { IconName } from '../types/index.ts';

const inputStyle: CSSProperties = {
  width: '100%', height: 44,
  border: '1.5px solid #E5E7EB',
  borderRadius: 10,
  background: '#fff',
  padding: '0 14px 0 40px',
  fontFamily: 'Geist, system-ui, sans-serif',
  fontSize: 14,
  color: '#111827',
  outline: 'none',
  transition: 'border-color 150ms, box-shadow 150ms',
  boxSizing: 'border-box',
};

export function LoginPage() {
  const navigate = useNavigate();
  const { user, signIn } = useSession();
  const [email, setEmail] = useState('sarah.chen@acme.co');
  const [password, setPassword] = useState('demo1234');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (loading || success) return;
    setLoading(true);
    window.setTimeout(async () => {
      const derived = email.split('@')[0]
        .split(/[._-]/)
        .filter(Boolean)
        .map((p) => p[0].toUpperCase() + p.slice(1))
        .join(' ') || 'Team Member';
      // Prefer the name saved on the backend; seed it on first sign-in.
      let name = derived;
      try {
        const profile = await api.getProfile(email);
        if (profile?.name) name = profile.name;
        else await api.updateProfile(email, derived);
      } catch { /* backend offline — fall back to the derived name */ }
      setLoading(false);
      setSuccess(true);
      signIn({ email, name });
      window.setTimeout(() => navigate('/dashboard'), 400);
    }, 700);
  };

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', background: '#0a0a0a', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 32, top: 28, zIndex: 5 }}>
        <OpenLMWordmark size={22} color="#fff" accent="#818CF8" />
      </div>

      <div style={{
        flex: 1, position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(135deg, #0F1F4A 0%, #1E1B4B 60%, #2E1065 100%)',
      }}>
        <BrandPanelAnimation />
        <div style={{ position: 'absolute', left: 64, bottom: 96, maxWidth: 540, color: '#fff' }}>
          <div style={{
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 13,
            letterSpacing: '0.22em', textTransform: 'uppercase',
            color: '#A5B4FC', marginBottom: 16, fontWeight: 500,
          }}>OpenLM · Workspace</div>
          <div style={{
            fontFamily: 'Geist, system-ui, sans-serif', fontSize: 44,
            fontWeight: 500, lineHeight: 1.1, letterSpacing: '-0.025em',
          }}>
            Your documents,<br />asked anything.
          </div>
          <div style={{ marginTop: 18, fontSize: 15, color: '#C7D2FE', lineHeight: 1.55, maxWidth: 400 }}>
            Notebooks that read your files and answer with citations — built for the way enterprise teams work.
          </div>
        </div>
      </div>

      <div style={{
        width: 520, background: '#FFFFFF',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '0 48px',
      }}>
        <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: 380 }}>
          <div style={{
            fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 600,
            fontSize: 30, color: '#111827', letterSpacing: '-0.025em', marginBottom: 8,
          }}>Sign in to OpenLM</div>
          <div style={{ fontSize: 14, color: '#6B7280', marginBottom: 32 }}>
            Welcome back. Use your work account to continue.
          </div>

          <FormField label="Work email" icon="mail">
            <input
              type="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </FormField>
          <FormField label="Password" icon="lock">
            <input
              type="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ ...inputStyle, letterSpacing: '0.18em', fontFamily: 'Geist Mono, monospace' }}
            />
          </FormField>

          <button type="submit" disabled={loading || success} style={{
            width: '100%', height: 48, borderRadius: 10,
            background: success ? '#16A34A' : '#4F46E5',
            color: '#fff', border: 'none',
            fontFamily: 'Geist, system-ui, sans-serif',
            fontSize: 14, fontWeight: 600, letterSpacing: '-0.005em',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            cursor: loading || success ? 'default' : 'pointer',
            boxShadow: '0 4px 12px rgba(79,70,229,0.2)',
            transition: 'background 200ms, transform 100ms',
          }}>
            {loading && <MiniSpinner size={15} />}
            {success && <Icon name="check" size={18} color="#fff" stroke={2.5} />}
            {!loading && !success && 'Sign in'}
            {loading && !success && 'Signing in…'}
            {success && 'Welcome'}
          </button>

          <div style={{
            margin: '22px 0', display: 'flex', alignItems: 'center', gap: 14,
            color: '#9CA3AF', fontSize: 11.5,
          }}>
            <div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
            OR
            <div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
          </div>

          <button type="button" style={{
            width: '100%', height: 44, borderRadius: 10,
            background: '#fff', color: '#111827',
            border: '1px solid #E5E7EB',
            fontFamily: 'Geist, system-ui, sans-serif',
            fontSize: 13, fontWeight: 500,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            cursor: 'pointer',
          }}>
            <Icon name="lock" size={15} />
            Continue with company SSO
          </button>

          <div style={{ marginTop: 28, fontSize: 11.5, color: '#9CA3AF', textAlign: 'center' }}>
            Protected by enterprise-grade encryption · SOC 2 Type II
          </div>
        </form>
      </div>
    </div>
  );
}

function FormField({ label, icon, children }: { label: string; icon: IconName; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{
        fontFamily: 'Geist, system-ui, sans-serif', fontSize: 12, fontWeight: 500,
        color: '#374151', marginBottom: 6,
      }}>{label}</div>
      <div style={{ position: 'relative' }}>
        <div style={{
          position: 'absolute', left: 14, top: '50%',
          transform: 'translateY(-50%)', pointerEvents: 'none',
        }}>
          <Icon name={icon} size={16} color="#9CA3AF" />
        </div>
        {children}
      </div>
    </div>
  );
}
