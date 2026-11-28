// The one-screen terms dialog: «قبول دارم» turns sharing on, «ادامه بدون ارسال» keeps Ora fully working with nothing sent.
import { useCallback, useEffect, useState } from 'react';
import { useStore } from '../core/state';
import { fa } from '../core/dates';
import { ALL_CONSENT, NO_CONSENT, currentLegal, legalPending, privacyOf, serverBase, setConsent, setPrivacy, type Legal } from '../core/remote';

const say = (text: string) => dispatchEvent(new CustomEvent('ora:say', { detail: { text } }));

export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange(v: boolean): void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="ora-switch" onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

export function LegalHost() {
  const loaded = useStore((s) => s.loaded);
  const [open, setOpen] = useState(false);
  const [legal, setLegal] = useState<Legal | null>(null);
  const show = useCallback(async () => { setLegal(await currentLegal()); setOpen(true); }, []);
  useEffect(() => {
    const on = () => void show();
    addEventListener('ora:legal', on);
    return () => removeEventListener('ora:legal', on);
  }, [show]);
  useEffect(() => {
    if (!loaded) return;
    const t = window.setTimeout(async () => {
      const p = privacyOf();
      if (!serverBase(p)) return;
      // Every time Ora opens, until there is a clear yes or no to these terms.
      if (await legalPending(p)) void show();
    }, 2500);
    return () => window.clearTimeout(t);
  }, [loaded, show]);
  return !open || !legal ? null : <LegalDialog legal={legal} onClose={() => setOpen(false)} />;
}

function LegalDialog({ legal, onClose }: { legal: Legal; onClose(): void }) {
  const p = privacyOf();
  const changed = !!p.terms && p.terms.v !== legal.version;
  const [busy, setBusy] = useState(false);
  const skip = () => {
    setPrivacy({ declinedAt: Date.now(), declinedV: legal.version });
    void setConsent(NO_CONSENT);
    say('باشد. اورآ کامل کار می‌کند و چیزی از تو فرستاده نمی‌شود. اگر نظرت عوض شد: تنظیمات › حریم خصوصی و داده‌ها.');
    onClose();
  };
  const accept = async () => {
    setBusy(true);
    setPrivacy({ terms: { v: legal.version, at: Date.now() }, declinedAt: undefined, declinedV: undefined });
    await setConsent(ALL_CONSENT);
    say('ممنون! از این به بعد اورآ جمله‌ها را کم‌کم با سلیقه‌ات جور می‌کند.');
    onClose();
  };
  return (
    <div className="dlg-backdrop legal-backdrop" onKeyDown={(e) => { if (e.key === 'Escape') e.stopPropagation(); }}>
      <div role="dialog" aria-modal="true" aria-label={legal.title} className="legal legal-one glass">
        <header className="legal-head">
          <div>
            <h2>{changed ? 'قوانین اورآ کمی به‌روز شد' : 'قبل از شروع، یک نکته‌ی کوتاه'}</h2>
            <span className="faint">{legal.title} · نسخه‌ی {fa(legal.version)}</span>
          </div>
        </header>
        <div className="legal-body scroll" tabIndex={0} aria-label="خلاصه‌ی قوانین">
          <ul className="legal-points">{legal.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
          <details className="legal-full">
            <summary>متن کامل قوانین</summary>
            {legal.sections.map((s) => (
              <section key={s.title}><h3>{s.title}</h3><p style={{ whiteSpace: 'pre-line' }}>{s.body}</p></section>
            ))}
            <p className="faint legal-end">به‌روزرسانی {fa(legal.updated)}</p>
          </details>
        </div>
        <footer className="legal-foot">
          <div className="legal-btns">
            <button className="btn btn-accent legal-accept" disabled={busy} onClick={() => void accept()} autoFocus>بله، قبول دارم</button>
            <button className="btn legal-skip" disabled={busy} onClick={skip}>نه، چیزی نفرست</button>
          </div>
          <span className="faint legal-note">هر دو جواب درست است: با «نه» هم اورآ کامل کار می‌کند. تا جواب ندهی، این پیام هر بار که اورآ را باز کنی می‌آید. بعداً هم از «حریم خصوصی و داده‌ها» عوضش می‌کنی.</span>
        </footer>
      </div>
    </div>
  );
}
