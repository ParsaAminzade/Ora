// «حساب و همگام‌سازی»: sign up or in with a username and password; the same Ora on every device.
import { useEffect, useState } from 'react';
import { accountOf, createAccount, deleteAccount, signIn, signOut, syncNow, USER_OK, cleanUser, type AccountState } from '../../core/account';
import { fa } from '../../core/dates';
import { Row, Section } from '../Panels';
import { openProfile, ProfileRing } from '../ProfileRing';
import { useStore } from '../../core/state';
import { DEFAULT_PROFILE, profileDone } from '../../core/remote';

const input = { height: 38, borderRadius: 10, border: '1px solid var(--line-2)', background: 'rgba(0,0,0,.25)', padding: '0 12px', fontSize: 14, width: '100%' } as const;

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60_000);
  return m < 1 ? 'همین الان' : m < 60 ? `${fa(m)} دقیقه پیش` : m < 1440 ? `${fa(Math.round(m / 60))} ساعت پیش` : `${fa(Math.round(m / 1440))} روز پیش`;
};

export function AccountSection() {
  const [acc, setAcc] = useState<AccountState | null | undefined>(undefined);
  const [mode, setMode] = useState<'in' | 'up'>('up');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [del, setDel] = useState<string | null>(null);

  useEffect(() => {
    void accountOf().then((a) => setAcc(a ?? null));
    const on = (e: Event) => setAcc((e as CustomEvent<AccountState | null>).detail ?? null);
    addEventListener('ora:account', on);
    const t = setInterval(() => setAcc((a) => (a ? { ...a } : a)), 30_000); // keep «… دقیقه پیش» fresh
    return () => { removeEventListener('ora:account', on); clearInterval(t); };
  }, []);

  const run = async (f: () => Promise<string | null>) => {
    setBusy(true); setMsg(null);
    try { const e = await f(); setMsg(e); if (!e) { setPass(''); setPass2(''); } } finally { setBusy(false); }
  };

  const profile = useStore((st) => st.settings.profile);
  const complete = profileDone({ ...DEFAULT_PROFILE, ...profile }) >= 1;
  if (acc === undefined) return null;
  const u = cleanUser(user);
  const userBad = !!user && !USER_OK.test(u);
  const passBad = mode === 'up' && !!pass && pass.length < 8;
  const mismatch = mode === 'up' && !!pass2 && pass !== pass2;
  const can = USER_OK.test(u) && pass.length >= (mode === 'up' ? 8 : 1) && (mode === 'in' || (pass === pass2 && agree));

  return (
    <Section title="حساب و همگام‌سازی" hint="با یک حساب، کارها، یادداشت‌ها، رویدادها، هدف‌ها، جمله‌هایت و تنظیمات روی همه‌ی دستگاه‌هایت یکی می‌شوند. همه‌چیز روی همین دستگاه با رمزت قفل می‌شود؛ سرور فقط یک بسته‌ی قفل‌شده نگه می‌دارد که خودش نمی‌تواند بازش کند.">
      {acc ? (
        <>
          <Row label="حساب" hint={acc.error ?? (acc.last ? `آخرین همگام‌سازی: ${ago(acc.last)}` : 'هنوز همگام نشده')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ProfileRing size={40} onClick={openProfile} />
              <b dir="ltr" style={{ fontSize: 15 }}>{acc.user}</b>
            </span>
          </Row>
          {!complete && (
            <p className="acc-nudge">پروفایلت هنوز کامل نیست؛ چند انتخاب یک‌لمسی که اورآ را به کارت نزدیک‌تر می‌کند. <button className="btn-link" onClick={openProfile}>کامل کردن پروفایل</button></p>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-accent" disabled={busy} onClick={() => void run(syncNow)}>{busy ? 'یک لحظه…' : 'همگام کن'}</button>
            <button className="btn" disabled={busy} onClick={() => void run(async () => { await signOut(); return null; })}>خروج از این دستگاه</button>
            <button className="btn-link" style={{ color: 'var(--danger, #e27a6b)' }} onClick={() => setDel(del === null ? '' : null)}>حذف حساب…</button>
          </div>
          <span className="faint" style={{ fontSize: 12, lineHeight: 1.8 }}>
            هر تغییر حدود بیست ثانیه بعد فرستاده می‌شود و هر بار که اورآ را باز کنی، تغییرهای دستگاه‌های دیگر می‌رسند. کلیدهای API، رمزها، پس‌زمینه و فونت شخصی روی هر دستگاه جدا می‌مانند.
          </span>
          {del !== null && (
            <div className="acc-danger">
              <p>حساب و بسته‌ی روی سرور برای همیشه پاک می‌شود. چیزهای روی این دستگاه سر جایشان می‌مانند. برای تأیید رمزت را بنویس.</p>
              <input type="password" value={del} onChange={(e) => setDel(e.target.value)} aria-label="رمز برای حذف حساب" style={input} autoComplete="current-password" />
              <button className="btn" disabled={!del || busy} onClick={() => void run(async () => { const e = await deleteAccount(del); if (!e) setDel(null); return e; })}>حذف برای همیشه</button>
            </div>
          )}
          {msg && <p className="acc-msg" role="alert">{msg}</p>}
        </>
      ) : (
        <form className="acc-form" onSubmit={(e) => { e.preventDefault(); if (can && !busy) void run(() => (mode === 'up' ? createAccount(u, pass) : signIn(u, pass))); }}>
          <div className="acc-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'up'} onClick={() => { setMode('up'); setMsg(null); }}>ساختن حساب</button>
            <button type="button" role="tab" aria-selected={mode === 'in'} onClick={() => { setMode('in'); setMsg(null); }}>ورود</button>
          </div>
          <label>نام کاربری
            <input dir="ltr" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" spellCheck={false} placeholder="parsa" style={input} />
            {userBad && <small>فقط حرف انگلیسی کوچک، عدد، نقطه یا زیرخط؛ ۳ تا ۳۲ تا.</small>}
          </label>
          <label>رمز
            <input dir="ltr" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} style={input} />
            {passBad && <small>دست‌کم ۸ حرف.</small>}
          </label>
          {mode === 'up' && (
            <>
              <label>تکرار رمز
                <input dir="ltr" type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" style={input} />
                {mismatch && <small>با رمز بالا یکی نیست.</small>}
              </label>
              <label className="acc-agree">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>می‌دانم اگر رمزم را فراموش کنم، <b>هیچ‌کس</b> (حتی سازنده‌ی اورآ) نمی‌تواند داده‌های همگام‌شده‌ام را برگرداند. داده‌های روی همین دستگاه سالم می‌مانند.</span>
              </label>
            </>
          )}
          <button className="btn btn-accent" type="submit" disabled={!can || busy}>{busy ? 'یک لحظه… (قفل کردن چند ثانیه طول می‌کشد)' : mode === 'up' ? 'ساختن حساب' : 'ورود و یکی کردن'}</button>
          {mode === 'in' && <span className="faint" style={{ fontSize: 12 }}>آنچه روی این دستگاه داری با آنچه در حسابت است یکی می‌شود؛ چیزی پاک نمی‌شود.</span>}
          {msg && <p className="acc-msg" role="alert">{msg}</p>}
        </form>
      )}
    </Section>
  );
}
