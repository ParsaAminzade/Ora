// «گالری پس‌زمینه»: ready backgrounds for every taste, one tap to try, one tap to go back.
// Shader thumbnails are rendered once at build time (scripts/gallery-thumbs.mjs) into
// src/assets/gallery/<id>.jpg; the 3D scenes use their CSS previews.
import type { Background } from './state';
import * as S from '../bg/gallery-shaders';
import PHOTOS from '../data/bg-photos.json';
import FLUID from '../bg/html/fluid.html?raw';
import LIFE from '../bg/html/life.html?raw';
import GRAMOPHONE from '../bg/html/gramophone.html?raw';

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
  /** a ready HTML page (stored as your own background when picked) */
  html?: string;
  /** credit for something made by others */
  credit?: string;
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
  // --- for people who code
  { id: 'coderain', name: 'باران کد', line: 'ستون‌های کاراکتر سبز که آرام پایین می‌ریزند.', tags: ['dark'], bg: sh(S.SH_CODERAIN, 0) },
  { id: 'terminal', name: 'ترمینال', line: 'صفحه‌ی سبز قدیمی، خط‌های کد و مکان‌نمایی که چشمک می‌زند.', tags: ['dark'], bg: sh(S.SH_TERMINAL, 0) },
  { id: 'network', name: 'شبکه', line: 'نقطه‌هایی که به نزدیک‌ترهایشان وصل‌اند؛ نزدیک موس روشن‌تر می‌شوند.', tags: ['dark', 'live'], bg: sh(S.SH_NETWORK, 0) },
  { id: 'life', name: 'بازی زندگی', line: 'بازی زندگی کانوی: سلول‌ها به دنیا می‌آیند و می‌میرند. موس سلول تازه می‌کارد.', tags: ['dark', 'live'], bg: { kind: 'html', dim: 0 }, html: LIFE },
  // --- for gamers
  { id: 'pixelsunset', name: 'غروب پیکسلی', line: 'منظره‌ی ۸ بیتی با خورشید راه‌راه و رنگ‌های محدود.', tags: ['color'], bg: sh(S.SH_PIXEL_SUNSET, 10) },
  { id: 'neontunnel', name: 'تونل نئون', line: 'حلقه‌های صورتی و آبی که از کنارت رد می‌شوند.', tags: ['color', 'live'], bg: sh(S.SH_NEON_TUNNEL, 15) },
  { id: 'pixelspace', name: 'فضای پیکسلی', line: 'سیاره‌ی حلقه‌دار و ستاره‌ها، مثل بازی‌های قدیمی.', tags: ['space', 'color'], bg: sh(S.SH_PIXEL_SPACE, 5) },
  // --- for film lovers
  { id: 'projector', name: 'نور پروژکتور', line: 'پرتو نور در سالن تاریک و غباری که در آن می‌رقصد.', tags: ['dark', 'calm'], bg: sh(S.SH_PROJECTOR, 0, 24) },
  { id: 'bokeh', name: 'بوکه', line: 'نورهای محو گرم، مثل پشت صحنه‌ی یک شب در فیلم.', tags: ['calm', 'color'], bg: sh(S.SH_BOKEH, 0) },
  { id: 'noir', name: 'نوآر', line: 'شب بارانی، سیاه‌وسفید و با دانه‌ی فیلم.', tags: ['dark'], bg: sh(S.SH_NOIR, 0, 24) },
  // --- for readers, writers, musicians, calm
  { id: 'candle', name: 'شمع', line: 'شعله‌ای کوچک در تاریکی که آرام می‌لرزد.', tags: ['dark', 'calm'], bg: sh(S.SH_CANDLE, 0, 24) },
  { id: 'ink', name: 'جوهر', line: 'ابرهای جوهر که آرام در آب باز می‌شوند.', tags: ['calm', 'dark'], bg: sh(S.SH_INK, 0, 24) },
  { id: 'soundwave', name: 'موج صدا', line: 'موج‌های نورانی که مثل یک ملودی بالا و پایین می‌روند.', tags: ['color'], bg: sh(S.SH_SOUNDWAVE, 0) },
  { id: 'breathe', name: 'نفس بکش', line: 'دایره‌ای که با ریتم دم (۴ ثانیه)، نگه داشتن (۴) و بازدم (۶) بزرگ و کوچک می‌شود.', tags: ['calm', 'dark'], bg: sh(S.SH_BREATHE, 0, 24) },
  { id: 'fluid', name: 'مایع رنگی', line: 'مایعی که با حرکت موس رنگ‌ها را می‌چرخاند و گاهی خودش موج برمی‌دارد.', tags: ['color', 'live'], bg: { kind: 'html', dim: 0 }, html: FLUID, credit: 'Pavel Dobryakov · MIT' },
  // --- from the research (see the 2.13.0 notes): the styles each kind of person keeps
  { id: 'animesky', name: 'آسمان انیمه‌ای', line: 'ابرهای بزرگ با سایه‌های تخت در غروب صورتی؛ همان آسمانی که در انیمه‌ها می‌بینی.', tags: ['color', 'calm'], bg: sh(S.SH_ANIME_SKY, 10, 24) },
  { id: 'girih', name: 'کاشی ایرانی', line: 'گره‌ی هشت‌پر با لاجوردی و فیروزه‌ای و خط‌های طلایی، مثل کاشی‌های اصفهان.', tags: ['color'], bg: sh(S.SH_GIRIH, 15, 24) },
  { id: 'gramophone', name: 'گرامافون', line: 'گرامافون قدیمی با صفحه‌ای که می‌چرخد و نت‌هایی که آرام بالا می‌روند.', tags: ['dark', 'calm'], bg: { kind: 'html', dim: 0 }, html: GRAMOPHONE },
  { id: 'piano', name: 'پیانو', line: 'کلیدهای پیانو از نزدیک در نور گرم؛ گاهی یک کلید خودش پایین می‌رود.', tags: ['dark', 'calm'], bg: sh(S.SH_PIANO, 0, 24) },
  { id: 'vinyl', name: 'صفحه‌ی گرامافون', line: 'شیارهای صفحه از نزدیک و برچسبی که با ۳۳ دور می‌چرخد.', tags: ['dark'], bg: sh(S.SH_VINYL, 0) },
  { id: 'cinema', name: 'سالن سینما', line: 'ردیف صندلی‌های قرمز از پشت و پرده‌ای که فیلم رویش پخش می‌شود.', tags: ['dark'], bg: sh(S.SH_CINEMA, 0, 24) },
  { id: 'filmstrip', name: 'نوار فیلم', line: 'یک حلقه‌ی فیلم ۳۵ میلی‌متری که آرام از کنارت رد می‌شود.', tags: ['dark'], bg: sh(S.SH_FILMSTRIP, 0, 24) },
  { id: 'girihyazd', name: 'کاشی یزد', line: 'ستاره‌ی دوازده‌پر با فیروزه‌ای و آجری.', tags: ['color'], bg: sh(S.SH_GIRIH_YAZD, 15, 24) },
  { id: 'shamseh', name: 'شمسه', line: 'نقش خورشیدی طلایی وسط لاجورد که خیلی آرام می‌چرخد.', tags: ['dark', 'calm'], bg: sh(S.SH_SHAMSEH, 0, 24) },
  { id: 'lofiwindow', name: 'پنجره‌ی بارانی', line: 'شب، شهر محو پشت شیشه و قطره‌هایی که سر می‌خورند. حال‌وهوای لوفای.', tags: ['calm', 'dark'], bg: sh(S.SH_LOFI_WINDOW, 0, 24) },
  { id: 'nord', name: 'نورد', line: 'کوه‌های مینیمال با رنگ‌های تم Nord؛ آبی یخی و خاکستری.', tags: ['calm', 'dark'], bg: sh(S.SH_NORD, 0, 24) },
  { id: 'gruvbox', name: 'گروباکس', line: 'کوه‌های مینیمال با رنگ‌های گرم و کهربایی تم Gruvbox.', tags: ['calm', 'dark'], bg: sh(S.SH_GRUVBOX, 0, 24) },
  { id: 'catppuccin', name: 'کتپوچین', line: 'کوه‌های مینیمال با رنگ‌های پاستلی تم Catppuccin.', tags: ['calm', 'color'], bg: sh(S.SH_CATPPUCCIN, 0, 24) },
  { id: 'highlands', name: 'ارتفاعات مه‌آلود', line: 'تپه‌های سبز در مه، مثل کوهستان‌های اسکاتلند.', tags: ['nature', 'calm'], bg: sh(S.SH_HIGHLANDS, 10, 24) },
  { id: 'cybercity', name: 'شهر سایبرپانک', line: 'آسمان‌خراش‌های نئونی در شب بارانی.', tags: ['color', 'dark'], bg: sh(S.SH_CYBER_CITY, 10) },
];

