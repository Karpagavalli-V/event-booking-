import { useState, useSyncExternalStore } from 'react';
import type { LoginResult } from '../services/authApi';
import type { AppSection } from '../utils/navigation';
import { MOTION_VARIANTS } from '../utils/motion';
import {
  isUiSoundEnabled,
  playUiSound,
  setUiSoundEnabled,
  subscribeUiSound,
} from '../utils/sound';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import {
  CloseIcon,
  DashboardIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  TicketIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './ui/Icons';

export type { AppSection };

interface NavbarProps {
  session: LoginResult | null;
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onQuickSearch: () => void;
  onSignOut: () => void;
}

export function Navbar({
  session,
  activeSection,
  onNavigate,
  onOpenAuth,
  onQuickSearch,
  onSignOut,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const soundEnabled = useSyncExternalStore(subscribeUiSound, isUiSoundEnabled, () => false);
  const isAdmin = session?.user.role === 'admin';

  function handleToggleSound() {
    const next = !soundEnabled;
    setUiSoundEnabled(next);
    if (next) {
      playUiSound('select');
    }
  }

  function navigateAndClose(section: AppSection) {
    setMobileMenuOpen(false);
    onNavigate(section);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#09090d]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex w-full items-center justify-between gap-3 md:w-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigateAndClose('home')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-md shadow-rose-950/50 transition hover:opacity-95"
              aria-label="Go to StagePass home"
            >
              <TicketIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => navigateAndClose('home')}
              className="text-left focus-visible:rounded-lg"
            >
              <p className="text-[11px] font-semibold uppercase tracking-widest text-rose-400">
                StagePass · Live Box Office
              </p>
              <p className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                Event Ticket Booking System
              </p>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="primary-navigation"
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-zinc-900/90 text-zinc-200 transition hover:border-white/30 hover:text-white md:hidden"
          >
            {mobileMenuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>

        <div
          id="primary-navigation"
          className={`${
            mobileMenuOpen ? `flex ${MOTION_VARIANTS.drawerExpand}` : 'hidden'
          } w-full flex-col gap-3 border-t border-white/10 pt-3 md:flex md:w-auto md:flex-row md:items-center md:gap-4 md:border-t-0 md:pt-0`}
        >
          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              aria-pressed={activeSection === 'home'}
              onClick={() => navigateAndClose('home')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] sm:text-sm ${
                activeSection === 'home'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              Home
            </button>

            <button
              type="button"
              aria-pressed={activeSection === 'discover'}
              onClick={() => navigateAndClose('discover')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] sm:text-sm ${
                activeSection === 'discover'
                  ? 'bg-white text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              Discover Events
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onQuickSearch();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-all duration-150 hover:bg-white/5 hover:text-white active:scale-[0.98] sm:text-sm"
            >
              <SearchIcon className="h-3.5 w-3.5" />
              <span>Search</span>
            </button>

            {session ? (
              <button
                type="button"
                aria-pressed={activeSection === 'bookings'}
                onClick={() => navigateAndClose('bookings')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] sm:text-sm ${
                  activeSection === 'bookings'
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                My Bookings
              </button>
            ) : null}

            {isAdmin ? (
              <button
                type="button"
                aria-pressed={activeSection === 'admin'}
                onClick={() => navigateAndClose('admin')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] sm:text-sm ${
                  activeSection === 'admin'
                    ? 'bg-amber-400 text-zinc-950 shadow-sm'
                    : 'border border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                }`}
              >
                <DashboardIcon className="h-3.5 w-3.5" />
                <span>Admin</span>
              </button>
            ) : null}
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-2.5 md:border-t-0 md:pt-0">
            <button
              type="button"
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute UI sound effects' : 'Enable UI sound effects'}
              title={soundEnabled ? 'Sound effects on (click to mute)' : 'Sound effects off (click to enable)'}
              onClick={handleToggleSound}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-all duration-150 active:scale-95 ${
                soundEnabled
                  ? 'border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  : 'border-white/10 bg-zinc-900/90 text-zinc-400 hover:border-white/25 hover:text-zinc-100'
              }`}
            >
              {soundEnabled ? (
                <VolumeOnIcon className="h-4 w-4" />
              ) : (
                <VolumeOffIcon className="h-4 w-4" />
              )}
            </button>

            {session ? (
              <>
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/90 px-3 py-1.5 text-xs text-zinc-200"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/20 text-[11px] font-bold uppercase text-rose-300">
                    {session.user.name.slice(0, 1)}
                  </span>
                  <span className="hidden sm:inline">
                    Signed in as{' '}
                    <span className="font-semibold text-white">{session.user.name}</span> (
                    {session.user.email})
                  </span>
                  <span className="font-semibold text-white sm:hidden">{session.user.name}</span>
                  <Badge variant={isAdmin ? 'warning' : 'success'} className="text-[10px] uppercase">
                    {session.user.role}
                  </Badge>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignOut();
                  }}
                >
                  <LogOutIcon className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('login');
                  }}
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('register');
                  }}
                >
                  Register
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
