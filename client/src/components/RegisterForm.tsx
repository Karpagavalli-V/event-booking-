import { useState, type FormEvent } from 'react';
import { registerUser, type RegisteredUser } from '../services/authApi';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormFieldProps {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

function FormField({
  id,
  name,
  label,
  type,
  autoComplete,
  placeholder,
  value,
  onChange,
}: FormFieldProps) {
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

      <FormField
        id="register-name"
        name="name"
        label="Full Name"
        type="text"
        autoComplete="name"
        placeholder="Ada Lovelace"
        value={name}
        onChange={setName}
      />

      <FormField
        id="register-email"
        name="email"
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="ada@example.com"
        value={email}
        onChange={setEmail}
      />

      <FormField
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
        className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Creating account...' : 'Create Account'}
      </button>
    </form>
  );
}
