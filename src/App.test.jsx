import { render, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import App from './App';
import ThemeProvider from './context/ThemeProvider';
import ThemeToggle from './components/ThemeToggle';
import { THEME_KEY } from './theme';
import AddButton from './components/AddButton';
import { NotesContext } from './context/NotesContext';
import { FREE_NOTE_LIMIT, NoteLimitError } from './api/notes';

let signedIn = false;

vi.mock('@clerk/react', () => {
  const auth = { getToken: async () => 'test-token', userId: 'user_test' };
  return {
    Show: ({ when, children }) =>
      (when === 'signed-in') === signedIn ? children : null,
    SignIn: () => <div>Clerk SignIn</div>,
    UserButton: () => <div>Clerk UserButton</div>,
    useAuth: () => auth,
  };
});

// Keep the signed-in test off the network.
vi.mock('./api/notes', async (importOriginal) => ({
  ...(await importOriginal()),
  createNotesApi: () => ({ list: () => Promise.reject(new Error('offline')) }),
}));

const mockSystemTheme = (theme) => {
  window.matchMedia = vi.fn((query) => ({
    matches: theme === 'dark' && query.includes('dark'),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
};

beforeEach(() => {
  signedIn = false;
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(cleanup);

describe('App', () => {
  it('shows the app name and theme button in the nav bar', () => {
    const { getByText, getByRole } = render(<App />);
    expect(getByText('NotesApp')).toBeDefined();
    expect(getByRole('button', { name: /switch to .* theme/i })).toBeDefined();
  });

  it('shows the centred sign-in card and no notes when signed out', () => {
    const { getByText, queryByText, container } = render(<App />);
    expect(getByText('Clerk SignIn')).toBeDefined();
    expect(container.querySelector('.gate-overlay')).not.toBeNull();
    expect(container.querySelector('#canvas')).toBeNull();
    expect(queryByText('Clerk UserButton')).toBeNull();
  });

  it('shows the account button and no sign-in card when signed in', async () => {
    signedIn = true;
    const { findByText, queryByText } = render(<App />);
    expect(await findByText('Clerk UserButton')).toBeDefined();
    expect(queryByText('Clerk SignIn')).toBeNull();
  });
});

describe('note limit', () => {
  const renderAdd = (count, api = { create: vi.fn() }) => {
    const ctx = {
      api,
      notify: vi.fn(),
      notes: Array.from({ length: count }, (_, i) => ({ $id: `n${i}` })),
      setNotes: vi.fn(),
    };
    return { api, ...render(
      <NotesContext.Provider value={ctx}>
        <AddButton />
      </NotesContext.Provider>,
    ) };
  };

  it('shows the upgrade prompt instead of adding an 11th note', () => {
    const { api, getByRole, getByText, queryByRole } = renderAdd(FREE_NOTE_LIMIT);
    fireEvent.click(getByRole('button', { name: 'Add note' }));

    expect(api.create).not.toHaveBeenCalled();
    expect(getByRole('dialog')).toBeDefined();
    expect(getByRole('button', { name: 'Upgrade to Pro' }).disabled).toBe(true);
    expect(getByText('coming soon...')).toBeDefined();

    fireEvent.click(getByRole('button', { name: 'Maybe later' }));
    expect(queryByRole('dialog')).toBeNull();
  });

  it('shows the prompt when the server reports the limit', async () => {
    const api = { create: vi.fn(() => Promise.reject(new NoteLimitError(10))) };
    const { getByRole, findByRole } = renderAdd(3, api);
    fireEvent.click(getByRole('button', { name: 'Add note' }));
    expect(await findByRole('dialog')).toBeDefined();
  });
});

describe('theme', () => {
  const renderToggle = () =>
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

  it('follows the system theme by default', () => {
    mockSystemTheme('dark');
    renderToggle();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
  });

  it('toggles, remembers the choice, and returns to system when it matches', () => {
    mockSystemTheme('light');
    const { getByRole } = renderToggle();
    expect(document.documentElement.dataset.theme).toBe('light');

    fireEvent.click(getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');

    fireEvent.click(getByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBeNull(); // back to following the system
  });
});
