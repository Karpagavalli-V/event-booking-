import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App foundation shell', () => {
  it('renders the application heading and foundation phase badge', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /event ticket booking system/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/phase 0 · project foundation/i)).toBeInTheDocument();
    expect(screen.getByText(/http:\/\/localhost:5000\/api/i)).toBeInTheDocument();
  });
});
