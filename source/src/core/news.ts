// «تازه‌های اورآ»: what changed, shown one card at a time, slowly, so each one is actually seen.
// The most useful and most visible changes come first. A card never comes while anything else is
// open, never twice in the same half hour, and shares its turn with the tour (ora:tip-at).
// «دیدم» or «نشانم بده» marks it seen; × puts it off (twice at most, then it stays in settings only).
import { kvGet, kvSet } from './kv';

export type NewsId = 'gallery' | 'fonts' | 'account' | 'liquid' | 'sentences' | 'profile';
export interface NewsItem {
  id: NewsId;
  version: string;
  hue: number;
  title: string;
  short: string;
  /** what «نشانم بده» does */
  go: { label: string; event: string; detail?: unknown };
}

export const NEWS: NewsItem[] = [
  { id: 'gallery', version: '2.9.0', hue: 268, title: 'گالری پس‌زمینه',
    short: '۲۲ پس‌زمینه برای هر سلیقه، از سیاه‌چاله تا غروب دریا و مه جنگل. با یک لمس امتحان کن، با یک لمس برگرد. یا بگذار هوش مصنوعی یکی فقط برای سلیقه‌ی تو بسازد.',
    go: { label: 'باز کردن گالری', event: 'ora:gallery' } },
  { id: 'fonts', version: '2.9.0', hue: 32, title: 'پنج فونت تازه',
    short: 'شبنم، میخک، سان‌فرانسیسکو، دیودروم و حریر. برای کل صفحه، برای جمله‌ی پس‌زمینه، یا جدا برای هر حالت.',
    go: { label: 'دیدن فونت‌ها', event: 'ora:settings', detail: { section: 'فونت‌ها' } } },
  { id: 'account', version: '2.8.0', hue: 205, title: 'حساب اورآ',
    short: 'با ایمیل و رمز عبور وارد شو تا کارها، یادداشت‌ها و تنظیماتت روی همه‌ی دستگاه‌هایت یکی شود. همه‌چیز با رمز خودت قفل می‌شود.',
    go: { label: 'ساخت حساب', event: 'ora:settings', detail: { section: 'حساب و همگام‌سازی' } } },
  { id: 'liquid', version: '2.6.18', hue: 190, title: 'شیشه‌ی مایع',
    short: 'پنل‌ها می‌توانند مثل شیشه‌ی آیفون نور پشتشان را خم کنند. ضخامت، تاری و درخشش را خودت تنظیم می‌کنی.',
    go: { label: 'امتحانش کن', event: 'ora:settings', detail: { section: 'رنگ و پنل‌ها' } } },
  { id: 'sentences', version: '2.8.0', hue: 340, title: 'جمله تا واکنش تو می‌ماند',
    short: 'حالا نزدیک ۱۹۰۰ جمله در ۲۰ موضوع، گاهی هم انگلیسی. جمله عوض نمی‌شود تا ♥ یا «بعدی» را بزنی، پس هیچ‌کدام را از دست نمی‌دهی.',
    go: { label: 'تنظیم جمله‌ها', event: 'ora:settings', detail: { section: 'جمله‌ها' } } },
  { id: 'profile', version: '2.7.1', hue: 45, title: 'پروفایل من',
    short: 'حلقه‌ی طلایی دور حرف اول اسمت با کامل شدن پروفایل پر می‌شود. هر چه اورآ تو را بهتر بشناسد، جمله‌ها بیشتر به کارت می‌آیند.',
    go: { label: 'کامل کردن پروفایل', event: 'ora:settings', detail: { section: 'پروفایل من' } } },
];

const KEY = 'ora:news';
type Seen = Partial<Record<NewsId, number>>;
const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private */ } },
};
const H = 3600_000;

export const newsSeen = async (): Promise<Seen> => (await kvGet<Seen>(KEY)) ?? {};
export async function markSeen(id: NewsId): Promise<void> {
  const s = await newsSeen();
  if (!s[id]) { s[id] = Date.now(); await kvSet(KEY, s); }
  dispatchEvent(new Event('ora:news-changed'));
}
export async function resetNews(): Promise<void> {
  await kvSet(KEY, {});
  ls.set('ora:news-later', '{}');
  dispatchEvent(new Event('ora:news-changed'));
}

/** A brand-new install has no «changes»: everything is new. The tour introduces it instead. */
export async function settleFreshInstall(): Promise<void> {
  if (ls.get('ora:news-init')) return;
  ls.set('ora:news-init', '1');
  // state.load() stamps ora:fresh-at only when there was nothing saved yet
  const fresh = Date.now() - Number(ls.get('ora:fresh-at') ?? 0) < 24 * H;
  if (fresh) await kvSet(KEY, Object.fromEntries(NEWS.map((n) => [n.id, Date.now()])));
}

type Later = Partial<Record<NewsId, { n: number; until: number }>>;
const later = (): Later => { try { return JSON.parse(ls.get('ora:news-later') ?? '{}'); } catch { return {}; } };
export function putOff(id: NewsId): void {
  const l = later(), n = (l[id]?.n ?? 0) + 1;
  l[id] = { n, until: Date.now() + (n === 1 ? 6 : 48) * H };
  ls.set('ora:news-later', JSON.stringify(l));
  if (n >= 3) void markSeen(id);
}

/** Is it this card's turn? At most one every 30 minutes, and not right after a tour card. */
export function newsDue(): boolean {
  if (ls.get('ora:news-off')) return false;
  if (Date.now() - Number(ls.get('ora:news-at') ?? 0) < 30 * 60_000) return false;
  if (Date.now() - Number(ls.get('ora:tip-at') ?? 0) < 10 * 60_000) return false;
  return true;
}
export function shown(): void { ls.set('ora:news-at', String(Date.now())); ls.set('ora:tip-at', String(Date.now())); }
export function nextNews(seen: Seen): NewsItem | undefined {
  const l = later();
  return NEWS.find((x) => !seen[x.id] && (l[x.id]?.until ?? 0) <= Date.now());
}
export const newsOff = (off: boolean) => ls.set('ora:news-off', off ? '1' : '');
export const isNewsOff = () => !!ls.get('ora:news-off');
