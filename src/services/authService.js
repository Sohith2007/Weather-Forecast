const AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_API_BASE_URL ||
  'http://localhost:4000/api/auth';

async function sendRequest(path, payload) {
  const response = await fetch(`${AUTH_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Authentication request failed.');
  }

  return data;
}

export function registerUser(payload) {
  return sendRequest('/register', payload);
}

export function loginUser(payload) {
  return sendRequest('/login', payload);
}