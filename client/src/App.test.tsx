import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App authentication shell', () => {
  it('renders Sign In by default and allows switching to Register without breaking registration', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /event ticket booking system/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /sign in/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /register/i }));

    expect(screen.getByRole('tab', { name: /register/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });
});
