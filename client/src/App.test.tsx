import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App registration shell', () => {
  it('renders the application heading and registration form', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /event ticket booking system/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/phase 1 · user registration/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
  });
});
