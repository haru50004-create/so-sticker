// Draws a month of stickers as one picture. Made on the phone, nothing is uploaded.
const INK = '#54352f', W = 1080;
const load = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
const shadow = (g, on) => { g.shadowColor = on ? '#54352f55' : 'transparent'; g.shadowBlur = on ? 10 : 0; g.shadowOffsetY = on ? 5 : 0; };

/** The largest cell that fits n stickers. tall = cell height / cell width. */
export function fit(n, w, h, tall, max = 330) {
  let best = { size: 0 };
  for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), size = Math.min(w / cols, h / rows / tall, max); if (size > best.size) best = { cols, rows, size }; }
  return best;
}
function lines(g, text, w) {
  const out = ['']; for (const x of text.split(' ')) { const s = (out.at(-1) + ' ' + x).trim(); if (g.measureText(s).width > w && out.at(-1)) out.push(x); else out[out.length - 1] = s; }
  return out;
}

/** items: [{picture(), cut, drawing, color, rot, amount}], amount only when it should be shown. Returns a JPEG blob. */
export async function album({ title, count, say, app, face, items }) {
  const tall = items.some(i => i.amount) ? 1.24 : 1, head = 340, foot = 80, pad = 44, area = h => fit(items.length, W - 2 * pad, h - head - foot - 40, tall);
  let H = 1350, c = area(H); if (c.size < 200) c = area(H = 1920);
  await Promise.all(['700 60px Mali', '800 40px Nunito', '600 40px Nunito'].map(f => document.fonts.load(f, title + say + app + '0₫'))).catch(() => { });
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff8e8'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#f0e2c4'; for (let y = 24; y < H; y += 48) for (let x = 24; x < W; x += 48) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }

  g.fillStyle = '#ffc9d6'; box(g, 0, -60, W, head + 60, 60); g.fill();
  const ma = await load(face), k = Math.min(270 / ma.naturalWidth, 290 / ma.naturalHeight);
  g.drawImage(ma, 40 + (270 - ma.naturalWidth * k) / 2, head - 10 - ma.naturalHeight * k, ma.naturalWidth * k, ma.naturalHeight * k);
  const font = (w, s, f) => { g.font = `${w} ${s}px ${f}, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`; };
  g.fillStyle = INK; g.textBaseline = 'alphabetic'; font(700, 60, 'Mali'); g.fillText(title, 340, 92, 700);
  font(800, 36, 'Nunito'); g.fillText(count, 340, 144, 700);
  font(700, 34, 'Mali'); const talk = lines(g, say, 620).slice(0, 2), bh = 44 + talk.length * 46;
  g.fillStyle = '#fffdf8'; box(g, 340, 172, 690, bh, 34); g.fill(); g.beginPath(); g.moveTo(344, 172 + bh - 58); g.lineTo(318, 172 + bh - 34); g.lineTo(344, 172 + bh - 28); g.fill();
  g.fillStyle = INK; talk.forEach((l, i) => g.fillText(l, 372, 172 + 56 + i * 46));

  const s = c.size, top = head + 20 + (H - head - foot - 40 - c.rows * s * tall) / 2;
  for (let i = 0; i < items.length; i++) {
    const it = items[i], row = Math.floor(i / c.cols), inRow = Math.min(c.cols, items.length - row * c.cols);
    const x = W / 2 + (i % c.cols - (inRow - 1) / 2) * s, y = top + row * s * tall + s / 2, d = s * .9;
    let src = null; try { src = await it.picture(); } catch { }
    g.save(); g.translate(x, y); g.rotate(it.rot * 1.5 * Math.PI / 180);
    try {
      if (src) {
        const im = await load(src); shadow(g, true);
        if (it.cut) { const f = d / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * f, h = im.naturalHeight * f; g.drawImage(im, -w / 2, -h / 2, w, h); }
        else {
          const q = d * .92, e = q * .05; g.fillStyle = '#fff'; box(g, -q / 2, -q / 2, q, q, q * .16); g.fill(); shadow(g, false);
          box(g, -q / 2 + e, -q / 2 + e, q - 2 * e, q - 2 * e, q * .12); g.clip(); g.drawImage(im, -q / 2 + e, -q / 2 + e, q - 2 * e, q - 2 * e);
        }
      } else {
        const im = await load('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64">${it.drawing}</svg>`));
        const r = d * .43; shadow(g, true); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); shadow(g, false);
        g.fillStyle = it.color; g.beginPath(); g.arc(0, 0, r * .92, 0, 7); g.fill(); g.drawImage(im, -r * .72, -r * .72, r * 1.44, r * 1.44);
      }
    } finally { g.restore(); }
    if (it.amount) {
      const z = Math.max(18, Math.min(34, s * .15)); font(800, z, 'Nunito'); const w = g.measureText(it.amount).width + z, h = z * 1.35, ty = y + s * .5;
      g.fillStyle = it.color; box(g, x - w / 2, ty, w, h, h * .3); g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(it.amount, x, ty + z * 1.02); g.textAlign = 'start';
    }
  }
  g.fillStyle = '#8a655c'; font(700, 30, 'Mali'); g.textAlign = 'center'; g.fillText(app, W / 2, H - 34);
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('no picture')), 'image/jpeg', .92));
}
