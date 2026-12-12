import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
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
});
