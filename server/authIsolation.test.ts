/**
 * One person's sign-in, sign-up or verification must never change whose account the server
 * acts as for anyone else. Runs the real routes against a fake Supabase that records who
 * each request was made as.
 *
 * Run: npx tsx --test server/authIsolation.test.ts
 */
import assert from 'node:assert/strict';
import http, { type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import express from 'express';

const ALICE = { id: '11111111-1111-4111-8111-111111111111', email: 'alice@example.test' };
const BOB = { id: '22222222-2222-4222-8222-222222222222', email: 'bob@example.test' };
const SERVICE = 'service-role';

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenFor = (user: typeof ALICE) =>
  `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, email: user.email, exp: 9999999999 })}.c2ln`;
const userJson = (user: typeof ALICE) => ({
  ...user,
  aud: 'authenticated',
  email_confirmed_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
  user_metadata: {},
  app_metadata: {},
});
const sessionJson = (user: typeof ALICE) => ({
  access_token: tokenFor(user),
  refresh_token: 'refresh',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: 9999999999,
  user: userJson(user),
});

type Call = { method: string; path: string; as: string; body: any };
let calls: Call[] = [];
let supabase: Server;
let app: Server;
let base = '';

function callerOf(authorization = ''): string {
  const token = authorization.replace('Bearer ', '');
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).email;
  } catch {
    return token;
  }
}

const listen = (server: Server) =>
  new Promise<string>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)),
  );

before(async () => {
  supabase = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      const path = new URL(req.url!, 'http://x').pathname;
      const as = callerOf(req.headers.authorization);
      let body: any = raw;
      try {
        body = JSON.parse(raw);
      } catch {
        /* not JSON */
      }
      calls.push({ method: req.method!, path, as, body });
      const reply = (value: unknown) => {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(value));
      };
      if (/^\/auth\/v1\/(token|signup|verify)$/.test(path)) return reply(sessionJson(BOB));
      if (path === '/auth/v1/user') return reply(userJson(as === BOB.email ? BOB : ALICE));
      if (path === '/auth/v1/admin/users') return reply({ users: [], aud: 'authenticated' });
      if (path.startsWith('/auth/v1/admin/users/')) return reply(userJson(ALICE));
      if (path === '/rest/v1/users') return reply([{ id: ALICE.id }]);
      reply([]);
    });
  });
  const supabaseUrl = await listen(supabase);

  // Set before the server modules load; blank values also stop a developer's .env from being used.
  Object.assign(process.env, {
    SUPABASE_URL: supabaseUrl,
    SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: SERVICE,
    DATABASE_URL: '',
    NODE_ENV: 'production',
  });
  const { registerRoutes } = await import('./routes');
  const server = express();
  server.use(express.json());
  app = await registerRoutes(server);
  base = await listen(app);
});

after(() => {
  app?.closeAllConnections();
  app?.close();
  supabase?.closeAllConnections();
  supabase?.close();
});

beforeEach(() => {
  calls = [];
});

const request = (method: string, path: string, body?: unknown, token?: string) =>
  fetch(base + path, {
    method,
    redirect: 'manual',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

async function assertAliceIsServedByTheServer() {
  calls = [];
  const response = await request('GET', '/api/meals/logged', undefined, tokenFor(ALICE));
  assert.equal(response.status, 200);
  const read = calls.find((call) => call.path === '/rest/v1/meals');
  assert.equal(read?.as, SERVICE);
}

const credentials = { email: BOB.email, password: 'secret-password' };

test("a new sign-up does not affect other users' data access", async () => {
  const response = await request('POST', '/api/auth/signup', credentials);
  assert.equal(response.status, 200);
  assert.ok((await response.json()).session.access_token);
  await assertAliceIsServedByTheServer();
});

test("an email verification does not affect other users' data access", async () => {
  await request('GET', '/api/auth/verify-email?token_hash=hash&type=signup');
  assert.ok(calls.some((call) => call.path === '/auth/v1/verify'));
  await assertAliceIsServedByTheServer();
});

test('changing a password changes only the caller, whoever signed in last', async () => {
  await request('POST', '/api/auth/signin', credentials);
  calls = [];
  const response = await request('POST', '/api/auth/update-password', { newPassword: 'alice-new' }, tokenFor(ALICE));
  assert.equal(response.status, 200);
  const writes = calls.filter((call) => call.method === 'PUT');
  assert.deepEqual(
    writes.map((call) => [call.path, call.as]),
    [[`/auth/v1/admin/users/${ALICE.id}`, SERVICE]],
  );
});

test('an anonymous sign-out cannot end anyone else\'s session', async () => {
  await request('POST', '/api/auth/signin', credentials);
  calls = [];
  const response = await request('POST', '/api/auth/signout');
  assert.equal(response.status, 200);
  assert.deepEqual(calls.filter((call) => call.path === '/auth/v1/logout'), []);
});

test('goals accept only goal columns and valid values', async () => {
  const ok = await request(
    'PUT',
    '/api/user/goals',
    { dailyCalorieGoal: 1800, dailyFatGoal: null, email: BOB.email },
    tokenFor(ALICE),
  );
  assert.equal(ok.status, 200);
  assert.deepEqual((await ok.json()).updatedGoals, { dailyCalorieGoal: 1800 });
  const bad = await request('PUT', '/api/user/goals', { dailyCalorieGoal: -5 }, tokenFor(ALICE));
  assert.equal(bad.status, 400);
});

test('maintenance and helper endpoints are closed', async () => {
  assert.equal((await request('POST', '/api/usda/bulk-download')).status, 401);
  assert.equal((await request('POST', '/api/usda/bulk-download', {}, tokenFor(ALICE))).status, 403);
  for (const [method, path] of [
    ['POST', '/api/auth/confirm-email'],
    ['POST', '/api/water-history/seed'],
    ['POST', '/api/subscription/sync'],
    ['GET', '/api/proxy-image/uploads/x'],
    ['GET', '/api/ai/proxy-image?path=uploads/x'],
  ]) {
    assert.equal((await request(method, path, method === 'POST' ? {} : undefined, tokenFor(ALICE))).status, 404, path);
  }
});
