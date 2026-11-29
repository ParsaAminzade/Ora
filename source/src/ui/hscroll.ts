// Rows that scroll sideways (chips, tabs): the mouse wheel moves them sideways, and they can be
// dragged like on a phone. Edges fade where there is more to see, so it is clear the row goes on.
// Use: <div ref={hscroll} className="…">.
const wired = new WeakSet<HTMLElement>();

function edges(el: HTMLElement) {
  const max = el.scrollWidth - el.clientWidth;
  const pos = Math.abs(el.scrollLeft); // RTL rows report negative scrollLeft in Chrome
  el.classList.toggle('hs-more-start', max > 2 && pos > 2);
  el.classList.toggle('hs-more-end', max > 2 && pos < max - 2);
}

export function hscroll(el: HTMLElement | null) {
  if (!el || wired.has(el)) return;
  wired.add(el);
  el.classList.add('hs');
  const rtl = getComputedStyle(el).direction === 'rtl';

  el.addEventListener('wheel', (e) => {
    if (el.scrollWidth <= el.clientWidth + 1) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!d) return;
    const max = el.scrollWidth - el.clientWidth, pos = Math.abs(el.scrollLeft);
    const fwd = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? (rtl ? -d : d) > 0 : d > 0;
    // at the end of the row, let the page scroll on instead of trapping the wheel
    if ((fwd && pos >= max - 1) || (!fwd && pos <= 1)) return;
    e.preventDefault();
    el.scrollBy({ left: Math.abs(e.deltaX) > Math.abs(e.deltaY) ? d : rtl ? -d : d, behavior: e.deltaMode === 0 && Math.abs(d) < 40 ? 'auto' : 'smooth' });
  }, { passive: false });

  let start: { x: number; left: number; moved: boolean; id: number } | null = null;
  let blockClickUntil = 0;
  // a drag is not a click on the chip under the mouse
  el.addEventListener('click', (c) => { if (Date.now() < blockClickUntil) { c.preventDefault(); c.stopPropagation(); } }, { capture: true });
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    start = { x: e.clientX, left: el.scrollLeft, moved: false, id: e.pointerId };
  });
  el.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    if (!start.moved && Math.abs(dx) < 6) return;
    if (!start.moved) { start.moved = true; el.setPointerCapture(e.pointerId); el.classList.add('hs-drag'); }
    el.scrollLeft = start.left - dx;
  });
  const end = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const dragged = start.moved;
    start = null;
    el.classList.remove('hs-drag');
    if (dragged) blockClickUntil = Date.now() + 80;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  el.addEventListener('scroll', () => edges(el), { passive: true });
  new ResizeObserver(() => edges(el)).observe(el);
  edges(el);
}
