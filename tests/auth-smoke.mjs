import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const base = new URL(process.env.HOMELAB_SMOKE_URL ?? 'http://localhost:5080');
const password = process.env.HOMELAB_SMOKE_PASSWORD;
const emailDirectory = process.env.HOMELAB_SMOKE_MAIL;
assert(['localhost', '127.0.0.1'].includes(base.hostname), 'Usa una API de pruebas en loopback.');
assert(password && emailDirectory, 'Configura la contraseña y el buzón de pruebas descartables.');

async function call(method, path, expected, { body, session, cookie, clientHeader = true } = {}) {
  const headers = {};
  if (clientHeader) headers['X-HomeLab-Client'] = 'web';
  if (body) headers['Content-Type'] = 'application/json';
  if (session) headers.Authorization = 'Bearer ' + session.accessToken;
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(new URL('/api/' + path, base),
    { method, headers, body: body && JSON.stringify(body) });
  assert.equal(response.status, expected, method + ' ' + path);
  if (response.status !== 200) return;
  const data = await response.json();
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) {
    assert.match(setCookie, /; secure/i);
    assert.match(setCookie, /; httponly/i);
    assert.match(setCookie, /; samesite=strict/i);
    data.cookie = setCookie.split(';', 1)[0];
  }
  return data;
}

function login(identifier, supplied = password, expected = 200) {
  return call('POST', 'auth/login', expected, { body: { identifier, password: supplied } });
}

// These usernames and addresses must be provisioned only in the disposable development database.
await call('GET', 'auth/me', 401);
await call('GET', 'admin/users', 401);
await login('does-not-exist@example.invalid', password, 401);
const admin = await login('testadmin');
const backup = await login('testbackup');
assert.equal(admin.user.isAdministrator, true);
assert.equal(backup.user.isAdministrator, true);

const standard = await login('invitada@example.invalid');
assert.equal(standard.user.isAdministrator, false);
assert.equal((await call('GET', 'auth/me', 200, { session: standard })).id, standard.user.id);
await call('GET', 'admin/users', 403, { session: standard });
await call('PATCH', 'admin/users/' + admin.user.id + '/status', 403,
  { session: standard, body: { isActive: false } });
await call('POST', 'auth/refresh', 400, { cookie: standard.cookie, clientHeader: false });
const rotated = await call('POST', 'auth/refresh', 200, { cookie: standard.cookie });
assert.notEqual(rotated.cookie, standard.cookie);
await call('POST', 'auth/refresh', 401, { cookie: standard.cookie });
await call('POST', 'auth/logout', 204, { cookie: rotated.cookie });
await call('GET', 'auth/me', 401, { session: rotated });
await call('POST', 'auth/refresh', 401, { cookie: rotated.cookie });

const reconnected = await login('testmember');
const statusPath = 'admin/users/' + reconnected.user.id + '/status';
await call('PATCH', 'admin/users/' + admin.user.id + '/status', 409,
  { session: admin, body: { isActive: false } });
await call('PATCH', statusPath, 204, { session: admin, body: { isActive: false } });
await call('GET', 'auth/me', 401, { session: reconnected });
await login('testmember', password, 401);
await call('PATCH', statusPath, 204, { session: admin, body: { isActive: true } });
await call('GET', 'auth/me', 401, { session: reconnected });

const beforeChange = await login('testmember');
const changed = password + 'Cambio1!';
await call('POST', 'auth/change-password', 204,
  { session: beforeChange, body: { currentPassword: password, password: changed } });
await call('GET', 'auth/me', 401, { session: beforeChange });
await login('testmember', password, 401);
const beforeReset = await login('testmember', changed);
assert.equal(beforeReset.user.needsPasswordChange, false);

const previousMail = new Set(await readdir(emailDirectory).catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return [];
}));
await call('POST', 'auth/forgot-password', 202, { body: { identifier: 'desconocido' } });
await call('POST', 'auth/forgot-password', 202, { body: { identifier: 'testmember' } });
const generated = (await readdir(emailDirectory)).filter(file => !previousMail.has(file));
assert.equal(generated.length, 1);
const mail = await readFile(join(emailDirectory, generated[0]), 'utf8');
const raw = mail.split(/\r?\n\r?\n/).slice(1).join('\n\n');
const content = /content-transfer-encoding: base64/i.test(mail) ? Buffer.from(raw, 'base64').toString('utf8')
  : raw.replace(/=\r?\n/g, '').replace(/=([\dA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
const link = content.match(/https?:\/\/[^\s]+\/restablecer#[^\s]+/)?.[0];
assert(link, 'El correo debe incluir el enlace de recuperación.');
const params = new URLSearchParams(new URL(link).hash.slice(1));
const body = { userId: params.get('id'), token: params.get('token'), password };
await call('POST', 'auth/reset-password', 204, { body });
await call('POST', 'auth/reset-password', 400, { body });
await call('GET', 'auth/me', 401, { session: beforeReset });
const restored = await login('testmember');
for (const session of [admin, backup, restored]) {
  await call('POST', 'auth/logout', 204, { cookie: session.cookie });
}
console.log('Autenticación, rotación, revocación, roles y recuperación verificados.');

