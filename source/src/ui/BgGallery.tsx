// «گالری پس‌زمینه»: a full sheet of ready backgrounds by taste. Tap one and it is on the page at
// once (the sheet stays open and lets the page show through); «قبلی» undoes. At the bottom, a prompt
// to give any AI chat, which asks a few questions and writes a background made for you; paste its
// answer back here and it runs.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useStore, activeMode, type Background } from '../core/state';
import { ALL_ITEMS, GALLERY_TAGS, AI_PROMPT, PERSONAS, forPersona, type GalleryItem, type GalleryTag, type Persona } from '../core/bg-gallery';
import { noteBackground } from '../core/remote';
import { sameLook, saveBackground } from '../core/backgrounds';
import { db, uid } from '../core/db';
import { fa } from '../core/dates';
import { IconCheck, IconX } from './icons';
import { hscroll } from './hscroll';

const THUMBS = import.meta.glob('../assets/gallery/*.{jpg,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const thumbOf = (id: string) => THUMBS[`../assets/gallery/${id}.jpg`] ?? THUMBS[`../assets/gallery/${id}.webp`];

/* ---------- pictures: fetched once, from whichever mirror answers ---------- */
const WP = 'server/public/wallpapers';
const MIRRORS = (id: string) => [
  `https://api.github.com/repos/ParsaAminzade/Ora/contents/${WP}/${id}.webp?ref=main`,
  `https://raw.githubusercontent.com/ParsaAminzade/Ora/main/${WP}/${id}.webp`,
  `https://cdn.jsdelivr.net/gh/ParsaAminzade/Ora@main/${WP}/${id}.webp`,
  `https://ora.p128parsa.workers.dev/wallpapers/${id}.webp`,
];
const PA = 'ora:photo-assets';
const photoAssets = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(PA) ?? '{}'); } catch { return {}; } };
async function photoAsset(id: string): Promise<string> {
  const known = photoAssets()[id];
  if (known && (await db.assets.get(known))) return known;
  let blob: Blob | null = null;
  for (const url of MIRRORS(id)) {
    try {
      const r = await fetch(url, { headers: url.includes('api.github.com') ? { Accept: 'application/vnd.github.raw' } : {}, signal: AbortSignal.timeout(25_000) });
      if (!r.ok) continue;
      const b = await r.blob();
      if (b.size > 10_000) { blob = new Blob([b], { type: 'image/webp' }); break; }
    } catch { /* next mirror */ }
  }
  if (!blob) throw new Error('download');
  const aid = uid();
  await db.assets.put({ id: aid, kind: 'image', name: `${id}.webp`, mime: 'image/webp', blob, createdAt: Date.now() });
  try { localStorage.setItem(PA, JSON.stringify({ ...photoAssets(), [id]: aid })); } catch { /* private */ }
  return aid;
}
/** The look this gallery item gives, as stored (pictures point at their downloaded file). */
const lookOf = (it: GalleryItem): Partial<Background> => (it.photo ? { ...it.bg, assetId: photoAssets()[it.id] } : it.html ? { ...it.bg, htmlId: photoAssets()[it.id] } : it.bg);
/** A gallery HTML page becomes one of your files the first time you pick it, and is reused after. */
async function htmlAsset(it: GalleryItem): Promise<string> {
  const known = photoAssets()[it.id];
  if (known && (await db.assets.get(known))) return known;
  const id = uid();
  await db.assets.put({ id, kind: 'html', name: `${it.id}.html`, mime: 'text/html', blob: new Blob([it.html!], { type: 'text/html' }), createdAt: Date.now() });
  try { localStorage.setItem(PA, JSON.stringify({ ...photoAssets(), [it.id]: id })); } catch { /* private */ }
  return id;
}

