// The menu under your profile ring: the everyday things one tap away (background, sync, account,
// colour, mode, profile), so nobody has to dig through settings for them.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../core/state';
import { accountOf, syncNow, type AccountState } from '../core/account';
import { DEFAULT_PROFILE, profileSteps } from '../core/remote';
import { fa } from '../core/dates';
import { ProfileRing, openProfile } from './ProfileRing';
import { AccountDialog } from './AccountDialog';
import { openGallery, galleryThumb } from './BgGallery';
import { ACCENTS } from './settings/QuickSection';

const go = (section: string) => dispatchEvent(new CustomEvent('ora:settings', { detail: { section } }));
const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'همین الان' : m < 60 ? `${fa(m)} دقیقه پیش` : m < 1440 ? `${fa(Math.round(m / 60))} ساعت پیش` : `${fa(Math.round(m / 1440))} روز پیش`;
};

function Menu({ anchor, onClose, onAccount }: { anchor: DOMRect; onClose(): void; onAccount(): void }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useStore((x) => x.settings);
  const setSettings = useStore((x) => x.setSettings);
  const switchMode = useStore((x) => x.switchMode);
  const [acc, setAcc] = useState<AccountState | undefined | null>(null);
  const [sync, setSync] = useState('');
  useEffect(() => {
    const load = () => void accountOf().then(setAcc);
    load();
    addEventListener('ora:account', load);
    return () => removeEventListener('ora:account', load);
  }, []);
  useEffect(() => {
    const off = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest('.p-ring-btn')) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const t = window.setTimeout(() => addEventListener('pointerdown', off), 0);
    addEventListener('keydown', esc);
    return () => { window.clearTimeout(t); removeEventListener('pointerdown', off); removeEventListener('keydown', esc); };
  }, [onClose]);
  const p = { ...DEFAULT_PROFILE, ...s.profile };
  const steps = profileSteps(p), done = steps.filter((x) => x.done).length;
  const phone = innerWidth <= 720;
  const style = phone ? { left: 12, right: 12, bottom: 90 } : { right: innerWidth - anchor.left + 10, bottom: Math.max(12, innerHeight - anchor.bottom) };
  const act = (f: () => void) => () => { onClose(); f(); };

  return (
    <div ref={ref} className="pm glass" role="dialog" aria-label="منوی من" style={style}>
      <div className="pm-head">
        <ProfileRing size={44} />
        <div>
          <b>{p.name.trim() || 'پروفایل من'}</b>
          <span className="faint" dir={acc?.email ? 'ltr' : undefined}>{acc?.email ?? 'بدون حساب اورآ'}</span>
        </div>
      </div>

      <button className="pm-row pm-gallery" onClick={act(openGallery)}>
        <span className="pm-thumbs">{['gargantua', 'sunset', 'forest'].map((id) => <img key={id} src={galleryThumb(id)} alt="" />)}</span>
        <span><b>گالری پس‌زمینه</b><small>پس‌زمینه‌ی تازه با یک لمس</small></span>
      </button>

      {acc ? (
        <button className="pm-row" disabled={sync === '…'} onClick={async () => { setSync('…'); const err = await syncNow(); setSync(err ?? 'همگام شد'); }}>
          <span className="pm-ico" aria-hidden="true">⟳</span>
          <span><b>همگام کن</b><small>{sync === '…' ? 'در حال همگام‌سازی…' : sync || (acc.last ? `آخرین بار ${ago(acc.last)}` : 'هنوز همگام نشده')}</small></span>
        </button>
      ) : (
        <button className="pm-row" onClick={act(onAccount)}>
          <span className="pm-ico" aria-hidden="true">⟳</span>
          <span><b>ورود یا ساخت حساب</b><small>کارها و تنظیماتت روی همه‌ی دستگاه‌ها</small></span>
        </button>
      )}

      <button className="pm-row" onClick={act(openProfile)}>
        <span className="pm-ico" aria-hidden="true">◔</span>
        <span><b>پروفایل من</b><small>{done < steps.length ? `${fa(done)} از ${fa(steps.length)} کامل` : 'کامل است'}</small></span>
      </button>

      <div className="pm-block">
        <small className="faint">رنگ اصلی</small>
        <div className="pm-swatches">{ACCENTS.map((c) => <button key={c} className="swatch" aria-label={`رنگ ${c}`} aria-pressed={s.accent === c} style={{ background: c }} onClick={() => setSettings({ accent: c })} />)}</div>
      </div>
      <div className="pm-block">
        <small className="faint">حالت</small>
        <div className="pm-chips">{s.modes.map((m) => <button key={m.id} className={`qk-chip${s.mode.active === m.id ? ' on' : ''}`} aria-pressed={s.mode.active === m.id} onClick={() => switchMode(m.id)}>{m.name}</button>)}</div>
      </div>

      <div className="pm-foot">
        <button className="btn-link" onClick={act(() => go('سریع'))}>تنظیمات</button>
        {acc && <button className="btn-link" onClick={act(() => go('حساب و همگام‌سازی'))}>حساب</button>}
        <button className="btn-link" onClick={act(() => go('تازه‌های اورآ'))}>تازه‌ها</button>
      </div>
    </div>
  );
}

/** The ring in the side rail, with its menu. */
export function ProfileButton({ size = 36 }: { size?: number }) {
  const [open, setOpen] = useState<DOMRect | null>(null);
  const [account, setAccount] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  return (
    <span ref={wrap} style={{ display: 'contents' }}>
      <ProfileRing size={size} title="منوی من" onClick={() => {
        const btn = wrap.current?.querySelector('.p-ring-btn');
        setOpen((o) => (o ? null : btn?.getBoundingClientRect() ?? null));
      }} />
      {open && createPortal(<Menu anchor={open} onClose={() => setOpen(null)} onAccount={() => setAccount(true)} />, document.body)}
      {account && <AccountDialog start="email" onClose={() => setAccount(false)} />}
    </span>
  );
}
