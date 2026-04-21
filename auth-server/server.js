const http = require('http');
const fs = require('fs');
const path = require('path');
const nodeCrypto = require('crypto');

const PORT = process.env.AUTH_PORT || 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

function ensureUserStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, '[]', 'utf8');
  }
}

function readUsers() {
  ensureUserStore();
  const raw = fs.readFileSync(USERS_FILE, 'utf8');
  const users = JSON.parse(raw);
  return Array.isArray(users) ? users : [];
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashPassword(password) {
  const salt = nodeCrypto.randomBytes(16).toString('hex');
  const derived = nodeCrypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, existing] = String(storedHash || '').split(':');
  if (!salt || !existing) {
    return false;
  }

  const derived = nodeCrypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(existing, 'hex');
  const b = Buffer.from(derived, 'hex');

  if (a.length !== b.length) {
    return false;
  }

  return nodeCrypto.timingSafeEqual(a, b);
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': FRONTEND_ORIGIN,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  response.end(JSON.stringify(payload));
}

function parseBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) {
        reject(new Error('Payload too large.'));
      }
    });

    request.on('end', () => {
      if (!body.trim()) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON body.'));
      }
    });

    request.on('error', reject);
  });
}

function createSessionToken() {
  return nodeCrypto.randomBytes(32).toString('hex');
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const route = url.pathname;

  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Origin': FRONTEND_ORIGIN,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    response.end();
    return;
  }

  if (request.method === 'GET' && route === '/api/health') {
    sendJson(response, 200, { status: 'ok', service: 'auth-server' });
    return;
  }

  if (request.method === 'POST' && route === '/api/auth/register') {
    try {
      const body = await parseBody(request);
      const name = String(body.name || '').trim();
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');
      const confirmPassword = String(body.confirmPassword || '');

      if (!name || !email || !password || !confirmPassword) {
        sendJson(response, 400, { message: 'All fields are required.' });
        return;
      }

      if (name.length < 2) {
        sendJson(response, 400, { message: 'Name must be at least 2 characters.' });
        return;
      }

      if (!isValidEmail(email)) {
        sendJson(response, 400, { message: 'Enter a valid email address.' });
        return;
      }

      if (password.length < 6) {
        sendJson(response, 400, { message: 'Password must be at least 6 characters.' });
        return;
      }

      if (password !== confirmPassword) {
        sendJson(response, 400, { message: 'Passwords do not match.' });
        return;
      }

      const users = readUsers();
      const duplicateUser = users.find((user) => user.email === email);
      if (duplicateUser) {
        sendJson(response, 409, { message: 'Email is already registered.' });
        return;
      }

      const newUser = {
        id: nodeCrypto.randomUUID(),
        name,
        email,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };

      users.push(newUser);
      saveUsers(users);

      sendJson(response, 201, {
        token: createSessionToken(),
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
        },
      });
    } catch (error) {
      sendJson(response, 400, { message: error.message || 'Unable to register.' });
    }
    return;
  }

  if (request.method === 'POST' && route === '/api/auth/login') {
    try {
      const body = await parseBody(request);
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');

      if (!email || !password) {
        sendJson(response, 400, { message: 'Email and password are required.' });
        return;
      }

      const users = readUsers();
      const user = users.find((entry) => entry.email === email);

      if (!user || !verifyPassword(password, user.passwordHash)) {
        sendJson(response, 401, { message: 'Invalid email or password.' });
        return;
      }

      sendJson(response, 200, {
        token: createSessionToken(),
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      sendJson(response, 400, { message: error.message || 'Unable to login.' });
    }
    return;
  }

  sendJson(response, 404, { message: 'Not found.' });
});

server.listen(PORT, () => {
  console.log(`Auth server running on http://localhost:${PORT}`);
});