import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthView } from './components/AuthView';
import { EventDiscovery } from './components/EventDiscovery';
import { Footer } from './components/Footer';
import { LandingPage } from './components/LandingPage';
import { MyBookings } from './components/MyBookings';
import { Navbar } from './components/Navbar';
import {
  CursorSpotlight,
  PageTransition,
  ScrollProgressIndicator,
} from './components/ui/MotionPrimitives';
import { ToastBanner, type ToastMessage } from './components/ui/ToastBanner';
import { playUiSound } from './utils/sound';
import { subscribeUnauthorized } from './services/apiClient';
import type { LoginResult } from './services/authApi';
import {
  parseSectionFromPath,
  resolveGuardedSection,
  syncBrowserUrl,
  type AppSection,
} from './utils/navigation';

const SESSION_STORAGE_KEY = 'event_booking_session';

function loadStoredSession(): LoginResult | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LoginResult>;
    if (typeof parsed.token === 'string' && parsed.user?.id && parsed.user?.email) {
      return parsed as LoginResult;
    }
    return null;
  } catch {
    return null;
  }
}

function persistSession(session: LoginResult | null): void {
  try {
    if (session) {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Storage unavailable (e.g., private browsing restriction); keep in-memory state.
  }
}

interface DiscoveryLaunchState {
  seed: number;
  category: string;
  focusSearch: boolean;
}

export function App() {
  const [session, setSession] = useState<LoginResult | null>(() => loadStoredSession());
  const [activeSection, setActiveSection] = useState<AppSection>(() => {
    const initialSession = loadStoredSession();
    const initialPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    return resolveGuardedSection(parseSectionFromPath(initialPath), initialSession).section;
  });
  const [postAuthSection, setPostAuthSection] = useState<AppSection>('home');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [sessionNotice, setSessionNotice] = useState<string | null>(() => {
    const initialSession = loadStoredSession();
    const initialPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    return resolveGuardedSection(parseSectionFromPath(initialPath), initialSession).notice;
  });
  const [discoveryLaunch, setDiscoveryLaunch] = useState<DiscoveryLaunchState>({
    seed: 0,
    category: '',
    focusSearch: false,
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), kind, text });
    playUiSound(kind === 'success' ? 'success' : 'error');
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timeout = setTimeout(() => {
      setToast(null);
    }, 5000);
    return () => clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handlePopState = () => {
      const requested = parseSectionFromPath(window.location.pathname);
      const resolved = resolveGuardedSection(requested, session);
      setActiveSection(resolved.section);
      setPostAuthSection(resolved.postAuthSection);
      setSessionNotice(resolved.notice);
      if (resolved.section !== requested) {
        syncBrowserUrl(resolved.section, 'replace');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [session]);

  const handleSessionExpired = useCallback(() => {
    setSession(null);
    persistSession(null);
    setActiveSection('auth');
    setPostAuthSection('home');
    setAuthMode('login');
    setSessionNotice('Your session has expired. Please sign in again.');
    syncBrowserUrl('auth', 'replace');
  }, []);

  useEffect(() => subscribeUnauthorized(handleSessionExpired), [handleSessionExpired]);

  function handleOpenAuth(mode: 'login' | 'register') {
    setAuthMode(mode);
    setPostAuthSection((prev) => (activeSection !== 'auth' ? activeSection : prev));
    setActiveSection('auth');
    syncBrowserUrl('auth', 'push');
  }

  function handleNavigate(section: AppSection) {
    const resolved = resolveGuardedSection(section, session);
    if (resolved.section === 'discover') {
      setDiscoveryLaunch((prev) => ({ seed: prev.seed + 1, category: '', focusSearch: false }));
    }
    setActiveSection(resolved.section);
    setPostAuthSection(resolved.postAuthSection);
    setSessionNotice(resolved.notice);
    syncBrowserUrl(resolved.section, 'push');
  }

  function handleSelectCategory(category: string) {
    setDiscoveryLaunch((prev) => ({
      seed: prev.seed + 1,
      category,
      focusSearch: false,
    }));
    setActiveSection('discover');
    setSessionNotice(null);
    syncBrowserUrl('discover', 'push');
  }

  function handleQuickSearch() {
    setDiscoveryLaunch((prev) => ({
      seed: prev.seed + 1,
      category: '',
      focusSearch: true,
    }));
    setActiveSection('discover');
    setSessionNotice(null);
    syncBrowserUrl('discover', 'push');
  }

  function handleLoginSuccess(result: LoginResult) {
    setSession(result);
    persistSession(result);
    setSessionNotice(null);
    const resolved = resolveGuardedSection(postAuthSection, result);
    const nextSection = resolved.section === 'auth' ? 'home' : resolved.section;
    setActiveSection(nextSection);
    setPostAuthSection('home');
    syncBrowserUrl(nextSection, 'replace');
    showToast('success', `Welcome back, ${result.user.name}.`);
  }

  function handleSignOut() {
    setSession(null);
    persistSession(null);
    setSessionNotice(null);
    setPostAuthSection('home');
    setActiveSection('home');
    syncBrowserUrl('home', 'push');
    showToast('success', 'Signed out cleanly.');
  }

  return (
    <div className="relative flex min-h-screen flex-col text-zinc-100">
      <ScrollProgressIndicator />
      <CursorSpotlight />
      <Navbar
        session={session}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenAuth={handleOpenAuth}
        onQuickSearch={handleQuickSearch}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <PageTransition transitionKey={activeSection}>
          {activeSection === 'auth' && !session ? (
            <AuthView
              authMode={authMode}
              sessionNotice={sessionNotice}
              onChangeMode={setAuthMode}
              onLoginSuccess={handleLoginSuccess}
              onBackToEvents={() => handleNavigate('discover')}
            />
          ) : activeSection === 'bookings' && session ? (
            <MyBookings
              token={session.token}
              onSessionExpired={handleSessionExpired}
              onExploreEvents={() => handleNavigate('discover')}
              onNotify={showToast}
            />
          ) : activeSection === 'admin' && session?.user.role === 'admin' ? (
            <AdminDashboard
              session={session}
              onSessionExpired={handleSessionExpired}
              onNotify={showToast}
            />
          ) : activeSection === 'discover' ? (
            <EventDiscovery
              key={`${discoveryLaunch.seed}-${discoveryLaunch.category}`}
              session={session}
              initialCategory={discoveryLaunch.category}
              focusSearchOnMount={discoveryLaunch.focusSearch}
              onRequestSignIn={() => handleOpenAuth('login')}
              onSessionExpired={handleSessionExpired}
              onNotify={showToast}
            />
          ) : (
            <LandingPage
              session={session}
              onExploreEvents={() => handleNavigate('discover')}
              onSelectCategory={handleSelectCategory}
              onOpenBookings={() => handleNavigate('bookings')}
              onOpenAuth={handleOpenAuth}
              onSessionExpired={handleSessionExpired}
              onNotify={showToast}
            />
          )}
        </PageTransition>
      </main>

      <Footer
        session={session}
        onNavigate={handleNavigate}
        onOpenAuth={handleOpenAuth}
        onSelectCategory={handleSelectCategory}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
