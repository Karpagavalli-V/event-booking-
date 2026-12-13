import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { ApiHttpError } from './services/apiClient';
import * as authApi from './services/authApi';
import * as bookingApi from './services/bookingApi';
import * as eventApi from './services/eventApi';
import { resetUiSoundCacheForTest } from './utils/sound';

describe('App navigation, landing page, and RBAC shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetUiSoundCacheForTest();
    sessionStorage.clear();
    if (typeof window !== 'undefined' && window.history) {
      window.history.replaceState({}, '', '/');
    }
  });

  afterEach(() => {
    window.localStorage.clear();
    resetUiSoundCacheForTest();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders dedicated StagePass landing page at /, supports footer & mobile menu nav, and transitions cleanly between / and /events', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValue([]);
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /every moment deserves a stage/i }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');

    await waitFor(() => {
      expect(screen.getByText(/upcoming shows are being scheduled/i)).toBeInTheDocument();
    });

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByText('StagePass')).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /^home$/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /discover events/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /my bookings/i })).toBeInTheDocument();
    expect(within(footer).getByRole('button', { name: /login \/ register/i })).toBeInTheDocument();
    expect(within(footer).getByText(/all rights reserved/i)).toBeInTheDocument();

    const menuToggle = screen.getByRole('button', { name: /toggle navigation menu/i });
    expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(menuToggle);
    expect(menuToggle).toHaveAttribute('aria-expanded', 'true');

    // UI sound toggle defaults to muted (false) and never autoplays
    const soundToggle = screen.getByRole('button', { name: /enable ui sound effects/i });
    expect(soundToggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(soundToggle);
    expect(screen.getByRole('button', { name: /mute ui sound effects/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const heroSection = screen.getByRole('region', { name: /stagepass hero/i });
    await user.click(within(heroSection).getByRole('button', { name: /^explore events$/i }));

    expect(window.location.pathname).toBe('/events');
    expect(
      await screen.findByRole('heading', { name: /discover experiences worth remembering/i }),
    ).toBeInTheDocument();

    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: /^home$/i }));
    expect(window.location.pathname).toBe('/');
    expect(
      screen.getByRole('heading', { name: /every moment deserves a stage/i }),
    ).toBeInTheDocument();

    await user.click(within(header).getByRole('button', { name: /^sign in$/i }));
    expect(window.location.pathname).toBe('/auth');

    expect(screen.getByRole('tab', { name: /sign in/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      within(screen.getByRole('tabpanel')).getByRole('button', { name: /^sign in$/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /register/i }));

    expect(screen.getByRole('tab', { name: /register/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('supports logged-in landing page at /, category deep-linking to /events, My Bookings, and hides Admin for ordinary users', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValue([]);
    const searchSpy = vi.spyOn(eventApi, 'searchEvents').mockResolvedValueOnce([]);
    vi.spyOn(authApi, 'loginUser').mockResolvedValueOnce({
      token: 'jwt-user-token',
      user: {
        id: 'user-1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'user',
        createdAt: '2026-10-01T10:00:00.000Z',
      },
    });
    vi.spyOn(bookingApi, 'fetchMyBookings').mockResolvedValueOnce([]);

    const user = userEvent.setup();
    render(<App />);

    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: /^sign in$/i }));
    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass123');
    await user.click(
      within(screen.getByRole('tabpanel')).getByRole('button', { name: /^sign in$/i }),
    );

    expect(await within(header).findByRole('button', { name: /my bookings/i })).toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: /^admin$/i })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('button', { name: /go to my bookings/i })).toBeInTheDocument();

    const categorySection = screen.getByRole('region', { name: /find your kind of room/i });
    await user.click(within(categorySection).getByRole('button', { name: /technology/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith({ category: 'Technology' });
    });
    expect(window.location.pathname).toBe('/events');
    expect(within(header).getByRole('button', { name: /discover events/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(header).getByRole('button', { name: /my bookings/i }));
    expect(window.location.pathname).toBe('/bookings');
    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();

    await user.click(within(header).getByRole('button', { name: /sign out/i }));
    expect(window.location.pathname).toBe('/');
    expect(within(header).getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
  });

  it('shows Admin navigation exclusively for admin sessions at /admin and blocks non-admins from direct /admin URL', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValue([]);
    window.history.replaceState({}, '', '/admin');
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    expect(screen.getByRole('tab', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/administrator account/i);
    unmount();

    window.history.replaceState({}, '', '/');
    vi.spyOn(authApi, 'loginUser').mockResolvedValueOnce({
      token: 'jwt-admin-token',
      user: {
        id: 'admin-1',
        name: 'Platform Admin',
        email: 'admin@example.com',
        role: 'admin',
        createdAt: '2026-10-01T10:00:00.000Z',
      },
    });

    render(<App />);
    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: /^sign in$/i }));
    await user.type(screen.getByLabelText(/email address/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/password/i), 'AdminPass123!');
    await user.click(
      within(screen.getByRole('tabpanel')).getByRole('button', { name: /^sign in$/i }),
    );

    const adminNav = await within(header).findByRole('button', { name: /^admin$/i });
    await user.click(adminNav);

    expect(window.location.pathname).toBe('/admin');
    expect(
      await screen.findByRole('heading', { name: /event inventory & operations/i }),
    ).toBeInTheDocument();
  });

  it('supports direct /events initial path, persists session across reloads, and auto-signs out on 401 expiry', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValue([]);
    vi.spyOn(authApi, 'loginUser').mockResolvedValueOnce({
      token: 'jwt-persisted-token',
      user: {
        id: 'user-1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'user',
        createdAt: '2026-10-01T10:00:00.000Z',
      },
    });
    vi.spyOn(bookingApi, 'fetchMyBookings').mockRejectedValueOnce(
      new ApiHttpError('Invalid or expired token.', 401),
    );

    window.history.replaceState({}, '', '/events');
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    expect(
      await screen.findByRole('heading', { name: /discover experiences worth remembering/i }),
    ).toBeInTheDocument();

    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: /^sign in$/i }));
    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass123');
    await user.click(
      within(screen.getByRole('tabpanel')).getByRole('button', { name: /^sign in$/i }),
    );

    expect(await within(header).findByText(/signed in as/i)).toBeInTheDocument();
    unmount();

    render(<App />);
    const refreshedHeader = screen.getByRole('banner');
    expect(within(refreshedHeader).getByText(/signed in as/i)).toBeInTheDocument();
    await user.click(within(refreshedHeader).getByRole('button', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /sign in/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/session has expired/i);
    expect(sessionStorage.getItem('event_booking_session')).toBeNull();
  });
});
