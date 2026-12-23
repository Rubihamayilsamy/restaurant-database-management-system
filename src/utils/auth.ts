export const AUTH_STORAGE_KEY = 'restaurant_db_ms_auth_v1';

// Demo credentials for college micro project (client-side only, not for production security)
export const AUTHORIZED_EMAIL = 'rubihamayilsamy@gmail.com';
export const DEMO_PASSWORD = 'admin123';

export interface AuthSession {
  email: string;
  loggedInAt: string;
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      parsed &&
      typeof parsed.email === 'string' &&
      parsed.email.trim().toLowerCase() === AUTHORIZED_EMAIL.toLowerCase() &&
      typeof parsed.loggedInAt === 'string'
    ) {
      return {
        email: AUTHORIZED_EMAIL,
        loggedInAt: parsed.loggedInAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(email: string): AuthSession {
  const session: AuthSession = {
    email: email.trim().toLowerCase(),
    loggedInAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota errors gracefully
  }
  return session;
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore errors gracefully
  }
}

export function validateCredentials(
  emailInput: string,
  passwordInput: string,
): { ok: true } | { ok: false; field: 'email' | 'password' | 'both'; message: string } {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput;

  if (!email && !password) {
    return {
      ok: false,
      field: 'both',
      message: 'Please enter both your email address and password.',
    };
  }
  if (!email) {
    return { ok: false, field: 'email', message: 'Email address is required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, field: 'email', message: 'Please enter a valid email address.' };
  }
  if (email !== AUTHORIZED_EMAIL.toLowerCase()) {
    return {
      ok: false,
      field: 'email',
      message: 'Unauthorized email address. Please sign in with the authorized staff email.',
    };
  }
  if (!password) {
    return { ok: false, field: 'password', message: 'Password is required.' };
  }
  if (password !== DEMO_PASSWORD) {
    return {
      ok: false,
      field: 'password',
      message: 'Incorrect password. Please check your password and try again.',
    };
  }
  return { ok: true };
}
