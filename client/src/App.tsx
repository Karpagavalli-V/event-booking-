import { useCallback, useEffect, useState } from 'react';
import { EventDiscovery } from './components/EventDiscovery';
import { LoginForm } from './components/LoginForm';
import { MyBookings } from './components/MyBookings';
import { RegisterForm } from './components/RegisterForm';
import { subscribeUnauthorized } from './services/apiClient';
import type { LoginResult } from './services/authApi';

type AuthMode = 'login' | 'register';
type DashboardTab = 'events' | 'bookings';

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

export function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [session, setSession] = useState<LoginResult | null>(() => loadStoredSession());
  const [activeTab, setActiveTab] = useState<DashboardTab>('events');
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const handleSessionExpired = useCallback(() => {
    setSession(null);
    persistSession(null);
    setActiveTab('events');
    setAuthMode('login');
    setSessionNotice('Your session has expired. Please sign in again.');
  }, []);

  useEffect(() => subscribeUnauthorized(handleSessionExpired), [handleSessionExpired]);

  function handleLoginSuccess(result: LoginResult) {
    setSession(result);
    persistSession(result);
    setSessionNotice(null);
    setActiveTab('events');
  }

  function handleSignOut() {
    setSession(null);
    persistSession(null);
    setSessionNotice(null);
    setActiveTab('events');
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-950/90 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -top-40 -z-10 h-96 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.22),transparent_65%)]"
      />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-gradient-to-br from-emerald-400/20 to-teal-500/10 text-emerald-300 shadow-lg shadow-emerald-500/10">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 0 1 0 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 0 1 0-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375Z"
                />
              </svg>
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Box Office · Atomic Seat Locks
              </div>
              <h1 className="mt-1 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                Event Ticket Booking System
              </h1>
            </div>
          </div>

          {session ? (
            <div className="flex flex-wrap items-center gap-3">
              <nav
                aria-label="Dashboard sections"
                className="inline-flex rounded-xl border border-white/10 bg-slate-900/90 p-1"
              >
                <button
                  type="button"
                  aria-pressed={activeTab === 'events'}
                  onClick={() => setActiveTab('events')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    activeTab === 'events'
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-sm shadow-emerald-500/25'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Discover Events
                </button>
                <button
                  type="button"
                  aria-pressed={activeTab === 'bookings'}
                  onClick={() => setActiveTab('bookings')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    activeTab === 'bookings'
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-sm shadow-emerald-500/25'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  My Bookings
                </button>
              </nav>

              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-100 sm:text-sm"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/20 text-[11px] font-bold uppercase text-emerald-300">
                  {session.user.name.slice(0, 1)}
                </span>
                <span>
                  Signed in as <span className="font-semibold text-white">{session.user.name}</span> (
                  {session.user.email}) ·{' '}
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                    {session.user.role}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-white/30 hover:bg-slate-800 sm:text-sm"
              >
                Sign Out
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[360px_1fr] lg:items-start">
          {!session ? (
            <section
              aria-label="Account Access"
              className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl lg:sticky lg:top-24"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400"
              />
              <h2 className="text-lg font-bold tracking-tight text-white">Account Access</h2>
              <p className="mt-1 text-sm text-slate-300">
                {authMode === 'login'
                  ? 'Sign in with your account credentials to book tickets.'
                  : 'Create your account to reserve upcoming passes.'}
              </p>

              <div
                role="tablist"
                aria-label="Authentication options"
                className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-slate-950/80 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  onClick={() => setAuthMode('login')}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    authMode === 'login'
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'register'}
                  onClick={() => setAuthMode('register')}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    authMode === 'register'
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Register
                </button>
              </div>

              {sessionNotice ? (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
                >
                  {sessionNotice}
                </div>
              ) : null}

              {authMode === 'login' ? (
                <LoginForm onLoginSuccess={handleLoginSuccess} />
              ) : (
                <RegisterForm />
              )}
            </section>
          ) : null}

          <div className={session ? 'lg:col-span-2' : ''}>
            {session && activeTab === 'bookings' ? (
              <MyBookings
                token={session.token}
                onSessionExpired={handleSessionExpired}
              />
            ) : (
              <EventDiscovery
                session={session}
                onSessionExpired={handleSessionExpired}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
