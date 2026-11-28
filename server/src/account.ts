// Ora accounts: one sealed box per person, so the same Ora follows you to another computer or phone.
//
// The box is locked on the device with a key made from your password and opened only there. The
// server never sees the password or the key, only:
//   • the username,
//   • a check value made from the password on the device (a different branch of it than the key),
//     hashed again here with its own salt, so it can't be turned back into the key,
//   • the sealed box itself (encrypted with AES-GCM before it leaves the device), its size and when it changed.
// Lose the password and the box can't be opened by anyone, including us. Nothing else on this server
// is linked to the account.
//
// POST /api/account/create  {user, auth}            → {ok, token}
// POST /api/account/login   {user, auth}            → {ok, token, rev}
// GET  /api/account/data    (Bearer token)          → {ok, rev, box?, at?}
// PUT  /api/account/data    (Bearer) {base, box}    → {ok, rev} · 409 {rev, box} when someone else wrote first
// POST /api/account/logout  (Bearer)
// POST /api/account/delete  (Bearer) {auth}         → the account and its box are gone
import { one, run } from './db';
import { now } from './util';

const USER_RE = /^[a-z0-9_.]{3,32}$/;
const AUTH_RE = /^[0-9a-f]{64}$/;
const BOX_MAX = 3 * 1024 * 1024; // characters of base64
const ITER = 100_000; // the most Workers allow; the device already did 310 000 of its own
const FAILS_PER_HOUR = 10;
const SESSION_DAYS = 400;

export const ACCOUNT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS accounts (
    user TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL,
    rev INTEGER NOT NULL DEFAULT 0, box TEXT, box_at INTEGER, size INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS account_sessions (token TEXT PRIMARY KEY, user TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS account_sessions_user ON account_sessions(user)`,
  `CREATE TABLE IF NOT EXISTS account_fails (user TEXT NOT NULL, at INTEGER NOT NULL)`,
];

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array(s.match(/../g)!.map((h) => parseInt(h, 16)));
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

async function slowHash(auth: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', unhex(auth), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: ITER }, key, 256));
}
/** Comparing hashes in constant time. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function newSession(db: D1Database, user: string): Promise<string> {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const t = now();
  await run(db, 'INSERT INTO account_sessions(token, user, created, seen) VALUES(?, ?, ?, ?)', await sha256(token), user, t, t);
  return token;
}

async function sessionUser(db: D1Database, req: Request): Promise<string | null> {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') ?? '');
  if (!m) return null;
  const key = await sha256(m[1]);
  const r = await one<{ user: string; seen: number }>(db, 'SELECT user, seen FROM account_sessions WHERE token = ?', key);
  if (!r) return null;
  const t = now();
  if (t - r.seen > SESSION_DAYS * 86400) { await run(db, 'DELETE FROM account_sessions WHERE token = ?', key); return null; }
  if (t - r.seen > 3600) await run(db, 'UPDATE account_sessions SET seen = ? WHERE token = ?', t, key);
  return r.user;
}

async function tooManyFails(db: D1Database, user: string): Promise<boolean> {
  const t = now();
  await run(db, 'DELETE FROM account_fails WHERE at < ?', t - 3600);
  const r = await one<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM account_fails WHERE user = ?', user);
  return (r?.n ?? 0) >= FAILS_PER_HOUR;
}

type Out = { status: number; body: Record<string, unknown> };
const ok = (body: Record<string, unknown> = {}): Out => ({ status: 200, body: { ok: true, ...body } });
const err = (status: number, error: string, extra: Record<string, unknown> = {}): Out => ({ status, body: { ok: false, error, ...extra } });

export async function account(req: Request, db: D1Database, path: string, data: Record<string, unknown> | null): Promise<Out> {
  const user = typeof data?.user === 'string' ? data.user.trim().toLowerCase() : '';
  const auth = typeof data?.auth === 'string' ? data.auth.toLowerCase() : '';

  if (path === 'create') {
    if (!USER_RE.test(user)) return err(400, 'user');
    if (!AUTH_RE.test(auth)) return err(400, 'auth');
    if (await one(db, 'SELECT 1 AS x FROM accounts WHERE user = ?', user)) return err(409, 'taken');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await run(db, 'INSERT INTO accounts(user, salt, hash, created) VALUES(?, ?, ?, ?)', user, salt, await slowHash(auth, salt), now());
    return ok({ token: await newSession(db, user), rev: 0 });
  }

  if (path === 'login') {
    if (!USER_RE.test(user) || !AUTH_RE.test(auth)) return err(400, 'input');
    if (await tooManyFails(db, user)) return err(429, 'wait');
    const a = await one<{ salt: string; hash: string; rev: number }>(db, 'SELECT salt, hash, rev FROM accounts WHERE user = ?', user);
    // the same answer whether the name or the password is wrong
    if (!a || !same(await slowHash(auth, a.salt), a.hash)) {
      await run(db, 'INSERT INTO account_fails(user, at) VALUES(?, ?)', user, now());
      return err(401, 'wrong');
    }
    return ok({ token: await newSession(db, user), rev: a.rev });
  }

  const me = await sessionUser(db, req);
  if (!me) return err(401, 'session');

  if (path === 'data' && req.method === 'GET') {
    const a = await one<{ rev: number; box: string | null; box_at: number | null }>(db, 'SELECT rev, box, box_at FROM accounts WHERE user = ?', me);
    if (!a) return err(401, 'session');
    return ok({ user: me, rev: a.rev, box: a.box ?? undefined, at: a.box_at ?? undefined });
  }

  if (path === 'data' && req.method === 'PUT') {
    const box = typeof data?.box === 'string' ? data.box : '';
    const base = Number(data?.base);
    if (!box || box.length > BOX_MAX || !/^[A-Za-z0-9+/=]+$/.test(box) || !Number.isInteger(base)) return err(400, 'box');
    // only if nobody wrote since this device last read: otherwise it merges and tries again
    const r = await run(db, 'UPDATE accounts SET box = ?, box_at = ?, size = ?, rev = rev + 1 WHERE user = ? AND rev = ?', box, now(), box.length, me, base);
    if (!r.meta.changes) {
      const a = await one<{ rev: number; box: string | null }>(db, 'SELECT rev, box FROM accounts WHERE user = ?', me);
      return err(409, 'stale', { rev: a?.rev ?? 0, box: a?.box ?? undefined });
    }
    return ok({ rev: base + 1 });
  }

  if (path === 'logout') {
    const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') ?? '');
    if (m) await run(db, 'DELETE FROM account_sessions WHERE token = ?', await sha256(m[1]));
    return ok();
  }

  if (path === 'delete') {
    const a = await one<{ salt: string; hash: string }>(db, 'SELECT salt, hash FROM accounts WHERE user = ?', me);
    if (!a || !AUTH_RE.test(auth) || !same(await slowHash(auth, a.salt), a.hash)) return err(401, 'wrong');
    await db.batch([
      db.prepare('DELETE FROM accounts WHERE user = ?').bind(me),
      db.prepare('DELETE FROM account_sessions WHERE user = ?').bind(me),
      db.prepare('DELETE FROM account_fails WHERE user = ?').bind(me),
    ]);
    return ok();
  }

  return err(404, 'path');
}
