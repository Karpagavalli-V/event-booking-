import { useState, type FormEvent } from 'react';
import { registerUser, type RegisteredUser } from '../services/authApi';
import { TextInputField } from './TextInputField';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateFields(name: string, email: string, password: string): string | null {
  const trimmedName = name.trim();
  if (trimmedName.length < 2) {
    return 'Name must be at least 2 characters long.';
  }
  if (trimmedName.length > 100) {
    return 'Name must be at most 100 characters long.';
  }
  if (!EMAIL_PATTERN.test(email.trim().toLowerCase())) {
    return 'Please enter a valid email address.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be at most 128 characters long.';
  }
  return null;
}

export function RegisterForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [registeredUser, setRegisteredUser] = useState<RegisteredUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setRegisteredUser(null);

    const validationError = validateFields(name, email, password);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const createdUser = await registerUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      setRegisteredUser(createdUser);
      setName('');
      setEmail('');
      setPassword('');
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Registration failed. Please try again.';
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

      {registeredUser ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          Account created for <span className="font-semibold">{registeredUser.name}</span> (
          {registeredUser.email}).
        </div>
      ) : null}

      <TextInputField
        id="register-name"
        name="name"
        label="Full Name"
        type="text"
        autoComplete="name"
        placeholder="Ada Lovelace"
        value={name}
        onChange={setName}
      />

      <TextInputField
        id="register-email"
        name="email"
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="ada@example.com"
        value={email}
        onChange={setEmail}
      />

      <TextInputField
        id="register-password"
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        placeholder="Minimum 8 characters"
        value={password}
        onChange={setPassword}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:from-emerald-300 hover:to-teal-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Creating account...' : 'Create Account'}
      </button>
    </form>
  );
}
