import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import type { LoginResult } from '../services/authApi';
import { playUiSound } from '../utils/sound';
import { Button } from './ui/Button';
import { CheckCircleIcon, ShieldIcon, TicketIcon } from './ui/Icons';

interface AuthViewProps {
  authMode: 'login' | 'register';
  sessionNotice: string | null;
  onChangeMode: (mode: 'login' | 'register') => void;
  onLoginSuccess: (result: LoginResult) => void;
  onBackToEvents: () => void;
}

export function AuthView({
  authMode,
  sessionNotice,
  onChangeMode,
  onLoginSuccess,
  onBackToEvents,
}: AuthViewProps) {
  return (
    <section
      aria-label="Account Access"
      className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-[#121218] shadow-2xl shadow-black/50 lg:grid-cols-[1fr_1.05fr]"
    >
      <div className="flex flex-col justify-between bg-gradient-to-br from-[#26121c] via-[#171320] to-[#111118] p-8 sm:p-10">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200">
            <TicketIcon className="h-3.5 w-3.5" />
            StagePass Box Office
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-white">
            {authMode === 'login'
              ? 'Welcome back to your front-row pass.'
              : 'Join to unlock instant ticket reservations.'}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">
            Discover curated summits, live music, and hands-on workshops with verified seat locks
            and flexible pre-event cancellations.
          </p>

          <ul className="mt-8 space-y-4 text-sm text-zinc-200">
            <li className="flex items-start gap-3">
              <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <span>Real-time available seat guarantees preventing double-booking</span>
            </li>
            <li className="flex items-start gap-3">
              <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <span>Instant digital passes &amp; transparent price breakdown in My Bookings</span>
            </li>
          </ul>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10">
          <Button variant="secondary" size="sm" onClick={onBackToEvents}>
            ← Back to Upcoming Events
          </Button>
        </div>
      </div>

      <div className="p-7 sm:p-10">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-bold text-white">Account Access</h3>
        </div>
        <p className="mt-1 text-sm text-zinc-400">
          {authMode === 'login'
            ? 'Sign in with your registered email and password.'
            : 'Create an account to start booking tickets.'}
        </p>

        <div
          role="tablist"
          aria-label="Authentication options"
          className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-zinc-950/90 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authMode === 'login'}
            onClick={() => {
              playUiSound('select');
              onChangeMode('login');
            }}
            className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
              authMode === 'login'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMode === 'register'}
            onClick={() => {
              playUiSound('select');
              onChangeMode('register');
            }}
            className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
              authMode === 'register'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {sessionNotice ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
          >
            {sessionNotice}
          </div>
        ) : null}

        <div
          key={authMode}
          role="tabpanel"
          aria-label={authMode === 'login' ? 'Sign In Form' : 'Registration Form'}
          className="stage-page-enter"
        >
          {authMode === 'login' ? (
            <LoginForm onLoginSuccess={onLoginSuccess} />
          ) : (
            <RegisterForm />
          )}
        </div>
      </div>
    </section>
  );
}
