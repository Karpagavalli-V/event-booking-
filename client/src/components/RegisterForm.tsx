import { useState, type FormEvent } from 'react';
import { registerUser, type RegisteredUser } from '../services/authApi';
import { MOTION_VARIANTS } from '../utils/motion';
import { playUiSound } from '../utils/sound';
import { TextInputField } from './TextInputField';
import { Button } from './ui/Button';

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
      playUiSound('error');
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
      playUiSound('success');
      setName('');
      setEmail('');
      setPassword('');
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Registration failed. Please try again.';
      setErrorMessage(message);
      playUiSound('error');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {errorMessage ? (
        <div
          role="alert"
          className={`${MOTION_VARIANTS.fadeUp} rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200`}
        >
          {errorMessage}
        </div>
      ) : null}

      {registeredUser ? (
        <div
          role="status"
          className={`${MOTION_VARIANTS.fadeUp} rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200`}
        >
          Account created for <span className="font-semibold">{registeredUser.name}</span> (
          {registeredUser.email}). You can sign in now.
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

      <Button
        type="submit"
        variant="primary"
        size="lg"
        magnetic={!isSubmitting}
        disabled={isSubmitting}
        className={`w-full ${isSubmitting ? 'animate-pulse' : ''}`}
      >
        {isSubmitting ? 'Creating account...' : 'Create Account'}
      </Button>
    </form>
  );
}
