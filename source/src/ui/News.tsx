// «تازه در اورآ»: one bold card at a time for what changed. «نشانم بده» takes you there and lights
// it up; «دیدم» ticks it with a visible check so you know it is done; × brings it back later.
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../core/state';
import { fa } from '../core/dates';
import { BUILTIN_FONTS, loadFont } from '../core/fonts';
import { NEWS, markSeen, newsDue, newsSeen, nextNews, putOff, resetNews, settleFreshInstall, shown, newsOff, isNewsOff, type NewsId, type NewsItem } from '../core/news';
import { galleryThumb } from './BgGallery';
import { IconCheck, IconX } from './icons';
import { Section } from './Panels';

/* ---------- pictures ---------- */
function ArtGallery() {
  return <div className="nw-fan">{['gargantua', 'sunset', 'forest'].map((id, i) => <img key={id} src={galleryThumb(id)} alt="" style={{ '--k': String(i - 1), '--y': i === 1 ? '0px' : '8px' } as CSSProperties} />)}</div>;
}
function ArtFonts() {
  const fonts = BUILTIN_FONTS.filter((f) => !['b:naskh', 'b:vazir'].includes(f.id));
  const [i, setI] = useState(0);
  const [fam, setFam] = useState<Record<string, string>>({});
  useEffect(() => { for (const f of fonts) void loadFont(f.id).then((x) => x && setFam((m) => ({ ...m, [f.id]: x }))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = window.setInterval(() => setI((x) => (x + 1) % fonts.length), 1300); return () => window.clearInterval(t); }, [fonts.length]);
  const f = fonts[i];
  return (
    <div className="nw-fonts">
      <span key={f.id} className="nw-letter" style={{ fontFamily: fam[f.id] ? `'${fam[f.id]}'` : undefined }}>اورآ</span>
      <span className="nw-fontname">{f.name}</span>
    </div>
  );
}
function ArtAccount() {
  return (
    <svg className="nw-acc" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="6" />
      <circle className="nw-acc-ring" cx="60" cy="60" r="44" fill="none" stroke="var(--nw-c)" strokeWidth="6" strokeLinecap="round" transform="rotate(-90 60 60)" />
      <rect x="44" y="56" width="32" height="26" rx="6" fill="var(--nw-c)" />
      <path d="M50 56v-7a10 10 0 0 1 20 0v7" fill="none" stroke="var(--nw-c)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="68" r="3.4" fill="#0b0d14" />
      {[0, 1, 2].map((k) => <circle key={k} className={`nw-dev d${k}`} cx={18 + k * 42} cy="108" r="4" fill="rgba(255,255,255,.7)" />)}
    </svg>
  );
}
function ArtLiquid() {
  return <div className="nw-liq"><i /><i /><i /><span className="nw-pane" /></div>;
}
function ArtSentences() {
  return (
    <div className="nw-sent">
      <span className="nw-quote">«هر روز یک قدم کوچک»</span>
      <span className="nw-react"><span className="nw-heart">♥</span><span className="nw-wait">تا واکنش ندهی می‌ماند</span></span>
    </div>
  );
}
function ArtProfile() {
  // a ring that fills around a centred face, with the profile steps lighting up one by one
  const steps = ['نام', 'سن', 'کار', 'زبان', 'هدف'];
  return (
    <div className="nw-prof">
      <svg viewBox="0 0 120 120" width="104" height="104" aria-hidden="true">
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="6" />
        <circle className="nw-prof-ring" cx="60" cy="60" r="50" fill="none" stroke="var(--nw-c)" strokeWidth="6" strokeLinecap="round" transform="rotate(-90 60 60)" />
        <circle cx="60" cy="60" r="40" fill="rgba(255,255,255,.06)" />
        <circle cx="60" cy="50" r="12" fill="none" stroke="#fff" strokeWidth="4" />
        <path d="M37 85c4-12 13-18 23-18s19 6 23 18" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <div className="nw-prof-steps">{steps.map((x, i) => <span key={x} style={{ '--d': `${0.3 + i * 0.3}s` } as CSSProperties}>{x}</span>)}</div>
    </div>
  );
}
const ART: Record<NewsId, () => React.ReactElement> = { gallery: ArtGallery, fonts: ArtFonts, account: ArtAccount, liquid: ArtLiquid, sentences: ArtSentences, profile: ArtProfile };

/** Shows the place a card points to: opens it and lights it up. */
function go(item: NewsItem) {
  dispatchEvent(new CustomEvent(item.go.event, { detail: item.go.detail }));
}

/* ---------- the card ---------- */
function NewsCard({ item, onClose, index, total }: { item: NewsItem; onClose(): void; index: number; total: number }) {
  const [done, setDone] = useState(false);
  const Art = ART[item.id];
  const finish = (show: boolean) => {
    void markSeen(item.id);
    setDone(true);
    window.setTimeout(() => { onClose(); if (show) go(item); }, show ? 380 : 1250);
  };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.dlg-backdrop')) { putOff(item.id); onClose(); } };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [item.id, onClose]);
  return (
    <div className={`nw glass${done ? ' done' : ''}`} role="dialog" aria-labelledby={`nw-t-${item.id}`} style={{ '--nw-h': String(item.hue), '--nw-c': `hsl(${item.hue} 85% 70%)` } as CSSProperties}>
      <button className="icon-btn nw-x" aria-label="بعداً" title="بعداً" onClick={() => { putOff(item.id); onClose(); }}><IconX size={16} /></button>
      <div className="nw-art" aria-hidden="true"><Art /><span className="nw-badge">تازه</span></div>
      <div className="nw-text">
        <span className="nw-kicker">تازه در اورآ · نسخه‌ی <bdi dir="ltr">{fa(item.version)}</bdi>{total > 1 && <> · <bdi>{fa(index + 1)} از {fa(total)}</bdi></>}</span>
        <h3 id={`nw-t-${item.id}`}>{item.title}</h3>
        <p>{item.short}</p>
      </div>
      <div className="nw-btns">
        <button className="btn btn-accent" onClick={() => finish(true)}>{item.go.label} ←</button>
        <button className="btn" onClick={() => finish(false)}><IconCheck size={15} />دیدم</button>
      </div>
      {done && <div className="nw-tick" aria-live="polite"><span><IconCheck size={30} /></span>دیدی</div>}
    </div>
  );
}

export const showNews = (id: NewsId) => dispatchEvent(new CustomEvent('ora:news', { detail: { id } }));

export function NewsHost() {
  const loaded = useStore((s) => s.loaded);
  const [cur, setCur] = useState<{ id: NewsId; index: number; total: number } | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<{ id: NewsId }>).detail.id;
      setCur({ id, index: NEWS.findIndex((x) => x.id === id), total: NEWS.length });
    };
    addEventListener('ora:news', on);
    return () => removeEventListener('ora:news', on);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    let busy = false;
    const tryShow = async () => {
      const st = useStore.getState();
      if (busy || st.panel !== 'none' || st.editing || !newsDue()) return;
      if (document.querySelector('[role="dialog"], .dlg-backdrop, .tour-nudge')) return;
      const seen = await newsSeen();
      const next = nextNews(seen);
      if (!next) return;
      busy = true;
      shown();
      const left = NEWS.filter((x) => !seen[x.id]);
      setCur({ id: next.id, index: NEWS.length - left.length, total: NEWS.length });
      window.setTimeout(() => { busy = false; }, 60_000);
    };
    void settleFreshInstall();
    const t = window.setTimeout(() => void tryShow(), 6000);
    const iv = window.setInterval(() => void tryShow(), 90_000);
    return () => { window.clearTimeout(t); window.clearInterval(iv); };
  }, [loaded]);
  const item = cur && NEWS.find((x) => x.id === cur.id);
  if (!item || !cur) return null;
  return createPortal(<NewsCard key={item.id} item={item} index={cur.index} total={cur.total} onClose={() => setCur(null)} />, document.body);
}

