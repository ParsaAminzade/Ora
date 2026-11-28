// «گالری پس‌زمینه»: ready backgrounds for every taste, one tap to try, one tap to go back.
// Shader thumbnails are rendered once at build time (scripts/gallery-thumbs.mjs) into
// src/assets/gallery/<id>.jpg; the 3D scenes use their CSS previews.
import type { Background } from './state';
import * as S from '../bg/gallery-shaders';
import PHOTOS from '../data/bg-photos.json';

export type GalleryTag = 'space' | 'nature' | 'calm' | 'color' | 'dark' | 'live' | 'photo' | 'art' | 'abstract';
export const GALLERY_TAGS: [GalleryTag | 'all' | 'moving', string][] = [
  ['all', 'همه'], ['moving', 'متحرک'], ['photo', 'عکس'], ['art', 'تصویرسازی'], ['abstract', 'انتزاعی'], ['space', 'فضا'], ['nature', 'طبیعت'], ['calm', 'آرام و ساده'], ['color', 'رنگی و شاد'], ['dark', 'تیره و متمرکز'], ['live', 'با موس زنده می‌شود'],
];

export interface GalleryItem {
  id: string;
  name: string;
  line: string;
  tags: GalleryTag[];
  bg: Partial<Background>;
  /** CSS preview class when there is no rendered thumbnail */
  preview?: string;
  /** made by Ora's developer */
  by?: string;
  /** a still picture from a freely licensed collection, downloaded on first use */
  photo?: { by: string; license: string; from: string; url: string };
}

const sh = (shader: string, dim = 0, fps: Background['fps'] = 30): Partial<Background> => ({ kind: 'shader', shader, dim, fps });

