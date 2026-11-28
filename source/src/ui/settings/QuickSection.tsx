// «سریع»: the first page of settings. The handful of things most people change, each one tap away,
// then the parts *you* change most (counted on this device only), then «همه‌ی تنظیمات».
import { useEffect, useState } from 'react';
import { useStore, activeMode, effectiveLook } from '../../core/state';
import { ENGINE_NAMES } from '../../core/search';
import type { SearchEngine } from '../../core/state';
import { accountOf } from '../../core/account';
import { Section, Slider } from '../Panels';
import { FontSelect } from './FontsSection';
import { openGallery, galleryThumb } from '../BgGallery';
import { IconPlus } from '../icons';

export const ACCENTS = ['#D9B77E', '#9FC7E8', '#C8B6F0', '#8FD9C8', '#E9A08F', '#ECE8E1'];
const goTo = (section: string) => dispatchEvent(new CustomEvent('ora:settings', { detail: { section } }));

/* ---------- what you change most ---------- */
// Which settings key belongs to which section. Counted only while settings are open, so a mode
// switching by itself or a sync never counts as «you changed it».
const SECTION_OF: Record<string, string> = {
  accent: 'رنگ و پنل‌ها', panelStyle: 'رنگ و پنل‌ها', panelBlur: 'رنگ و پنل‌ها', panelBlurPhone: 'رنگ و پنل‌ها', panelOpacity: 'رنگ و پنل‌ها', liquid: 'رنگ و پنل‌ها', eyeTips: 'رنگ و پنل‌ها', layoutFit: 'رنگ و پنل‌ها',
  background: 'پس‌زمینه', font: 'فونت‌ها', modes: 'حالت‌ها', night: 'حالت‌ها', sentences: 'جمله‌ها', place: 'شهر', search: 'موتور جستجو',
  prayerReminder: 'یادآوری زمان‌های روز', ai: 'هوش مصنوعی', calendar: 'تقویم‌ها', caldav: 'سرور تقویم شخصی (CalDAV)', profile: 'پروفایل من', planner: 'برنامه‌ریزی', coach: 'مربی',
};
const USE = 'ora:settings-use';
const readUse = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(USE) ?? '{}'); } catch { return {}; } };
let lastCount = 0;
useStore.subscribe((st, prev) => {
  if (st.panel !== 'settings' || st.settings === prev.settings) return;
  if (Date.now() - lastCount < 1500) return; // a slider drag is one change, not fifty
  const use = readUse();
  let hit = false;
  for (const k of Object.keys(SECTION_OF)) {
    if ((st.settings as unknown as Record<string, unknown>)[k] !== (prev.settings as unknown as Record<string, unknown>)[k]) { use[SECTION_OF[k]] = (use[SECTION_OF[k]] ?? 0) + 1; hit = true; }
  }
  if (!hit) return;
  lastCount = Date.now();
  try { localStorage.setItem(USE, JSON.stringify(use)); } catch { /* private */ }
});

function Tile({ title, go, children, wide }: { title: string; go?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`qk-tile${wide ? ' wide' : ''}`}>
      <div className="qk-tile-h"><b>{title}</b>{go && <button className="btn-link" onClick={() => goTo(go)}>بیشتر</button>}</div>
      {children}
    </div>
  );
}

