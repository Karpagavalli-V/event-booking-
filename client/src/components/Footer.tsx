import type { LoginResult } from '../services/authApi';
import { getPreferredScrollBehavior } from '../utils/motion';
import type { AppSection } from '../utils/navigation';
import { FEATURED_CATEGORIES } from '../utils/posters';
import { TicketIcon } from './ui/Icons';

interface FooterProps {
  session: LoginResult | null;
  onNavigate: (section: AppSection) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onSelectCategory: (category: string) => void;
}

export function Footer({
  session,
  onNavigate,
  onOpenAuth,
  onSelectCategory,
}: FooterProps) {
  function scrollToLandingAnchor(elementId: string) {
    onNavigate('home');
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        document
          .getElementById(elementId)
          ?.scrollIntoView({ behavior: getPreferredScrollBehavior() });
      });
    }
  }

  return (
    <footer className="mt-16 border-t border-white/10 bg-[#0b0b10]/95">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr]">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-3 text-left focus-visible:rounded-lg"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-md shadow-rose-950/40">
                <TicketIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xs font-bold uppercase tracking-widest text-rose-400">
                  StagePass
                </span>
                <span className="block text-base font-extrabold text-white">
                  Event Ticket Booking System
                </span>
              </span>
            </button>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
              A curated box-office platform for live concerts, conferences, workshops, and
              entertainment with real-time seat availability and transparent booking rules.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Platform</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="transition hover:text-white"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="transition hover:text-white"
                >
                  Discover Events
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('bookings')}
                  className="transition hover:text-white"
                >
                  My Bookings
                </button>
              </li>
              {!session ? (
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="transition hover:text-white"
                  >
                    Login / Register
                  </button>
                </li>
              ) : (
                <li>
                  <span className="text-xs text-emerald-300/90">
                    Signed in as {session.user.name}
                  </span>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Categories
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
              {FEATURED_CATEGORIES.map((category) => (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.filterValue)}
                    className="transition hover:text-white"
                  >
                    {category.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Booking Info
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => scrollToLandingAnchor('how-it-works')}
                  className="transition hover:text-white"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToLandingAnchor('why-stagepass')}
                  className="transition hover:text-white"
                >
                  Seat &amp; Cancellation Rules
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToLandingAnchor('featured-events')}
                  className="transition hover:text-white"
                >
                  Upcoming Highlights
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} StagePass. All rights reserved.</p>
          <p>Atomic seat locking · Transparent pricing · Flexible pre-event cancellation</p>
        </div>
      </div>
    </footer>
  );
}