export const GALLERY: GalleryItem[] = [
  { id: 'blackhole', name: 'سیاه‌چاله', line: 'دیسک داغ و نوری که دور سیاهی خم می‌شود. موس را تکان بده تا کمی دنبالت بیاید.', tags: ['space', 'live'], bg: sh(S.SH_BLACKHOLE, 10), by: 'dev' },
  { id: 'gargantua', name: 'گارگانتوا', line: 'همان سیاه‌چاله، بزرگ‌تر و واقعی‌تر؛ پشت دیسک بالای سایه قوس می‌زند.', tags: ['space'], bg: sh(S.SH_GARGANTUA, 10), by: 'dev' },
  { id: 'nebula', name: 'سحابی', line: 'ابرهای بنفش و آبی در فضای عمیق، با ستاره‌هایی که چشمک می‌زنند.', tags: ['space', 'color'], bg: sh(S.SH_NEBULA, 10) },
  { id: 'starfield', name: 'آسمان پرستاره', line: 'ستاره‌هایی که آرام از کنارت رد می‌شوند. سبک و همیشگی.', tags: ['space', 'calm', 'dark'], bg: { kind: 'starfield', dim: 0 }, preview: 'pv-galaxy' },
  { id: 'galaxy', name: 'کهکشان مارپیچی', line: 'یک کهکشان سه‌بعدی که دور خودش می‌چرخد.', tags: ['space'], bg: { kind: 'scene', scene: 'galaxy', sceneColor: '#B9A4F0', dim: 0 }, preview: 'pv-galaxy' },
  { id: 'sunset', name: 'غروب دریا', line: 'خورشید روی افق و برقش روی موج‌ها. گرم و آرام.', tags: ['nature', 'color'], bg: sh(S.SH_OCEAN_SUNSET, 20) },
  { id: 'mountains', name: 'کوه‌ها در شامگاه', line: 'لایه‌های کوه، مه و اولین ستاره‌ها. موس عمق را جابه‌جا می‌کند.', tags: ['nature', 'calm', 'live'], bg: sh(S.SH_MOUNTAINS, 15) },
  { id: 'forest', name: 'مه جنگل', line: 'درخت‌های کاج در مه سبز صبح. برای روزهای کاری آرام.', tags: ['nature', 'calm'], bg: sh(S.SH_FOREST, 25) },
  { id: 'aurora', name: 'شفق قطبی', line: 'پرده‌های نور سبز و بنفش در آسمان شب.', tags: ['nature', 'color', 'space'], bg: { kind: 'scene', scene: 'aurora', sceneColor: '#8FD9C8', dim: 0 }, preview: 'pv-aurora' },
  { id: 'waves', name: 'موج‌های آرام', line: 'سطح آبی که نرم بالا و پایین می‌رود.', tags: ['nature', 'calm'], bg: { kind: 'scene', scene: 'waves', sceneColor: '#9FC7E8', dim: 0 }, preview: 'pv-waves' },
  { id: 'rain', name: 'شب بارانی', line: 'نورهای محو شهر پشت شیشه‌ی خیس. برای تمرکز شبانه.', tags: ['dark', 'calm'], bg: sh(S.SH_RAIN_CITY, 0) },
  { id: 'ripple', name: 'آب زیر دست', line: 'هر جا موس برود، آب موج برمی‌دارد و نور در عمقش می‌لرزد.', tags: ['live', 'nature'], bg: sh(S.SH_RIPPLE, 10) },
  { id: 'fireflies', name: 'کرم‌های شب‌تاب', line: 'نقطه‌های نورانی که آرام دنبال موس می‌آیند.', tags: ['live', 'dark', 'nature'], bg: sh(S.SH_FIREFLIES, 0) },
  { id: 'breath', name: 'نفس', line: 'سه رنگ نرم که آن‌قدر آرام جابه‌جا می‌شوند که فقط حسشان می‌کنی.', tags: ['calm'], bg: sh(S.SH_BREATH, 0, 24) },
  { id: 'sand', name: 'شن', line: 'رنگ گرم کاغذی با دانه‌ی ریز. تقریباً ساکن.', tags: ['calm'], bg: sh(S.SH_SAND, 0, 24) },
  { id: 'charcoal', name: 'زغالی', line: 'یک رنگ ساده و تیره. هیچ چیز حواست را پرت نمی‌کند.', tags: ['calm', 'dark'], bg: { kind: 'color', color: '#121419', dim: 0 } },
  { id: 'quiet', name: 'شب ساکت', line: 'تقریباً سیاه، با کمی حرکت در دوردست.', tags: ['dark', 'calm'], bg: sh(S.SH_QUIET, 0, 24) },
  { id: 'contour', name: 'نقشه‌ی ارتفاع', line: 'خطوط طلایی ظریف مثل نقشه‌ی کوه. موس زمین را بالا می‌آورد.', tags: ['dark', 'live'], bg: sh(S.SH_CONTOUR, 0) },
  { id: 'lava', name: 'لاوا', line: 'حباب‌های گرم که به هم می‌چسبند و جدا می‌شوند. موس هم یک حباب است.', tags: ['color', 'live'], bg: sh(S.SH_LAVA, 10) },
  { id: 'holo', name: 'هولوگرام', line: 'رنگ‌های صدفی که مثل پارچه موج برمی‌دارند.', tags: ['color'], bg: sh(S.SH_HOLO, 15) },
  { id: 'synth', name: 'سینت‌ویو', line: 'خورشید نئونی و زمین شطرنجی دهه‌ی هشتاد.', tags: ['color'], bg: sh(S.SH_SYNTH, 10) },
  { id: 'orbs', name: 'اجرام شناور', line: 'گوی‌های براق که در مه شناورند.', tags: ['color', 'calm'], bg: { kind: 'scene', scene: 'orbs', sceneColor: '#D9B77E', dim: 0 }, preview: 'pv-orbs' },
];

/** Pictures from the default wallpaper sets of elementary OS, Pop!_OS, KDE Plasma and GNOME — each
 *  one chosen by a design team and shipped to millions of desktops. Full files live in the Ora repo
 *  (server/public/wallpapers) and are fetched once, when picked. Credits: server/public/wallpapers/CREDITS.md */
