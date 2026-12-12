import { useState, type FormEvent } from 'react';
import { loginUser, type LoginResult, type RegisteredUser } from '../services/authApi';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LoginFormProps {
  onLoginSuccess?: (result: LoginResult) => void;
}

interface LoginFieldProps {
  id: string;
  name: string;
  label: string;
  type: 'email' | 'password';
  autoComplete: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

function LoginField({
  id,
  name,
  label,
  type,
  autoComplete,
  placeholder,
  value,
  onChange,
}: LoginFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-200">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
      />
    </div>
  );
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

      <LoginField
        id="login-email"
        name="email"
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="ada@example.com"
        value={email}
        onChange={setEmail}
      />

      <LoginField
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
        className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
}
