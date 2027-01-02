// Movements of a finger: a page that is turned sideways like a sheet of paper, and a panel that is pulled down to close it.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, EDGE = 22;   // the edges belong to the phone's own "back"
const at = e => e.changedTouches[0];
let leaf = null;   // the sheet of paper that is being turned
function drop(l = leaf) { if (!l) return; l.el.remove(); l.page.style.minHeight = ''; if (leaf === l) leaf = null; }

/**
 * area: where the finger may move. page: what turns. can(n): is there a next (1) or previous (-1) page?
 * turn(n): goes there and draws it. scroller: goes back to its top with every page. skip: a selector where a finger does nothing.
 * Returns go(n, turn), the same movement for a button.
 */
export function pager({ area, page, can = () => true, turn, done = () => { }, scroller, skip, left = null }) {
  // What is on the page moves onto a loose sheet above it, so the page below is free for its neighbour.
  function lift() {
    drop();
    const r = page.getBoundingClientRect(), a = area.getBoundingClientRect(), inner = page.cloneNode(false), el = document.createElement('div'), l = left ?? r.left - a.left;
    inner.removeAttribute('id'); inner.append(...page.childNodes); el.className = 'leaf'; el.ariaHidden = 'true'; el.append(inner);
    el.style.cssText = `left:${r.left - l}px;top:${r.top}px;width:${r.width + l + a.right - r.right}px;min-height:${r.height}px;padding:0 ${a.right - r.right}px 0 ${l}px`;
    page.style.minHeight = r.height + 'px'; area.append(el); leaf = { el, page, top: scroller?.scrollTop };
    if (scroller) scroller.scrollTop = 0;
    return leaf;
  }
  function fly(l, n) {
    done(); if (still()) return drop(l);
    l.el.offsetWidth; l.el.style.transition = 'transform .28s ease-out,opacity .28s ease-in'; l.el.style.transform = `translateX(${-n * 108}%) rotate(${-n * 4}deg)`; l.el.style.opacity = .4;
    setTimeout(drop, 280, l);
  }
  const go = (n, f = () => turn(n)) => { const l = lift(); f(); fly(l, n); };

  let g = null;   // the movement under the finger: {x, from, y, t, n, dx, leaf}
  function end(ok) {
    const me = g; g = null; if (!me?.n) return;
    if (!me.leaf) { page.style.transition = 'transform .2s'; page.style.transform = ''; setTimeout(() => { page.style.transition = ''; }, 200); return; }
    if (ok) return fly(me.leaf, me.n);
    const l = me.leaf, back = turn(-me.n); l.el.style.transition = 'transform .2s'; l.el.style.transform = '';
    setTimeout(async () => { await back; if (leaf !== l) return; l.page.style.minHeight = ''; if (scroller) scroller.scrollTop = l.top; drop(l); }, still() ? 0 : 200);
  }
  area.addEventListener('touchstart', e => {
    if (g) end(false);
    const p = at(e); if (e.touches.length > 1 || p.clientX < EDGE || p.clientX > innerWidth - EDGE || skip && e.target.closest(skip)) return;
    g = { x: p.clientX, from: p.clientX, y: p.clientY, t: e.timeStamp, n: 0, dx: 0 };
  }, { passive: true });
  area.addEventListener('touchmove', e => {
    if (!g) return; if (e.touches.length > 1) return end(false);
    const p = at(e), dx = p.clientX - g.x, dy = p.clientY - g.y;
    if (!g.n) {
      if (Math.hypot(dx, dy) < 9) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) { g = null; return; }   // she is scrolling
      g.n = dx < 0 ? 1 : -1; g.x += dx;
      if (can(g.n)) { g.leaf = lift(); turn(g.n); }
    }
    if (e.cancelable) e.preventDefault();
    const d = g.n > 0 ? Math.min(0, p.clientX - g.x) : Math.max(0, p.clientX - g.x); g.dx = Math.max(0, (g.from - p.clientX) * g.n);
    if (g.leaf) g.leaf.el.style.transform = `translateX(${d}px) rotate(${d * .01}deg)`; else page.style.transform = `translateX(${d * .2}px)`;
  }, { passive: false });
  area.addEventListener('touchend', e => {
    if (!g?.n) { g = null; return; }
    if (e.cancelable) e.preventDefault();
    const d = g.dx; end(d > innerWidth * .25 || d > 24 && d / Math.max(1, e.timeStamp - g.t) > .25);
  }, { passive: false });
  area.addEventListener('touchcancel', () => end(false));
  return go;
}

/** A panel that came from below goes back down with the finger. close() may refuse by returning false. */
export function pull(panel, close, atTop = () => panel.scrollTop <= 0) {
  let g = null;
  const back = () => { panel.style.transition = 'transform .2s'; panel.style.transform = ''; setTimeout(() => { panel.style.transition = ''; }, 200); };
  panel.addEventListener('touchstart', e => { if (g?.on) back(); g = e.touches.length > 1 || !atTop() ? null : { x: at(e).clientX, y: at(e).clientY, t: e.timeStamp, on: false, d: 0 }; }, { passive: true });
  panel.addEventListener('touchmove', e => {
    if (!g) return; const p = at(e), dx = p.clientX - g.x, dy = p.clientY - g.y;
    if (e.touches.length > 1) { if (g.on) back(); g = null; return; }
    if (!g.on) {
      if (dy <= 0 || Math.abs(dx) > dy) { if (Math.hypot(dx, dy) > 4) g = null; return; }
      if (e.cancelable) e.preventDefault(); else { g = null; return; }   // the phone is already scrolling
      if (dy < 9) return; g.on = true; g.y += dy; g.t = e.timeStamp; document.activeElement?.matches('input,textarea') && panel.contains(document.activeElement) && document.activeElement.blur();
    }
    if (e.cancelable) e.preventDefault();
    g.d = Math.max(0, p.clientY - g.y); panel.style.transform = `translateY(${g.d}px)`;
  }, { passive: false });
  panel.addEventListener('touchend', e => {
    const me = g; g = null; if (!me?.on) return; if (e.cancelable) e.preventDefault();
    if (me.d < 110 && !(me.d > 24 && me.d / Math.max(1, e.timeStamp - me.t) > .5) || close(true) === false) return back();
    panel.style.transition = 'transform .18s ease-in'; panel.style.transform = 'translateY(100%)';
    setTimeout(() => { close(); panel.style.transition = panel.style.transform = ''; }, still() ? 0 : 180);
  }, { passive: false });
  panel.addEventListener('touchcancel', () => { if (g?.on) back(); g = null; });
}