/* ---------- in settings ---------- */
export function NewsSection() {
  const [seen, setSeen] = useState<Partial<Record<NewsId, number>>>({});
  const [off, setOff] = useState(isNewsOff());
  useEffect(() => {
    const load = () => void newsSeen().then(setSeen);
    load();
    addEventListener('ora:news-changed', load);
    return () => removeEventListener('ora:news-changed', load);
  }, []);
  const done = NEWS.filter((x) => seen[x.id]).length;
  return (
    <Section title="تازه‌های اورآ" hint="چیزهایی که تازه به اورآ اضافه شده. هر کدام یک بار، آرام و جدا از بقیه نشانت داده می‌شود؛ اینجا هر وقت خواستی دوباره ببینشان.">
      <div className="tour-list">
        {NEWS.map((x) => (
          <button key={x.id} className={`tour-chip${seen[x.id] ? ' ok' : ''}`} style={{ '--tour-h': String(x.hue) } as CSSProperties} onClick={() => showNews(x.id)}>
            <i aria-hidden="true">{seen[x.id] ? <IconCheck size={12} /> : null}</i>{x.title}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 12 }}>
        <span className="faint">{fa(done)} از {fa(NEWS.length)} را دیده‌ای</span>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginInlineStart: 'auto' }}>
          <input type="checkbox" checked={!off} onChange={(e) => { newsOff(!e.target.checked); setOff(!e.target.checked); }} style={{ accentColor: 'var(--accent)' }} />
          کارت تازه‌ها خودش بیاید
        </label>
        {done > 0 && <button className="btn-link" onClick={() => void resetNews()}>از اول</button>}
      </div>
    </Section>
  );
}
