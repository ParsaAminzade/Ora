// Ora accounts: sign in with your email and a password; the same Ora follows you to every device.
//
// What you sync is locked on the device with a key made from your password, and opened only there.
// The server never sees the password or that key. It keeps:
//   • your email, and whether you've confirmed it,
//   • a check value the device derives from the password (a different branch than the key),
//     hashed again here with its own salt, so it can't be turned back into the key,
//   • the sealed box itself (AES-GCM, sealed before it leaves the device), its size and when it changed,
//   • for a few minutes, a hashed 6-digit code it emailed you (to confirm the email or reset the password).
// Forget the password and the box can't be opened by anyone, including us. «Forgot password» gives you
// your account back but empties the box; your devices fill it again from what they have.
//
// POST /api/account/check     {email}                      → {ok, exists}
// POST /api/account/create    {email, auth}                → {ok, token, rev, mail}
// POST /api/account/login     {email, auth}                → {ok, token, rev, verified}
// GET  /api/account/me        (Bearer)                     → {ok, email, verified, mail}
// POST /api/account/verify/send (Bearer)                   → a new code by email
// POST /api/account/verify    (Bearer) {code}              → {ok}
// POST /api/account/reset/send {email}                     → a code by email (same answer if no such account)
// POST /api/account/reset     {email, code, auth}          → {ok, token, rev}; the old box is gone
// POST /api/account/password  (Bearer) {auth, next, box, base} → new password; the box sealed with the new key
// GET  /api/account/data · PUT /api/account/data {base, box} · POST logout · POST delete {auth}
import { one, run } from './db';
import { esc, now, type Env } from './util';

const EMAIL_RE = /^[^@\s"<>]{1,64}@[^@\s"<>]{1,100}\.[a-z]{2,20}$/;
const AUTH_RE = /^[0-9a-f]{64}$/;
const BOX_MAX = 3 * 1024 * 1024;
const ITER = 100_000;
const FAILS_PER_HOUR = 10;
const SESSION_DAYS = 400;
const CODE_MIN = 15;
const MAILS_PER_HOUR = 5;

export { ACCOUNT_SCHEMA } from './account-schema';

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array(s.match(/../g)!.map((h) => parseInt(h, 16)));
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

async function slowHash(auth: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', unhex(auth), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: ITER }, key, 256));
}
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function newSession(db: D1Database, email: string): Promise<string> {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const t = now();
  await run(db, 'INSERT INTO member_sessions(token, email, created, seen) VALUES(?, ?, ?, ?)', await sha256(token), email, t, t);
  return token;
}
// The token normally comes as «Authorization: Bearer …». Some proxies and filtering boxes strip that
// header, so it may also come as X-Ora-Token or inside the JSON body (_t). Never in the URL.
const TOKEN_RE = /^[0-9a-f]{64}$/;
const bearer = (req: Request, data: Record<string, unknown> | null = null) => {
  const bodyToken = typeof data?._t === 'string' ? data._t.toLowerCase() : undefined;
  const h = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') ?? '')?.[1];
  if (h) return h;
  const x = (req.headers.get('X-Ora-Token') ?? '').toLowerCase();
  if (TOKEN_RE.test(x)) return x;
  return bodyToken && TOKEN_RE.test(bodyToken) ? bodyToken : undefined;
};
async function sessionOf(db: D1Database, tok: string | undefined): Promise<string | null> {
  if (!tok) return null;
  const key = await sha256(tok);
  const r = await one<{ email: string; seen: number }>(db, 'SELECT email, seen FROM member_sessions WHERE token = ?', key);
  if (!r) return null;
  const t = now();
  if (t - r.seen > SESSION_DAYS * 86400) { await run(db, 'DELETE FROM member_sessions WHERE token = ?', key); return null; }
  if (t - r.seen > 3600) await run(db, 'UPDATE member_sessions SET seen = ? WHERE token = ?', t, key);
  return r.email;
}
async function tooMany(db: D1Database, table: 'member_fails' | 'member_mails', email: string, max: number): Promise<boolean> {
  const t = now();
  await run(db, `DELETE FROM ${table} WHERE at < ?`, t - 3600);
  const r = await one<{ n: number }>(db, `SELECT COUNT(*) AS n FROM ${table} WHERE email = ?`, email);
  return (r?.n ?? 0) >= max;
}