export const PHOTO_ITEMS: GalleryItem[] = (PHOTOS as { id: string; name: string; tags: string[]; dim: number; by: string; license: string; from: string; url: string }[]).map((p) => ({
  id: p.id, name: p.name, line: '', tags: p.tags as GalleryTag[], bg: { kind: 'image', dim: p.dim },
  photo: { by: p.by, license: p.license, from: p.from, url: p.url },
}));
export const ALL_ITEMS: GalleryItem[] = [...GALLERY, ...PHOTO_ITEMS];

/** The prompt to give any AI chat: it asks a few questions, then writes a background Ora can run. */
export const AI_PROMPT = `تو طراح پس‌زمینه‌ی متحرک برای «اورآ» هستی؛ اورآ صفحه‌ی تب جدید مرورگر است که ساعت، کارها و یک جمله روی پس‌زمینه نشان می‌دهد.

کار تو دو مرحله دارد:

مرحله‌ی ۱: سلیقه‌ی من را بفهم. این سؤال‌ها را یکی‌یکی بپرس (هر بار یک سؤال، با ۳ تا ۵ گزینه‌ی کوتاه که بتوانم فقط عددش را بگویم، و همیشه «چیز دیگر» هم باشد):
۱. حال‌وهوا: آرام و ساکن، رؤیایی، پرانرژی، مرموز، گرم و خانگی؟
۲. موضوع: فضا، طبیعت (دریا، کوه، جنگل، باران…)، شهر، انتزاعی و هندسی، فقط رنگ؟
۳. رنگ‌ها: ۲ یا ۳ رنگی که دوست دارم، یا یک حس رنگی (طلایی گرم، آبی سرد، پاستلی، نئونی، سیاه‌وسفید)؟
۴. حرکت: تقریباً ساکن، خیلی آرام، زنده و روان؟
۵. واکنش به موس: نه، کمی (مثلاً عمق یا نور)، یا کاملاً (موج، ذره‌هایی که دنبال موس می‌آیند)؟
۶. روشنایی کلی: تیره، متوسط؟ (یادت باشد نوشته‌های اورآ سفیدند.)
اگر جواب‌هایم با هم نمی‌خواند، یک سؤال روشن‌کننده بپرس. بعد در دو خط بگو چه چیزی می‌خواهی بسازی و تأیید بگیر.

مرحله‌ی ۲: پس‌زمینه را بساز. خروجی فقط و فقط یک فایل کامل HTML در یک بلوک کد باشد، با این شرط‌ها:
- همه‌چیز داخل همان یک فایل؛ بدون عکس، فونت یا کتابخانه از اینترنت (اگر واقعاً لازم شد فقط از cdnjs یا jsdelivr).
- کل صفحه را بپوشاند (html و body بدون حاشیه، canvas تمام‌صفحه، بدون اسکرول) و با تغییر اندازه‌ی پنجره درست شود.
- سبک باشد: یک canvas با WebGL یا 2D، حداکثر ۳۰ فریم در ثانیه، بدون حلقه‌های سنگین؛ روی لپ‌تاپ معمولی فن را به صدا درنیاورد. وقتی صفحه دیده نمی‌شود (document.hidden) انیمیشن را متوقف کند.
- اگر prefers-reduced-motion روشن بود، تقریباً ساکن بماند.
- وسط و پایین صفحه آرام و نسبتاً تیره باشد تا کارت‌ها و نوشته‌های سفید روی آن خوانا بمانند؛ هیچ متن، لوگو یا دکمه‌ای روی خود پس‌زمینه نگذار.
- کلیک لازم نداشته باشد (کلیک به پس‌زمینه نمی‌رسد)؛ فقط حرکت موس (mousemove یا pointermove) را می‌تواند بخواند.
- بالای کد در یک کامنت کوتاه بنویس چه ساختی و کدام عدد را برای تغییر رنگ، سرعت یا تراکم عوض کنم.

بعد از کد، در یک خط بگو: «در اورآ، پایین گالری پس‌زمینه، کد را بچسبان و اجرا را بزن.» و بپرس می‌خواهم چیزی را عوض کنی یا نه.

از سؤال ۱ شروع کن.`;
