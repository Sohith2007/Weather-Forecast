import { useState } from 'react';
import { loginUser, registerUser } from '../services/authService';
import { AuthContext } from './authContextObject';

const SESSION_KEY = 'weather_auth_session';

function getStoredSession() {
  try {
    const value = localStorage.getItem(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getStoredSession());

  function persistSession(nextSession) {
    setSession(nextSession);

    if (nextSession) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      return;
    }

    localStorage.removeItem(SESSION_KEY);
  }

  async function register(payload) {
    const result = await registerUser(payload);
    persistSession(result);
    return result;
  }

  async function login(payload) {
    const result = await loginUser(payload);
    persistSession(result);
    return result;
  }

  function logout() {
    persistSession(null);
  }

  const value = {
    session,
    user: session?.user || null,
    token: session?.token || null,
    isAuthenticated: Boolean(session?.token),
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}