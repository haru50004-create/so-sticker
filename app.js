import { WORDS } from './words.js';
import { DRAWINGS } from './icons.js';
import { FACES, SPOKEN, VOICED, BUBBLES, ASK, MEMO } from './ma.js';
import * as V from './diary.js';
import * as sfx from './sfx.js';
import * as M from './money.js';
import * as Y from './months.js';
import { pager, pull } from './swipe.js';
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
// Korean shows won and Vietnamese đồng. Only the unit changes with the language, never the saved numbers.
const won = () => lang === 'ko', unit = () => won() ? '원' : '₫';
// Amounts: 65.000 ₫ and 65k in Vietnamese, 65,000원 and 6.5만 in Korean.
const num = n => lang === 'ko' ? M.num(n).replaceAll('.', ',') : M.num(n);
const money = n => num(n) + (lang === 'ko' ? '' : '\u00a0') + unit();
const short = n => lang !== 'ko' ? M.short(n) : n < 1e4 ? num(n) : num(Math.floor(n / 1e4)) + (n < 1e6 && Math.floor(n % 1e4 / 1e3) ? '.' + Math.floor(n % 1e4 / 1e3) : '') + '만';
const dm = s => { const d = M.parse(s); return t('dm')(d.getDate(), d.getMonth() + 1); };
const dayName = n => n === 31 ? t('last31') : t('dayN')(n);

const firstDay = () => lang === 'ko' ? 0 : 1;   // Korean calendars start on Sunday, Vietnamese ones on Monday

/* ---------- small drawings ---------- */
const stroke = (d, w = 2.4) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  prev: stroke('<path d="M15 5l-7 7 7 7"/>', 3), next: stroke('<path d="M9 5l7 7-7 7"/>', 3), close: stroke('<path d="M6 6l12 12M18 6L6 18"/>', 3),
  gear: stroke('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'),
  home: stroke('<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', 2), stat: stroke('<path d="M5 20V11M12 20V4M19 20v-6"/>', 3.4), billp: stroke('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', 2), five: stroke('<path d="M12 6Q8 3 3 5v14q5-2 9 1 4-3 9-1V5q-5-2-9 1zM12 6v14"/>', 2), plus: stroke('<path d="M12 5v14M5 12h14"/>', 3), clock: stroke('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 2.6),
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
let N = new Map();  // the diary by date: {id: 'd:2027-01-02', text, pen, tape, stamp, at}, kept beside the state so that an older version of the app still opens
function speak(id) {
  // "ambient" follows the iPhone's silent switch, "playback" does not.
  try { if (navigator.audioSession) navigator.audioSession.type = S.loud ? 'playback' : 'ambient'; } catch { }
  audio.src = `voice/${lang}/${id}.mp3`; audio.play().catch(() => { });
}
// The voices of the chosen language are kept for use without internet.
const fetchVoices = () => navigator.serviceWorker?.ready.then(() => document.fonts.load(`20px '${V.PENS[lang][0][0]}'`, lang === 'ko' ? '오늘' : 'Hôm nay')).catch(() => { }) &&  navigator.serviceWorker?.ready.then(() => VOICED.forEach(k => [1, 2, 3].forEach(n => fetch(`voice/${lang}/${k}-${n}.mp3`).catch(() => { }))));
const noise = k => { if (S?.sfx ?? true) sfx.play(k); };
addEventListener('click', () => { if (S && (S.sfx ?? true)) { try { if (navigator.audioSession && audio.paused) navigator.audioSession.type = S.loud ? 'playback' : 'ambient'; } catch { } sfx.ready(); } }, { capture: true });
// iPhone lets a sound start only from a tap, so the first tap readies the player for later.
if (IOS) addEventListener('click', () => { if (!audio.src && S?.auto) { audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; audio.play().catch(() => { }); } }, { once: true, capture: true });
function pick(kind, days) {
  const n = kind === 'streak' ? (days === 3 ? 0 : 1 + days % 2) : Math.floor(Math.random() * 3);
  return { id: VOICED.includes(kind) ? `${kind}-${n + 1}` : null, face: SPOKEN[kind].face, text: L(SPOKEN[kind].lines[n]) };
}

/* ---------- the home page ---------- */
let view = today().slice(0, 7), cur = null, statMonth = null, homeLine = null, praise = null, tab = 'home';
const onDay = d => E.filter(e => e.date === d).sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : a.at - b.at);
const inMonth = m => E.filter(e => e.date.startsWith(m));
const fixedSum = l => l.reduce((a, e) => a + (e.fixed ? e.amount : 0), 0);
const limit = d => M.limitOn(S, E, d);
// The bills that fall on this day and are not paid yet.
const dueOn = d => { const c = M.cycleOf(S, today()); return S.bills.filter(b => M.isPayday(d, b.day) && !(d >= c.start && d <= c.end && M.paidEntry(E, c, b))); };
const saveState = () => ['meta', 'put', S];

