import type { LoginResult } from '../services/authApi';

export type AppSection = 'home' | 'discover' | 'bookings' | 'admin' | 'auth';

const SECTION_TO_PATH: Record<AppSection, string> = {
  home: '/',
  discover: '/events',
  bookings: '/bookings',
  admin: '/admin',
  auth: '/auth',
};

export function pathForSection(section: AppSection): string {
  return SECTION_TO_PATH[section];
}

export function parseSectionFromPath(pathname: string): AppSection {
  const normalized = pathname.trim().toLowerCase().replace(/\/+$/, '') || '/';
  switch (normalized) {
    case '/events':
      return 'discover';
    case '/bookings':
      return 'bookings';
    case '/admin':
      return 'admin';
    case '/auth':
      return 'auth';
    default:
      return 'home';
  }
}

export function resolveGuardedSection(
  requested: AppSection,
  session: LoginResult | null,
): {
  section: AppSection;
  postAuthSection: AppSection;
  notice: string | null;
} {
  if (requested === 'bookings' && !session) {
    return {
      section: 'auth',
      postAuthSection: 'bookings',
      notice: 'Please sign in to access My Bookings.',
    };
  }

  if (requested === 'admin') {
    if (!session) {
      return {
        section: 'auth',
        postAuthSection: 'admin',
        notice: 'Please sign in with an administrator account to access Admin Studio.',
      };
    }
    if (session.user.role !== 'admin') {
      return {
        section: 'home',
        postAuthSection: 'home',
        notice: null,
      };
    }
  }

  if (requested === 'auth' && session) {
    return {
      section: 'home',
      postAuthSection: 'home',
      notice: null,
    };
  }

  return {
    section: requested,
    postAuthSection: requested === 'auth' ? 'home' : requested,
    notice: null,
  };
}

export function syncBrowserUrl(section: AppSection, mode: 'push' | 'replace' = 'push'): void {
  if (typeof window === 'undefined' || !window.history) {
    return;
  }

  const targetPath = pathForSection(section);
  if (window.location.pathname === targetPath) {
    return;
  }

  try {
    if (mode === 'replace') {
      window.history.replaceState({ section }, '', targetPath);
    } else {
      window.history.pushState({ section }, '', targetPath);
    }
  } catch {
    // Ignore history API restrictions in embedded/sandboxed contexts.
  }
}
