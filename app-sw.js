// Ora web app: works offline. Everything the app needs is cached at install; a new version is
// fetched in the background and takes over when you tap «بارگذاری دوباره» (or on the next start).
const VERSION = '62ed301f4f4b';
const FILES = ["./","./app.webmanifest","./assets/ai-Bdw1Ef3T.js","./assets/animesky-A6804GRJ.jpg","./assets/aurora-DKenGRIp.jpg","./assets/blackhole-CRHAdmdS.jpg","./assets/bokeh-DrbS6dbr.jpg","./assets/breath-CywnAuFP.jpg","./assets/breathe-6wqI_lW1.jpg","./assets/candle-CHVF8ZbH.jpg","./assets/catppuccin-BJ32Bkc7.jpg","./assets/cinema-_ixgrDjZ.jpg","./assets/coderain-D49BzCk4.jpg","./assets/contour-BpWWKPZs.jpg","./assets/cybercity-E0gaC4Tl.jpg","./assets/dates-KBkGdMio.js","./assets/db-BepsHdCD.js","./assets/el-a-large-body-of-water-surrounded-by-moun-Cw8PZ4Qq.webp","./assets/el-a-trail-of-footprints-in-the-sand-Dvb6A7mY.webp","./assets/el-ashim-dsilva-BPHpWVZ8.webp","./assets/el-canazei-granite-ridges-7xoRFPf0.webp","./assets/el-martin-adams-B9mtBCN2.webp","./assets/el-morskie-oko-BFfnwRAx.webp","./assets/el-nattu-adnan-BiHxVqjl.webp","./assets/el-odin-Cag6YZTH.webp","./assets/el-odin-dark-DtFFrJam.webp","./assets/el-photo-of-valley-BnPXdvRP.webp","./assets/el-snow-capped-mountain-CDWq_RJ5.webp","./assets/el-sunset-by-the-pier-BY-YKR-M.webp","./assets/el-tj-holowaychuk-lneebZ-r.webp","./assets/en-meanings-BvWvSPdf.js","./assets/filmstrip-CVtHEGGN.jpg","./assets/fireflies-i2UB8SiH.jpg","./assets/fluid-BzfynLZP.jpg","./assets/forest-ZWDebgQM.jpg","./assets/galaxy-C29u8-sv.jpg","./assets/gargantua-C_Jls1cu.jpg","./assets/girih-B6aQSFA-.jpg","./assets/girihyazd-Cl92uwhW.jpg","./assets/gn-adwaita-CUkAmKSB.webp","./assets/gn-amber-BeWiD56s.webp","./assets/gn-blendpills-B2igW6yI.webp","./assets/gn-corner-B9MEawmb.webp","./assets/gn-curvaturingster-CSFgYNQ0.webp","./assets/gn-curvy-C61wzCRw.webp","./assets/gn-fold-CoeNJiEN.webp","./assets/gn-glass-chip-B2J-orGk.webp","./assets/gn-glass-stripes-C-i5nHlx.webp","./assets/gn-pills-QZgp-zXV.webp","./assets/gn-pixel-pusher-CrwjHN_K.webp","./assets/gn-progressive-trout-DepM6iT7.webp","./assets/gn-sheet-C1nz9Sbs.webp","./assets/gramophone-DWRhsUAZ.jpg","./assets/gruvbox-ChmgHD3u.jpg","./assets/highlands-DFpMfb4B.jpg","./assets/holo-Ce-Jc_og.jpg","./assets/index-BD8a2zmT.css","./assets/index-BfIby2-Y.js","./assets/ink-D4eJj1Ao.jpg","./assets/kde-altai-BuiCX-4K.webp","./assets/kde-autumn-BPrRKMb3.webp","./assets/kde-bythewater-BK1aSw7d.webp","./assets/kde-canopee-SAwMO6v4.webp","./assets/kde-cascade-DfZKd6T3.webp","./assets/kde-cluster-Dc5QU2DN.webp","./assets/kde-coast-DmVSij52.webp","./assets/kde-coldripple-D_jcMkAG.webp","./assets/kde-darkesthour-DsgDmBmZ.webp","./assets/kde-elarun-DnAfq6dY.webp","./assets/kde-eveningglow-b3M7FQnF.webp","./assets/kde-fallenleaf-Cl4YVFer.webp","./assets/kde-flow-C7THuPhj.webp","./assets/kde-grey-BpAc3fPy.webp","./assets/kde-honeywave-CBNUwTEx.webp","./assets/kde-icecold-DQgf44i3.webp","./assets/kde-kay-CASxWxOh.webp","./assets/kde-kite-Cx-qpRdc.webp","./assets/kde-kokkini-BHY-0VgI.webp","./assets/kde-milkyway-DkUIv-A7.webp","./assets/kde-mountain-Co6sESOa.webp","./assets/kde-nexus-DAQwdWOR.webp","./assets/kde-nuvole-CD-AhF6Y.webp","./assets/kde-onestandsout-DTsOa3QC.webp","./assets/kde-opal-ChWNQoF0.webp","./assets/kde-orionids-DzKnnF1t.webp","./assets/kde-pastelhills-Cg1TwZ8g.webp","./assets/kde-patak-MWLsEurL.webp","./assets/kde-path-r_HhXeHl.webp","./assets/kde-safelanding-CTGEZHLS.webp","./assets/kde-scarlettree-CsuKgO8j.webp","./assets/kde-shell-tmbOLRId.webp","./assets/kde-sub-arctic-C4KHedFT.webp","./assets/kde-summer_1am-Bt7zHgdv.webp","./assets/kde-volna-Dae2Z3Xy.webp","./assets/kde-waterfall-CVvGYFns.webp","./assets/lava-DD7-WSZk.jpg","./assets/life-CXl_DeSC.jpg","./assets/lofiwindow-BnDVk3zD.jpg","./assets/markdown-CLEEhsSJ.js","./assets/markdown-VvdwByQe.css","./assets/meanings-Dgtu1YaX.js","./assets/mountains-DMlI5yAc.jpg","./assets/nebula-DPVu40_-.jpg","./assets/neontunnel-BYRrx7W8.jpg","./assets/network-BdeViHNJ.jpg","./assets/noir-CDzjDI8N.jpg","./assets/nord-1ed2LfaP.jpg","./assets/nova-sentences-SniQAX_-.js","./assets/orbs-CLYn26VW.jpg","./assets/pdf-EX3KQX08.js","./assets/pdf.worker.min-CjEcRF4W.mjs","./assets/pdf.worker.min-DI4FfYVf.js","./assets/piano-CKcvzR8X.jpg","./assets/pixelspace-BJU5Ll82.jpg","./assets/pixelsunset-AUr-xWie.jpg","./assets/planner-B2WeSu31.js","./assets/pop-ahmadreza-sajadi-10140-edit-D0Qka7GW.webp","./assets/pop-benjamin-voros-250200-VSac3IVu.webp","./assets/pop-ferdinand-stohr-149422-DDdUI_mu.webp","./assets/pop-galen-crout-175291-aiy4mEEB.webp","./assets/pop-jad-limcaco-183877-DP6QrAGG.webp","./assets/pop-jake-hills-36605-CYryvSsG.webp","./assets/pop-jared-evans-119758-mPkaUxpb.webp","./assets/pop-jasper-van-der-meij-97274-edit-Dwj_gSUz.webp","./assets/pop-kate-hazen-fractal-mountains-DsHBLM9z.webp","./assets/pop-kate-hazen-mort1mer-C4wg5uiT.webp","./assets/pop-kate-hazen-pop-space-DsBW7sFw.webp","./assets/pop-nasa-45068-BXKHP8xY.webp","./assets/pop-nasa-53884-CyRHi11y.webp","./assets/pop-nasa-89125-78DMJuxM.webp","./assets/pop-nasa-89127-DNMkqwdk.webp","./assets/pop-ng-32703-DIOIegut.webp","./assets/pop-nick-nazzaro-bedroom-DcXHNMrf.webp","./assets/pop-nick-nazzaro-desert-CCdFWPsU.webp","./assets/pop-nick-nazzaro-ice-cave-Cxips2Ft.webp","./assets/pop-nick-nazzaro-jungle-green-C9lMGuvu.webp","./assets/pop-nick-nazzaro-jungle-red-CrW8tZXQ.webp","./assets/pop-nick-nazzaro-space-blue-B7oCvjvz.webp","./assets/pop-nick-nazzaro-space-red-DdQ2IrWs.webp","./assets/pop-nick-nazzaro-underwater-xgwT0rmq.webp","./assets/pop-ricardo-gomez-angel-180819-blue-DRZ9Eb3F.webp","./assets/pop-sean-afnan-244576-_54w6wxM.webp","./assets/pop-spacex-81773-CE5NGwo7.webp","./assets/pop-tim-mccartney-39907-BA5dp219.webp","./assets/pop-tony-webster-97532-De-urGap.webp","./assets/preload-helper-uBIymjUX.js","./assets/projector-BnvNIca7.jpg","./assets/pwa-mf56G3oM.js","./assets/quiet-Cpp4FA11.jpg","./assets/rain-rYKOsq9U.jpg","./assets/recurrence-Cu1sNjmU.js","./assets/ripple-DZh1Kb9G.jpg","./assets/sand-Km5mtG1G.jpg","./assets/schedule-rX7RGlPo.js","./assets/shamseh-QwPAqewf.jpg","./assets/soundwave-Cx3ic-Ut.jpg","./assets/starfield-C0WTY0gZ.jpg","./assets/state-DfsjitZS.js","./assets/sunset-DiFDJ26z.jpg","./assets/synth-Bwb5uXg7.jpg","./assets/taskparse-D2Ujux3e.js","./assets/terminal-BWYoFLrH.jpg","./assets/three-5LhMQ2va.js","./assets/vinyl-C7bYLKK8.jpg","./assets/waves-5DfxWVCR.jpg","./bgframe.html","./icons/128.png","./icons/app-192.png","./icons/app-512.png","./icons/apple-180.png","./icons/maskable-512.png","./index.html","./sandbox.html"];
const CACHE = `ora-${VERSION}`;

