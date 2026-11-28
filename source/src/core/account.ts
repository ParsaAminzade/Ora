// «حساب اورآ»: the same Ora on every device, without the server ever reading it.
//
// Your password never leaves the device. From it (and your username) the device derives 512 bits:
//   • the first half is the key that locks your data (AES-GCM), kept only on your devices,
//   • the second half is a check value the server stores (hashed again) to know it's you.
// Everything that syncs is gathered here, compressed, locked, and sent as one sealed box. Another
// device signs in, gets the box, unlocks it with the same password and merges it with its own.
//
// Merging is per record: each task, note, event… carries the time it last changed (`_m`, stamped by
// the hooks below) and the newer copy wins; deletions are remembered for 90 days so they spread too.
// Settings and the layout go as one piece, newest wins. What never syncs: API keys and passwords,
// your consent choices, the background and custom font (they're files on this device), and backups.
//
// Forget the password and the box can't be opened, by anyone: «رمز را فراموش کرده‌ام» (a code by email)
// gives the account back with an empty box, which this device fills again. Data on the device is untouched.
import { db, type CalEvent, type DayReview, type Goal, type Memory, type Note, type Project, type Sentence, type Task } from './db';
import { kvGet, kvSet } from './kv';
import { useStore, type Settings, type Snapshot } from './state';
import { serverBase } from './remote';

const VERSION = 1;
const KDF_ITER = 310_000;
const TOMB_DAYS = 90;

export interface AccountState { email: string; token: string; key: string; rev: number; last: number; verified?: boolean; error?: string }
const KEY = 'ora:account';
// (the first accounts in 2.7.0 had a username, not an email: they simply sign in again)
export const accountOf = async () => { const a = await kvGet<AccountState>(KEY); return a?.email ? a : undefined; };
const save = async (a: AccountState | null) => { await kvSet(KEY, a); dispatchEvent(new CustomEvent('ora:account', { detail: a })); };

/* ---------- keys ---------- */
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string): Uint8Array<ArrayBuffer> => new Uint8Array(s.match(/../g)!.map((h) => parseInt(h, 16)));
export const cleanEmail = (u: string) => u.trim().toLowerCase();
export const EMAIL_OK = /^[^@\s"<>]{1,64}@[^@\s"<>]{1,100}\.[a-z]{2,20}$/;
/** «قوی»: at least 8 characters with letters and digits; better with 12+ or a symbol. */
export function passwordStrength(p: string): 0 | 1 | 2 | 3 {
  if (p.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  if (kinds < 2) return 1;
  return p.length >= 12 || kinds >= 3 ? 3 : 2;
}

export async function deriveKeys(email: string, password: string): Promise<{ key: string; auth: string }> {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`ora-account:v1:${cleanEmail(email)}`), iterations: KDF_ITER }, base, 512));
  return { key: hex(bits.slice(0, 32)), auth: hex(bits.slice(32)) };
}

const aes = (key: string) => crypto.subtle.importKey('raw', unhex(key), 'AES-GCM', false, ['encrypt', 'decrypt']);
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function pipe(data: Uint8Array<ArrayBuffer>, t: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(t)).arrayBuffer());
}
export async function seal(key: string, obj: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const packed = await pipe(enc.encode(JSON.stringify(obj)), new CompressionStream('gzip'));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key), packed));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  return b64(out);
}
export async function unseal<T>(key: string, box: string): Promise<T> {
  const raw = unb64(box);
  const packed = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, await aes(key), raw.slice(12)));
  return JSON.parse(new TextDecoder().decode(await pipe(packed, new DecompressionStream('gzip'))));
}

/* ---------- what syncs ---------- */
type Stamped = { id: string; _m?: number };
const TABLES = ['tasks', 'notes', 'events', 'goals', 'projects', 'reviews', 'memories'] as const;
type TableName = (typeof TABLES)[number];
const OWN_SENTENCE = (s: Sentence) => s.source === 'mine' || s.source === 'insight';
/** Settings that belong to this device: kept as they are here, never sent. */
const LOCAL_SETTINGS: (keyof Settings)[] = ['ai', 'google', 'caldav', 'font', 'background', 'privacy', 'backup', 'mode', 'layoutFit', 'panelBlurPhone'];

