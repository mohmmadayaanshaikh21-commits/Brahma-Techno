import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildAdminCookieHeader,
  hashPasswordWithSalt,
  parseCookieHeader,
  readStoredAdminAccount,
  signSessionToken,
  timingSafeStringEqual,
  verifyPasswordWithSalt,
  verifySessionToken,
  writeStoredAdminAccount,
} from './auth.ts';

test('scrypt password hashing and verification rejects wrong passwords', () => {
  const { salt, hash } = hashPasswordWithSalt('BrahmaAdmin#2026');
  assert.equal(verifyPasswordWithSalt('BrahmaAdmin#2026', salt, hash), true);
  assert.equal(verifyPasswordWithSalt('WrongPassword', salt, hash), false);
  assert.equal(timingSafeStringEqual('secret-one', 'secret-one'), true);
  assert.equal(timingSafeStringEqual('secret-one', 'secret-two'), false);
});

test('signed session tokens verify signature, expiry, and tokenVersion', () => {
  const secret = 'test-signing-secret-32-bytes-minimum';
  const token = signSessionToken(
    {
      email: 'Brahmatechno.co@gmail.com',
      name: 'Yash Bajaj',
      role: 'admin',
      tokenVersion: 2,
      rememberMe: true,
      authMode: 'account',
      iat: Date.now(),
      exp: Date.now() + 60_000,
    },
    secret
  );

  const verified = verifySessionToken(token, secret, 2);
  assert.ok(verified);
  assert.equal(verified.email, 'Brahmatechno.co@gmail.com');

  // Mismatched version (revoked/password changed) fails
  assert.equal(verifySessionToken(token, secret, 3), null);

  // Tampered token fails
  assert.equal(verifySessionToken(`${token}x`, secret, 2), null);

  // Expired token fails
  const expired = signSessionToken(
    {
      email: 'Brahmatechno.co@gmail.com',
      name: 'Yash Bajaj',
      role: 'admin',
      tokenVersion: 2,
      rememberMe: false,
      authMode: 'account',
      iat: Date.now() - 120_000,
      exp: Date.now() - 10_000,
    },
    secret
  );
  assert.equal(verifySessionToken(expired, secret, 2), null);

  // Non-admin role fails
  const nonAdmin = signSessionToken(
    {
      email: 'customer@example.com',
      name: 'Customer',
      role: 'customer' as unknown as 'admin',
      tokenVersion: 2,
      rememberMe: false,
      authMode: 'account',
      iat: Date.now(),
      exp: Date.now() + 60_000,
    },
    secret
  );
  assert.equal(verifySessionToken(nonAdmin, secret, 2), null);
});

test('cookie serialization and parsing preserves HttpOnly, Secure, SameSite=None, Partitioned', () => {
  const headerPersistent = buildAdminCookieHeader('tok.abc', true);
  assert.match(headerPersistent, /HttpOnly/);
  assert.match(headerPersistent, /Secure/);
  assert.match(headerPersistent, /SameSite=None/);
  assert.match(headerPersistent, /Partitioned/);
  assert.match(headerPersistent, /Max-Age=/);

  const headerSession = buildAdminCookieHeader('tok.abc', false);
  assert.doesNotMatch(headerSession, /Max-Age=/);

  const parsed = parseCookieHeader('foo=bar; bt_admin_session=tok.abc');
  assert.equal(parsed.bt_admin_session, 'tok.abc');
});

test('stored admin account writes and reads atomically', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-auth-'));
  const file = path.join(tmpDir, 'admin-auth.json');
  const { salt, hash } = hashPasswordWithSalt('InitialPass#99');
  writeStoredAdminAccount(
    {
      name: 'Yash Bajaj',
      email: 'Brahmatechno.co@gmail.com',
      passwordSalt: salt,
      passwordHash: hash,
      tokenVersion: 1,
      sessionHours: 8,
      createdAt: '2026-12-17T00:00:00.000Z',
      updatedAt: '2026-12-17T00:00:00.000Z',
    },
    file
  );
  const loaded = readStoredAdminAccount(file);
  assert.ok(loaded);
  assert.equal(loaded.email, 'Brahmatechno.co@gmail.com');
  assert.equal(verifyPasswordWithSalt('InitialPass#99', loaded.passwordSalt, loaded.passwordHash), true);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
