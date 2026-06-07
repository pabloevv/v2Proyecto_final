import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SessionUser } from '../types/index.ts';

interface SessionContextValue {
  user: SessionUser | null;
  signIn: (u: SessionUser) => void;
  signOut: () => void;
}

const SessionCtx = createContext<SessionContextValue | undefined>(undefined);

const KEY = 'openlm-user';

function initial(): SessionUser | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(initial);

  useEffect(() => {
    try {
      if (user) localStorage.setItem(KEY, JSON.stringify(user));
      else localStorage.removeItem(KEY);
    } catch { /* ignore */ }
  }, [user]);

  return (
    <SessionCtx.Provider value={{ user, signIn: setUser, signOut: () => setUser(null) }}>
      {children}
    </SessionCtx.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionCtx);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}
