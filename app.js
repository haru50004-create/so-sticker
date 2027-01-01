import { WORDS } from './words.js';
import { DRAWINGS } from './icons.js';
import { FACES, SPOKEN, VOICED, BUBBLES } from './ma.js';
import * as M from './money.js';
import * as db from './store.js';
import { cut, ready as cutter } from './cut.js';
import { album } from './album.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const PREVIEW = self !== top;                       // shown inside another page: starts with sample data
const HOME_APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const KINDS = ['food', 'drink', 'shop', 'wear', 'beauty', 'ride', 'fun', 'gift', 'other'];
const { digits } = M;
const today = () => M.iso(new Date());
const clock = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- words ---------- */
// Vietnamese (Korean in the sample preview), unless Korean was chosen in the settings or the app was opened with ?lang=ko.
// The Korean home-screen app starts with ?app=ko, which counts only until a language is chosen.
let lang = PREVIEW ? 'ko' : 'vi';
try {
  const q = new URLSearchParams(location.search), asked = q.get('lang');
  if (Object.hasOwn(WORDS, asked)) { localStorage.setItem('so-lang', asked); history.replaceState(null, '', location.pathname); }
  lang = localStorage.getItem('so-lang') || (q.get('app') === 'ko' ? 'ko' : lang);
} catch { }
if (!Object.hasOwn(WORDS, lang)) lang = 'vi';
const t = k => { const w = WORDS[lang][k]; return typeof w === 'string' ? w.replace('{u}', unit()) : w; };
const L = pair => pair[lang === 'ko' ? 1 : 0];
// The money of a diary is chosen once, when it is started: won in Korean, đồng in Vietnamese. It is saved with the records
// (S.cur, missing in older diaries, which are all in đồng), so another language never turns đồng into won.
const won = () => S ? S.cur === 'KRW' : lang === 'ko';
const unit = () => lang === 'ko' ? won() ? '원' : '동' : won() ? '₩' : '₫';
// Amounts: 65.000 ₫ and 65k in Vietnamese, 65,000원 and 6.5만 in Korean.
const num = n => lang === 'ko' ? M.num(n).replaceAll('.', ',') : M.num(n);
const money = n => num(n) + (lang === 'ko' ? '' : ' ') + unit();
const short = n => lang !== 'ko' ? M.short(n) : n < 1e4 ? num(n) : num(Math.floor(n / 1e4)) + (n < 1e6 && Math.floor(n % 1e4 / 1e3) ? '.' + Math.floor(n % 1e4 / 1e3) : '') + '만';
const dm = s => { const d = M.parse(s); return t('dm')(d.getDate(), d.getMonth() + 1); };
const dayName = n => n === 31 ? t('last31') : t('dayN')(n);

const firstDay = () => lang === 'ko' ? 0 : 1;   // Korean calendars start on Sunday, Vietnamese ones on Monday

/* ---------- small drawings ---------- */
const stroke = (d, w = 2.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  prev: stroke('<path d="M15 5l-7 7 7 7"/>', 3), next: stroke('<path d="M9 5l7 7-7 7"/>', 3), close: stroke('<path d="M6 6l12 12M18 6L6 18"/>', 3),
  gear: stroke('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'),
  stats: stroke('<path d="M5 20V11M12 20V4M19 20v-6"/>', 4), clock: stroke('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 2.6),
  sound: stroke('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 010 6M19 6.500a8 8 0 010 11"/>'),
  heart: '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d93a62"/><path d="M12 18c-9-6-5-11-2.500-11 1.500 0 2.500 1.500 2.500 2 0-.5 1-2 2.500-2C17 7 21 12 12 18z" fill="#fff"/></svg>',
};
const draw1 = k => `<svg viewBox="0 0 64 64" aria-hidden="true">${DRAWINGS[k] || DRAWINGS.other}</svg>`;
const color = k => `--c:var(--${DRAWINGS[k] ? k : 'other'})`;
const face = f => `<img src="${FACES[f]}" alt="">`;

/* ---------- voice ---------- */
const audio = new Audio();
let S = null;       // everything except the entries: money, cycles, settings
let E = [];         // all entries, without pictures
let T = new Map();  // small pictures by entry id
function speak(id) {
  // "ambient" follows the iPhone's silent switch, "playback" does not.
  try { if (navigator.audioSession) navigator.audioSession.type = S.loud ? 'playback' : 'ambient'; } catch { }
  audio.src = `voice/${id}.mp3`; audio.play().catch(() => { });
}
// iPhone lets a sound start only from a tap, so the first tap readies the player for later.
if (IOS) addEventListener('click', () => { if (!audio.src && S?.auto) { audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; audio.play().catch(() => { }); } }, { once: true, capture: true });
function pick(kind, days) {
  const n = kind === 'streak' ? (days === 3 ? 0 : 1 + days % 2) : Math.floor(Math.random() * 3);
  return { id: VOICED.includes(kind) ? `${kind}-${n + 1}` : null, face: SPOKEN[kind].face, text: L(SPOKEN[kind].lines[n]) };
}

/* ---------- the home page ---------- */
let view = today().slice(0, 7), cur = null, statMonth = null, homeLine = null;
const onDay = d => E.filter(e => e.date === d).sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : a.at - b.at);
const inMonth = m => E.filter(e => e.date.startsWith(m));
const fixedSum = l => l.reduce((a, e) => a + (e.fixed ? e.amount : 0), 0);
const limit = d => M.limitOn(S, E, d);
const saveState = () => ['meta', 'put', S];