function words() {
  document.documentElement.lang = lang; document.title = t('app');
  $('manifest').href = lang === 'ko' ? 'manifest-ko.webmanifest' : 'manifest.webmanifest'; $('homename').content = t('appShort');
  for (const i of document.querySelectorAll('.money input')) { if (i.value) i.value = num(digits(i.value)); if (i.dataset.vnd) i.placeholder = num(+(won() ? i.dataset.krw : i.dataset.vnd)); }
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const id of ['prev', 'dprev', 'sprev', 'fprev', 'jprev']) { $(id).innerHTML = ICON.prev; $(id).ariaLabel = t('prev'); }
  for (const id of ['next', 'dnext', 'snext', 'fnext', 'jnext']) { $(id).innerHTML = ICON.next; $(id).ariaLabel = t('next'); }
  for (const b of document.querySelectorAll('.ic[data-close]')) { b.innerHTML = ICON.close; b.ariaLabel = t('close'); }
  $('gear').innerHTML = ICON.gear; $('gear').ariaLabel = t('settings'); $('add').innerHTML = ICON.plus; $('add').ariaLabel = t('add');
  for (const b of document.querySelectorAll('[data-tab]')) b.innerHTML = ICON[b.dataset.tab] + `<span>${t({ home: 'tHome', stat: 'tStat', billp: 'tBill', five: 'tFive' }[b.dataset.tab])}</span>`;
  document.documentElement.style.cssText = V.pen(lang, 0).replace('font-family', '--pen').replace('--k', '--pk');
  { const v = $('eve').value; $('eve').innerHTML = [18, 19, 20, 21, 22, 23].map(n => `<option value="${n}">${t('hour')(n)}</option>`).join('') + `<option value="24">${t('eveOff')}</option>`; $('eve').value = v || 20; }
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
  if (mood === 'zero' && praise?.day === now) return praise;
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
  if (!PREVIEW && E.length > 5 && M.daysBetween(S.backupAt || S.cycles[0].start, now) >= (N.size ? 14 : 30)) return [t('bakTip'), t('bakGo'), () => { openSettings(); $('bak').scrollIntoView(); }];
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

  drawOne();
  const [y, mo] = view.split('-').map(Number), month = inMonth(view), fx = fixedSum(month);
  $('mon').textContent = t('m')(y, mo); $('mtoday').hidden = view === now.slice(0, 7);
  $('msum').textContent = `${view === now.slice(0, 7) ? t('month') : t('m')(y, mo)}: ${money(M.spent(month) + fx)}${fx ? ` (${t('mfx')} ${money(fx)})` : ''}`;
  let h = '<i></i>'.repeat((new Date(y, mo - 1, 1).getDay() + 7 - firstDay()) % 7);
  for (let d = 1, n = new Date(y, mo, 0).getDate(); d <= n; d++) {
    const k = `${view}-${String(d).padStart(2, '0')}`, list = onDay(k), sp = M.spent(list), f = fixedSum(list), r = M.dayResult(S, E, k, now), v = sp || f, due = k >= now && dueOn(k).length;
    h += `<button class="day${k === now ? ' now' : ''}${r === 'over' ? ' over' : ''}${k > now ? ' fut' : ''}" data-d="${k}" aria-label="${d}/${mo}${v ? ', ' + money(v) : ''}${r === 'kept' ? ' ♥' : ''}${lineOf(k) ? ' ✎' : ''}${due ? ', ' + t('dueOn') : ''}"><span class="n${lineOf(k) ? ' w' : ''}">${d}</span>${r === 'kept' ? ICON.heart : ''}${due ? `<span class="duem">${draw1('bill')}</span>` : ''}<span class="pile n${Math.min(3, list.length)}">${list.slice(-3).map(mini).join('')}</span><span class="amt${sp ? '' : ' fx'}">${v ? short(v) : ''}</span></button>`;
  }
  $('grid').innerHTML = h;
  if ($('day').open) drawDay(); if ($('set').open) drawSettings(); drawTab();
}

/* ---------- the tabs at the bottom ---------- */
const TABS = ['home', 'stat', 'billp', 'five'];
function drawTab() {
  for (const k of TABS) $(k).hidden = k !== tab;
  for (const b of document.querySelectorAll('[data-tab]')) b.ariaCurrent = b.dataset.tab === tab ? 'page' : null;
  if (tab === 'stat') drawStats(); if (tab === 'billp') drawBills(); if (tab === 'five') drawFive();
}
function go(k) {
  const now = today().slice(0, 7), again = tab === k;
  if (k === 'home') view = now; if (k === 'stat' && (!again || statMonth === null)) statMonth = view < now ? view : now;
  if (k === 'five') fiveDate = diaryDay();
  if (!again) noise('page'); tab = k; render(); scrollTo(0, 0);
}
$('nav').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); };
$('mtoday').onclick = () => toMonth(today().slice(0, 7));

/* ---------- one line a day ---------- */
const diaryDay = () => V.diaryDay(M, new Date()), lineOf = d => N.get(d)?.text || '', eveFrom = () => S.eve ?? 20;
const question = d => L(ASK[V.seed(d) % ASK.length]);
/** Changes the diary of one day. A day with nothing in it is not kept. */
async function saveDay(date, patch) {
  const old = N.get(date), doc = { ...old, id: 'd:' + date, ...patch, at: Date.now() };
  for (const k of ['text', 'pen', 'tape', 'stamp']) if (doc[k] === undefined || k === 'text' && !doc[k]) delete doc[k];
  const empty = !['text', 'pen', 'tape', 'stamp'].some(k => k in doc);
  await db.write([empty ? ['meta', 'delete', doc.id] : ['meta', 'put', doc]]);
  empty ? N.delete(date) : N.set(date, doc);
}
function drawOne() {
  const d = diaryDay(), now = today(), line = lineOf(d), y = M.shift(d, -1);
  $('one').hidden = !M.cycleOf(S, d); $('one').className = line ? 'one has' : 'one';
  $('onet').textContent = d === now ? t('one') : t('oneOn')(dm(d)); $('ones').textContent = line || t('oneSub'); $('oneb').textContent = line ? '' : t('write');
  $('one').onclick = () => line ? openDay(d) : openWrite(d);
  // She was not asked last evening: a small card the next day, never a popup in the morning.
  $('yest').hidden = d !== now || !!lineOf(y) || S.evSeen === y || !M.cycleOf(S, y) || V.isEvening(new Date(), eveFrom());
  $('yest').innerHTML = `<span>${t('yest')}</span><b>${t('write')}</b>`; $('yest').onclick = () => openWrite(y);
}
let W = null;   // the day being written
const draft = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem('so-draft')); v ? localStorage.setItem('so-draft', JSON.stringify(v)) : localStorage.removeItem('so-draft'); } catch { } };
function openWrite(date, evening) {
  const line = lineOf(date), kept = draft(); W = date;
  $('wma').innerHTML = face('normal'); $('wq').textContent = question(date); $('werr').textContent = ''; $('wtext').placeholder = t('lineh');
  $('wtime').textContent = evening ? clock() : dm(date); $('wtext').value = kept?.[0] === date ? kept[1] : line; $('wlater').textContent = t(evening ? 'later' : 'cancel');
  $('write').showModal(); evening ? $('wma').focus() : $('wtext').focus();
}
// What is typed survives a closed app until it is saved.
$('wtext').oninput = () => { const v = $('wtext').value; draft(v.trim() && v !== lineOf(W) ? [W, v] : null); };
$('wlater').onclick = () => { if (lineOf(W)) draft(null); $('write').close(); };
$('wf').onsubmit = async e => {
  e.preventDefault(); const date = W, old = lineOf(date), text = $('wtext').value.trim().replace(/\n{2,}/g, '\n');
  if (!text && !old) return $('wtext').focus();
  try { await saveDay(date, { text }); } catch { $('werr').textContent = t('saveErr'); return; }
  draft(null); navigator.storage?.persist?.().catch(() => { }); $('write').close(); noise('write'); render();
  if (!text) return toast(t('lineGone'), { undo: () => saveDay(date, { text: old }) });
  if ($('day').open) { toast(t('lineSaved')); drawDay(); } else openDay(date);
};