/* ---------- the real vote: tried, and still there three days later ---------- */
const TRY = 'ora:bg-tried';
function tried(it: GalleryItem) {
  void noteBackground(it.id, 'bg-try');
  try { localStorage.setItem(TRY, JSON.stringify({ id: it.id, at: Date.now() })); } catch { /* private */ }
}
/** Called once per page load: if the last gallery pick is still on the page after 3 days, it was kept. */
export function checkKept() {
  try {
    const t = JSON.parse(localStorage.getItem(TRY) ?? 'null') as { id: string; at: number; kept?: boolean } | null;
    if (!t || t.kept || Date.now() - t.at < 3 * 86400_000) return;
    const it = ALL_ITEMS.find((x) => x.id === t.id);
    if (it && sameLook(lookOf(it), current())) void noteBackground(it.id, 'bg-keep');
    localStorage.setItem(TRY, JSON.stringify({ ...t, kept: true }));
  } catch { /* private */ }
}
export const galleryThumb = thumbOf;

export const openGallery = () => dispatchEvent(new Event('ora:gallery'));

/** Where a new background goes: the active mode if it has its own, else the page. */
function current(): Partial<Background> {
  const s = useStore.getState().settings;
  const m = activeMode(s);
  return m?.background && Object.keys(m.background).length ? { ...s.background, ...m.background } : s.background;
}
function put(bg: Partial<Background>) {
  const st = useStore.getState();
  const m = activeMode(st.settings);
  if (m?.background && Object.keys(m.background).length) st.updateMode(m.id, { background: { ...m.background, ...bg } });
  else st.setSettings({ background: { ...st.settings.background, ...bg } });
}

