import { useState } from 'react';
import { LoginForm } from './components/LoginForm';
import { RegisterForm } from './components/RegisterForm';
import type { LoginResult } from './services/authApi';

type AuthMode = 'login' | 'register';

export function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [session, setSession] = useState<LoginResult | null>(null);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl">
        <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          Phase 2 · Authentication
        </span>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
          Event Ticket Booking System
        </h1>

        {session ? (
          <div className="mt-6 space-y-4">
            <div
              role="status"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
            >
              Signed in as <span className="font-semibold">{session.user.name}</span> (
              {session.user.email}) · Role: <span className="uppercase">{session.user.role}</span>
            </div>

            <button
              type="button"
              onClick={() => setSession(null)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {authMode === 'login'
                ? 'Sign in with your account credentials.'
                : 'Create your account to get started.'}
            </p>

            <div
              role="tablist"
              aria-label="Authentication options"
              className="mt-5 grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-1"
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
              <LoginForm onLoginSuccess={setSession} />
            ) : (
              <RegisterForm />
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default App;