/* ---------- one day, a page of the diary ---------- */
async function openDay(d) { cur = d; $('tray').hidden = true; await drawDay(); if (!$('day').open) $('day').showModal(); $('day').scrollTop = 0; }
let dayRun = 0;
async function drawDay() {
  const run = ++dayRun, now = today(), list = onDay(cur), d = M.parse(cur), sum = M.spent(list), f = fixedSum(list), l = limit(cur), big = new Map();
  for (const e of list) if (T.has(e.id)) big.set(e.id, (await db.get('photos', e.id))?.data || T.get(e.id));
  if (run !== dayRun) return;
  const over = l && sum > l.limit, doc = N.get(cur), line = lineOf(cur), look = V.lookOf(cur, doc), isToday = cur === now;
  const fut = cur > now, due = cur >= now ? dueOn(cur) : [];
  $('dnext').style.visibility = isToday ? 'hidden' : ''; for (const k of ['ddeco', 'dadd']) $(k).hidden = fut; $('dtoday').hidden = isToday; $('dback').textContent = `‹ ${t({ stat: 'tStat', billp: 'tBill', five: 'tFive' }[tab] || 'tHome')}`;
  const stickers = list.map(e => `<button class="stk" data-id="${esc(e.id)}" style="${color(e.icon)};--r:${+e.rot || 0}deg"><span class="pic${big.has(e.id) && !e.cut ? ' sq' : ''}">${big.has(e.id) ? `<img src="${esc(big.get(e.id))}" alt="">` : draw1(e.icon)}</span><span class="ptag"><small>${esc(e.time)} ${esc(e.name || t('k')[e.icon] || '')}${e.fixed ? ` · ${t('fx')}` : ''}</small><b>${money(e.amount)}</b></span></button>`).join('');
  const mark = look.stamp == null ? '' : `<span class="stamp">${V.stamp(look.stamp, t('stampWords'))}</span>`;
  const memo = line ? L(MEMO[isToday ? 0 : 1 + V.seed(cur) % 2]) : '';
  $('dbody').innerHTML = `<div class="dhead"><div><h2 class="date" id="dt">${t('dh')(d.getDate(), d.getMonth() + 1)}</h2><p>${t('dw')(t('wdl')[d.getDay()], d.getFullYear())}</p></div><span class="deco">${V.pagePicture(cur)}</span></div>
    ${fut ? `<p class="story none" style="${V.pen(lang, 0)}"><i class="tape t${look.tape}"></i>${t('futDay')}</p>` : ''}${due.length ? `<div class="dues"><b>${t('dueOn')}</b>${due.map(b => `<span>${esc(b.name)}<em>${money(b.amount)}</em></span>`).join('')}</div>` : ''}
    ${fut ? '' : `<button class="story${line ? '' : ' none'}" id="story" style="${V.pen(lang, look.pen)}"><i class="tape t${look.tape}"></i>${line ? esc(line) : `${esc(question(cur))}<small>${t('putLine')}</small>`}</button>`}`
    + (list.length || mark ? `<div class="stks">${stickers}${mark}</div>` : '')
    + (S.nospend[cur] && !sum ? `<p class="zero">${ICON.heart}${t('noneOn')}</p>` : '')
    + (fut ? '' : `<div class="dsum"><span>${t(isToday ? 'dayToday' : 'daySum')} <b class="${over ? 'bad' : ''}">${money(sum)}</b></span><span class="${over ? 'bad' : ''}">${l ? `${over ? t('over') : t('left')} ${money(Math.abs(l.limit - sum))}` : t('nolimit')}</span></div>`)
    + (l && !fut ? `<div class="crayon"><i class="${M.mood(sum, l.limit)}" style="width:${l.limit ? Math.min(100, sum / l.limit * 100) : sum ? 100 : 0}%"></i></div><p class="dlim">${t('lim')} ${money(l.limit)}${f ? ` · ${t('fx')} ${money(f)}` : ''}</p>` : f ? `<p class="dlim">${t('fx')} ${money(f)}</p>` : '')
    + (memo ? `<div class="memo"><div class="ma">${face(isToday ? 'normal' : 'proud')}</div><p><b>${t('memoBy')}</b>${memo}</p></div>` : '');
  $('dnone').hidden = list.some(e => !e.fixed) || S.nospend[cur] || !l || fut;
  if (!$('tray').hidden) drawTray();
}
$('dtoday').onclick = () => { closeTray(); dayGo(cur < today() ? 1 : -1, () => { cur = today(); return drawDay(); }); };
// Decorating: a page is already dressed, this only changes it. Each tap is saved at once.
let before = null;
function drawTray() {
  const look = V.lookOf(cur, N.get(cur)), on = b => ` aria-pressed="${b}"`;
  $('tbody').innerHTML = `<p>${t('pen')}</p><div class="opts">${V.PENS[lang].map((_, i) => `<button data-pen="${i}"${on(i === look.pen)} style="${V.pen(lang, i)}">${t('penWord')}</button>`).join('')}</div>`
    + `<p>${t('tape')}</p><div class="opts">${Array.from({ length: V.TAPES }, (_, i) => `<button data-tape="${i}"${on(i === look.tape)} aria-label="${t('tape')} ${i + 1}"><i class="tape t${i}"></i></button>`).join('')}</div>`
    + `<p>${t('stamp')}</p><div class="opts">${Array.from({ length: V.STAMPS }, (_, i) => `<button data-stamp="${i}"${on(i === look.stamp)} aria-label="${t('stamp')} ${i + 1}">${V.stamp(i, t('stampWords'))}</button>`).join('')}<button data-stamp="none"${on(look.stamp === null)}>${t('noStamp')}</button></div>`;
}
$('ddeco').onclick = () => { before = N.get(cur) || {}; $('tray').hidden = false; $('dbtns').hidden = true; drawTray(); };
const closeTray = () => { $('tray').hidden = true; $('dbtns').hidden = false; };
$('tdone').onclick = closeTray;
const decorate = async p => { try { await saveDay(cur, p); } catch { return toast(t('saveErr')); } drawDay(); };
$('tundo').onclick = () => decorate({ pen: before.pen, tape: before.tape, stamp: before.stamp });
$('tbody').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { pen, tape, stamp } = b.dataset;
  if (pen) decorate({ pen: +pen }); if (tape) { noise('stick'); decorate({ tape: +tape }); } if (stamp) { if (stamp !== 'none') noise('stamp'); decorate({ stamp: stamp === 'none' ? null : +stamp }); }
};
$('dnone').onclick = async () => {
  S.nospend[cur] = true; await db.write([saveState()]); render(); toast(t('noneOn'), { face: 'proud' });
};