interface Box {
  v: number;
  at: number;
  /** settings and layout, newest wins */
  state?: { at: number; settings: Partial<Settings>; widgets: Snapshot['widgets'] };
  rows: Partial<Record<TableName, Stamped[]>>;
  /** your own lines in full; for Ora's lines just what you did with them */
  mine: Sentence[];
  marks: Record<string, { likes?: number; dislikedAt?: number; unclearAt?: number }>;
  /** `table:id` → when it was deleted */
  gone: Record<string, number>;
}

const keyOf = (r: Stamped & { day?: string }, t: TableName) => (t === 'reviews' ? (r as unknown as DayReview).day : r.id);
const table = (t: TableName) => (db as unknown as Record<TableName, import('dexie').Table<Stamped, string>>)[t];
const stamp = (r: Stamped & { updatedAt?: number; createdAt?: number }) => r._m ?? r.updatedAt ?? r.createdAt ?? 0;

async function collect(): Promise<Box> {
  const { settings, widgets } = useStore.getState();
  const shared = Object.fromEntries(Object.entries(settings).filter(([k]) => !LOCAL_SETTINGS.includes(k as keyof Settings))) as Partial<Settings>;
  const rows: Box['rows'] = {};
  for (const t of TABLES) {
    let all = (await table(t).toArray()) as Stamped[];
    if (t === 'events') all = (all as unknown as CalEvent[]).filter((e) => e.source === 'local') as unknown as Stamped[];
    if (t === 'memories') all = (all as unknown as Memory[]).map(({ vec: _v, vecModel: _m, ...m }) => m) as unknown as Stamped[];
    rows[t] = all;
  }
  const sentences = await db.sentences.toArray();
  const marks: Box['marks'] = {};
  for (const s of sentences) if (!OWN_SENTENCE(s) && (s.likes || s.dislikedAt || s.unclearAt)) marks[s.id] = { likes: s.likes, dislikedAt: s.dislikedAt, unclearAt: s.unclearAt };
  return {
    v: VERSION, at: Date.now(),
    state: { at: (await kvGet<number>('ora:sync-state-at')) ?? 0, settings: shared, widgets },
    rows, mine: sentences.filter(OWN_SENTENCE), marks, gone: await gone(),
  };
}

/* ---------- change tracking ---------- */
let applying = false;
const goneQueue: Record<string, number> = {};
let goneTimer = 0;
async function gone(): Promise<Record<string, number>> {
  const g = { ...((await kvGet<Record<string, number>>('ora:sync-gone')) ?? {}), ...goneQueue };
  const cut = Date.now() - TOMB_DAYS * 86_400_000;
  for (const k of Object.keys(g)) if (g[k] < cut) delete g[k];
  return g;
}
let hooked = false;
/** Stamp every change to the synced tables, remember deletions, and sync a little later. */
export function trackChanges(): void {
  if (hooked) return;
  hooked = true;
  for (const t of TABLES) {
    const tb = table(t);
    tb.hook('creating', (_k, obj) => { if (!applying) { (obj as Stamped)._m = Date.now(); soon(); } });
    tb.hook('updating', (mods) => { if (applying || '_m' in (mods as object)) return undefined; soon(); return { _m: Date.now() }; });
    tb.hook('deleting', (k, obj) => {
      if (applying) return;
      if (t === 'events' && (obj as unknown as CalEvent)?.source !== 'local') return;
      goneQueue[`${t}:${String(k)}`] = Date.now();
      clearTimeout(goneTimer);
      goneTimer = window.setTimeout(async () => { await kvSet('ora:sync-gone', await gone()); for (const x of Object.keys(goneQueue)) delete goneQueue[x]; }, 300);
      soon();
    });
  }
  db.sentences.hook('updating', (mods, _k, obj) => { if (!applying && (OWN_SENTENCE(obj) || ['likes', 'dislikedAt', 'unclearAt'].some((f) => f in (mods as object)))) soon(); return undefined; });
  db.sentences.hook('creating', (_k, obj) => { if (!applying && OWN_SENTENCE(obj)) soon(); });
  // settings and layout: remember when they last changed here
  let prev = useStore.getState();
  useStore.subscribe((s) => {
    if (applying || (s.settings === prev.settings && s.widgets === prev.widgets) || !s.loaded) { prev = s; return; }
    const changed = (Object.keys(s.settings) as (keyof Settings)[]).filter((k) => s.settings[k] !== prev.settings[k]);
    const onlyLocal = s.widgets === prev.widgets && changed.every((k) => LOCAL_SETTINGS.includes(k));
    prev = s;
    if (onlyLocal) return;
    void kvSet('ora:sync-state-at', Date.now());
    soon();
  });
}