self.addEventListener('install', (e) => {
  // Some hosts answer index.html with a redirect to the folder (Cloudflare does). A redirected
  // response cannot be served for a page load, so store a clean copy of each file instead.
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(async (f) => {
      const res = await fetch(f, { cache: 'reload' });
      if (!res.ok) throw new Error(`${f}: ${res.status}`);
      await c.put(f, res.redirected ? new Response(await res.blob(), { status: 200, headers: res.headers }) : res);
    }));
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ora-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'skip-waiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // only this app's own files; the API, weather, poetry etc. always go to the network
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL('./', location).pathname)) return;
  if (url.pathname.includes('/api/')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const isPage = e.request.mode === 'navigate';
    const hit = await cache.match(isPage ? './index.html' : e.request, { ignoreSearch: isPage });
    if (hit) return hit;
    try {
      const res = await fetch(e.request);
      // fonts and other files not cached at install are kept once used, for offline next time
      if (res.ok && !isPage) cache.put(e.request, res.clone()).catch(() => {});
      return res;
    } catch { return (await cache.match('./index.html')) ?? Response.error(); }
  })());
});

// Task reminders from the Ora server (Web Push). The browser opens the sealed message for us;
// the server never could. Buttons: «شروع» opens Ora, «۱۵ دقیقه بعد» asks the server to send the
// same sealed reminder again in 15 minutes.
self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { t: e.data ? e.data.text() : 'اورآ' }; }
  e.waitUntil(self.registration.showNotification(m.t || 'اورآ', {
    body: m.b || '',
    tag: m.id || 'ora',
    renotify: true,
    dir: 'rtl',
    lang: 'fa',
    icon: './icons/app-192.png',
    badge: './icons/app-192.png',
    data: { id: m.id, s: m.s },
    actions: [{ action: 'start', title: 'شروع' }, { action: 'later', title: '۱۵ دقیقه بعد' }],
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  if (e.action === 'later' && d.id && d.s) {
    e.waitUntil((async () => {
      const sub = await self.registration.pushManager.getSubscription();
      if (sub) await fetch(`${d.s}/api/push/snooze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint, id: d.id, minutes: 15 }) }).catch(() => {});
    })());
    return;
  }
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (all.length) return all[0].focus();
    return self.clients.openWindow('./');
  })());
});
