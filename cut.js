// Cuts the tapped object out of a photo, on the phone itself. The photo is never uploaded.
let loading = null;

async function load() {
  const { InteractiveSegmenter } = await import('./vendor/vision_bundle.mjs');
  const at = p => new URL('vendor/' + p, import.meta.url).href;
  return InteractiveSegmenter.createFromOptions(
    { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') },
    // A canvas from the page: some WebKit versions cannot draw WebGL on the off-screen one MediaPipe picks itself.
    { canvas: document.createElement('canvas'), baseOptions: { modelAssetPath: at('magic_touch.tflite'), delegate: 'CPU' }, outputConfidenceMasks: true, outputCategoryMask: false });
}
export const ready = () => loading ??= load().catch(e => { loading = null; throw e; });

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Keeps only the blob under the tap (or the biggest one), so specks elsewhere disappear.
function mainBlob(conf, w, h, x, y) {
  const label = new Int32Array(w * h), stack = new Int32Array(w * h), size = [0];
  for (let s = 0; s < label.length; s++) {
    if (label[s] || conf[s] < .5) continue;
    const id = size.length; let top = 0, n = 0;
    stack[top++] = s; label[s] = id;
    while (top) {
      const p = stack[--top], px = p % w; n++;
      for (const q of [px ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w])
        if (q >= 0 && q < label.length && !label[q] && conf[q] >= .5) { label[q] = id; stack[top++] = q; }
    }
    size.push(n);
  }
  if (size.length < 2) return null;
  const tapped = label[Math.min(h - 1, Math.floor(y * h)) * w + Math.min(w - 1, Math.floor(x * w))];
  const id = tapped || size.indexOf(Math.max(...size));
  return size[id] < w * h * .004 ? null : { label, id };
}

/** photo: a canvas. x, y: the tap, 0 to 1. Returns a canvas with a white sticker edge, or null if nothing was found. */
export async function cut(photo, x, y, max = 400) {
  const seg = await ready();
  const out = seg.segment(photo, { keypoint: { x, y } });
  const mask = out.confidenceMasks[0], w = mask.width, h = mask.height, conf = mask.getAsFloat32Array().slice();
  out.close();
  const blob = mainBlob(conf, w, h, x, y);
  if (!blob) return null;

  const m = canvas(w, h), mg = m.getContext('2d'), px = mg.createImageData(w, h);
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < conf.length; i++) {
    // The soft rim just outside the blob is kept so the edge is smooth.
    const X = i % w, Y = (i / w) | 0;
    const near = blob.label[i] === blob.id || (conf[i] > .3 && conf[i] < .5 &&
      ((X && blob.label[i - 1] === blob.id) || (X < w - 1 && blob.label[i + 1] === blob.id) || blob.label[i - w] === blob.id || blob.label[i + w] === blob.id));
    if (!near) continue;
    px.data[i * 4 + 3] = Math.min(255, Math.max(0, (conf[i] - .3) / .4 * 255));
    if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
  }
  mg.putImageData(px, 0, 0);

  const sx = photo.width / w, sy = photo.height / h, bw = (x1 - x0 + 1) * sx, bh = (y1 - y0 + 1) * sy;
  const edge = Math.round(max * .028), k = Math.min((max - 2 * edge) / Math.max(bw, bh), 1), W = Math.round(bw * k), H = Math.round(bh * k);
  const obj = canvas(W, H), og = obj.getContext('2d');
  og.imageSmoothingQuality = 'high';
  og.drawImage(m, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, W, H);
  const white = canvas(W, H), wg = white.getContext('2d');
  wg.drawImage(obj, 0, 0); wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, W, H);
  og.globalCompositeOperation = 'source-in';
  og.drawImage(photo, x0 * sx, y0 * sy, bw, bh, 0, 0, W, H);

  const res = canvas(W + 2 * edge, H + 2 * edge), g = res.getContext('2d');
  for (let a = 0; a < 24; a++) g.drawImage(white, edge + Math.cos(a * Math.PI / 12) * edge * .92, edge + Math.sin(a * Math.PI / 12) * edge * .92);
  g.drawImage(obj, edge, edge);
  return res;
}
