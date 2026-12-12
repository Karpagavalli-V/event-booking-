import { useState, type FormEvent } from 'react';
import { loginUser, type LoginResult, type RegisteredUser } from '../services/authApi';
import { TextInputField } from './TextInputField';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LoginFormProps {
  onLoginSuccess?: (result: LoginResult) => void;
}

function validateLoginFields(email: string, password: string): string | null {
  if (!EMAIL_PATTERN.test(email.trim().toLowerCase())) {
    return 'Please enter a valid email address.';
  }
  if (password.length === 0) {
    return 'Password is required.';
  }
  return null;
}

export function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<RegisteredUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setAuthenticatedUser(null);

    const validationError = validateLoginFields(email, password);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginUser({
        email: email.trim().toLowerCase(),
        password,
      });
      setAuthenticatedUser(result.user);
      setPassword('');
      onLoginSuccess?.(result);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Login failed. Please try again.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {errorMessage}
        </div>
      ) : null}

      {authenticatedUser ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          Welcome back, <span className="font-semibold">{authenticatedUser.name}</span> (
          {authenticatedUser.email}).
        </div>
      ) : null}

      <TextInputField
        id="login-email"
        name="email"
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="ada@example.com"
        value={email}
        onChange={setEmail}
      />

      <TextInputField
        id="login-password"
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={password}
        onChange={setPassword}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:from-emerald-300 hover:to-teal-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
}