export function QuickSection() {
  const s = useStore((x) => x.settings);
  const setSettings = useStore((x) => x.setSettings);
  const switchMode = useStore((x) => x.switchMode);
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    const load = () => void accountOf().then((a) => setEmail(a?.email ?? null));
    load();
    addEventListener('ora:account', load);
    return () => removeEventListener('ora:account', load);
  }, []);
  const bg = effectiveLook(s).background;
  const mode = activeMode(s);
  const setBg = (dim: number) => {
    if (mode?.background && Object.keys(mode.background).length) useStore.getState().updateMode(mode.id, { background: { ...mode.background, dim } });
    else setSettings({ background: { ...s.background, dim } });
  };
  const setSent = (p: Partial<typeof s.sentences>) => setSettings({ sentences: { ...useStore.getState().settings.sentences, ...p } });
  const mine = Object.entries(readUse()).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t]) => t);

  return (
    <Section title="سریع" hint="چیزهایی که بیشتر عوض می‌شوند، همه این‌جا. بقیه پایین‌تر، هر کدام سر جای خودش.">
      <div className="qk-grid">
        <Tile title="رنگ اصلی" go="رنگ و پنل‌ها">
          <div className="qk-swatches">
            {ACCENTS.map((c) => <button key={c} aria-label={`رنگ ${c}`} aria-pressed={s.accent === c} onClick={() => setSettings({ accent: c })} className="swatch" style={{ background: c }} />)}
            <label title="رنگ دلخواه" className="qk-custom"><IconPlus size={14} />
              <input type="color" value={s.accent} onChange={(e) => setSettings({ accent: e.target.value })} aria-label="رنگ دلخواه" />
            </label>
          </div>
        </Tile>

        <Tile title="پس‌زمینه" go="پس‌زمینه">
          <button className="qk-gallery" onClick={openGallery}>
            <span>{['blackhole', 'sunset', 'forest', 'synth'].map((id) => <img key={id} src={galleryThumb(id)} alt="" />)}</span>
            گالری پس‌زمینه
          </button>
          <Slider label="تیرگی" value={bg.dim} min={0} max={80} unit="٪" onChange={setBg} />
        </Tile>

        <Tile title="فونت صفحه" go="فونت‌ها">
          <FontSelect value={s.font.assetId ?? ''} first="دیبا (پیش‌فرض)" label="فونت صفحه" className="qk-select"
            onChange={(v) => setSettings({ font: !v || v === 'b:diba' ? {} : { assetId: v } })} />
        </Tile>

        <Tile title="جمله‌ی پس‌زمینه" go="جمله‌ها">
          <select className="qk-select" value={s.sentences.lang ?? 'mix'} onChange={(e) => setSent({ lang: e.target.value as 'fa' | 'mix' | 'en' })} aria-label="زبان جمله‌ها">
            <option value="fa">فقط فارسی</option><option value="mix">فارسی، گاهی انگلیسی</option><option value="en">انگلیسی</option>
          </select>
          <label className="qk-check"><input type="checkbox" checked={s.sentences.waitReaction !== false} onChange={(e) => setSent({ waitReaction: e.target.checked })} />تا واکنش ندهم عوض نشود</label>
        </Tile>

        <Tile title="حالت" go="حالت‌ها" wide>
          <div className="qk-chips">
            {s.modes.map((m) => <button key={m.id} className={`qk-chip${s.mode.active === m.id ? ' on' : ''}`} aria-pressed={s.mode.active === m.id} onClick={() => switchMode(m.id)}>{m.name}</button>)}
          </div>
        </Tile>

        <Tile title="شهر" go="شهر">
          <span className="qk-val">{s.place?.name || '—'}</span>
          <button className="btn qk-btn" onClick={() => goTo('شهر')}>عوض کردن شهر</button>
        </Tile>

        <Tile title="موتور جستجو" go="موتور جستجو">
          <select className="qk-select" value={s.search.engine} onChange={(e) => setSettings({ search: { ...s.search, engine: e.target.value as SearchEngine } })} aria-label="موتور جستجو">
            {(Object.keys(ENGINE_NAMES) as SearchEngine[]).map((k) => <option key={k} value={k}>{ENGINE_NAMES[k]}</option>)}
          </select>
        </Tile>

        <Tile title="جنس پنل‌ها" go="رنگ و پنل‌ها">
          <div className="seg" role="radiogroup" aria-label="جنس پنل‌ها">
            {([['premium', 'شیشه‌ای'], ['plain', 'ساده']] as const).map(([v, n]) => (
              <button key={v} role="radio" aria-checked={(s.panelStyle ?? 'premium') === v} onClick={() => setSettings({ panelStyle: v })}>{n}</button>
            ))}
          </div>
        </Tile>

        <Tile title="حساب اورآ" go="حساب و همگام‌سازی">
          {email ? <span className="qk-val" dir="ltr">{email}</span> : <span className="qk-val faint">وارد نشده‌ای</span>}
          <button className="btn qk-btn" onClick={() => goTo('حساب و همگام‌سازی')}>{email ? 'همگام‌سازی' : 'ورود یا ساخت حساب'}</button>
        </Tile>
      </div>

      {mine.length > 0 && (
        <div className="qk-mine">
          <span className="faint">بیشتر از همه این‌ها را عوض می‌کنی:</span>
          {mine.map((t) => <button key={t} className="qk-chip" onClick={() => goTo(t)}>{t}</button>)}
        </div>
      )}
      <button className="btn qk-all" onClick={() => goTo('رنگ و پنل‌ها')}>همه‌ی تنظیمات ↓</button>
    </Section>
  );
}