function words() {
  document.documentElement.lang = lang; document.title = t('app');
  $('manifest').href = lang === 'ko' ? 'manifest-ko.webmanifest' : 'manifest.webmanifest'; $('homename').content = t('appShort');
  for (const i of document.querySelectorAll('.money input')) { if (i.value) i.value = num(digits(i.value)); if (i.dataset.vnd) i.placeholder = num(+(won() ? i.dataset.krw : i.dataset.vnd)); }
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const id of ['prev', 'dprev', 'sprev']) { $(id).innerHTML = ICON.prev; $(id).ariaLabel = t('prev'); }
  for (const id of ['next', 'dnext', 'snext']) { $(id).innerHTML = ICON.next; $(id).ariaLabel = t('next'); }
  for (const b of document.querySelectorAll('.ic[data-close]')) { b.innerHTML = ICON.close; b.ariaLabel = t('close'); }
  $('gear').innerHTML = ICON.gear; $('gear').ariaLabel = t('settings'); $('stats').innerHTML = ICON.stats; $('stats').ariaLabel = t('stats');
  $('hear').innerHTML = ICON.sound + esc(t('hear')); $('ma').ariaLabel = t('hear');
  $('wds').innerHTML = t('wd').map((w, i) => `<div class="wd${i === (7 - firstDay()) % 7 ? ' sun' : ''}">${w}</div>`).join('');
  for (const s of document.querySelectorAll('.payday')) { const v = s.value; s.innerHTML = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${dayName(i + 1)}</option>`).join(''); s.value = v || 1; }
}

// What she says on the home page, and which recorded line a tap plays.
function bubble() {
  const now = today(), l = limit(now), list = onDay(now).filter(e => !e.fixed), sum = M.spent(list);
  if (!l) return { ...BUBBLES.empty, text: '' };
  const say = (k, kind) => ({ face: BUBBLES[k].face, kind, text: L(BUBBLES[k].text).replace('{r}', money(Math.max(0, l.limit - sum))).replace('{o}', money(k === 'broke' ? l.short : sum - l.limit)) });
  const mood = M.mood(sum, l.limit);
  if (mood !== 'zero') return mood === 'good' ? say('good', 'first') : say(mood, mood);
  if (S.nospend[now]) return say('none', 'kept');
  if (l.short) return say('broke');
  if (new Date().getHours() >= 19) return say('sleepy');
  const y = M.shift(now, -1), r = M.dayResult(S, E, y, now);
  if (r === 'over') { if (homeLine?.day !== now) homeLine = { day: now, n: Math.floor(Math.random() * 3) }; const x = SPOKEN.comfort; return { face: x.face, id: `comfort-${homeLine.n + 1}`, text: L(x.lines[homeLine.n]) }; }
  return say('hello', r === 'kept' ? 'kept' : 'first');
}
function tip() {
  const now = today(), c = M.cycleOf(S, now);
  const bill = c && M.unpaid(S, E, c).map(b => ({ b, d: M.dueDate(c, b) })).filter(x => x.d <= M.shift(now, 3)).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  if (bill) return [t('due')(bill.b.name, dm(bill.d)), t('pay'), () => openPay(bill.b)];
  // On the last day of a month and the first three of the next: look back at its stickers.
  const m = +now.slice(8) <= 3 ? moveMonth(now.slice(0, 7), -1) : M.shift(now, 1).endsWith('-01') ? now.slice(0, 7) : null;
  if (m && S.sheetSeen !== m && stickers(m).length >= 5) return [t('shtip')(+m.slice(5)), t('shgo'), () => openSheet(m)];
  if (!PREVIEW && E.length > 5 && M.daysBetween(S.backupAt || S.cycles[0].start, now) >= 30) return [t('bakTip'), t('bakGo'), () => { openSettings(); $('bak').scrollIntoView(); }];
}
function mini(e) {
  const p = T.get(e.id);
  return `<span class="mini${p ? e.cut ? ' cut' : ' sq' : ''}" style="${color(e.icon)};--r:${+e.rot || 0}deg">${p ? `<img src="${esc(p)}" alt="">` : draw1(e.icon)}</span>`;
}
function render() {
  if (!S) return;
  const now = today(), l = limit(now), sum = M.spent(onDay(now)), b = bubble();
  $('ma').innerHTML = face(b.face); $('say').textContent = b.text;
  $('ma').onclick = () => { if (b.id) return speak(b.id); if (!b.kind) return; const p = pick(b.kind); $('say').textContent = p.text; if (p.id) speak(p.id); };
  const lim = l?.limit ?? 0, m = M.mood(sum, lim);
  $('meter').innerHTML = `<span class="row"><span>${t('today')} <b>${money(sum)}</b></span><span class="s">${t('of')} ${money(lim)}</span></span><span class="track"><i class="${m}" style="width:${lim ? Math.min(100, sum / lim * 100) : sum ? 100 : 0}%"></i></span>`;
  $('sample').hidden = !S.demo; $('nosave').hidden = db.saves();
  const tp = tip(); $('tip').hidden = !tp;
  if (tp) { $('tip').firstElementChild.textContent = tp[0]; $('tip').lastElementChild.textContent = tp[1]; $('tip').lastElementChild.onclick = tp[2]; }

  const bs = billState();
  $('billgo').innerHTML = `<span>${t('bills')}</span><b>${!S.bills.length ? t('bnone') : bs.due.length ? `${t('unpaid')} ${short(bs.dueSum)}` : `✓ ${t('paidOk')}`}</b>${ICON.next}`;
  const [y, mo] = view.split('-').map(Number), month = inMonth(view), fx = fixedSum(month);
  $('mon').textContent = t('m')(y, mo);
  $('msum').textContent = `${view === now.slice(0, 7) ? t('month') : t('m')(y, mo)}: ${money(M.spent(month) + fx)}${fx ? ` (${t('mfx')} ${money(fx)})` : ''}`;
  let h = '<i></i>'.repeat((new Date(y, mo - 1, 1).getDay() + 7 - firstDay()) % 7);
  for (let d = 1, n = new Date(y, mo, 0).getDate(); d <= n; d++) {
    const k = `${view}-${String(d).padStart(2, '0')}`, list = onDay(k), sp = M.spent(list), f = fixedSum(list), r = M.dayResult(S, E, k, now), v = sp || f;
    h += `<button class="day${k === now ? ' now' : ''}${r === 'over' ? ' over' : ''}" data-d="${k}"${k > now ? ' disabled' : ''} aria-label="${d}/${mo}${v ? ', ' + money(v) : ''}${r === 'kept' ? ' ♥' : ''}"><span class="n">${d}</span>${r === 'kept' ? ICON.heart : ''}<span class="pile">${list.slice(-3).map(mini).join('')}</span><span class="amt${sp ? '' : ' fx'}">${v ? short(v) : ''}</span></button>`;
  }
  $('grid').innerHTML = h; $('album').hidden = !stickers(view).length;
  if ($('day').open) drawDay(); if ($('stat').open) drawStats(); if ($('set').open) drawSettings(); if ($('billp').open) drawBills();
}

/* ---------- one day, in order of time ---------- */
let dayRun = 0;
async function drawDay() {
  const run = ++dayRun, now = today(), list = onDay(cur), d = M.parse(cur), sum = M.spent(list), f = fixedSum(list), l = limit(cur), big = new Map();
  for (const e of list) if (T.has(e.id)) big.set(e.id, (await db.get('photos', e.id))?.data || T.get(e.id));
  if (run !== dayRun) return;
  $('dt').textContent = t('d')(t('wdl')[d.getDay()], d.getDate(), d.getMonth() + 1);
  $('dnext').style.visibility = cur >= now ? 'hidden' : '';
  const over = l && sum > l.limit;
  $('dbody').innerHTML = `<div class="tot"><div class="m"><span class="hand">${t('total')}</span><span class="${over ? 'bad' : ''}">${money(sum)}</span></div>
    <div class="s">${l ? `<span>${t('lim')} ${money(l.limit)}</span><span class="${over ? 'bad' : ''}">${over ? t('over') : t('left')} ${money(Math.abs(l.limit - sum))}</span>` : `<span>${t('nolimit')}</span>`}</div>${f ? `<div class="s"><span>${t('fx')}</span><span>${money(f)}</span></div>` : ''}</div>`
    + (list.length ? `<div class="line">${list.map(e => `<button class="it" data-id="${esc(e.id)}" style="${color(e.icon)};--r:${+e.rot || 0}deg"><span class="dot"></span><span class="card"><span class="pic${big.has(e.id) && !e.cut ? ' sq' : ''}">${big.has(e.id) ? `<img src="${esc(big.get(e.id))}" alt="">` : draw1(e.icon)}</span><span class="inf"><span class="tm">${ICON.clock}${esc(e.time)}</span><span class="nm hand">${esc(e.name || t('k')[e.icon] || '')}${e.fixed || e.name ? `<small>${e.fixed ? t('fx') : t('k')[e.icon]}</small>` : ''}</span><span class="tag">${num(e.amount)}</span></span></span></button>`).join('')}</div>`
      : `<div class="empty"><img src="${FACES[S.nospend[cur] ? 'proud' : 'sleepy']}" alt=""><p class="hand">${S.nospend[cur] ? t('noneOn') : t('noitems')}</p></div>`);
  $('dnone').hidden = list.some(e => !e.fixed) || S.nospend[cur] || !l;
}
$('dnone').onclick = async () => {
  S.nospend[cur] = true; await db.write([saveState()]); render(); toast(t('noneOn'), { face: 'proud' });
};

/* ---------- statistics ---------- */
function drawStats() {
  const [y, m] = statMonth.split('-').map(Number), list = inMonth(statMonth), sums = {}, now = today().slice(0, 7);
  for (const e of list) if (!e.fixed) sums[e.icon] = (sums[e.icon] || 0) + e.amount;
  const rows = Object.entries(sums).sort((a, b) => b[1] - a[1]), f = fixedSum(list), top1 = rows[0];
  const b = BUBBLES[!top1 ? 'empty' : statMonth === now ? 'top' : 'topPast'];
  $('st').textContent = t('where')(m); $('snext').style.visibility = statMonth >= now ? 'hidden' : '';
  $('sbody').innerHTML = `<div class="hi"><div class="ma">${face(b.face)}</div><p class="bub">${esc(L(b.text).replace('{c}', top1 ? t('k')[top1[0]].toLowerCase() : ''))}</p></div>`
    + `<div class="tot"><div class="m"><span>${t('spentAll')}</span><span>${money(M.spent(list))}</span></div>${f ? `<div class="s"><span>${t('paidAll')}</span><span>${money(f)}</span></div>` : ''}</div>`
    + rows.map(([k, v]) => `<div class="cat" style="${color(k)}"><div><span><i></i>${t('k')[k]}</span><b>${money(v)}</b></div><div class="tr"><span style="width:${v / top1[1] * 100}%"></span></div></div>`).join('');
}

/* ---------- all stickers of a month in one picture ---------- */
const stickers = m => inMonth(m).filter(e => !e.fixed).sort((a, b) => a.date + a.time < b.date + b.time ? -1 : a.date + a.time > b.date + b.time ? 1 : a.at - b.at);
let sheetMonth = null, sheetFile = null, sheetRun = 0;
async function drawSheet() {
  const run = ++sheetRun, now = today(), [y, m] = sheetMonth.split('-').map(Number), list = stickers(sheetMonth), css = getComputedStyle(document.documentElement);
  sheetFile = null; $('share').disabled = true; $('shmsg').hidden = false; $('shmsg').textContent = t('shmake');
  let kept = 0; for (let d = `${sheetMonth}-01`; d.startsWith(sheetMonth) && d <= now; d = M.shift(d, 1)) if (M.dayResult(S, E, d, now) === 'kept') kept++;
  try {
    const blob = await album({
      title: t('m')(y, m), count: t('shcount')(list.length, kept), say: t('shsay'), app: t('app'), face: FACES.proud,
      items: list.map(e => ({ picture: async () => T.has(e.id) ? (await db.get('photos', e.id))?.data || T.get(e.id) : null, cut: e.cut, drawing: DRAWINGS[e.icon] || DRAWINGS.other, color: css.getPropertyValue(`--${DRAWINGS[e.icon] ? e.icon : 'other'}`), rot: +e.rot || 0, amount: $('shamt').checked ? short(e.amount) : null })),
    });
    if (run !== sheetRun) return;
    sheetFile = new File([blob], `so-sticker-${sheetMonth}.jpg`, { type: 'image/jpeg' });
    URL.revokeObjectURL($('shimg').src); $('shimg').src = URL.createObjectURL(blob); $('shimg').alt = `${t('m')(y, m)}: ${t('shcount')(list.length, kept)}`;
    $('shimg').hidden = false; $('shmsg').hidden = true; $('share').disabled = false;
  } catch (x) { console.warn(x); if (run === sheetRun) { $('shimg').hidden = true; $('shmsg').textContent = t('sherr'); } }
}
function openSheet(m) {
  sheetMonth = m; $('shtitle').textContent = t('m')(...m.split('-').map(Number)); $('shamt').checked = false; $('shimg').hidden = true;
  $('sheet').showModal(); $('sheet').scrollTop = 0; drawSheet();
  if (S.sheetSeen !== m) { S.sheetSeen = m; db.write([saveState()]).catch(() => { }); }
}
$('album').onclick = () => openSheet(view);
$('shamt').onchange = drawSheet;
$('sheet').onclose = () => { sheetRun++; sheetFile = null; render(); };
$('share').onclick = async () => { try { await giveFile(sheetFile); } catch (x) { if (x.name !== 'AbortError') toast(t('sherr')); } };
async function giveFile(f) {
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}

/* ---------- messages ---------- */
let toastTimer;
function toast(text, { undo, face: f } = {}) {
  const x = $('toast'), [img, span, btn] = x.children;
  img.hidden = !f; if (f) img.src = FACES[f]; span.textContent = text; btn.hidden = !undo;
  btn.onclick = async () => { x.hidden = true; await undo(); render(); };
  ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(x); x.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => x.hidden = true, undo ? 7000 : f ? 4200 : 2200);
}
function popup(p, good, extra = '') {
  $('nma').innerHTML = face(p.face); $('nsay').textContent = p.text; $('nsum').textContent = extra;
  $('nag').className = good ? 'good' : 'shake'; $('nok').className = good ? 'big p' : 'big y'; $('nok').textContent = t(good ? 'thanks' : 'sorry');
  $('hear').hidden = !p.id; $('hear').onclick = () => speak(p.id); $('toast').hidden = true; $('nag').showModal(); $('nok').focus();
}
$('nok').onclick = () => $('nag').close();
$('nag').onclose = () => audio.pause();

/* ---------- photo to sticker ---------- */
let D = null;    // the sticker being written
let shot = null; // {canvas, run} while a photo is being cut
let picRun = 0;  // only the picture chosen last may land in the form
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const shrink = (c, n, type, q) => { const k = Math.min(1, n / Math.max(c.width, c.height)), o = canvas(Math.max(1, c.width * k), Math.max(1, c.height * k)), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL(type, q); };

function paintForm() {
  const p = D.photo || D.thumb;
  $('prevw').innerHTML = `<span class="pic${p && !D.cut ? ' sq' : ''}">${p ? `<img src="${esc(p)}" alt="">` : draw1(D.icon)}</span>`;
  $('nopic').hidden = !p; $('cutbox').hidden = !shot; $('save').disabled = !!shot?.busy;
  $('icons').innerHTML = (KINDS.includes(D.icon) ? KINDS : [D.icon, ...KINDS]).map(k => `<button type="button" data-k="${k}" aria-pressed="${k === D.icon}"><span style="${color(k)}">${draw1(k)}</span>${t('k')[k]}</button>`).join('');
}
function useSquare() {
  const c = shot.canvas, s = Math.min(c.width, c.height), o = canvas(Math.min(s, 480), Math.min(s, 480)), g = o.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, o.width, o.height);
  Object.assign(D, { photo: shrink(o, 480, 'image/jpeg', .82), thumb: shrink(o, 96, 'image/jpeg', .8), cut: false });
}
async function cutAt(x, y) {
  const me = shot; if (!me || me.busy) return;
  me.busy = true; me.dot?.remove(); me.dot = Object.assign(document.createElement('i')); me.dot.style.cssText = `left:${x * 100}%;top:${y * 100}%`; $('photo').append(me.dot);
  $('cutmsg').textContent = t('cutLoad'); paintForm();
  let msg = 'cutErr';
  try {
    await cutter(); if (shot !== me) return;
    $('cutmsg').textContent = t('cutting'); await new Promise(r => setTimeout(r, 30));
    const c = await cut(me.canvas, x, y); if (shot !== me) return;
    if (c) Object.assign(D, { photo: c.toDataURL('image/png'), thumb: shrink(c, 96, 'image/png'), cut: true });
    msg = c ? 'cutDone' : 'cutNone';
  } catch (e) { console.warn('cut failed', e); }
  if (shot !== me) return;
  me.busy = false; $('cutmsg').textContent = t(msg); $('cutok').disabled = !D.cut; paintForm();
}
async function takePhoto(file) {
  const url = URL.createObjectURL(file), run = ++picRun;
  shot = null; $('save').disabled = true;   // no saving until the photo is in
  try {
    const im = new Image(); im.src = url; await im.decode(); if (run !== picRun) return;
    const k = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight)), c = canvas(im.naturalWidth * k, im.naturalHeight * k), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    shot = { canvas: c }; D.like = null; useSquare(); $('photo').replaceChildren(c); $('err').textContent = '';
    c.onclick = e => { const r = c.getBoundingClientRect(); cutAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
    cutAt(.5, .5);
  } catch { if (run === picRun) { $('err').textContent = t('badPic'); paintForm(); } } finally { URL.revokeObjectURL(url); }
}
for (const id of ['cam', 'gal']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) takePhoto(f); };
$('square').onclick = () => { useSquare(); shot = null; paintForm(); };
$('cutok').onclick = () => { shot = null; paintForm(); };
$('nopic').onclick = () => { D.photo = D.thumb = D.like = null; D.cut = false; shot = null; paintForm(); };
$('icons').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { D.icon = b.dataset.k; paintForm(); } };

/* ---------- add and edit ---------- */
// Things bought before: one tap fills in the sticker, the name and the price.
let regular = [];
function paintRegulars() {
  regular = M.regulars(E, id => T.has(id), M.shift(today(), -90)); $('re').hidden = !!D.id || !regular.length;
  $('relist').innerHTML = regular.map(({ e, pic }, i) => `<button type="button" data-i="${i}" style="${color(e.icon)}">${mini(pic || e)}<span class="nm">${esc(e.name || t('k')[e.icon])}</span><b>${short(e.amount)}</b></button>`).join('');
  $('relist').scrollLeft = 0;
}
$('relist').onclick = async ev => {
  const b = ev.target.closest('[data-i]'); if (!b) return;
  const { e, pic } = regular[b.dataset.i], run = ++picRun;
  shot = null; $('save').disabled = true;
  Object.assign(D, { icon: e.icon, thumb: pic ? T.get(pic.id) : null, photo: null, cut: !!pic?.cut, like: pic ? pic.like || pic.id : null, dupOk: false });
  $('amount').value = num(e.amount); $('name').value = e.name; $('err').textContent = '';
  const photo = pic && (await db.get('photos', pic.id).catch(() => null))?.data; if (run !== picRun) return;
  D.photo = photo || null; paintForm();
};
for (const b of document.querySelectorAll('.money button')) {
  const i = b.previousElementSibling;
  i.oninput = () => {
    const after = i.value.slice(i.selectionEnd).replace(/\D/g, '').length, n = digits(i.value); i.value = n ? num(n) : '';
    // The dots move, so the cursor is put back before the same digits.
    let at = i.value.length; for (let k = after; k > 0 && at > 0; at--) if (/\d/.test(i.value[at - 1])) k--;
    i.setSelectionRange(at, at);
  };
  b.onclick = () => { const n = digits(i.value); if (n && n < 1e8) i.value = num(n * 1000); i.focus(); };
}
async function openForm(e, date) {
  D = e ? { ...e, thumb: T.get(e.id) || null, photo: T.has(e.id) ? (await db.get('photos', e.id))?.data : null }
    : { id: null, icon: 'food', thumb: null, photo: null, cut: false, amount: 0, name: '', date: date || null, time: null };
  shot = null; picRun++;
  $('ftitle').textContent = t(e ? 'fedit' : 'fnew'); $('amount').value = D.amount ? num(D.amount) : ''; $('name').value = D.name;
  $('date').max = today(); $('date').value = D.date || today(); $('time').value = D.time || clock();
  $('del').hidden = !e; $('err').textContent = '';
  paintRegulars(); paintForm(); $('form').showModal(); $('form').scrollTop = 0;
}
// The date and time stay "now" until she changes them, even if the form was left open for a while.
$('date').onchange = () => D.date = $('date').value || null;
$('time').onchange = () => D.time = $('time').value || null;
let busy = false;
$('ef').onsubmit = async ev => {
  ev.preventDefault(); if (busy || shot?.busy) return;
  const amount = digits($('amount').value); if (!amount) { $('err').textContent = t('needAmt'); $('amount').focus(); return; }
  const now = today(), date = D.date && D.date <= now ? D.date : now, time = D.time || clock(), name = $('name').value.trim();
  if (!D.id && !D.dupOk) {
    const same = E.find(e => e.date === date && e.amount === amount && e.icon === D.icon && e.name === name && Date.now() - e.at < 5 * 6e4);
    if (same) { D.dupOk = true; $('err').textContent = t('dup')(same.time); $('err').scrollIntoView({ block: 'center' }); return; }
  }
  busy = true;
  try {
    const old = E.find(e => e.id === D.id), l = limit(date), before = M.spent(onDay(date)), first = !onDay(date).some(e => !e.fixed);
    const e = { ...(old || {}), id: D.id || uid(), date, time, amount, name, icon: D.icon, cut: !!D.cut, rot: D.rot ?? Math.round(Math.random() * 10 - 5), at: D.at || Date.now() };
    if (D.like) e.like = D.like; else delete e.like;   // the first entry with this photo
    const prevState = structuredClone(S), list = [...E.filter(x => x.id !== e.id), e];
    M.refresh(S, list, now);
    try {
      await db.write([['entries', 'put', e], saveState(), ...(D.thumb ? [['thumbs', 'put', { id: e.id, data: D.thumb }], ['photos', 'put', { id: e.id, data: D.photo || D.thumb }]] : [['thumbs', 'delete', e.id], ['photos', 'delete', e.id]])]);
    } catch (x) { S = prevState; throw x; }
    E = list; D.thumb ? T.set(e.id, D.thumb) : T.delete(e.id);
    navigator.storage?.persist?.().catch(() => { });
    shot = null; $('form').close(); view = date.slice(0, 7); if ($('day').open) cur = date; render(); showToday();
    const after = M.spent(onDay(date));
    if (old || e.fixed || date !== now || !l || after <= before) toast(t('saved')); else react(before, after, l, first, e);
  } catch (x) { console.warn(x); $('err').textContent = t('saveErr'); } finally { busy = false; }
};
// Late in the month today's square can be under the button at the bottom.
const showToday = () => $('grid').querySelector('.now')?.scrollIntoView({ block: 'nearest' });
// What she does after a purchase today.
function react(before, after, l, first, e) {
  const was = M.mood(before, l.limit), is = M.mood(after, l.limit);
  let p;
  if (is === 'over') { p = pick(was === 'over' ? 'again' : 'over'); popup(p, false, `${t('over')} ${money(after - l.limit)}`); }
  else if (is === 'warn' && was !== 'warn') { p = pick('warn'); popup(p, false, `${t('left')} ${money(l.limit - after)}`); }
  else {
    p = is === 'half' && was !== 'half' ? pick('half') : first ? pick('first') : null;
    toast(p ? p.text : t('saved'), p ? { face: e.icon === 'food' && p.face === 'normal' ? 'eat' : p.face } : {});
  }
  if (p?.id && S.auto) speak(p.id);
}
$('del').onclick = async () => {
  const e = E.find(x => x.id === D.id), photo = await db.get('photos', e.id), thumb = T.get(e.id);
  E = E.filter(x => x !== e); T.delete(e.id); M.refresh(S, E, today());
  await db.write([['entries', 'delete', e.id], ['thumbs', 'delete', e.id], ['photos', 'delete', e.id], saveState()]);
  shot = null; $('form').close(); render();
  toast(t('deleted'), { undo: async () => { E.push(e); if (thumb) T.set(e.id, thumb); M.refresh(S, E, today()); await db.write([['entries', 'put', e], saveState(), ...(thumb ? [['thumbs', 'put', { id: e.id, data: thumb }]] : []), ...(photo ? [['photos', 'put', photo]] : [])]); } });
};

/* ---------- first start ---------- */
function openSetup() {
  $('uma').innerHTML = face('normal'); $('uerr').textContent = '';
  const show = () => $('ufirst').hidden = M.isPayday(today(), +$('upay').value);
  $('upay').onchange = show; show(); $('setup').showModal(); $('setup').scrollTop = 0;
}
$('setup').oncancel = e => e.preventDefault();
$('setup').onclose = () => { if (!S) $('setup').showModal(); };
$('uf').onsubmit = async e => {
  e.preventDefault();
  const salary = digits($('usalary').value), savings = digits($('usave').value), payday = +$('upay').value, now = digits($('unow').value), err = k => { $('uerr').textContent = t(k); };
  if (!salary) return err('needSalary'); if (savings >= salary) return err('tooMuch'); if (!$('ufirst').hidden && !now) return err('needNow');
  const s = blank(); Object.assign(s, { salary, savings, payday, cur: won() ? 'KRW' : 'VND' }); s.cycles = [M.firstCycle(today(), payday, now)]; M.refresh(s, [], today());
  try { await db.write([['meta', 'put', s]]); } catch { return err('saveErr'); }
  S = s; $('setup').close(); navigator.storage?.persist?.().catch(() => { }); render(); showToday();
};
const blank = () => ({ id: 'state', salary: 0, savings: 0, payday: 1, bills: [], cycles: [], nospend: {}, praised: null, backupAt: null, cur: 'VND', auto: false, loud: false, demo: false });

/* ---------- settings ---------- */
function drawSettings() {
  const c = M.cycleOf(S, today()); if (c?.first != null) $('firstl').textContent = t('first')(dm(c.start)).replace('{u}', unit());
  $('curbox').hidden = lang !== 'ko' && !won(); $('cur').value = won() ? 'KRW' : 'VND';
  const l = limit(today());
  $('sum').innerHTML = l ? `<div class="m"><span class="hand">${t('perDay')}</span><span>${money(l.limit)}</span></div><div class="s"><span>${l.short ? t('shortBy') : t('freeNow')}</span><span>${money(l.short || l.left)}</span></div><div class="s"><span>${t('untilPay')}</span><span>${t('days')(l.days)}</span></div>` : '';
  $('bakh').textContent = t('backuph') + (S.backupAt ? ' ' + t('last')(dm(S.backupAt)) : '');
}
function openSettings() {
  const c = M.cycleOf(S, today());
  $('salary').value = num(S.salary); $('savings').value = S.savings ? num(S.savings) : ''; $('payday').value = S.payday;
  $('firstbox').hidden = c?.first == null; if (c?.first != null) { $('first').value = num(c.first); }
  $('auto').checked = S.auto; $('loud').checked = S.loud; $('lang').value = lang; $('serr').textContent = $('berr').textContent = '';
  $('bak').hidden = PREVIEW; resetBackup(); drawSettings(); $('set').showModal(); $('set').scrollTop = 0;
}
$('gear').onclick = $('meter').onclick = openSettings;
$('sf').onsubmit = async e => {
  e.preventDefault();
  const salary = digits($('salary').value), savings = digits($('savings').value), err = k => { $('serr').textContent = t(k); };
  if (!salary) return err('needSalary'); if (savings >= salary) return err('tooMuch');
  const old = structuredClone(S), now = today(), c = M.cycleOf(S, now);
  Object.assign(S, { salary, savings }); if (c?.first != null) c.first = digits($('first').value);
  if (+$('payday').value !== S.payday) M.changePayday(S, E, +$('payday').value, now);
  M.refresh(S, E, now);
  try { await db.write([saveState()]); } catch { S = old; return err('saveErr'); }
  $('set').close(); render(); toast(t('saved'));
};
for (const k of ['auto', 'loud']) $(k).onchange = () => { S[k] = $(k).checked; db.write([saveState()]).catch(() => { }); };
function setLang(l) { lang = l; try { localStorage.setItem('so-lang', l); } catch { } words(); if (S?.demo) return restartSample(); if (S) render(); }
$('lang').onchange = () => setLang($('lang').value);
$('cur').onchange = async () => { const was = S.cur; S.cur = $('cur').value; try { await db.write([saveState()]); } catch { S.cur = was; $('serr').textContent = t('saveErr'); } words(); render(); };

/* ---------- monthly bills ---------- */
// due: not paid yet, by date (open = this pay cycle already has to pay it). paid: the payments of this cycle.
function billState() {
  const now = today(), c = M.cycleOf(S, now);
  const due = S.bills.filter(b => !M.paidEntry(E, c, b)).map(b => ({ b, d: M.nextDue(c, b), open: !!M.dueDate(c, b) })).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0);
  const paid = E.filter(e => e.fixed && e.cycle === c.start).sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : x.at - y.at);
  return { now, due, paid, start: M.shift(c.end, 1), dueSum: due.reduce((a, x) => a + x.b.amount, 0), paidSum: fixedSum(paid) };
}
function drawBills() {
  const { now, due, paid, start, dueSum, paidSum } = billState(), tile = d => `<span class="cald"><b>${+d.slice(8)}</b>${t('mon')(+d.slice(5, 7))}</span>`;
  $('bsum').innerHTML = `<div class="${dueSum ? 'bad' : ''}">${t('unpaid')}<b>${money(dueSum)}</b>${t('items')(due.length)}</div><div>${t('paidOk')}<b>${money(paidSum)}</b>${t('items')(paid.length)}</div>`;
  $('bills').innerHTML = due.map(({ b, d, open }) => `<div class="brow">${tile(d)}<button type="button" class="bn" data-b="${esc(b.id)}">${esc(b.name)}<small class="${d < now ? 'late' : ''}">${d < now ? t('late') : t('every')(b.day)}</small></button><span class="side">${money(b.amount)}${open ? `<button type="button" class="do" data-p="${esc(b.id)}">${t('pay')}</button>` : `<span class="ok">${t('skip')(dm(start))}</span>`}</span></div>`).join('')
    + paid.map(e => `<div class="brow done">${tile(e.date)}<button type="button" class="bn" data-e="${esc(e.id)}">${esc(e.name)}<small>✓ ${t('paidOn')(dm(e.date))}</small></button><span class="side">${money(e.amount)}</span></div>`).join('')
    || `<div class="empty"><img src="${FACES.normal}" alt=""><p class="hand">${t('bempty')}</p></div>`;
}
$('billgo').onclick = $('billset').onclick = () => { $('set').close(); drawBills(); $('billp').showModal(); $('billp').scrollTop = 0; };
let B = null;
function openBill(b) {
  B = b; $('btitle').textContent = t(b ? 'bedit' : 'bnew'); $('bname').value = b?.name || ''; $('bamount').value = b ? num(b.amount) : ''; $('bday').value = b?.day || 1; $('bdel').hidden = !b; $('bferr').textContent = '';
  $('bnames').hidden = !!b; $('bnames').innerHTML = Object.entries(t('bn')).map(([k, n]) => `<button type="button" data-n="${k}">${n}</button>`).join('');
  $('bill').showModal();
}
$('bnames').onclick = e => { const k = e.target.dataset.n; if (k) { $('bname').value = t('bn')[k]; $('bamount').focus(); } };
$('badd').onclick = () => openBill(null);
async function saveBills(bills) { const old = structuredClone(S); S.bills = bills; M.refresh(S, E, today()); try { await db.write([saveState()]); } catch (x) { S = old; throw x; } render(); }
$('bf').onsubmit = async e => {
  e.preventDefault(); const name = $('bname').value.trim(), amount = digits($('bamount').value), err = k => { $('bferr').textContent = t(k); };
  if (!name) return err('needName'); if (!amount) return err('needAmt');
  const b = { id: B?.id || uid(), name, amount, day: +$('bday').value, icon: B?.icon || (name === t('bn').home ? 'home' : 'bill') };
  try { await saveBills(B ? S.bills.map(x => x.id === b.id ? b : x) : [...S.bills, b]); $('bill').close(); } catch { err('saveErr'); }
};
$('bdel').onclick = async () => { const was = S.bills; try { await saveBills(was.filter(x => x.id !== B.id)); } catch { $('bferr').textContent = t('saveErr'); return; } $('bill').close(); toast(t('deleted'), { undo: () => saveBills(was) }); };
$('bills').onclick = e => { const b = e.target.closest('[data-b]'), p = e.target.closest('[data-p]'), x = e.target.closest('[data-e]'); if (x) openForm(E.find(y => y.id === x.dataset.e)); if (b) openBill(S.bills.find(x => x.id === b.dataset.b)); if (p) openPay(S.bills.find(x => x.id === p.dataset.p)); };
let P = null;
function openPay(b) { P = b; $('ptitle').textContent = b.name; $('pamount').value = num(b.amount); $('perr').textContent = ''; $('pay').showModal(); }
$('pf').onsubmit = async ev => {
  ev.preventDefault(); const amount = digits($('pamount').value), now = today(); if (!amount) { $('perr').textContent = t('needAmt'); return; }
  const c = M.cycleOf(S, now); if (M.paidEntry(E, c, P)) return $('pay').close();
  const e = { id: uid(), date: now, time: clock(), amount, name: P.name, icon: P.icon, fixed: true, bill: P.id, cycle: c.start, cut: false, rot: 0, at: Date.now() }, old = structuredClone(S);
  M.refresh(S, [...E, e], now);
  try { await db.write([['entries', 'put', e], saveState()]); } catch { S = old; $('perr').textContent = t('saveErr'); return; }
  E.push(e); $('pay').close(); render(); toast(t('saved'));
};

/* ---------- backup: one JSON object per line, so many photos do not need one huge string ---------- */
let file = null;
function resetBackup() { file = null; $('exp').textContent = t('exp'); $('exp').disabled = false; }
$('exp').onclick = async () => {
  try {
    if (file) {
      await giveFile(file);
      S.backupAt = today(); await db.write([saveState()]); resetBackup(); render(); return;
    }
    $('exp').disabled = true; $('exp').textContent = t('making');
    const parts = [JSON.stringify({ app: 'so-sticker', v: 1, state: S }) + '\n'];
    for (const e of E) parts.push(JSON.stringify({ e, thumb: T.get(e.id), photo: T.has(e.id) ? (await db.get('photos', e.id))?.data : undefined }) + '\n');
    // A plain-text file, because the iPhone share sheet accepts it everywhere.
    file = new File(parts, `so-sticker-${today()}.txt`, { type: 'text/plain' });
    $('exp').disabled = false; $('exp').textContent = t('send');   // sharing needs its own tap
  } catch (x) { if (x.name !== 'AbortError') { $('berr').textContent = t('saveErr'); resetBackup(); } }
};
async function* linesOf(f) {
  const dec = new TextDecoder(); let rest = '';
  for (let i = 0; i < f.size; i += 1 << 20) { const a = (rest + dec.decode(await f.slice(i, i + (1 << 20)).arrayBuffer(), { stream: true })).split('\n'); rest = a.pop(); yield* a; }
  if (rest.trim()) yield rest;
}
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s), pos = n => Number.isFinite(n) && n >= 0, isPic = s => typeof s === 'string' && /^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(s);
function goodState(s) {
  return s && pos(s.salary) && pos(s.savings) && s.payday >= 1 && s.payday <= 31 && Array.isArray(s.bills) && s.bills.every(b => typeof b.id === 'string' && pos(b.amount) && b.day >= 1 && b.day <= 31)
    && Array.isArray(s.cycles) && s.cycles.length && s.cycles.every(c => isDate(c.start) && isDate(c.end) && c.snaps?.every(n => isDate(n.from) && isDate(n.end) && Number.isFinite(n.free)));
}
$('imp').onchange = $('uimp').onchange = async ev => {
  const f = ev.target.files[0], err = $(ev.target.id === 'uimp' ? 'uerr' : 'berr'); ev.target.value = ''; if (!f) return; err.textContent = '';
  try {
    let state = null; const list = [], thumbs = new Map(), ops = [['entries', 'clear'], ['thumbs', 'clear'], ['photos', 'clear']];
    for await (const line of linesOf(f)) {
      const j = JSON.parse(line);
      if (!state) { if (j.app !== 'so-sticker' || !goodState(j.state)) throw Error('not ours'); state = { ...blank(), ...j.state, id: 'state', nospend: { ...j.state.nospend } }; continue; }
      const e = j.e; if (typeof e?.id !== 'string' || !isDate(e.date) || !/^\d\d:\d\d$/.test(e.time) || !(e.amount > 0) || !DRAWINGS[e.icon]) throw Error('bad entry');
      list.push(e); ops.push(['entries', 'put', e]);
      if (isPic(j.thumb)) { thumbs.set(e.id, j.thumb); ops.push(['thumbs', 'put', { id: e.id, data: j.thumb }]); if (isPic(j.photo)) ops.push(['photos', 'put', { id: e.id, data: j.photo }]); }
    }
    if (!state) throw Error('empty');
    ops.push(['meta', 'put', state]); await db.write(ops);
    S = state; E = list; T = thumbs; words(); if (M.roll(S, E, today())) await db.write([saveState()]);
    if ($('setup').open) $('setup').close(); $('set').close(); render(); toast(t('restored'));
  } catch (x) { console.warn(x); err.textContent = t('badFile'); }
};

/* ---------- moving around ---------- */
const moveMonth = (m, n) => { const [y, k] = m.split('-').map(Number); return M.iso(new Date(y, k - 1 + n, 1)).slice(0, 7); };
$('prev').onclick = () => { view = moveMonth(view, -1); render(); }; $('next').onclick = () => { view = moveMonth(view, 1); render(); };
$('sprev').onclick = () => { statMonth = moveMonth(statMonth, -1); drawStats(); }; $('snext').onclick = () => { statMonth = moveMonth(statMonth, 1); drawStats(); };
// A month that has not come yet can be looked at, but has no statistics.
$('stats').onclick = () => { const now = today().slice(0, 7); statMonth = view < now ? view : now; drawStats(); $('stat').showModal(); $('stat').scrollTop = 0; };
$('grid').onclick = async e => { const b = e.target.closest('[data-d]'); if (b) { cur = b.dataset.d; await drawDay(); $('day').showModal(); $('day').scrollTop = 0; } };
$('dprev').onclick = () => { cur = M.shift(cur, -1); drawDay(); }; $('dnext').onclick = () => { cur = M.shift(cur, 1); drawDay(); };
$('dbody').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openForm(E.find(x => x.id === b.dataset.id)); };
$('add').onclick = () => openForm(); $('dadd').onclick = () => openForm(null, cur === today() ? null : cur);
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => $(b.dataset.close).close();
$('form').onclose = () => { shot = null; picRun++; $('photo').replaceChildren(); };
$('form').onclick = e => { if (e.target === $('form') && e.clientY < $('form').getBoundingClientRect().top) $('form').close(); };
$('set').onclick = e => { if (e.target === $('set') && e.clientY < $('set').getBoundingClientRect().top) $('set').close(); };

/* ---------- sample data, only inside a preview ---------- */
async function seed() {
  const ko = lang === 'ko', n = today(), pick2 = (v, k) => ko ? k : v;
  const s = Object.assign(blank(), { demo: true, cur: pick2('VND', 'KRW'), salary: pick2(18e6, 28e5), savings: pick2(2e6, 3e5), payday: 1,
    bills: [{ id: 'd1', name: t('bn').home, icon: 'home', amount: pick2(3e6, 5e5), day: 5 }, { id: 'd2', name: t('bn').power, icon: 'bill', amount: pick2(42e4, 45e3), day: 13 }] });
  const first = M.shift(n, -27); s.cycles = [M.firstCycle(first, 1, pick2(9e6, 15e5))];
  const rows = [[0, 'food', 65000, 'Cơm hộp', '11:52', 6500, '도시락'], [0, 'drink', 25000, 'Trà sữa', '14:10', 4800, '밀크티'], [1, 'food', 55000, 'Hủ tiếu', '12:10', 9500, '칼국수'], [1, 'wear', 320000, 'Áo thun', '15:45', 25000, '티셔츠'], [1, 'beauty', 410000, 'Son môi', '20:30', 18000, '립스틱'], [2, 'ride', 40000, '', '08:05', 3000, ''], [2, 'drink', 45000, 'Cà phê', '09:20', 4500, '커피'], [4, 'shop', 180000, 'Đi chợ', '17:30', 32000, '마트'], [5, 'fun', 150000, 'Xem phim', '19:00', 15000, '영화'], [5, 'food', 120000, 'Lẩu', '21:15', 18000, '삼겹살'], [7, 'food', 50000, 'Phở', '07:40', 4000, '김밥'], [9, 'gift', 850000, 'Quà sinh nhật', '16:00', 50000, '생일 선물'], [9, 'drink', 90000, 'Trà sữa', '16:45', 9600, '밀크티'], [12, 'food', 70000, 'Cơm tấm', '12:30', 9000, '덮밥'], [18, 'shop', 230000, 'Đi chợ', '18:10', 41000, '마트']];
  const list = rows.map(([d, icon, amount, name, time, kAmount, kName], i) => ({ id: 'demo' + i, date: M.shift(n, -d), time, amount: pick2(amount, kAmount), name: pick2(name, kName), icon, cut: false, rot: [-5, 4, -2, 5, -4][i % 5], at: i }));
  s.cycles[0].snaps.push({ from: first, free: M.freeMoney(s, list, s.cycles[0]), end: s.cycles[0].end }); M.roll(s, list, n); s.nospend[M.shift(n, -3)] = true; s.praised = n;
  await db.write([['meta', 'put', s], ...list.map(e => ['entries', 'put', e])]); S = s; E = list;
}
const wipe = () => db.write([['entries', 'clear'], ['thumbs', 'clear'], ['photos', 'clear'], ['meta', 'delete', 'state']]);
async function restartSample() { await wipe(); T = new Map(); await seed(); words(); render(); $('set').close(); }
$('wipe').onclick = async () => { await wipe(); S = null; E = []; T = new Map(); $('sample').hidden = true; words(); openSetup(); };

/* ---------- start, and every return to the app ---------- */
let lastDay = today();
async function wake() {
  if (!S) return;
  const now = today(); let dirty = M.roll(S, E, now);
  if (lastDay !== now) { if (view === lastDay.slice(0, 7)) view = now.slice(0, 7); lastDay = now; }
  const y = M.shift(now, -1), n = S.praised === now || document.querySelector('dialog[open]') ? 0 : M.streak(S, E, y, now);
  if (n) { S.praised = now; dirty = true; }
  if (dirty) await db.write([saveState()]).catch(() => { });
  render();
  if (n) popup(pick(n >= 3 ? 'streak' : 'kept', n), true, n > 1 ? t('streak')(n) : '');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); else if (!$('form').open) wake(); });

words(); await db.open();
S = await db.get('meta', 'state') || null; E = await db.all('entries'); T = new Map((await db.all('thumbs')).map(x => [x.id, x.data]));
if (!S && PREVIEW) await seed();
words();
if (S) { await wake(); showToday(); } else {
  openSetup();
  if (IOS && !HOME_APP) { $('ima').innerHTML = face('cheer'); $('install').showModal(); }
}
if (!PREVIEW && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
