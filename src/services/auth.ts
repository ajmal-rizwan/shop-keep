export type User = {
  id: string;
  name: string;
  email: string;
  role: 'manager' | 'staff';
};

export class AuthError extends Error {}

// Demo account so the screen works before a backend exists.
const DEMO_EMAIL = 'demo@rota.app';
const DEMO_PASSWORD = 'password123';

/**
 * Mock login. Replace the body with a real API call, e.g.
 *   const res = await fetch(`${API_URL}/auth/login`, {...});
 */
export async function login(email: string, password: string): Promise<User> {
  await new Promise<void>(resolve => setTimeout(resolve, 800));

  if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
    return {
      id: '1',
      name: 'Demo Manager',
      email: DEMO_EMAIL,
      role: 'manager',
    };
  }

  throw new AuthError('Incorrect email or password.');
}
