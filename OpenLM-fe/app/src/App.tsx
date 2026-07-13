import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { SessionProvider, useSession } from './context/SessionContext.tsx';
import { LoginPage } from './pages/Login.tsx';
import { DashboardPage } from './pages/Dashboard.tsx';
import { WorkspacePage } from './pages/Workspace.tsx';
import { AllNotebooksPage } from './pages/AllNotebooks.tsx';
import { RecentPage } from './pages/Recent.tsx';
import { FilesPage } from './pages/Files.tsx';
import { TeamsPage } from './pages/Teams.tsx';
import { AccountPage } from './pages/Account.tsx';
import type { ReactNode } from 'react';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useSession();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <SessionProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
              <Route path="/notebooks" element={<RequireAuth><AllNotebooksPage /></RequireAuth>} />
              <Route path="/recent" element={<RequireAuth><RecentPage /></RequireAuth>} />
              <Route path="/files" element={<RequireAuth><FilesPage /></RequireAuth>} />
              <Route path="/teams" element={<RequireAuth><TeamsPage /></RequireAuth>} />
              <Route path="/settings" element={<RequireAuth><AccountPage /></RequireAuth>} />
              <Route path="/notebook/:projectId" element={<RequireAuth><WorkspacePage /></RequireAuth>} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </SessionProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