/** Pictures from the default wallpaper sets of elementary OS, Pop!_OS, KDE Plasma and GNOME — each
 *  one chosen by a design team and shipped to millions of desktops. Full files live in the Ora repo
 *  (server/public/wallpapers) and are fetched once, when picked. Credits: server/public/wallpapers/CREDITS.md */
export const PHOTO_ITEMS: GalleryItem[] = (PHOTOS as { id: string; name: string; tags: string[]; dim: number; by: string; license: string; from: string; url: string }[]).map((p) => ({
  id: p.id, name: p.name, line: '', tags: p.tags as GalleryTag[], bg: { kind: 'image', dim: p.dim },
  photo: { by: p.by, license: p.license, from: p.from, url: p.url },
}));
export const ALL_ITEMS: GalleryItem[] = [...GALLERY, ...PHOTO_ITEMS];

/** «برای تو اگر…». The groups come from what people actually keep on their screens:
 *  - a survey of 2,000 US adults (Talker Research, June 2026): family, partner, pets and own photos ≈ 47%,
 *    nature and landscapes 11%, defaults 10%, shows and films 5%;
 *  - the Wallpaper Engine catalogue by category: anime 3.8k, gaming 3.5k, fantasy 2.3k, landscape 1.5k,
 *    relaxing 1.3k, sci-fi 1.1k, abstract 0.5k, cyberpunk 0.2k, pixel art 0.1k, music 0.1k;
 *  - developer setups (r/unixporn and themed collections): Nord, Gruvbox, Catppuccin, monochrome, calm landscapes;
 *  - Pinterest Predicts 2026: misty highlands +465%, «poetcore» +175%, opalescent/celestial +115%;
 *  - for Ora's own (Iranian) audience: Persian tilework. */
