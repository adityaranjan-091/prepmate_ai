import React, { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';
import { Header } from './layout/Header';
import { Sidebar } from './layout/Sidebar';
import { Footer } from './layout/Footer';
import { AuthGuard } from '../features/auth/components/AuthGuard';
import { DashboardView } from '../features/dashboard/DashboardView';
import { useSessionStore } from '../features/interview/store/sessionStore';

const UserProfileView = lazy(() =>
  import('../features/profile/components/UserProfileView').then((m) => ({
    default: m.UserProfileView,
  }))
);
const CoreCsPracticeView = lazy(() =>
  import('../features/mcq/components/CoreCsPracticeView').then((m) => ({
    default: m.CoreCsPracticeView,
  }))
);
const InterviewSetupView = lazy(() =>
  import('../features/interview/components/InterviewSetupView').then((m) => ({
    default: m.InterviewSetupView,
  }))
);
const InterviewRoom = lazy(() =>
  import('../features/interview/components/InterviewRoom').then((m) => ({
    default: m.InterviewRoom,
  }))
);
const ScorecardView = lazy(() =>
  import('../features/report/ScorecardView').then((m) => ({
    default: m.ScorecardView,
  }))
);
const HistoryView = lazy(() =>
  import('../features/history/HistoryView').then((m) => ({
    default: m.HistoryView,
  }))
);
const SettingsView = lazy(() =>
  import('../features/settings/SettingsView').then((m) => ({
    default: m.SettingsView,
  }))
);

const RouteFallback: React.FC = () => (
  <div className="flex-1 flex items-center justify-center text-gray-400 text-xs gap-2">
    <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
    <span>Loading workspace...</span>
  </div>
);

export function App() {
  const activeTab = useSessionStore((s) => s.activeTab);
  const currentSessionId = useSessionStore((s) => s.currentSession?.id ?? 'none');

  return (
    <AuthGuard>
      <div className="flex flex-col h-screen w-screen min-h-0 min-w-0 bg-gray-950 text-gray-100 overflow-hidden font-sans antialiased selection:bg-blue-600 selection:text-white">
        <Header />

        <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
          <Sidebar />

          <main
            id="main-workspace"
            aria-label="Workspace content"
            className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden bg-gray-950/60 relative"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.05),transparent_55%)]" />

            <div className="relative z-10 flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
              <Suspense fallback={<RouteFallback />}>
                {activeTab === 'dashboard' && <DashboardView />}
                {activeTab === 'profile' && <UserProfileView />}
                {activeTab === 'core_cs' && <CoreCsPracticeView />}
                {activeTab === 'setup' && <InterviewSetupView />}
                {activeTab === 'interview' && <InterviewRoom key={currentSessionId} />}
                {activeTab === 'report' && <ScorecardView />}
                {activeTab === 'history' && <HistoryView />}
                {activeTab === 'settings' && <SettingsView />}
              </Suspense>
            </div>
          </main>
        </div>

        <Footer />
      </div>
    </AuthGuard>
  );
}

export default App;
