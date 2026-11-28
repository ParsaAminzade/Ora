// «گالری پس‌زمینه»: a full sheet of ready backgrounds by taste. Tap one and it is on the page at
// once (the sheet stays open and lets the page show through); «قبلی» undoes. At the bottom, a prompt
// to give any AI chat, which asks a few questions and writes a background made for you; paste its
// answer back here and it runs.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useStore, activeMode, type Background } from '../core/state';
import { GALLERY, GALLERY_TAGS, AI_PROMPT, type GalleryItem, type GalleryTag } from '../core/bg-gallery';
import { sameLook, saveBackground } from '../core/backgrounds';
import { db, uid } from '../core/db';
import { fa } from '../core/dates';
import { IconCheck, IconX } from './icons';

const THUMBS = import.meta.glob('../assets/gallery/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const thumbOf = (id: string) => THUMBS[`../assets/gallery/${id}.jpg`];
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
  const [tag, setTag] = useState<GalleryTag | 'all'>('all');
  const [prev, setPrev] = useState<Partial<Background> | null>(null);
  const [peek, setPeek] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');
  const live = useStore((s) => s.settings);
  const now = useMemo(() => current(), [live]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = tag === 'all' ? GALLERY : GALLERY.filter((g) => g.tags.includes(tag));

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.dlg-backdrop:not(.gal-bd)')) { e.stopPropagation(); onClose(); } };
    addEventListener('keydown', esc, true);
    return () => removeEventListener('keydown', esc, true);
  }, [onClose]);

  const pick = (it: GalleryItem) => {
    if (!prev) setPrev({ ...current() });
    put(it.bg);
    setMsg(`«${it.name}» روی صفحه است.`);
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
            <span className="faint">{fa(GALLERY.length)} پس‌زمینه برای هر سلیقه. روی هر کدام بزن تا همین الان روی صفحه‌ات بیاید.</span>
          </div>
          <button className="btn gal-peek" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setPeek(true); }} onKeyUp={() => setPeek(false)} title="نگه دار تا صفحه را بدون گالری ببینی">نگه دار و ببین</button>
          <button className="icon-btn" aria-label="بستن" onClick={onClose}><IconX size={18} /></button>
        </header>
        <div className="gal-tags" role="tablist" aria-label="سلیقه">
          {GALLERY_TAGS.map(([id, name]) => (
            <button key={id} role="tab" aria-selected={tag === id} className={`gal-tag${tag === id ? ' on' : ''}`} onClick={() => setTag(id)}>{name}</button>
          ))}
        </div>
        <div className="gal-body">
          <div className="gal-grid">
            {list.map((it) => {
              const on = sameLook(it.bg, now);
              return (
                <button key={it.id} className={`gal-card${on ? ' on' : ''}`} aria-pressed={on} onClick={() => pick(it)} style={{ '--i': String(list.indexOf(it)) } as CSSProperties}>
                  <span className="gal-frame"><Thumb item={it} />{on && <span className="gal-on"><IconCheck size={14} /> روی صفحه</span>}</span>
                  <span className="gal-name">{it.name}{it.by && <span className="gal-by">ساخته‌ی {it.by}</span>}</span>
                  <span className="gal-line">{it.line}</span>
                </button>
              );
            })}
          </div>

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
  useEffect(() => {
    const on = () => { setOpen(true); useStore.getState().setPanel('none'); };
    addEventListener('ora:gallery', on);
    return () => removeEventListener('ora:gallery', on);
  }, []);
  if (!open) return null;
  return createPortal(<Gallery onClose={() => setOpen(false)} />, document.body);
}