/* ---------- the month: a spread of the diary with its numbers ---------- */
const cutout = s => s.split(' ').map(w => `<span class="cw">${letters(w)}</span>`).join('');
const letters = s => [...s].map((c, i) => `<span class="c${(i * 3 + s.length) % 5}" style="--r:${[-5, 4, -2, 6, -3, 2][i % 6]}deg">${esc(c)}</span>`).join('');
function drawStats() {
  const [y, m] = statMonth.split('-').map(Number), now = today(), days = [...N.keys()].filter(lineOf), a = Y.month(S, E, days, statMonth, now), lims = S.catLimit || {};
  const rows = [...new Set([...Object.keys(a.cats), ...Object.keys(lims)])].map(k => [k, a.cats[k] || 0]).sort((p, q) => q[1] - p[1]), top1 = rows[0]?.[1] ? rows[0] : null;
  const prev = Y.compare(S, E, days, statMonth, Y.addMonth(statMonth, -1), now), year = Y.compare(S, E, days, statMonth, Y.addMonth(statMonth, -12), now), saved = Y.savedIn(S, E, statMonth, now);
  const b = BUBBLES[prev?.less ? 'less' : !top1 ? 'empty' : statMonth === now.slice(0, 7) ? 'top' : 'topPast'], kind = k => lang === 'ko' ? t('k')[k] : t('k')[k].toLowerCase();
  let say = L(b.text).replace('{c}', prev?.less ? kind(prev.less.k) : top1 ? kind(top1[0]) : '').replace('{r}', prev?.less ? money(prev.less.by) : ''); say = say[0].toUpperCase() + say.slice(1);
  $('st').innerHTML = cutout(t('m')(y, m).replace(' / ', ' ')); $('st').ariaLabel = t('m')(y, m); $('snext').style.visibility = statMonth >= now.slice(0, 7) ? 'hidden' : '';
  const st = stickers(statMonth), pics = st.filter(e => T.has(e.id)).concat(st.filter(e => !T.has(e.id))).slice(0, 10), card = (k, v, s = '') => `<div class="sc"><span>${t(k)}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  const diff = (k, c) => c ? card(k, c.diff > 0 ? t('more')(money(c.diff)) : c.diff < 0 ? t('lessBy')(money(-c.diff)) : t('same'), c.day ? t('sSame')(c.day) : t('sWhole')) : '';
  const inc = (S.income || []).filter(i => i.date.startsWith(statMonth)), fl = Y.flow(S, E, days, statMonth, now), max = Math.max(1, ...fl.map(f => f.spent + f.fixed));
  $('sbody').innerHTML = `<div class="hi"><div class="ma">${face(b.face)}</div><p class="bub">${esc(say)}</p></div>`
    + (pics.length ? `<div class="spread"><i class="tape t${m % 5}"></i>${pics.map(mini).join('')}</div><button class="btn w" id="album">${t('album')}</button>` : '')
    + `<div class="tot"><div class="m"><span>${t('spentAll')}</span><span>${money(a.spent)}</span></div>${a.fixed ? `<div class="s"><span>${t('paidAll')}</span><span>${money(a.fixed)}</span></div>` : ''}${a.income ? `<div class="s"><span>${t('sIncome')}</span><span>${money(a.income)}</span></div>` : ''}</div>`
    + (rows.length ? `<p class="hint">${t('catSet')}</p>` : '')
    + rows.map(([k, v]) => { const lim = lims[k], p = lim && Math.round(v / lim * 100); return `<button class="cat" data-cat="${k}" style="${color(k)}"><span class="cr"><span><i></i>${t('k')[k]}</span><b>${money(v)}</b></span><span class="tr"><span style="width:${top1 ? v / top1[1] * 100 : 0}%"></span></span>${lim ? `<small class="${v > lim ? 'bad' : ''}">${v > lim ? '! ' : ''}${t('catLim')(p, money(lim))}</small>` : ''}</button>`; }).join('')
    + `<div class="scs">${a.recorded ? card('sKept', `♥ ${a.kept}`, t('sOf')(a.kept, a.recorded)) : ''}${card('sLines', t('days')(a.lines))}${a.frugal ? card('sFrugal', dm(a.frugal.date), t('sSpent')(money(a.frugal.spent))) : ''}${saved != null ? card('sSaved', (saved < 0 ? '-' : '') + money(Math.abs(saved)), t('sSavedH')) : ''}${diff('sPrev', prev)}${diff('sYear', year)}</div>`
    + (fl.length > 1 ? `<h3 class="hand">${t('flow')}</h3><p class="leg"><i></i>${t('fDaily')}<i class="f"></i>${t('fFixed')}</p><div class="flow">${fl.map(f => `<div aria-label="${esc(`${t('m')(...f.m.split('-').map(Number))}: ${t('fDaily')} ${money(f.spent)}, ${t('fFixed')} ${money(f.fixed)}`)}" role="img"><b>${short(f.spent + f.fixed)}</b><span class="col" style="height:${(f.spent + f.fixed) / max * 110}px">${f.fixed ? `<i class="f" style="flex:${f.fixed}"></i>` : ''}${f.spent ? `<i style="flex:${f.spent}"></i>` : ''}</span><span>${t('mon')(+f.m.slice(5))}</span><small>${f.recorded ? `♥ ${f.kept}/${f.recorded}` : ''}</small></div>`).join('')}</div>` : '')
    + inc.map(i => `<div class="brow inc"><span class="cald"><b>${+i.date.slice(8)}</b>${t('mon')(+i.date.slice(5, 7))}</span><span>${esc(i.name || t('incDef'))}</span><span class="side">+${money(i.amount)}<button class="do" data-inc="${esc(i.id)}">${t('bdelS')}</button></span></div>`).join('')
    + (statMonth === now.slice(0, 7) ? `<button class="btn w" id="incadd">${t('incAdd')}</button>` : '') + `<p class="hint">${t('period')(dm(`${statMonth}-01`), dm(a.end))}</p>`;
}
let catKey = null;
$('sbody').onclick = async e => {
  const k = e.target.closest('[data-cat]')?.dataset.cat, i = e.target.closest('[data-inc]')?.dataset.inc;
  if (e.target.closest('#album')) openSheet(statMonth);
  if (k) { catKey = k; $('ctitle').textContent = t('catT')(t('k')[k]); $('camount').value = S.catLimit?.[k] ? num(S.catLimit[k]) : ''; $('cerr').textContent = ''; $('cat').showModal(); }
  if (e.target.closest('#incadd')) { $('iamount').value = $('iname').value = $('ierr').textContent = ''; $('inc').showModal(); }
  if (i) { const was = S.income; await saveIncome(was.filter(x => x.id !== i)); toast(t('deleted'), { undo: () => saveIncome(was) }); }
};
$('cf').onsubmit = async e => {
  e.preventDefault(); const n = digits($('camount').value), old = S.catLimit; S.catLimit = { ...old }; if (n) S.catLimit[catKey] = n; else delete S.catLimit[catKey];
  try { await db.write([saveState()]); } catch { S.catLimit = old; $('cerr').textContent = t('saveErr'); return; } $('cat').close(); render();
};
async function saveIncome(list) { const old = structuredClone(S); S.income = list; M.refresh(S, E, today()); try { await db.write([saveState()]); } catch (x) { S = old; throw x; } render(); }
$('if').onsubmit = async e => {
  e.preventDefault(); const amount = digits($('iamount').value); if (!amount) { $('ierr').textContent = t('needAmt'); return; }
  try { await saveIncome([...(S.income || []), { id: uid(), date: today(), name: $('iname').value.trim(), amount }]); $('inc').close(); toast(t('saved')); } catch { $('ierr').textContent = t('saveErr'); }
};
// Her word when a category passes 80% or all of its limit for the month.
function catWord(e) {
  const lim = S.catLimit?.[e.icon]; if (!lim || e.fixed) return null;
  const all = M.spent(E.filter(x => x.icon === e.icon && x.date.startsWith(e.date.slice(0, 7)))), was = all - e.amount, k = all > lim && was <= lim ? 'catOver' : all >= lim * .8 && was < lim * .8 ? 'catWarn' : null;
  return k && { face: BUBBLES[k].face, text: L(BUBBLES[k].text).replace('{c}', lang === 'ko' ? t('k')[e.icon] : t('k')[e.icon].toLowerCase()).replace('{r}', money(lim - all)).replace(/^./, c => c.toUpperCase()), id: null };
}

/* ---------- five years: the same date, year after year ---------- */
let fiveDate = null;
function drawFive() {
  const now = today(), dd = diaryDay(), d = M.parse(fiveDate), first = [S.cycles[0]?.start ?? now, ...N.keys(), ...E.map(e => e.date)].reduce((a, b) => a < b ? a : b);
  $('ft').textContent = t('dh')(d.getDate(), d.getMonth() + 1); $('ftoday').hidden = fiveDate === dd; $('fnext').style.visibility = fiveDate >= dd ? 'hidden' : '';
  const pic = k => { const l = onDay(k).filter(e => !e.fixed), e = l.find(e => T.has(e.id)) || l[0]; return e ? `<span class="fp">${mini(e)}</span>` : ''; };
  const text = k => `<p style="${V.pen(lang, V.lookOf(k, N.get(k)).pen)}">${esc(lineOf(k))}</p>`, rows = Y.fiveYears(fiveDate, +first.slice(0, 4) + (fiveDate.slice(5) < first.slice(5) ? 1 : 0)), next = rows.find(k => k > now);
  const row = k => {
    const y = k.slice(0, 4), c = `y${rows.indexOf(k)}`, me = k === fiveDate, wd = k === dd ? t('nowTag') : t('wdl')[M.parse(k).getDay()];
    if (k > now) return `<div class="fy wait ${c}"><b>${y}</b><span>${k === next ? t('fiveWait') : ''}</span></div>`;
    return `<button class="fy ${c}${me ? ' me' : ''}" data-y="${k}"><span class="fyh"><b>${y}</b><span>${wd}</span></span>${pic(k)}${lineOf(k) ? text(k) : me && k === dd ? `<p class="q">${esc(question(k))} <u>${t('write')}</u></p>` : ''}</button>`;
  };
  // In the first year four of the five boxes are empty, so last week and last month come first.
  const fresh = !rows.some(k => k < fiveDate && lineOf(k)), old = fresh ? [['wAgo', Y.weekAgo(fiveDate)], ['mAgo', Y.monthAgo(fiveDate)]].filter(([, k]) => k && lineOf(k)) : [];
  const cards = old.map(([w, k], i) => `<button class="ago" data-y="${k}"><i class="tape t${V.lookOf(k, N.get(k)).tape}"></i><small>${t(w)} · ${dm(k)}</small>${pic(k)}${text(k)}</button>`).join('') || (fresh ? `<p class="hint">${t('fiveHint')}</p>` : '');
  $('fbody').innerHTML = rows.filter(k => k <= now).map(row).join('') + cards + rows.filter(k => k > now).map(row).join('');
}
$('fbody').onclick = e => { const k = e.target.closest('[data-y]')?.dataset.y; if (!k) return; if (k === diaryDay() && !lineOf(k)) return openWrite(k); noise('page'); openDay(k); };
const fiveGo = pager({ area: $('five'), page: $('fbody'), can: n => n < 0 || fiveDate < diaryDay(), done: () => noise('page'), turn: n => { fiveDate = M.shift(fiveDate, n); drawFive(); } });
$('fprev').onclick = () => fiveGo(-1); $('fnext').onclick = () => fiveGo(1); $('ftoday').onclick = () => fiveGo(fiveDate < diaryDay() ? 1 : -1, () => { fiveDate = diaryDay(); drawFive(); });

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
    shot = null; $('form').close(); view = date.slice(0, 7); if ($('day').open) cur = date; else if (!old) tab = 'home'; render(); showToday();
    const after = M.spent(onDay(date));
    if (old || e.fixed || date !== now || !l || after <= before) { if (!old) noise('stick'); toast(t('saved')); } else react(before, after, l, first, e);
  } catch (x) { console.warn(x); $('err').textContent = t('saveErr'); } finally { busy = false; }
};
// Late in the month today's square can be under the button at the bottom.
const showToday = () => $('grid').querySelector('.now')?.scrollIntoView({ block: 'nearest' });
// What she does after a purchase today.
function react(before, after, l, first, e) {
  const was = M.mood(before, l.limit), is = M.mood(after, l.limit);
  let p; const cw = catWord(e);
  if (is === 'over') { p = pick(was === 'over' ? 'again' : 'over'); popup(p, false, `${t('over')} ${money(after - l.limit)}`); }
  else if (is === 'warn' && was !== 'warn') { p = pick('warn'); popup(p, false, `${t('left')} ${money(l.limit - after)}`); }
  else if (cw) popup(cw, false);
  else {
    p = is === 'half' && was !== 'half' ? pick('half') : first ? pick('first') : null;
    toast(p ? p.text : t('saved'), p ? { face: e.icon === 'food' && p.face === 'normal' ? 'eat' : p.face } : {});
  }
  if (p?.id && S.auto) speak(p.id); else noise('stick');   // never both at once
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
  const l = limit(today());
  $('sum').innerHTML = l ? `<div class="m"><span class="hand">${t('perDay')}</span><span>${money(l.limit)}</span></div><div class="s"><span>${l.short ? t('shortBy') : t('freeNow')}</span><span>${money(l.short || l.left)}</span></div><div class="s"><span>${t('untilPay')}</span><span>${t('days')(l.days)}</span></div>` : '';
  $('bakh').textContent = t('backuph') + (S.backupAt ? ' ' + t('last')(dm(S.backupAt)) : '');
}
function openSettings() {
  const c = M.cycleOf(S, today());
  $('salary').value = num(S.salary); $('savings').value = S.savings ? num(S.savings) : ''; $('payday').value = S.payday;
  $('firstbox').hidden = c?.first == null; if (c?.first != null) { $('first').value = num(c.first); }
  $('auto').checked = S.auto; $('loud').checked = S.loud; $('sfx').checked = S.sfx ?? true; $('eve').value = eveFrom(); $('lang').value = lang; $('serr').textContent = $('berr').textContent = '';
  $('bak').hidden = PREVIEW; drawLock(); resetBackup(); drawSettings(); $('set').showModal(); $('set').scrollTop = 0;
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
$('eve').onchange = () => { S.eve = +$('eve').value; db.write([saveState()]).catch(() => { }); render(); };
for (const k of ['auto', 'loud', 'sfx']) $(k).onchange = () => { S[k] = $(k).checked; db.write([saveState()]).catch(() => { }); };
function setLang(l) { lang = l; audio.pause(); fetchVoices(); try { localStorage.setItem('so-lang', l); } catch { } words(); if (S?.demo) return restartSample(); if (S) { S.cur = won() ? 'KRW' : 'VND'; db.write([saveState()]).catch(() => { }); render(); } }
/** Asks before something that changes the whole book. */
const confirm2 = (text, yes, no) => new Promise(done => {
  $('askt').textContent = text; $('askyes').textContent = yes; $('askno').textContent = no; let r = null;
  $('askyes').onclick = () => { r = true; $('ask').close(); }; $('askno').onclick = () => { r = false; $('ask').close(); }; $('ask').onclose = () => done(r); $('ask').showModal();
});
$('lang').onchange = async () => {
  if (S.demo) return setLang($('lang').value);
  $('lang').value = lang;
  if (await confirm2(t('langask'), t('langyes'), t('langno'))) { setLang(lang === 'ko' ? 'vi' : 'ko'); $('lang').value = lang; }
};

/* ---------- a lock of four numbers ---------- */
// It keeps curious people out of the app. The records themselves are not encrypted.
const canLock = !!globalThis.crypto?.subtle;
const hash = async (pin, salt) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 1e5 }, k, 256))].map(b => b.toString(16).padStart(2, '0')).join(''); };
const keepLock = async l => { const old = S.lock; if (l) S.lock = l; else delete S.lock; try { await db.write([saveState()]); } catch (x) { S.lock = old; throw x; } drawLock(); };
function drawLock() { $('lockbox').hidden = !canLock || PREVIEW; $('lockb').textContent = t(S.lock ? 'lockOff' : 'lockOn'); }
$('lockb').onclick = async () => {
  if (S.lock) { if (await askPin(true)) { await keepLock(null); toast(t('lockGone')); } return; }
  $('npin').value = $('npin2').value = $('nhint').value = $('nerr').textContent = ''; $('newpin').showModal();
};
$('nf').onsubmit = async e => {
  e.preventDefault(); const p = $('npin').value; if (!/^\d{4}$/.test(p)) return $('nerr').textContent = t('pinFour'); if (p !== $('npin2').value) return $('nerr').textContent = t('pinSame');
  const salt = uid(); try { await keepLock({ salt, hash: await hash(p, salt), hint: $('nhint').value.trim(), off: null }); } catch { $('nerr').textContent = t('saveErr'); return; }
  $('newpin').close(); toast(t('lockDone'));
};
let locked = null, wrong = 0;
/** Shows the lock until the right numbers are typed. cancel = it may be left, when the lock is being switched off. */
function askPin(cancel) {
  $('lpin').value = $('lerr').textContent = ''; $('lpin').disabled = false; $('lhint').hidden = true; $('lback').hidden = !cancel; $('lforgot').hidden = !!cancel; $('lma').innerHTML = face('normal');
  return new Promise(done => { locked = { cancel, done }; if (!$('lock').open) $('lock').showModal(); });
}
const unlock = ok => { const l = locked; locked = null; $('lock').close(); l?.done(ok); };
$('lock').oncancel = e => { if (!locked?.cancel) e.preventDefault(); };
$('lock').onclose = () => { if (!locked) return; if (locked.cancel) unlock(false); else $('lock').showModal(); };
$('lback').onclick = () => unlock(false);
$('lpin').oninput = async () => {
  const p = $('lpin').value = $('lpin').value.replace(/\D/g, '').slice(0, 4); if (p.length < 4) return;
  $('lpin').disabled = true; const good = await hash(p, S.lock.salt) === S.lock.hash;
  if (good) { wrong = 0; if (S.lock.off) await keepLock({ ...S.lock, off: null }).catch(() => { }); return unlock(true); }
  $('lpin').value = ''; $('lerr').textContent = t('pinBad'); const wait = ++wrong % 5 ? 0 : 30; if (wait) $('lerr').textContent = t('pinWait')(wait);
  setTimeout(() => { $('lpin').disabled = false; $('lpin').focus(); if (wait) $('lerr').textContent = ''; }, wait * 1e3);
};
// Forgotten numbers must not cost years of a diary: the hint, and a lock that opens by itself a day after it was asked to.
function drawHint() {
  const d = S.lock.off && new Date(S.lock.off);
  $('lhint').hidden = false; $('lhintt').textContent = S.lock.hint ? t('hintIs')(S.lock.hint) : t('hintNone'); $('loff').hidden = !!d; $('loffat').textContent = d ? t('offAt')(dm(M.iso(d)), `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`) : '';
}
$('lforgot').onclick = drawHint;
$('loff').onclick = async () => { await keepLock({ ...S.lock, off: Date.now() + 864e5 }).catch(() => { }); drawHint(); };
async function guard() {
  if (!S?.lock || locked) return !locked;
  if (S.lock.off && Date.now() >= S.lock.off) { await keepLock(null); return true; }
  return canLock ? askPin() : true;
}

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
$('billset').onclick = () => { $('set').close(); $('day').close(); go('billp'); };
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
    const parts = [JSON.stringify({ app: 'so-sticker', v: 1, state: { ...S, lock: undefined }, days: [...N.values()] }) + '\n'];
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
const goodDay = d => typeof d?.id === 'string' && d.id.startsWith('d:') && isDate(d.id.slice(2)) && (d.text === undefined || typeof d.text === 'string');
$('imp').onchange = $('uimp').onchange = async ev => {
  const f = ev.target.files[0], err = $(ev.target.id === 'uimp' ? 'uerr' : 'berr'); ev.target.value = ''; if (!f) return; err.textContent = '';
  try {
    let state = null, days = null; const list = [], thumbs = new Map(), ops = [['entries', 'clear'], ['thumbs', 'clear'], ['photos', 'clear']];
    for await (const line of linesOf(f)) {
      const j = JSON.parse(line);
      if (!state) { if (j.app !== 'so-sticker' || !goodState(j.state)) throw Error('not ours'); state = { ...blank(), ...j.state, id: 'state', nospend: { ...j.state.nospend } }; if (Array.isArray(j.days)) days = new Map(j.days.filter(goodDay).map(d => [d.id.slice(2), d])); continue; }
      const e = j.e; if (typeof e?.id !== 'string' || !isDate(e.date) || !/^\d\d:\d\d$/.test(e.time) || !(e.amount > 0) || !DRAWINGS[e.icon]) throw Error('bad entry');
      list.push(e); ops.push(['entries', 'put', e]);
      if (isPic(j.thumb)) { thumbs.set(e.id, j.thumb); ops.push(['thumbs', 'put', { id: e.id, data: j.thumb }]); if (isPic(j.photo)) ops.push(['photos', 'put', { id: e.id, data: j.photo }]); }
    }
    if (!state) throw Error('empty');
    if ((E.length || N.size) && !S?.demo && !await confirm2(t('impAsk'), t('impYes'), t('cancel'))) return;
    // A backup made before the diary has no lines in it: the ones on this phone then stay.
    if (days) { for (const d of N.values()) ops.push(['meta', 'delete', d.id]); for (const d of days.values()) ops.push(['meta', 'put', d]); }
    if (S?.lock) state.lock = S.lock; else delete state.lock;   // the lock belongs to this phone, not to a file
    ops.push(['meta', 'put', state]); await db.write(ops);
    S = state; if (days) N = days; S.cur = won() ? 'KRW' : 'VND'; E = list; T = thumbs; words(); if (M.roll(S, E, today())) await db.write([saveState()]);
    if ($('setup').open) $('setup').close(); $('set').close(); render(); toast(t('restored'));
  } catch (x) { console.warn(x); err.textContent = t('badFile'); }
};

/* ---------- moving around ---------- */
const moveMonth = Y.addMonth;
// A finger to the left turns to what comes next, like a page of a book. The arrows make the same movement.
const page = () => noise('page');
const monthGo = pager({ area: document.querySelector('.cal'), page: $('grid'), done: page, turn: n => { view = moveMonth(view, n); render(); } });
const statGo = pager({ area: $('stat'), page: $('sbody'), done: page, can: n => n < 0 || statMonth < today().slice(0, 7), turn: n => { statMonth = moveMonth(statMonth, n); drawStats(); } });
const dayGo = pager({ area: $('day'), page: $('dbody'), done: page, scroller: $('day'), skip: '#tray', left: 4, can: n => n < 0 || cur !== today(), turn: n => { closeTray(); cur = M.shift(cur, n); return drawDay(); } });
$('prev').onclick = () => monthGo(-1); $('next').onclick = () => monthGo(1); $('sprev').onclick = () => statGo(-1); $('snext').onclick = () => statGo(1);
const toMonth = m => m !== view && monthGo(m > view ? 1 : -1, () => { view = m; render(); });

// A tap on the name of the month: any month of any year.
let J = null;   // {year, now: the month that is shown, last: the latest that may be chosen, go}
function drawJump() {
  const has = new Set([...E.map(e => e.date.slice(0, 7)), ...[...N.keys()].map(d => d.slice(0, 7))]), now = today().slice(0, 7);
  $('jyear').textContent = t('yr')(J.year); $('jnext').style.visibility = J.last && J.year >= +J.last.slice(0, 4) ? 'hidden' : '';
  $('jmonths').innerHTML = Array.from({ length: 12 }, (_, i) => { const m = `${J.year}-${String(i + 1).padStart(2, '0')}`; return `<button type="button" data-m="${m}"${J.last && m > J.last ? ' disabled' : ''}${m === J.now ? ' aria-current="true"' : ''} class="${m === now ? 'now' : ''}${has.has(m) ? ' has' : ''}" aria-label="${t('mon')(i + 1)}${has.has(m) ? ', ' + t('hasRec') : ''}">${t('mon')(i + 1)}</button>`; }).join('');
}
function openJump(now, last, go) { J = { year: +now.slice(0, 4), now, last, go }; drawJump(); $('jump').showModal(); }
$('mon').onclick = () => openJump(view, null, toMonth);
$('st').onclick = () => openJump(statMonth, today().slice(0, 7), m => m !== statMonth && statGo(m > statMonth ? 1 : -1, () => { statMonth = m; drawStats(); }));
$('jprev').onclick = () => { J.year--; drawJump(); }; $('jnext').onclick = () => { J.year++; drawJump(); };
$('jmonths').onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (m) { $('jump').close(); J.go(m); } };

$('grid').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { noise('page'); openDay(b.dataset.d); } };
$('dprev').onclick = () => dayGo(-1); $('dnext').onclick = () => dayGo(1); $('day').onclose = closeTray;
$('dbody').onclick = e => { const b = e.target.closest('[data-id]'); if (b) openForm(E.find(x => x.id === b.dataset.id)); if (e.target.closest('#story')) openWrite(cur); };
$('add').onclick = () => openForm(); $('dadd').onclick = () => openForm(null, cur === today() ? null : cur);
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => $(b.dataset.close).close();
$('form').onclose = () => { shot = null; picRun++; $('photo').replaceChildren(); };
// The panels from below also close when they are pulled down, or by a tap above them. What was typed is not lost that way without asking.
const typed = id => [...$(id).querySelectorAll('.in:not(#eve,#lang)')].map(i => i.value.replace(/[.,]/g, '')).join('\n') + (id === 'form' ? `\n${!!shot}${D?.photo || D?.thumb || ''}` : '');
for (const d of document.querySelectorAll('dialog.sheet')) {
  const id = d.id, show = d.showModal; let was = '';
  d.showModal = () => { show.call(d); was = typed(id); };
  const may = () => { if (typed(id) === was) return true; confirm2(t('loseT'), t('loseN'), t('loseY')).then(stay => { if (stay === false) d.close(); }); return false; };
  pull(d, ask => ask ? may() : d.close());
  d.onclick = e => { if (e.target === d && e.clientY < d.getBoundingClientRect().top && may()) d.close(); };
}
pull($('tray'), ask => ask || closeTray(), () => true);

/* ---------- sample data, only inside a preview ---------- */
async function seed() {
  const ko = lang === 'ko', n = today(), pick2 = (v, k) => ko ? k : v;
  const s = Object.assign(blank(), { demo: true, cur: pick2('VND', 'KRW'), salary: pick2(18e6, 28e5), savings: pick2(2e6, 3e5), payday: 1,
    bills: [{ id: 'd1', name: t('bn').home, icon: 'home', amount: pick2(3e6, 5e5), day: 5 }, { id: 'd2', name: t('bn').power, icon: 'bill', amount: pick2(42e4, 45e3), day: 13 }] });
  const first = M.shift(n, -27); s.cycles = [M.firstCycle(first, 1, pick2(9e6, 15e5))];
  const rows = [[0, 'food', 65000, 'Cơm hộp', '11:52', 6500, '도시락'], [0, 'drink', 25000, 'Trà sữa', '14:10', 4800, '밀크티'], [1, 'food', 55000, 'Hủ tiếu', '12:10', 9500, '칼국수'], [1, 'wear', 320000, 'Áo thun', '15:45', 25000, '티셔츠'], [1, 'beauty', 410000, 'Son môi', '20:30', 18000, '립스틱'], [2, 'ride', 40000, '', '08:05', 3000, ''], [2, 'drink', 45000, 'Cà phê', '09:20', 4500, '커피'], [4, 'shop', 180000, 'Đi chợ', '17:30', 32000, '마트'], [5, 'fun', 150000, 'Xem phim', '19:00', 15000, '영화'], [5, 'food', 120000, 'Lẩu', '21:15', 18000, '삼겹살'], [7, 'food', 50000, 'Phở', '07:40', 4000, '김밥'], [9, 'gift', 850000, 'Quà sinh nhật', '16:00', 50000, '생일 선물'], [9, 'drink', 90000, 'Trà sữa', '16:45', 9600, '밀크티'], [12, 'food', 70000, 'Cơm tấm', '12:30', 9000, '덮밥'], [18, 'shop', 230000, 'Đi chợ', '18:10', 41000, '마트']];
  const list = rows.map(([d, icon, amount, name, time, kAmount, kName], i) => ({ id: 'demo' + i, date: M.shift(n, -d), time, amount: pick2(amount, kAmount), name: pick2(name, kName), icon, cut: false, rot: [-5, 4, -2, 5, -4][i % 5], at: i }));
  s.cycles[0].snaps.push({ from: first, free: M.freeMoney(s, list, s.cycles[0]), end: s.cycles[0].end }); M.roll(s, list, n); s.nospend[M.shift(n, -3)] = true; s.praised = n;
  const say = [[1, 'Trà sữa với nhỏ bạn thân, cười đau bụng.', '친구랑 밀크티 마시면서 배 아프게 웃었다.'], [2, 'Trời mưa, nằm nghe nhạc cả buổi tối.', '비 오는 날, 저녁 내내 음악만 들었다.'], [7, 'Hoàng hôn hôm nay đẹp quá trời.\nHôm nay mình giỏi lắm!', '퇴근길 노을이 진짜 예뻤다.\n오늘의 나, 수고했어!'], [9, 'Sinh nhật nhỏ bạn. Nó thích quà lắm!', '친구 생일. 선물 받고 엄청 좋아했다!']];
  if (Y.monthAgo(n)) say.push([M.daysBetween(Y.monthAgo(n), n), 'Nằm trong mền coi phim cả buổi tối.\nCũng cần có ngày như vầy.', '저녁 내내 이불 속에서 영화.\n이런 날도 필요해.']);
  const days = say.map(([d, vi, k]) => ({ id: 'd:' + M.shift(n, -d), text: pick2(vi, k), at: 0 }));
  await db.write([['meta', 'put', s], ...list.map(e => ['entries', 'put', e]), ...days.map(d => ['meta', 'put', d])]); S = s; E = list; N = new Map(days.map(d => [d.id.slice(2), d]));
}
const wipe = () => db.write([['entries', 'clear'], ['thumbs', 'clear'], ['photos', 'clear'], ['meta', 'clear']]);
async function restartSample() { await wipe(); T = new Map(); N = new Map(); await seed(); words(); render(); $('set').close(); }
$('wipe').onclick = async () => { await wipe(); S = null; E = []; T = new Map(); N = new Map(); $('sample').hidden = true; words(); openSetup(); };

/* ---------- start, and every return to the app ---------- */
let lastDay = today();
async function wake() {
  if (!S) return;
  const now = today(); let dirty = M.roll(S, E, now);
  if (lastDay !== now) { if (view === lastDay.slice(0, 7)) view = now.slice(0, 7); lastDay = now; }
  const y = M.shift(now, -1), n = S.praised === now || document.querySelector('dialog[open]') ? 0 : M.streak(S, E, y, now);
  if (n) { S.praised = now; dirty = true; }
  const d = diaryDay(), ask = V.isEvening(new Date(), eveFrom()) && !lineOf(d) && S.evSeen !== d && M.cycleOf(S, d) && !document.querySelector('dialog[open]'), p = n && pick(n >= 3 ? 'streak' : 'kept', n);
  if (ask) { S.evSeen = d; dirty = true; if (p) praise = { ...p, day: now }; }   // the praise waits in the speech bubble
  if (dirty) await db.write([saveState()]).catch(() => { });
  render();
  if (ask) openWrite(d, true); else if (n) popup(p, true, n > 1 ? t('streak')(n) : '');
}
let away = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { away = Date.now(); return audio.pause(); }
  if (Date.now() - away > 6e4 && !await guard()) return;   // a short look at something else does not lock
  if (!$('form').open && !locked) wake();
});

words(); await db.open();
S = await db.get('meta', 'state') || null; E = await db.all('entries'); T = new Map((await db.all('thumbs')).map(x => [x.id, x.data]));
N = new Map((await db.all('meta')).filter(x => x.id.startsWith('d:')).map(x => [x.id.slice(2), x]));
if (!S && PREVIEW) await seed();
if (S) S.cur = won() ? 'KRW' : 'VND';   // only decides how the daily limit is rounded
words();
if (S) { await guard(); await wake(); showToday(); } else {
  openSetup();
  if (IOS && !HOME_APP) { $('ima').innerHTML = face('cheer'); $('install').showModal(); }
}
if (!PREVIEW && 'serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(() => { }); fetchVoices(); }
