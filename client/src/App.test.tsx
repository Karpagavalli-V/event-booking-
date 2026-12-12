import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import * as authApi from './services/authApi';
import * as bookingApi from './services/bookingApi';
import * as eventApi from './services/eventApi';

describe('App authentication and discovery shell', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Event Discovery alongside Sign In / Register tabs without breaking registration', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce([]);
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /event ticket booking system/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /sign in/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events match/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /register/i }));

    expect(screen.getByRole('tab', { name: /register/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('switches between Discover Events and My Bookings when authenticated and resets on sign out', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValue([]);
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

    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const myBookingsButton = await screen.findByRole('button', { name: /my bookings/i });
    expect(screen.getByRole('button', { name: /discover events/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(myBookingsButton);

    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    expect(myBookingsButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    expect(screen.getByRole('tab', { name: /sign in/i })).toBeInTheDocument();
  });
});
