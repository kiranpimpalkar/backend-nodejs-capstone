import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { STORAGE_KEYS } from '../constants/appConstants';

function SessionProbe() {
  const { isAuthenticated, user, login, logout } = useAuth();
  return (
    <div>
      <p data-testid="auth-state">{isAuthenticated ? `in:${user.firstName}` : 'out'}</p>
      <button type="button" onClick={() => login({ email: 'a@b.com', password: 'Password123!' })}>
        Do Login
      </button>
      <button type="button" onClick={logout}>
        Do Logout
      </button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  test('persists session to localStorage on login and clears on logout', async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        authtoken: 'jwt-abc-123',
        id: 'u-1',
        email: 'a@b.com',
        firstName: 'Kiran',
        lastName: 'P',
        userName: 'Kiran',
      }),
    });

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-state')).toHaveTextContent('out');
    await user.click(screen.getByRole('button', { name: 'Do Login' }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('in:Kiran');
    });
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe('jwt-abc-123');

    await user.click(screen.getByRole('button', { name: 'Do Logout' }));
    expect(screen.getByTestId('auth-state')).toHaveTextContent('out');
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
  });

  test('clears stale session when /me rejects token', async () => {
    window.localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'expired-token');
    window.localStorage.setItem(
      STORAGE_KEYS.USER_PROFILE,
      JSON.stringify({ id: 'u-1', firstName: 'Old', email: 'old@example.com' })
    );

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'Invalid token' }),
    });

    render(
      <AuthProvider>
        <SessionProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('out');
    });
    expect(window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
  });
});
