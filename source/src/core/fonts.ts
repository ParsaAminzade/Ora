// Your font library: every uploaded font lives in IndexedDB and is loaded on demand under its own
// family name, so each mode can use a different font for the page and for the background sentence.
import { db } from './db';

const loaded = new Map<string, Promise<string | null>>();

export const fontName = (fileName: string) => fileName.replace(/\.(ttf|otf|woff2?)$/i, '');

// Fonts that ship with Ora. Each is fetched only when someone picks it (the files are not in the
// first page load), and gets the same line metrics as uploaded fonts so cards keep their height.
const FILES = import.meta.glob('../fonts/extra/*.woff2', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const file = (name: string) => FILES[`../fonts/extra/${name}.woff2`];

export interface BuiltinFont { id: string; name: string; note: string; family: string; weights?: number[] }
export const BUILTIN_FONTS: BuiltinFont[] = [
  { id: 'b:diba', name: 'دیبا', note: 'پیش‌فرض اورآ · گرم و خوش‌خوان', family: 'Diba' },
  { id: 'b:vazir', name: 'وزیرمتن', note: 'ساده و یکدست، برای همه‌چیز', family: 'Vazirmatn' },
  { id: 'b:shabnam', name: 'شبنم', note: 'نرم و گرد، چشم را خسته نمی‌کند', family: 'Ora Shabnam', weights: [300, 400, 500, 700] },
  { id: 'b:mikhak', name: 'میخک', note: 'تمیز و امروزی، با وزن‌های زیاد', family: 'Ora Mikhak', weights: [300, 400, 500, 700, 900] },
  { id: 'b:sf', name: 'سان‌فرانسیسکو', note: 'حال‌وهوای آیفون', family: 'Ora SF', weights: [500, 700] },
  { id: 'b:diodrum', name: 'دیودروم', note: 'هندسی و مرتب، مثل برندهای بزرگ', family: 'Ora Diodrum', weights: [200, 300, 400, 500, 600, 700] },
  { id: 'b:harir', name: 'حریر', note: 'ظریف، برای جمله‌ی پس‌زمینه', family: 'Ora Harir', weights: [400] },
  { id: 'b:naskh', name: 'نسخ', note: 'کتابی و کلاسیک', family: 'Noto Naskh Arabic' },
];
export const builtinFont = (id?: string) => BUILTIN_FONTS.find((f) => f.id === id);

function loadBuiltin(f: BuiltinFont): Promise<string | null> {
  if (!f.weights) return Promise.resolve(f.family); // already part of the page's CSS
  const key = f.id.slice(2);
  return Promise.all(f.weights.map(async (w) => {
    const url = file(`${key}-${w}`);
    if (!url) return;
    const face = new FontFace(f.family, `url(${url}) format('woff2')`, { weight: f.weights!.length === 1 ? '100 900' : String(w), display: 'swap', ascentOverride: '102%', descentOverride: '54%', lineGapOverride: '0%' });
    document.fonts.add(await face.load());
  })).then(() => f.family);
}

/** Load a font once (built-in id like 'b:shabnam', or an uploaded asset id); resolves to its CSS family name (or null if it is gone/broken). */
export function loadFont(assetId: string): Promise<string | null> {
  let p = loaded.get(assetId);
  const bi = builtinFont(assetId);
  if (!p && bi) { p = loadBuiltin(bi).catch((e) => { console.warn('[Nova] font', assetId, e); return null; }); loaded.set(assetId, p); }
  if (!p) {
    p = (async () => {
      const a = await db.assets.get(assetId);
      if (!a || a.kind !== 'font') { console.warn('[Nova] font missing', assetId, a?.kind); return null; }
      const family = `NovaF-${assetId.slice(0, 8)}`;
      // Same line metrics as Vazirmatn, so a taller or shorter font never overflows a card.
      const face = new FontFace(family, await a.blob.arrayBuffer(), { ascentOverride: '102%', descentOverride: '54%', lineGapOverride: '0%' });
      await face.load();
      document.fonts.add(face);
      return family;
    })().catch((e) => { console.warn('[Nova] font', assetId, e); return null; });
    loaded.set(assetId, p);
  }
  return p;
}

export const stack = (family: string) => `'${family}', 'Vazirmatn', system-ui, sans-serif`;

/** Display name for any font id (built-in or uploaded). */
export const fontLabel = (id: string, uploads: { id: string; name: string }[]) => builtinFont(id)?.name ?? fontName(uploads.find((u) => u.id === id)?.name ?? '—');

/** Built-in choices for the sentence (besides uploaded fonts). */
export const SENTENCE_BUILTIN: Record<string, string> = {
  diba: "'Diba', 'Vazirmatn', system-ui, sans-serif",
  naskh: "'Noto Naskh Arabic', 'Vazirmatn', serif",
  vazir: "'Vazirmatn', system-ui, sans-serif",
};
