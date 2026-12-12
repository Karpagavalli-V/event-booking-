import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../services/authApi';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders email, password fields and Sign In button', () => {
    render(<LoginForm />);

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows validation errors and skips API call when inputs are invalid', async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authApi, 'loginUser');

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email address/i), 'bad-email');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email address/i);
    expect(loginSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/email address/i));
    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/password is required/i);
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('submits normalized email, shows loading and success status, and invokes onLoginSuccess', async () => {
    const user = userEvent.setup();
    const onLoginSuccess = vi.fn();
    let resolveLogin: (value: authApi.LoginResult) => void = () => {};

    const loginSpy = vi.spyOn(authApi, 'loginUser').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        }),
    );

    render(<LoginForm onLoginSuccess={onLoginSuccess} />);

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/password/i);

    await user.type(emailInput, '  Ada@Example.com  ');
    await user.type(passwordInput, 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled();
    expect(loginSpy).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'Password123!',
    });

    const loginResult: authApi.LoginResult = {
      token: 'signed.jwt.token',
      user: {
        id: 'user-1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'user',
        createdAt: '2026-12-12T06:00:00.000Z',
      },
    };

    resolveLogin(loginResult);

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/welcome back, ada lovelace/i);
    });

    expect(onLoginSuccess).toHaveBeenCalledWith(loginResult);
    expect(passwordInput).toHaveValue('');
  });

  it('displays server error alert when login fails and preserves email', async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, 'loginUser').mockRejectedValueOnce(
      new Error('Invalid email or password.'),
    );

    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
    });

    expect(screen.getByLabelText(/email address/i)).toHaveValue('ada@example.com');
  });
});