/* ---------- email ----------
   Free and without a domain: your own Gmail over SMTP. Set GMAIL_USER (the address) and
   GMAIL_APP_PASSWORD (a Google «App password», not your real password) in the Worker's settings.
   Any other SMTP works too (SMTP_HOST, SMTP_PORT); Brevo (BREVO_API_KEY + MAIL_FROM) is still supported. */
const smtpReady = (env: Env) => !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);
export const mailReady = (env: Env) => smtpReady(env) || !!(env.BREVO_API_KEY && env.MAIL_FROM) || env.MAIL_DEBUG === '1';
async function sendSmtp(env: Env, to: string, subject: string, html: string): Promise<boolean> {
  const { WorkerMailer } = await import('worker-mailer');
  const port = Number(env.SMTP_PORT ?? 465);
  const mailer = await WorkerMailer.connect({
    credentials: { username: env.GMAIL_USER!, password: env.GMAIL_APP_PASSWORD!.replace(/\s+/g, '') },
    authType: 'plain', host: env.SMTP_HOST ?? 'smtp.gmail.com', port, secure: port === 465, startTls: port !== 465,
  });
  try {
    await mailer.send({ from: { name: 'اورآ', email: env.GMAIL_USER! }, to: { email: to }, subject, html, text: subject });
    return true;
  } finally { try { await mailer.close(); } catch { /* already closed */ } }
}
function codeMail(code: string, purpose: 'verify' | 'reset'): { subject: string; html: string } {
  const what = purpose === 'verify' ? 'تأیید ایمیل حساب اورآ' : 'بازیابی رمز حساب اورآ';
  const why = purpose === 'verify' ? 'برای تأیید این ایمیل در حساب اورآ' : 'برای گذاشتن رمز تازه روی حساب اورآ';
  return {
    subject: `${code} — ${what}`,
    html: `<!doctype html><html lang="fa" dir="rtl"><body style="margin:0;background:#0b0d14;font-family:Tahoma,Arial,sans-serif;color:#ece8e1">
<div style="max-width:460px;margin:0 auto;padding:32px 24px">
<div style="font-size:20px;font-weight:bold;color:#d9b77e;margin-bottom:24px">اورآ</div>
<div style="font-size:16px;line-height:1.9">${esc(why)}، این کد را وارد کن:</div>
<div dir="ltr" style="font-size:34px;letter-spacing:10px;font-weight:bold;text-align:center;background:#161922;border:1px solid #2a2c35;border-radius:14px;padding:18px;margin:20px 0;color:#f6dcaa">${esc(code)}</div>
<div style="font-size:13px;line-height:1.9;color:#9a9da8">این کد تا ${CODE_MIN} دقیقه کار می‌کند. اگر این درخواست از طرف تو نبوده، کاری لازم نیست؛ بدون کد کسی وارد حسابت نمی‌شود.</div>
</div></body></html>`,
  };
}
async function sendCode(env: Env, email: string, purpose: 'verify' | 'reset'): Promise<'sent' | 'off' | 'wait' | 'fail'> {
  if (!mailReady(env)) return 'off';
  const db = env.DB;
  if (await tooMany(db, 'member_mails', email, MAILS_PER_HOUR)) return 'wait';
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
  await run(db, `INSERT INTO member_codes(email, purpose, code, expires, tries) VALUES(?, ?, ?, ?, 0)
    ON CONFLICT(email, purpose) DO UPDATE SET code = excluded.code, expires = excluded.expires, tries = 0`, email, purpose, await sha256(`${email}:${code}`), now() + CODE_MIN * 60);
  await run(db, 'INSERT INTO member_mails(email, at) VALUES(?, ?)', email, now());
  if (env.MAIL_DEBUG === '1') { console.log(`[mail-debug] ${purpose} ${email} ${code}`); return 'sent'; } // local tests only (wrangler dev --var MAIL_DEBUG:1)
  const m = codeMail(code, purpose);
  if (smtpReady(env)) {
    try { return (await sendSmtp(env, email, m.subject, m.html)) ? 'sent' : 'fail'; } catch (e) { console.error('smtp', e); return 'fail'; }
  }
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY!, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { email: env.MAIL_FROM, name: 'اورآ' }, to: [{ email }], subject: m.subject, htmlContent: m.html }),
    });
    if (!r.ok) { console.error('mail', r.status, await r.text()); return 'fail'; }
    return 'sent';
  } catch (e) { console.error('mail', e); return 'fail'; }
}
/** A code is good for 15 minutes and 5 tries, and only once. */
async function useCode(db: D1Database, email: string, purpose: 'verify' | 'reset', code: string): Promise<boolean> {
  const r = await one<{ code: string; expires: number; tries: number }>(db, 'SELECT code, expires, tries FROM member_codes WHERE email = ? AND purpose = ?', email, purpose);
  if (!r || r.expires < now() || r.tries >= 5) return false;
  if (!/^\d{6}$/.test(code) || !same(await sha256(`${email}:${code}`), r.code)) {
    await run(db, 'UPDATE member_codes SET tries = tries + 1 WHERE email = ? AND purpose = ?', email, purpose);
    return false;
  }
  await run(db, 'DELETE FROM member_codes WHERE email = ? AND purpose = ?', email, purpose);
  return true;
}

