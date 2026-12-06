import { render, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import App from './App';

vi.mock('@clerk/react', () => ({
  Show: ({ when, children }) => (when === 'signed-out' ? children : null),
  SignInButton: ({ children }) => children,
  SignUpButton: ({ children }) => children,
  UserButton: () => null,
}));

afterEach(cleanup);

describe('App', () => {
  it('renders without crashing', () => {
    render(<App />);
    expect(document.getElementById('app')).toBeDefined();
  });

  it('shows the app name in the nav bar', () => {
    const { getByText } = render(<App />);
    expect(getByText('NotesApp')).toBeDefined();
  });

  it('shows sign-in and sign-up buttons when signed out', () => {
    const { getByText } = render(<App />);
    expect(getByText('Sign in')).toBeDefined();
    expect(getByText('Sign up')).toBeDefined();
  });
});
