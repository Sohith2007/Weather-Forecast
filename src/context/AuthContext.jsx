import { useEffect, useState } from 'react';
import { loginUser, registerUser } from '../services/authService';
import { supabase } from '../services/supabaseClient';
import { AuthContext } from './authContextObject';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const { data } = await supabase.auth.getSession();

      if (active) {
        setSession(data.session ?? null);
        setInitializing(false);
      }
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setInitializing(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  function normalizeSession(authResult) {
    if (authResult?.session) {
      setSession(authResult.session);
    }

    return authResult;
  }

  async function register(payload) {
    const result = await registerUser(payload);
    return normalizeSession(result);
  }

  async function login(payload) {
    const result = await loginUser(payload);
    return normalizeSession(result);
  }

  function logout() {
    return supabase.auth.signOut();
  }

  const user = session?.user
    ? {
        id: session.user.id,
        email: session.user.email,
        name: session.user.user_metadata?.name || session.user.email,
      }
    : null;

  const value = {
    session,
    user,
    token: session?.access_token || null,
    isAuthenticated: Boolean(session?.access_token),
    isLoading: initializing,
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}