/* ---------- merge ---------- */
async function apply(remote: Box): Promise<void> {
  const gone = { ...(await kvGet<Record<string, number>>('ora:sync-gone')) ?? {}, ...remote.gone };
  applying = true;
  try {
    for (const t of TABLES) {
      const tb = table(t);
      const mine = new Map(((await tb.toArray()) as Stamped[]).map((r) => [keyOf(r, t), r]));
      const put: Stamped[] = [];
      for (const r of remote.rows[t] ?? []) {
        const k = keyOf(r, t);
        const g = gone[`${t}:${k}`];
        if (g && g >= stamp(r)) continue;
        const here = mine.get(k);
        if (!here || stamp(r) > stamp(here)) put.push(t === 'events' ? ({ ...r, recurring: (r as unknown as CalEvent).rrule ? 1 : 0 } as Stamped) : r);
      }
      const del = [...mine.entries()].filter(([k, r]) => { const g = gone[`${t}:${k}`]; return g && g >= stamp(r); }).map(([k]) => k);
      if (put.length) await tb.bulkPut(put);
      if (del.length) await tb.bulkDelete(del);
    }
    // sentences: your own lines by id; on Ora's lines keep the strongest signal
    const own = new Map((await db.sentences.toArray()).map((s) => [s.id, s]));
    await db.sentences.bulkPut(remote.mine.filter((s) => !own.has(s.id)));
    for (const [id, m] of Object.entries(remote.marks)) {
      const s = own.get(id);
      if (!s) continue;
      const next = { likes: Math.max(s.likes ?? 0, m.likes ?? 0) || undefined, dislikedAt: Math.max(s.dislikedAt ?? 0, m.dislikedAt ?? 0) || undefined, unclearAt: Math.max(s.unclearAt ?? 0, m.unclearAt ?? 0) || undefined };
      if (next.likes !== s.likes || next.dislikedAt !== s.dislikedAt || next.unclearAt !== s.unclearAt) await db.sentences.update(id, next);
    }
    // settings and layout: whole, if the other device changed them later
    const hereAt = (await kvGet<number>('ora:sync-state-at')) ?? 0;
    if (remote.state && remote.state.at > hereAt) {
      const cur = useStore.getState();
      const kept = Object.fromEntries(LOCAL_SETTINGS.map((k) => [k, cur.settings[k]]));
      cur.replaceAll({ schema: 1, settings: { ...cur.settings, ...remote.state.settings, ...kept } as Settings, widgets: remote.state.widgets });
      await kvSet('ora:sync-state-at', remote.state.at);
    }
    await kvSet('ora:sync-gone', gone);
  } finally {
    applying = false;
  }
}