/** Code from an AI (or anywhere): a Shadertoy shader if it has mainImage, otherwise an HTML page. */
export async function runPastedCode(raw: string): Promise<'shader' | 'html' | null> {
  let code = raw.trim();
  const fence = code.match(/```[a-zA-Z]*\n([\s\S]*?)```/);
  if (fence) code = fence[1].trim();
  if (!code) return null;
  if (/void\s+mainImage\s*\(/.test(code) && !/<script|<html|<canvas/i.test(code)) {
    put({ kind: 'shader', shader: code });
    void saveBackground(useStore.getState().settings.background);
    return 'shader';
  }
  if (!/<[a-z!]/i.test(code)) return null;
  const id = uid();
  await db.assets.put({ id, kind: 'html', name: 'background.html', mime: 'text/html', blob: new Blob([code], { type: 'text/html' }), createdAt: Date.now() });
  put({ kind: 'html', htmlId: id });
  void saveBackground({ ...useStore.getState().settings.background, kind: 'html', htmlId: id });
  return 'html';
}

function Thumb({ item }: { item: GalleryItem }) {
  const url = thumbOf(item.id);
  if (url) return <img className="gal-img" src={url} alt="" loading="lazy" decoding="async" />;
  if (item.preview) return <span className={`gal-img ${item.preview}`} />;
  return <span className="gal-img" style={{ background: item.bg.color }} />;
}

function Gallery({ onClose }: { onClose(): void }) {
  const [tag, setTag] = useState<GalleryTag | 'all' | 'moving'>('all');
  const [who, setWho] = useState<Persona | null>(() => { try { return (localStorage.getItem('ora:gal-who') as Persona) || null; } catch { return null; } });
  const pickWho = (p: Persona | null) => { setWho(p); try { localStorage.setItem('ora:gal-who', p ?? ''); } catch { /* private */ } };
  const [loading, setLoading] = useState<string | null>(null);
  const [prev, setPrev] = useState<Partial<Background> | null>(null);
  const [peek, setPeek] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');
  const live = useStore((s) => s.settings);
  const now = useMemo(() => current(), [live]); // eslint-disable-line react-hooks/exhaustive-deps
  const pool = who ? forPersona(who) : ALL_ITEMS;
  const list = tag === 'all' ? pool : tag === 'moving' ? pool.filter((g) => !g.photo) : pool.filter((g) => g.tags.includes(tag));

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.dlg-backdrop:not(.gal-bd)')) { e.stopPropagation(); onClose(); } };
    addEventListener('keydown', esc, true);
    return () => removeEventListener('keydown', esc, true);
  }, [onClose]);

  const pick = async (it: GalleryItem) => {
    if (loading) return;
    if (!prev) setPrev({ ...current() });
    if (it.photo) {
      setLoading(it.id); setMsg(`دارد «${it.name}» را می‌آورد… (فقط بار اول؛ بعدش بدون اینترنت هم هست)`);
      try {
        const assetId = await photoAsset(it.id);
        put({ ...it.bg, kind: 'image', assetId });
        void saveBackground({ ...useStore.getState().settings.background, ...it.bg, kind: 'image', assetId }, it.name);
      } catch { setLoading(null); setMsg('دریافت عکس نشد. اینترنت را بررسی کن و دوباره بزن.'); return; }
      setLoading(null);
    } else if (it.html) {
      const htmlId = await htmlAsset(it);
      put({ ...it.bg, kind: 'html', htmlId });
    } else put(it.bg);
    tried(it);
    setMsg(`«${it.name}» روی صفحه است.`);
  };
  /** Almost half of people keep a photo of their own (family, pets, memories): that is one tap here. */
  const useOwn = async (f: File) => {
    if (!prev) setPrev({ ...current() });
    const video = f.type.startsWith('video/');
    if (f.size > 120 * 1024 * 1024) { setMsg('این فایل خیلی بزرگ است (بیشتر از ۱۲۰ مگابایت).'); return; }
    const assetId = uid();
    await db.assets.put({ id: assetId, kind: video ? 'video' : 'image', name: f.name, mime: f.type, blob: f, createdAt: Date.now() });
    const bg: Partial<Background> = { kind: video ? 'video' : 'image', assetId, dim: 20 };
    put(bg);
    void saveBackground({ ...useStore.getState().settings.background, ...bg } as Background, f.name.replace(/\.[^.]+$/, ''));
    setMsg('عکس خودت روی صفحه است و در «پس‌زمینه‌های من» هم ماند. فقط روی همین دستگاه است و جایی فرستاده نمی‌شود.');
  };
  const undo = () => { if (prev) { put(prev); setPrev(null); setMsg('پس‌زمینه‌ی قبلی برگشت.'); } };
  const copy = async () => {
    try { await navigator.clipboard.writeText(AI_PROMPT); } catch {
      const t = document.createElement('textarea'); t.value = AI_PROMPT; document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setCopied(true); window.setTimeout(() => setCopied(false), 2500);
  };
  const run = async () => {
    if (!prev) setPrev({ ...current() });
    const r = await runPastedCode(paste);
    setMsg(r === 'shader' ? 'شیدر اجرا شد و در «پس‌زمینه‌های من» هم ذخیره شد.' : r === 'html' ? 'کد اجرا شد و در «پس‌زمینه‌های من» هم ذخیره شد.' : 'کدی پیدا نشد. کل جواب هوش مصنوعی یا فقط بلوک کد را بچسبان.');
    if (r) setPaste('');
  };

  return (
    <div className={`dlg-backdrop gal-bd${peek ? ' peek' : ''}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="گالری پس‌زمینه" className="gal-sheet glass">
        <header className="gal-head">
          <div>
            <b>گالری پس‌زمینه</b>
            <span className="faint">{fa(ALL_ITEMS.length)} پس‌زمینه برای هر سلیقه. روی هر کدام بزن تا همین الان روی صفحه‌ات بیاید.</span>
          </div>
          <button className="btn gal-peek" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setPeek(true); }} onKeyUp={() => setPeek(false)} title="نگه دار تا صفحه را بدون گالری ببینی">نگه دار و ببین</button>
          <button className="icon-btn" aria-label="بستن" onClick={onClose}><IconX size={18} /></button>
        </header>
        <div className="gal-who" ref={hscroll} role="radiogroup" aria-label="برای تو اگر">
          <span className="gal-who-l">برای تو اگر…</span>
          <label className="gal-who-b gal-mine" title="عکس یا ویدیوی خودت را پس‌زمینه کن">
            <span aria-hidden="true">♥</span>عکس خودت را می‌خواهی
            <input type="file" accept="image/*,video/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void useOwn(f); }} />
          </label>
          {PERSONAS.map(([id, name, ico]) => (
            <button key={id} role="radio" aria-checked={who === id} className={`gal-who-b${who === id ? ' on' : ''}`} onClick={() => pickWho(who === id ? null : id)}>
              <span aria-hidden="true">{ico}</span>{name}
            </button>
          ))}
        </div>
        <div className="gal-tags" ref={hscroll} role="tablist" aria-label="سلیقه">
          {GALLERY_TAGS.map(([id, name]) => (
            <button key={id} role="tab" aria-selected={tag === id} className={`gal-tag${tag === id ? ' on' : ''}`} onClick={() => setTag(id)}>{name}</button>
          ))}
        </div>
        <div className="gal-body">
          <div className="gal-grid">
            {list.map((it) => {
              const on = sameLook(lookOf(it), now);
              return (
                <button key={it.id} className={`gal-card${on ? ' on' : ''}`} aria-pressed={on} onClick={() => void pick(it)} style={{ '--i': String(list.indexOf(it)) } as CSSProperties}>
                  <span className={`gal-frame${loading === it.id ? ' loading' : ''}`}><Thumb item={it} />{on && <span className="gal-on"><IconCheck size={14} /> روی صفحه</span>}</span>
                  <span className="gal-name">{it.name}{it.by && <span className="gal-by">ساخت دولوپر</span>}</span>
                  {it.line && <span className="gal-line">{it.line}</span>}
                  {it.photo && <span className="gal-credit">{it.photo.by} · {it.photo.license}</span>}
                  {it.credit && <span className="gal-credit">{it.credit}</span>}
                </button>
              );
            })}
          </div>

          <p className="faint gal-about">عکس‌ها و تصویرسازی‌ها از مجموعه‌ی پس‌زمینه‌های elementary OS، Pop!_OS، KDE Plasma و GNOME‌اند؛ هر کدام را تیم طراحی آن سیستم انتخاب کرده و با مجوز آزاد (CC0، CC BY-SA، LGPL یا مجوز Unsplash) منتشر شده. هر عکس بار اول یک بار دریافت می‌شود و بعد بدون اینترنت هم هست.</p>
          <section className="gal-ai" aria-labelledby="gal-ai-h">
            <div className="gal-ai-text">
              <h3 id="gal-ai-h">پس‌زمینه‌ای فقط برای سلیقه‌ی خودت</h3>
              <p>این متن را به هر هوش مصنوعی که داری بده (ChatGPT، Gemini، Claude…). چند سؤال کوتاه از تو می‌پرسد، سلیقه‌ات را می‌فهمد و پس‌زمینه‌اش را برایت می‌سازد. بعد جوابش را همین پایین بچسبان.</p>
              <ol>
                <li>متن را کپی کن و به هوش مصنوعی بده.</li>
                <li>به چند سؤالش جواب بده.</li>
                <li>کدی که داد را اینجا بچسبان و «اجرا» را بزن.</li>
              </ol>
            </div>
            <div className="gal-prompt">
              <pre dir="rtl" tabIndex={0} aria-label="متن برای هوش مصنوعی">{AI_PROMPT}</pre>
              <button className="btn btn-accent" onClick={() => void copy()}>{copied ? <><IconCheck size={16} />کپی شد</> : 'کپی متن'}</button>
            </div>
            <div className="gal-paste">
              <textarea value={paste} onChange={(e) => setPaste(e.target.value)} dir="ltr" spellCheck={false} rows={4}
                placeholder="جواب هوش مصنوعی را اینجا بچسبان (HTML یا شیدر)" aria-label="کد پس‌زمینه از هوش مصنوعی" />
              <button className="btn" disabled={!paste.trim()} onClick={() => void run()}>اجرا</button>
            </div>
          </section>
        </div>
        <footer className="gal-foot" aria-live="polite">
          <span>{msg}</span>
          {prev && <button className="btn" onClick={undo}>برگرد به قبلی</button>}
          <button className="btn btn-accent" onClick={onClose}>تمام</button>
        </footer>
      </div>
    </div>
  );
}

export function GalleryHost() {
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = window.setTimeout(checkKept, 15_000); return () => window.clearTimeout(t); }, []);
  useEffect(() => {
    const on = () => { setOpen(true); useStore.getState().setPanel('none'); };
    addEventListener('ora:gallery', on);
    return () => removeEventListener('ora:gallery', on);
  }, []);
  if (!open) return null;
  return createPortal(<Gallery onClose={() => setOpen(false)} />, document.body);
}
