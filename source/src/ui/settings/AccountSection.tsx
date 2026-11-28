// «حساب و همگام‌سازی»: signed out, one button to the sign-in flow; signed in, an account card.
import { useEffect, useState } from 'react';
import { accountOf, changePassword, deleteAccount, passwordStrength, refreshMe, signOut, syncNow, type AccountState } from '../../core/account';
import { fa } from '../../core/dates';
import { useStore } from '../../core/state';
import { DEFAULT_PROFILE, profileDone } from '../../core/remote';
import { Section } from '../Panels';
import { openProfile, ProfileRing } from '../ProfileRing';
import { AccountDialog } from '../AccountDialog';

const input = { height: 40, borderRadius: 10, border: '1px solid var(--line-2)', background: 'rgba(0,0,0,.25)', padding: '0 12px', fontSize: 14, width: '100%' } as const;
const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60_000);
  return m < 1 ? 'همین الان' : m < 60 ? `${fa(m)} دقیقه پیش` : m < 1440 ? `${fa(Math.round(m / 60))} ساعت پیش` : `${fa(Math.round(m / 1440))} روز پیش`;
};

export function AccountSection() {
  const [acc, setAcc] = useState<AccountState | null | undefined>(undefined);
  const [dialog, setDialog] = useState<null | 'email' | 'verify'>(null);
  const [open, setOpen] = useState<null | 'password' | 'delete'>(null);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [next2, setNext2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  const profile = useStore((st) => st.settings.profile);
  const p = { ...DEFAULT_PROFILE, ...profile };
  const complete = profileDone(p) >= 1;

  useEffect(() => {
    void accountOf().then((a) => { setAcc(a ?? null); if (a) void refreshMe(); });
    const on = (e: Event) => setAcc((e as CustomEvent<AccountState | null>).detail ?? null);
    addEventListener('ora:account', on);
    const t = setInterval(() => setAcc((a) => (a ? { ...a } : a)), 30_000);
    return () => { removeEventListener('ora:account', on); clearInterval(t); };
  }, []);

  const run = async (f: () => Promise<string | null>, done?: string) => {
    setBusy(true); setMsg(null);
    try { const e = await f(); setMsg(e ? { text: e } : done ? { ok: true, text: done } : null); return !e; } finally { setBusy(false); }
  };
  const close = () => { setOpen(null); setCur(''); setNext(''); setNext2(''); };
  if (acc === undefined) return null;

  return (
    <Section title="حساب و همگام‌سازی" hint="با حساب اورآ، کارها، یادداشت‌ها، رویدادها، هدف‌ها، جمله‌هایت و تنظیمات روی همه‌ی دستگاه‌هایت یکی می‌شود. همه‌چیز روی همین دستگاه با رمزت قفل می‌شود؛ سرور فقط بسته‌ی قفل‌شده را نگه می‌دارد و نمی‌تواند بازش کند.">
      {!acc ? (
        <div className="acc-card acc-out">
          <ProfileRing size={56} />
          <div className="acc-card-body">
            <b>وارد حساب نشده‌ای</b>
            <span className="faint">با ایمیل وارد شو یا یک حساب تازه بساز؛ یک دقیقه طول می‌کشد.</span>
          </div>
          <button className="btn btn-accent" onClick={() => setDialog('email')}>ورود یا ساخت حساب</button>
        </div>
      ) : (
        <>
          <div className="acc-card">
            <ProfileRing size={56} onClick={openProfile} />
            <div className="acc-card-body">
              <b>{p.name.trim() || 'بدون نام'}</b>
              <span dir="ltr" className="acc-email">{acc.email}</span>
              <span className={`acc-badge${acc.verified ? ' ok' : ''}`}>{acc.verified ? 'ایمیل تأییدشده' : 'ایمیل تأیید نشده'}</span>
            </div>
            {!acc.verified && <button className="btn" onClick={() => setDialog('verify')}>تأیید ایمیل</button>}
          </div>
          <div className="acc-status">
            <span className={acc.error ? 'acc-err-text' : 'faint'}>{acc.error ?? (acc.last ? `آخرین همگام‌سازی: ${ago(acc.last)}` : 'در حال همگام‌سازی…')}</span>
            <button className="btn btn-sm" disabled={busy} onClick={() => void run(syncNow, 'همگام شد.')}>همگام کن</button>
          </div>
          {!complete && <p className="acc-nudge">پروفایلت هنوز کامل نیست. <button className="btn-link" onClick={openProfile}>کامل کردن پروفایل</button></p>}
          <div className="acc-actions">
            <button className="btn" onClick={() => { setOpen(open === 'password' ? null : 'password'); setMsg(null); }}>تغییر رمز عبور</button>
            <button className="btn" disabled={busy} onClick={() => void run(async () => { await signOut(); return null; })}>خروج از این دستگاه</button>
            <button className="btn-link acc-del" onClick={() => { setOpen(open === 'delete' ? null : 'delete'); setMsg(null); }}>حذف حساب</button>
          </div>
          {open === 'password' && (
            <form className="acc-panel" onSubmit={(e) => { e.preventDefault(); void run(() => changePassword(cur, next), 'رمز عبور عوض شد. دستگاه‌های دیگر باید با رمز تازه دوباره وارد شوند.').then((ok) => ok && close()); }}>
              <label>رمز فعلی<input dir="ltr" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} style={input} /></label>
              <label>رمز تازه<input dir="ltr" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} style={input} />
                {next && passwordStrength(next) < 2 && <small>دست‌کم ۸ نویسه، با حرف و عدد.</small>}</label>
              <label>تکرار رمز تازه<input dir="ltr" type="password" autoComplete="new-password" value={next2} onChange={(e) => setNext2(e.target.value)} style={input} />
                {next2 && next !== next2 && <small>با رمز تازه یکی نیست.</small>}</label>
              <div className="acc-actions"><button className="btn btn-accent" type="submit" disabled={busy || !cur || passwordStrength(next) < 2 || next !== next2}>{busy ? 'در حال قفل کردن دوباره…' : 'ذخیره‌ی رمز تازه'}</button><button type="button" className="btn" onClick={close}>انصراف</button></div>
            </form>
          )}
          {open === 'delete' && (
            <form className="acc-panel acc-danger" onSubmit={(e) => { e.preventDefault(); void run(() => deleteAccount(cur)).then((ok) => ok && close()); }}>
              <p>حساب و داده‌های قفل‌شده‌اش برای همیشه از سرور پاک می‌شود. چیزهای روی این دستگاه سر جایشان می‌مانند. برای تأیید، رمز عبورت را وارد کن.</p>
              <input dir="ltr" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} aria-label="رمز عبور" style={input} />
              <div className="acc-actions"><button className="btn acc-del-btn" type="submit" disabled={busy || !cur}>حذف همیشگی حساب</button><button type="button" className="btn" onClick={close}>انصراف</button></div>
            </form>
          )}
          <span className="faint" style={{ fontSize: 12, lineHeight: 1.8 }}>هر تغییر حدود بیست ثانیه بعد فرستاده می‌شود. کلیدهای API، رمزها، پس‌زمینه و فونت شخصی روی هر دستگاه جدا می‌مانند.</span>
        </>
      )}
      {msg && <p className={msg.ok ? 'acc-ok' : 'acc-msg'} role="status">{msg.text}</p>}
      {dialog && <AccountDialog start={dialog} onClose={() => setDialog(null)} />}
    </Section>
  );
}
