import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../services/authApi';
import { RegisterForm } from './RegisterForm';

describe('RegisterForm', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders name, email, password fields and submit button', () => {
    render(<RegisterForm />);

    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });

  it('shows validation errors and skips API call when inputs are invalid', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authApi, 'registerUser');

    render(<RegisterForm />);

    await user.type(screen.getByLabelText(/full name/i), 'A');
    await user.type(screen.getByLabelText(/email address/i), 'invalid-email');
    await user.type(screen.getByLabelText(/password/i), '12345');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 2 characters/i);
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('submits trimmed registration data, shows loading and success states, and resets form', async () => {
    const user = userEvent.setup();
    let resolveRegistration: (value: authApi.RegisteredUser) => void = () => {};

    const registerSpy = vi.spyOn(authApi, 'registerUser').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRegistration = resolve;
        }),
    );

    render(<RegisterForm />);

    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/password/i);

    await user.type(nameInput, '  Ada Lovelace  ');
    await user.type(emailInput, '  Ada@Example.com  ');
    await user.type(passwordInput, 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled();
    expect(registerSpy).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123!',
    });

    resolveRegistration({
      id: 'user-1',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user',
      createdAt: '2026-12-12T06:00:00.000Z',
    });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/ada@example\.com/i);
    });

    expect(nameInput).toHaveValue('');
    expect(emailInput).toHaveValue('');
    expect(passwordInput).toHaveValue('');
  });

  it('displays server error alert when registration fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, 'registerUser').mockRejectedValueOnce(
      new Error('Email is already registered.'),
    );

    render(<RegisterForm />);

    await user.type(screen.getByLabelText(/full name/i), 'Ada Lovelace');
    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email is already registered.');
    });

    expect(screen.getByLabelText(/email address/i)).toHaveValue('ada@example.com');
  });
});
