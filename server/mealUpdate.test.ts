/**
 * Editing a meal must change only the fields sent, and only a meal the caller owns.
 * Reading a photo must need an account and never invent food.
 *
 * Run: npx tsx server/mealUpdate.test.ts
 */
import assert from 'node:assert/strict';
import http, { type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import express from 'express';

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
const stored = { id: 7, user_id: ALICE, name: 'Toast', meal_type: 'snack', date: '2026-12-28T12:00:00Z', total_calories: 90 };

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenFor = (id: string) => `${encode({ alg: 'HS256' })}.${encode({ sub: id, exp: 9999999999 })}.c2ln`;

let writes: Array<{ filters: URLSearchParams; body: any }> = [];
let supabase: Server;
let app: Server;
let base = '';

const listen = (server: Server) =>
  new Promise<string>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)),
  );

before(async () => {
  supabase = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      const url = new URL(req.url!, 'http://x');
      const reply = (status: number, value: unknown) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(value));
      };
      if (url.pathname === '/auth/v1/user') {
        const id = JSON.parse(Buffer.from(req.headers.authorization!.split('.')[1], 'base64url').toString()).sub;
        return reply(200, { id, aud: 'authenticated', email: 'someone@example.test', user_metadata: {}, app_metadata: {} });
      }
      if (url.pathname === '/rest/v1/meals' && req.method === 'PATCH') {
        const body = JSON.parse(raw);
        writes.push({ filters: url.searchParams, body });
        const owned = url.searchParams.get('user_id') === `eq.${ALICE}` && url.searchParams.get('id') === 'eq.7';
        return owned
          ? reply(200, { ...stored, ...body })
          : reply(406, { code: 'PGRST116', details: 'The result contains 0 rows', message: 'no rows' });
      }
      reply(200, []);
    });
  });
  Object.assign(process.env, {
    SUPABASE_URL: await listen(supabase),
    SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role',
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
  writes = [];
});

const edit = (user: string | null, id: string, body: unknown) =>
  fetch(`${base}/api/meals/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...(user ? { authorization: `Bearer ${tokenFor(user)}` } : {}) },
    body: JSON.stringify(body),
  });

test('the owner can change part of a meal', async () => {
  const response = await edit(ALICE, '7', { name: 'Rye toast', totalCalories: 120.5, date: '2026-12-27', userId: BOB });
  assert.equal(response.status, 200);
  const { meal } = await response.json();
  assert.equal(meal.name, 'Rye toast');
  assert.equal(meal.mealType, 'snack');
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].body, { name: 'Rye toast', date: '2026-12-27T12:00:00.000Z', total_calories: '120.5' });
});

test("nobody can change someone else's meal", async () => {
  assert.equal((await edit(BOB, '7', { name: 'Mine now' })).status, 404);
  assert.equal(writes[0].filters.get('user_id'), `eq.${BOB}`);
  assert.equal((await edit(null, '7', { name: 'Mine now' })).status, 401);
  assert.equal(writes.length, 1);
});

test('invalid changes are refused before anything is saved', async () => {
  for (const body of [{}, { totalCalories: -1 }, { totalFat: 'lots' }, { mealType: 'brunch' }, { date: '2026-13-40' }, { name: ' ' }]) {
    assert.equal((await edit(ALICE, '7', body)).status, 400, JSON.stringify(body));
  }
  assert.equal((await edit(ALICE, 'abc', { name: 'x' })).status, 400);
  assert.equal(writes.length, 0);
});

test('photo reading needs an account and an image', async () => {
  const send = (user: string | null, type: string, body: string) =>
    fetch(`${base}/api/ai/analyze-photo`, {
      method: 'POST',
      headers: { 'content-type': type, ...(user ? { authorization: `Bearer ${tokenFor(user)}` } : {}) },
      body,
    });
  assert.equal((await send(null, 'image/jpeg', 'x')).status, 401);
  assert.equal((await send(ALICE, 'application/json', '{}')).status, 400);
  // No AI key is set here, so a real image gets "unavailable" rather than made-up food.
  assert.equal((await send(ALICE, 'image/jpeg', 'x')).status, 503);
});