export type Persona = 'nature' | 'anime' | 'gamer' | 'calm' | 'space' | 'dev' | 'reader' | 'iran' | 'film' | 'music';
export const PERSONAS: [Persona, string, string][] = [
  ['nature', 'طبیعت‌دوستی', '⛰'], ['anime', 'اهل انیمه‌ای', '🌸'], ['gamer', 'گیمری و فانتزی دوست داری', '🎮'], ['calm', 'دنبال آرامش و لوفای هستی', '☾'],
  ['space', 'عاشق فضا و علمی‌تخیلی هستی', '🪐'], ['dev', 'برنامه‌نویس و مینیمالی', '⌨'], ['reader', 'اهل کتاب و شعری', '📖'], ['iran', 'هنر ایرانی دوست داری', '✦'],
  ['film', 'اهل فیلمی', '🎬'], ['music', 'اهل موسیقی هستی', '♫'],
];
const PICKS: Record<Persona, string[]> = {
  nature: ['highlands', 'sunset', 'mountains', 'forest', 'waves', 'aurora', 'ripple', 'fireflies'],
  anime: ['animesky', 'pixelsunset', 'fireflies', 'aurora', 'lofiwindow', 'sunset', 'catppuccin', 'nebula'],
  gamer: ['cybercity', 'pixelsunset', 'pixelspace', 'neontunnel', 'synth', 'gargantua', 'blackhole', 'lava'],
  calm: ['lofiwindow', 'breathe', 'breath', 'rain', 'candle', 'waves', 'highlands', 'quiet', 'ink'],
  space: ['gargantua', 'blackhole', 'nebula', 'starfield', 'galaxy', 'pixelspace', 'holo', 'aurora'],
  dev: ['nord', 'gruvbox', 'catppuccin', 'coderain', 'terminal', 'network', 'life', 'contour', 'quiet', 'charcoal'],
  reader: ['candle', 'ink', 'lofiwindow', 'sand', 'forest', 'highlands', 'rain', 'quiet'],
  iran: ['girih', 'girihyazd', 'shamseh', 'candle', 'sand', 'sunset', 'ink'],
  film: ['cinema', 'filmstrip', 'projector', 'noir', 'bokeh', 'gargantua', 'cybercity', 'rain'],
  music: ['gramophone', 'piano', 'vinyl', 'soundwave', 'synth', 'lava', 'fluid', 'bokeh'],
};
const PICTURE_RULE: Record<Persona, (t: GalleryTag[]) => boolean> = {
  nature: (t) => t.includes('photo') && t.includes('nature'),
  anime: (t) => t.includes('art') && !t.includes('space'),
  gamer: (t) => t.includes('art') && (t.includes('space') || t.includes('color')),
  calm: (t) => t.includes('calm'),
  space: (t) => t.includes('space'),
  dev: (t) => t.includes('abstract') && t.includes('dark'),
  reader: (t) => t.includes('photo') && t.includes('nature') && t.includes('calm'),
  iran: (t) => t.includes('abstract') && t.includes('color') && !t.includes('dark'),
  film: (t) => t.includes('photo') && (t.includes('dark') || t.includes('space')),
  music: (t) => t.includes('abstract') && t.includes('color'),
};
export function forPersona(p: Persona): GalleryItem[] {
  const picked = PICKS[p].map((id) => ALL_ITEMS.find((x) => x.id === id)).filter((x): x is GalleryItem => !!x);
  return [...picked, ...PHOTO_ITEMS.filter((x) => PICTURE_RULE[p](x.tags) && !picked.includes(x))];
}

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
