import { useState } from 'react';
import { EventDiscovery } from './components/EventDiscovery';
import { LoginForm } from './components/LoginForm';
import { MyBookings } from './components/MyBookings';
import { RegisterForm } from './components/RegisterForm';
import type { LoginResult } from './services/authApi';

type AuthMode = 'login' | 'register';
type DashboardTab = 'events' | 'bookings';

export function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [session, setSession] = useState<LoginResult | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>('events');

  function handleLoginSuccess(result: LoginResult) {
    setSession(result);
    setActiveTab('events');
  }

  function handleSignOut() {
    setSession(null);
    setActiveTab('events');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div>
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-medium text-emerald-300">
              Phase 4 · Ticket Booking & Cancellation
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Event Ticket Booking System
            </h1>
          </div>

          {session ? (
            <div className="flex flex-wrap items-center gap-3">
              <nav aria-label="Dashboard sections" className="flex gap-2">
                <button
                  type="button"
                  aria-pressed={activeTab === 'events'}
                  onClick={() => setActiveTab('events')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    activeTab === 'events'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  Discover Events
                </button>
                <button
                  type="button"
                  aria-pressed={activeTab === 'bookings'}
                  onClick={() => setActiveTab('bookings')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    activeTab === 'bookings'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  My Bookings
                </button>
              </nav>

              <div
                role="status"
                className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200 sm:text-sm"
              >
                Signed in as <span className="font-semibold">{session.user.name}</span> (
                {session.user.email}) · <span className="uppercase">{session.user.role}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-slate-700 sm:text-sm"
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
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl"
            >
              <h2 className="text-lg font-semibold text-white">Account Access</h2>
              <p className="mt-1 text-sm text-slate-300">
                {authMode === 'login'
                  ? 'Sign in with your account credentials.'
                  : 'Create your account to get started.'}
              </p>

              <div
                role="tablist"
                aria-label="Authentication options"
                className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  onClick={() => setAuthMode('login')}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                    authMode === 'login'
                      ? 'bg-emerald-500 text-slate-950'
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
                  className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                    authMode === 'register'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Register
                </button>
              </div>

              {authMode === 'login' ? (
                <LoginForm onLoginSuccess={handleLoginSuccess} />
              ) : (
                <RegisterForm />
              )}
            </section>
          ) : null}

          <div className={session ? 'lg:col-span-2' : ''}>
            {session && activeTab === 'bookings' ? (
              <MyBookings token={session.token} />
            ) : (
              <EventDiscovery session={session} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