/* ---------- talking to the server ---------- */
export const ERRORS: Record<string, string> = {
  email: 'این نشانی ایمیل درست به نظر نمی‌رسد.',
  taken: 'با این ایمیل قبلاً حساب ساخته شده است. وارد شوید.',
  wrong: 'رمز عبور درست نیست.',
  wait: 'چند بار پشت‌سرهم اشتباه وارد شد. لطفاً یک ساعت دیگر دوباره امتحان کنید.',
  session: 'از حساب خارج شدید؛ لطفاً دوباره وارد شوید.',
  net: 'ارتباط با سرور اورآ برقرار نشد. اتصال اینترنت را بررسی و دوباره امتحان کنید.',
  size: 'حجم داده‌ها از حد مجاز (۳ مگابایت) بیشتر است.',
  lock: 'داده‌های حساب با این رمز باز نشد.',
  code: 'کد درست نیست یا منقضی شده است.',
  mailwait: 'در یک ساعت گذشته چند کد فرستاده شده است؛ لطفاً کمی بعد دوباره درخواست کنید.',
  mailfail: 'فرستادن ایمیل ممکن نشد. لطفاً کمی بعد دوباره امتحان کنید.',
  stale: 'حساب هم‌زمان از دستگاه دیگری تغییر کرد؛ دوباره امتحان کنید.',
  input: 'اطلاعات وارد‌شده کامل نیست.',
};
type Reply = Record<string, unknown> & { ok: boolean; error?: string };
async function call(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<Reply> {
  const base = serverBase();
  if (!base) return { ok: false, error: 'net' };
  try {
    // The token rides in the header and, because some proxies strip Authorization, also in the body.
    const body = init.body || init.token ? { ...(init.body as object ?? {}), ...(init.token ? { _t: init.token } : {}) } : undefined;
    const r = await fetch(`${base}/api/account/${path}`, {
      method: init.method ?? (body ? 'POST' : 'GET'), cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...(init.token ? { Authorization: `Bearer ${init.token}`, 'X-Ora-Token': init.token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
    return await r.json();
  } catch { return { ok: false, error: 'net' }; }
}
const why = (r: Reply) => ERRORS[r.error ?? 'net'] ?? ERRORS.net;
export type Mail = 'sent' | 'off' | 'wait' | 'fail';

/** Step 1: is there an account with this email? */
export async function checkEmail(email: string): Promise<{ exists: boolean } | string> {
  const e = cleanEmail(email);
  if (!EMAIL_OK.test(e)) return ERRORS.email;
  const r = await call('check', { body: { email: e } });
  return r.ok ? { exists: !!r.exists } : why(r);
}

/** Make an account, put what's on this device in it, and email a confirmation code. */
export async function createAccount(email: string, password: string): Promise<{ mail: Mail } | string> {
  const e = cleanEmail(email);
  if (!EMAIL_OK.test(e)) return ERRORS.email;
  const { key, auth } = await deriveKeys(e, password);
  const r = await call('create', { body: { email: e, auth } });
  if (!r.ok) return why(r);
  await save({ email: e, token: String(r.token), key, rev: 0, last: 0, verified: false });
  trackChanges();
  const err = await syncNow();
  return err ?? { mail: (r.mail as Mail) ?? 'off' };
}

/** Sign in on this device: what's in the account and what's here are merged, both ways. */
export async function signIn(email: string, password: string): Promise<string | null> {
  const e = cleanEmail(email);
  const { key, auth } = await deriveKeys(e, password);
  const r = await call('login', { body: { email: e, auth } });
  if (!r.ok) return why(r);
  await save({ email: e, token: String(r.token), key, rev: -1, last: 0, verified: !!r.verified });
  trackChanges();
  return (await syncNow()) ?? null;
}

export async function sendVerifyCode(): Promise<Mail | string> {
  const a = await accountOf();
  if (!a) return ERRORS.session;
  const r = await call('verify/send', { body: {}, token: a.token });
  return r.ok ? ((r.mail as Mail) ?? 'off') : why(r);
}
export async function verifyEmail(code: string): Promise<string | null> {
  const a = await accountOf();
  if (!a) return ERRORS.session;
  const r = await call('verify', { body: { code: code.trim() }, token: a.token });
  if (!r.ok) return why(r);
  await save({ ...a, verified: true });
  return null;
}
/** Is email sending switched on at the server, and is this email confirmed? */
export async function refreshMe(): Promise<{ mail: boolean } | null> {
  const a = await accountOf();
  if (!a) return null;
  const r = await call('me', { token: a.token });
  if (!r.ok) { if (r.error === 'session') await save(null); return null; }
  if (!!r.verified !== !!a.verified) await save({ ...a, verified: !!r.verified });
  return { mail: !!r.mail };
}

/** «رمز را فراموش کرده‌ام»: a code by email, then a new password. */
export async function sendResetCode(email: string): Promise<Mail | string> {
  const e = cleanEmail(email);
  if (!EMAIL_OK.test(e)) return ERRORS.email;
  const r = await call('reset/send', { body: { email: e } });
  return r.ok ? ((r.mail as Mail) ?? 'off') : why(r);
}
export async function resetPassword(email: string, code: string, password: string): Promise<string | null> {
  const e = cleanEmail(email);
  const { key, auth } = await deriveKeys(e, password);
  const r = await call('reset', { body: { email: e, code: code.trim(), auth } });
  if (!r.ok) return why(r);
  // the old box is gone; this device fills a new one
  await save({ email: e, token: String(r.token), key, rev: Number(r.rev), last: 0, verified: true });
  trackChanges();
  return (await syncNow()) ?? null;
}

/** A new password: everything is sealed again with the new key; other devices sign in again. */
export async function changePassword(current: string, next: string): Promise<string | null> {
  const a = await accountOf();
  if (!a) return ERRORS.session;
  const err = await syncNow(); // be up to date first
  if (err) return err;
  const fresh = (await accountOf())!;
  const old = await deriveKeys(a.email, current);
  if (old.key !== fresh.key) return ERRORS.wrong;
  const nk = await deriveKeys(a.email, next);
  const box = await seal(nk.key, await collect());
  const r = await call('password', { body: { auth: old.auth, next: nk.auth, box, base: fresh.rev }, token: fresh.token });
  if (!r.ok) return why(r);
  await save({ ...fresh, key: nk.key, rev: Number(r.rev), last: Date.now(), error: undefined });
  return null;
}

export async function signOut(): Promise<void> {
  const a = await accountOf();
  if (a) await call('logout', { body: {}, token: a.token });
  await save(null);
}

/** Delete the account and its box from the server (this device keeps everything). */
export async function deleteAccount(password: string): Promise<string | null> {
  const a = await accountOf();
  if (!a) return null;
  const { auth } = await deriveKeys(a.email, password);
  const r = await call('delete', { body: { auth }, token: a.token });
  if (!r.ok) return why(r);
  await save(null);
  return null;
}

let running: Promise<string | null> | null = null;
/** Pull, merge, push. Returns an error message, or null when all is in step. */
export function syncNow(): Promise<string | null> {
  running ??= (async () => {
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const a = await accountOf();
        if (!a) return null;
        let base = a.rev;
        const got = await call('data', { body: { read: true }, token: a.token });
        if (!got.ok) return fail(a, got.error);
        if (typeof got.box === 'string' && Number(got.rev) !== a.rev) {
          try { await apply(await unseal<Box>(a.key, got.box)); } catch { return fail(a, 'lock'); }
        }
        base = Number(got.rev);
        const box = await seal(a.key, await collect());
        const put = await call('data', { method: 'PUT', body: { base, box }, token: a.token });
        if (put.ok) { await save({ ...a, rev: Number(put.rev), last: Date.now(), error: undefined }); return null; }
        if (put.error !== 'stale') return fail(a, put.error);
        await save({ ...a, rev: -1 }); // someone wrote in between: read again and merge
      }
      return ERRORS.net;
    } finally { running = null; }
  })();
  return running;
}
async function fail(a: AccountState, code?: string): Promise<string> {
  const msg = ERRORS[code ?? 'net'] ?? ERRORS.net;
  if (code === 'session') await save(null);
  else await save({ ...a, error: msg });
  return msg;
}

let timer = 0;
/** A change happened: sync in a little while (many quick changes become one sync). */
function soon(): void {
  clearTimeout(timer);
  timer = window.setTimeout(() => { void accountOf().then((a) => a && syncNow()); }, 20_000);
}

/** On start: watch for changes and catch up with other devices now and then. */
export async function startSync(): Promise<void> {
  const a = await accountOf();
  if (!a) return;
  trackChanges();
  void syncNow();
  const every = () => { if (document.visibilityState === 'visible') void syncNow(); };
  document.addEventListener('visibilitychange', every);
  setInterval(every, 5 * 60_000);
}

export type { Task, Note, Goal, Project };
