// «ورود یا ساخت حساب اورآ»: one email-first flow, step by step, like any official sign-in.
//   email → (account exists) password → done
//         → (new) name + password + terms → code sent to your email → done
//   password → «رمز را فراموش کرده‌ام» → code + new password → done
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  checkEmail, cleanEmail, createAccount, EMAIL_OK, passwordStrength, resetPassword, sendResetCode, sendVerifyCode, signIn, verifyEmail, type Mail,
} from '../core/account';
import { profileOf, setProfile } from '../core/remote';
import { fa } from '../core/dates';
import { openProfile } from './ProfileRing';

type Step = 'email' | 'password' | 'create' | 'verify' | 'forgot' | 'done';
const STRENGTH = ['خیلی کوتاه', 'ضعیف', 'خوب', 'قوی'];

function Code({ value, onChange, onDone }: { value: string; onChange(v: string): void; onDone(): void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <label className="acd-code" onClick={() => ref.current?.focus()}>
      <input ref={ref} dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={value} aria-label="کد ۶ رقمی"
        onChange={(e) => { const v = e.target.value.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '').slice(0, 6); onChange(v); if (v.length === 6) onDone(); }} />
      {Array.from({ length: 6 }, (_, i) => <span key={i} className={i === value.length ? 'cur' : ''}>{value[i] ? fa(value[i]) : ''}</span>)}
    </label>
  );
}

