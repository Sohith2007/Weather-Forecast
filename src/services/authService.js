import { supabase } from './supabaseClient';

function toAuthError(error) {
  return new Error(error?.message || 'Authentication request failed.');
}

export async function registerUser(payload) {
  const { data, error } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        name: payload.name,
      },
    },
  });

  if (error) {
    throw toAuthError(error);
  }

  return data;
}

export async function loginUser(payload) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: payload.email,
    password: payload.password,
  });

  if (error) {
    throw toAuthError(error);
  }

  return data;
}