type Out = { status: number; body: Record<string, unknown> };
const ok = (body: Record<string, unknown> = {}): Out => ({ status: 200, body: { ok: true, ...body } });
const err = (status: number, error: string, extra: Record<string, unknown> = {}): Out => ({ status, body: { ok: false, error, ...extra } });

export async function account(req: Request, env: Env, path: string, data: Record<string, unknown> | null): Promise<Out> {
  const db = env.DB;
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  const auth = typeof data?.auth === 'string' ? data.auth.toLowerCase() : '';
  const token = bearer(req, data);

  if (path === 'check') {
    if (!EMAIL_RE.test(email)) return err(400, 'email');
    return ok({ exists: !!(await one(db, 'SELECT 1 AS x FROM members WHERE email = ?', email)) });
  }

  if (path === 'create') {
    if (!EMAIL_RE.test(email)) return err(400, 'email');
    if (!AUTH_RE.test(auth)) return err(400, 'auth');
    if (await one(db, 'SELECT 1 AS x FROM members WHERE email = ?', email)) return err(409, 'taken');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await run(db, 'INSERT INTO members(email, salt, hash, created) VALUES(?, ?, ?, ?)', email, salt, await slowHash(auth, salt), now());
    const token = await newSession(db, email);
    return ok({ token, rev: 0, verified: false, mail: await sendCode(env, email, 'verify') });
  }

  if (path === 'login') {
    if (!EMAIL_RE.test(email) || !AUTH_RE.test(auth)) return err(400, 'input');
    if (await tooMany(db, 'member_fails', email, FAILS_PER_HOUR)) return err(429, 'wait');
    const a = await one<{ salt: string; hash: string; rev: number; verified: number }>(db, 'SELECT salt, hash, rev, verified FROM members WHERE email = ?', email);
    if (!a || !same(await slowHash(auth, a.salt), a.hash)) {
      await run(db, 'INSERT INTO member_fails(email, at) VALUES(?, ?)', email, now());
      return err(401, 'wrong');
    }
    return ok({ token: await newSession(db, email), rev: a.rev, verified: !!a.verified });
  }

  if (path === 'reset/send') {
    if (!EMAIL_RE.test(email)) return err(400, 'email');
    // the same answer whether or not the account exists
    if (!(await one(db, 'SELECT 1 AS x FROM members WHERE email = ?', email))) return ok({ mail: mailReady(env) ? 'sent' : 'off' });
    const m = await sendCode(env, email, 'reset');
    return m === 'sent' || m === 'off' ? ok({ mail: m }) : err(m === 'wait' ? 429 : 502, m === 'wait' ? 'mailwait' : 'mailfail');
  }

  if (path === 'reset') {
    const code = typeof data?.code === 'string' ? data.code.trim() : '';
    if (!EMAIL_RE.test(email) || !AUTH_RE.test(auth)) return err(400, 'input');
    if (!(await useCode(db, email, 'reset', code))) return err(400, 'code');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    // a new password means a new key: the old box can't be opened any more, so it goes
    await db.batch([
      db.prepare('UPDATE members SET salt = ?, hash = ?, verified = 1, box = NULL, box_at = NULL, size = 0, rev = rev + 1 WHERE email = ?').bind(salt, await slowHash(auth, salt), email),
      db.prepare('DELETE FROM member_sessions WHERE email = ?').bind(email),
    ]);
    const a = await one<{ rev: number }>(db, 'SELECT rev FROM members WHERE email = ?', email);
    return ok({ token: await newSession(db, email), rev: a?.rev ?? 0, verified: true });
  }

  const me = await sessionOf(db, token);
  if (!me) return err(401, 'session');

  if (path === 'me') {
    const a = await one<{ verified: number; created: number }>(db, 'SELECT verified, created FROM members WHERE email = ?', me);
    if (!a) return err(401, 'session');
    return ok({ email: me, verified: !!a.verified, created: a.created, mail: mailReady(env) });
  }

  if (path === 'verify/send') {
    const m = await sendCode(env, me, 'verify');
    return m === 'sent' || m === 'off' ? ok({ mail: m }) : err(m === 'wait' ? 429 : 502, m === 'wait' ? 'mailwait' : 'mailfail');
  }

  if (path === 'verify') {
    const code = typeof data?.code === 'string' ? data.code.trim() : '';
    if (!(await useCode(db, me, 'verify', code))) return err(400, 'code');
    await run(db, 'UPDATE members SET verified = 1 WHERE email = ?', me);
    return ok({ verified: true });
  }

  if (path === 'data' && (req.method === 'GET' || (req.method === 'POST' && data?.read === true))) {
    const a = await one<{ rev: number; box: string | null; box_at: number | null; verified: number }>(db, 'SELECT rev, box, box_at, verified FROM members WHERE email = ?', me);
    if (!a) return err(401, 'session');
    return ok({ email: me, rev: a.rev, box: a.box ?? undefined, at: a.box_at ?? undefined, verified: !!a.verified });
  }

  if (path === 'data' && req.method === 'PUT') {
    const box = typeof data?.box === 'string' ? data.box : '';
    const base = Number(data?.base);
    if (!box || box.length > BOX_MAX || !/^[A-Za-z0-9+/=]+$/.test(box) || !Number.isInteger(base)) return err(400, 'box');
    const r = await run(db, 'UPDATE members SET box = ?, box_at = ?, size = ?, rev = rev + 1 WHERE email = ? AND rev = ?', box, now(), box.length, me, base);
    if (!r.meta.changes) {
      const a = await one<{ rev: number; box: string | null }>(db, 'SELECT rev, box FROM members WHERE email = ?', me);
      return err(409, 'stale', { rev: a?.rev ?? 0, box: a?.box ?? undefined });
    }
    return ok({ rev: base + 1 });
  }

  if (path === 'password') {
    const next = typeof data?.next === 'string' ? data.next.toLowerCase() : '';
    const box = typeof data?.box === 'string' ? data.box : '';
    const base = Number(data?.base);
    if (!AUTH_RE.test(auth) || !AUTH_RE.test(next) || !box || box.length > BOX_MAX || !Number.isInteger(base)) return err(400, 'input');
    if (await tooMany(db, 'member_fails', me, FAILS_PER_HOUR)) return err(429, 'wait');
    const a = await one<{ salt: string; hash: string }>(db, 'SELECT salt, hash FROM members WHERE email = ?', me);
    if (!a || !same(await slowHash(auth, a.salt), a.hash)) { await run(db, 'INSERT INTO member_fails(email, at) VALUES(?, ?)', me, now()); return err(401, 'wrong'); }
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const r = await run(db, 'UPDATE members SET salt = ?, hash = ?, box = ?, box_at = ?, size = ?, rev = rev + 1 WHERE email = ? AND rev = ?', salt, await slowHash(next, salt), box, now(), box.length, me, base);
    if (!r.meta.changes) return err(409, 'stale');
    // every other device signs in again with the new password
    await run(db, 'DELETE FROM member_sessions WHERE email = ? AND token != ?', me, await sha256(token!));
    return ok({ rev: base + 1 });
  }

  if (path === 'logout') {
    const tok = token;
    if (tok) await run(db, 'DELETE FROM member_sessions WHERE token = ?', await sha256(tok));
    return ok();
  }

  if (path === 'delete') {
    const a = await one<{ salt: string; hash: string }>(db, 'SELECT salt, hash FROM members WHERE email = ?', me);
    if (!a || !AUTH_RE.test(auth) || !same(await slowHash(auth, a.salt), a.hash)) return err(401, 'wrong');
    await db.batch(['members', 'member_sessions', 'member_fails', 'member_codes', 'member_mails'].map((t) => db.prepare(`DELETE FROM ${t} WHERE email = ?`).bind(me)));
    return ok();
  }

  return err(404, 'path');
}
