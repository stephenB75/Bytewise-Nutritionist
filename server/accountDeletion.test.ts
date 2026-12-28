/**
 * Deleting an account must remove the caller's files and login, never anyone else's, and must
 * keep the login when the files couldn't be removed.
 *
 * Run: npx tsx server/accountDeletion.test.ts
 */
import assert from 'node:assert/strict';
import http, { type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import express from 'express';

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenFor = (id: string) => `${encode({ alg: 'HS256' })}.${encode({ sub: id, exp: 9999999999 })}.c2ln`;

let storageFails = false;
let removedFiles: string[] = [];
let deletedLogins: string[] = [];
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
      const reply = (value: unknown, status = 200) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(value));
      };
      if (url.pathname === '/auth/v1/user') {
        const id = JSON.parse(Buffer.from(req.headers.authorization!.split('.')[1], 'base64url').toString()).sub;
        return reply({ id, aud: 'authenticated', email: 'someone@example.test', user_metadata: {}, app_metadata: {} });
      }
      if (url.pathname.startsWith('/auth/v1/admin/users/') && req.method === 'DELETE') {
        deletedLogins.push(url.pathname.split('/').pop()!);
        return reply({});
      }
      if (url.pathname === '/rest/v1/user_photos') {
        const owner = url.searchParams.get('user_id')!.replace('eq.', '');
        return reply([{ storage_path: `avatars/${owner}/one.jpg` }, { storage_path: `uploads/${owner}-meal.jpg` }]);
      }
      if (url.pathname.startsWith('/storage/v1/object/list/')) {
        return reply([{ name: 'one.jpg' }, { name: 'untracked.jpg' }]);
      }
      if (url.pathname.startsWith('/storage/v1/object/') && req.method === 'DELETE') {
        if (storageFails) return reply({ message: 'storage is down', error: 'x', statusCode: '500' }, 500);
        removedFiles.push(...JSON.parse(raw).prefixes);
        return reply([]);
      }
      reply([]);
    });
  });
  Object.assign(process.env, {
    SUPABASE_URL: await listen(supabase),
    SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role',
    DATABASE_URL: '',
    NODE_ENV: 'production',
  });
  const { registerAccountRoutes } = await import('./accountRoutes');
  const server = express();
  server.use(express.json());
  registerAccountRoutes(server);
  app = http.createServer(server);
  base = await listen(app);
});

after(() => {
  app?.closeAllConnections();
  app?.close();
  supabase?.closeAllConnections();
  supabase?.close();
});

beforeEach(() => {
  storageFails = false;
  removedFiles = [];
  deletedLogins = [];
});

const remove = (user: string | null, body: unknown) =>
  fetch(`${base}/api/user/account`, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json', ...(user ? { authorization: `Bearer ${tokenFor(user)}` } : {}) },
    body: JSON.stringify(body),
  });

test("removes the caller's files and login only", async () => {
  assert.equal((await remove(ALICE, { confirm: 'DELETE', userId: BOB })).status, 200);
  assert.deepEqual(removedFiles.sort(), [
    `avatars/${ALICE}/one.jpg`, `avatars/${ALICE}/untracked.jpg`, `uploads/${ALICE}-meal.jpg`,
  ]);
  assert.deepEqual(deletedLogins, [ALICE]);
});

test('needs a signed-in person and a typed confirmation', async () => {
  assert.equal((await remove(null, { confirm: 'DELETE' })).status, 401);
  assert.equal((await remove(ALICE, {})).status, 400);
  assert.deepEqual([removedFiles, deletedLogins], [[], []]);
});

test('keeps the login when files could not be removed', async () => {
  storageFails = true;
  assert.equal((await remove(ALICE, { confirm: 'DELETE' })).status, 500);
  assert.deepEqual(deletedLogins, []);
});