function Resend({ send }: { send(): Promise<void> }) {
  const [left, setLeft] = useState(60);
  useEffect(() => { if (!left) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  return left ? <span className="faint">ارسال دوباره تا {fa(left)} ثانیه‌ی دیگر</span>
    : <button type="button" className="btn-link" onClick={() => { setLeft(60); void send(); }}>ارسال دوباره‌ی کد</button>;
}

export function AccountDialog({ start = 'email', onClose }: { start?: Step; onClose(): void }) {
  const [step, setStep] = useState<Step>(start);
  const [email, setEmail] = useState('');
  const [name, setName] = useState(profileOf().name);
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState('');
  const [mail, setMail] = useState<Mail>('sent');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [made, setMade] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [busy, onClose]);
  // the verify step opened from the account section sends a code by itself
  useEffect(() => { if (start === 'verify') void sendVerifyCode().then((m) => setMail(typeof m === 'string' ? 'fail' : m)); }, [start]);

  const go = (s: Step) => { setStep(s); setMsg(null); setCode(''); };
  const run = async (f: () => Promise<void>) => { setBusy(true); setMsg(null); try { await f(); } finally { setBusy(false); } };
  const e = cleanEmail(email);
  const strength = passwordStrength(pass);

  const submit = () => run(async () => {
    if (step === 'email') {
      const r = await checkEmail(e);
      if (typeof r === 'string') return setMsg(r);
      go(r.exists ? 'password' : 'create');
    } else if (step === 'password') {
      const err = await signIn(e, pass);
      if (err) return setMsg(err);
      setPass(''); go('done');
    } else if (step === 'create') {
      const r = await createAccount(e, pass);
      if (typeof r === 'string') return setMsg(r);
      if (name.trim()) setProfile({ name: name.trim() });
      setPass(''); setPass2(''); setMade(true); setMail(r.mail);
      go(r.mail === 'off' ? 'done' : 'verify');
    } else if (step === 'verify') {
      const err = await verifyEmail(code);
      if (err) return setMsg(err);
      go('done');
    } else if (step === 'forgot') {
      const err = await resetPassword(e, code, pass);
      if (err) return setMsg(err);
      setPass(''); setPass2(''); go('done');
    }
  });

  const can = !busy && (
    step === 'email' ? EMAIL_OK.test(e)
    : step === 'password' ? pass.length > 0
    : step === 'create' ? strength >= 2 && pass === pass2 && agree
    : step === 'verify' ? code.length === 6
    : step === 'forgot' ? code.length === 6 && strength >= 2 && pass === pass2
    : true);

  const askReset = () => run(async () => {
    const r = await sendResetCode(e);
    if (r === 'sent' || r === 'off') { setMail(r); go('forgot'); } else setMsg(typeof r === 'string' && r.length > 6 ? r : 'فرستادن کد ممکن نشد.');
  });

  const title = { email: 'ورود یا ساخت حساب', password: 'ورود به حساب', create: 'ساخت حساب اورآ', verify: 'تأیید ایمیل', forgot: 'بازیابی رمز عبور', done: made ? 'حسابت آماده است' : 'خوش آمدی' }[step];
  const who = step !== 'email' && step !== 'done' && e && (
    <div className="acd-who"><span dir="ltr">{e}</span>{step !== 'verify' && <button type="button" className="btn-link" onClick={() => { setPass(''); go('email'); }}>تغییر</button>}</div>
  );

  return createPortal(
    <div className="dlg-backdrop acd-back" onMouseDown={(ev) => { if (ev.target === ev.currentTarget && !busy) onClose(); }}>
      <form className="glass acd" role="dialog" aria-modal="true" aria-label={title} onSubmit={(ev) => { ev.preventDefault(); if (can) void submit(); }}>
        <header className="acd-head">
          <span className="acd-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" strokeWidth="2.3" /><circle cx="14.1" cy="9.9" r="1.9" fill="#FFF1D6" /></svg></span>
          <h2>{title}</h2>
          <button type="button" className="acd-x" aria-label="بستن" onClick={onClose} disabled={busy}>×</button>
        </header>

        {step === 'email' && (
          <>
            <p className="acd-lead">با یک حساب، کارها، یادداشت‌ها، برنامه و تنظیماتت روی همه‌ی دستگاه‌هایت یکی می‌شود.</p>
            <label className="acd-f">نشانی ایمیل
              <input dir="ltr" type="email" autoComplete="email" autoFocus value={email} onChange={(ev) => setEmail(ev.target.value)} placeholder="name@example.com" />
            </label>
          </>
        )}

        {step === 'password' && (
          <>
            {who}
            <label className="acd-f">رمز عبور
              <input dir="ltr" type="password" autoComplete="current-password" autoFocus value={pass} onChange={(ev) => setPass(ev.target.value)} />
            </label>
            <button type="button" className="btn-link acd-forgot" onClick={() => void askReset()} disabled={busy}>رمز عبور را فراموش کرده‌ام</button>
          </>
        )}

        {step === 'create' && (
          <>
            {who}
            <p className="acd-lead">با این ایمیل حسابی نیست. یک حساب تازه بساز.</p>
            <label className="acd-f">نام یا لقب <i>(اختیاری)</i>
              <input autoComplete="name" value={name} onChange={(ev) => setName(ev.target.value.slice(0, 40))} />
            </label>
            <label className="acd-f">رمز عبور
              <input dir="ltr" type="password" autoComplete="new-password" autoFocus value={pass} onChange={(ev) => setPass(ev.target.value)} />
              <span className={`acd-meter s${strength}`} aria-live="polite"><i /><i /><i /><b>{pass ? STRENGTH[strength] : 'دست‌کم ۸ نویسه، با حرف و عدد'}</b></span>
            </label>
            <label className="acd-f">تکرار رمز عبور
              <input dir="ltr" type="password" autoComplete="new-password" value={pass2} onChange={(ev) => setPass2(ev.target.value)} />
              {pass2 && pass !== pass2 && <small>با رمز بالا یکی نیست.</small>}
            </label>
            <label className="acd-agree">
              <input type="checkbox" checked={agree} onChange={(ev) => setAgree(ev.target.checked)} />
              <span><a href="#" onClick={(ev) => { ev.preventDefault(); dispatchEvent(new Event('ora:legal')); }}>قوانین استفاده و حریم خصوصی</a> را می‌پذیرم و می‌دانم داده‌هایم روی دستگاه خودم با رمزم قفل می‌شوند؛ اگر رمز را فراموش کنم، داده‌های همگام‌شده بازیابی نمی‌شوند (داده‌های روی هر دستگاه سالم می‌مانند).</span>
            </label>
          </>
        )}

        {step === 'verify' && (
          <>
            {who}
            {mail === 'sent' ? <p className="acd-lead">یک کد ۶ رقمی به این ایمیل فرستادیم. اگر در صندوق اصلی نبود، پوشه‌ی «هرزنامه» را هم ببین.</p>
              : <p className="acd-lead">فرستادن ایمیل الان ممکن نشد؛ کمی بعد «ارسال دوباره» را بزن.</p>}
            <Code value={code} onChange={setCode} onDone={() => undefined} />
            <div className="acd-row"><Resend send={async () => { const m = await sendVerifyCode(); setMail(typeof m === 'string' ? 'fail' : m); }} /><button type="button" className="btn-link" onClick={() => go('done')}>بعداً</button></div>
          </>
        )}

        {step === 'forgot' && (
          <>
            {who}
            {mail === 'off'
              ? <p className="acd-lead">بازیابی با ایمیل هنوز روی سرور اورآ فعال نشده است.</p>
              : <p className="acd-lead">اگر حسابی با این ایمیل باشد، یک کد ۶ رقمی برایش فرستادیم. کد را با رمز تازه وارد کن.</p>}
            <Code value={code} onChange={setCode} onDone={() => undefined} />
            <label className="acd-f">رمز عبور تازه
              <input dir="ltr" type="password" autoComplete="new-password" value={pass} onChange={(ev) => setPass(ev.target.value)} />
              <span className={`acd-meter s${strength}`}><i /><i /><i /><b>{pass ? STRENGTH[strength] : 'دست‌کم ۸ نویسه، با حرف و عدد'}</b></span>
            </label>
            <label className="acd-f">تکرار رمز تازه
              <input dir="ltr" type="password" autoComplete="new-password" value={pass2} onChange={(ev) => setPass2(ev.target.value)} />
            </label>
            <p className="acd-warn">داده‌هایی که با رمز قبلی روی سرور قفل شده بودند باز نمی‌شوند و پاک می‌شوند. همین دستگاه دوباره حسابت را پر می‌کند؛ دستگاه‌های دیگر هم با رمز تازه وارد می‌شوند و داده‌هایشان را اضافه می‌کنند.</p>
            <div className="acd-row"><Resend send={async () => { await sendResetCode(e); }} /></div>
          </>
        )}

        {step === 'done' && (
          <>
            <p className="acd-lead">{made ? 'حساب ساخته شد و همه‌چیز همگام است. هر تغییری از این به بعد خودش به دستگاه‌های دیگرت می‌رسد.' : 'وارد شدی. داده‌های این دستگاه با حسابت یکی شد.'}</p>
            {made && mail === 'off' && <p className="acd-warn">تأیید ایمیل به‌زودی فعال می‌شود؛ از بخش حساب می‌توانی بعداً تأییدش کنی.</p>}
          </>
        )}

        {msg && <p className="acd-err" role="alert">{msg}</p>}

        <footer className="acd-foot">
          {step === 'done' ? (
            <>
              <button type="button" className="btn btn-accent" onClick={() => { onClose(); openProfile(); }}>کامل کردن پروفایل</button>
              <button type="button" className="btn" onClick={onClose}>بستن</button>
            </>
          ) : (
            <button type="submit" className="btn btn-accent acd-main" disabled={!can}>
              {busy ? (step === 'create' || step === 'password' || step === 'forgot' ? 'در حال قفل کردن…' : 'یک لحظه…')
                : { email: 'ادامه', password: 'ورود', create: 'ساخت حساب', verify: 'تأیید', forgot: 'ذخیره‌ی رمز تازه' }[step]}
            </button>
          )}
        </footer>
        {step === 'email' && <p className="acd-fine">ورود و ساخت حساب از یک جاست: اگر با این ایمیل حساب داشته باشی، رمزت را می‌پرسیم؛ اگر نه، یکی می‌سازیم.</p>}
      </form>
    </div>,
    document.body,
  );
}
