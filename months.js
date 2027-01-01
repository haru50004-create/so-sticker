// Numbers of a month and the pages of five years. No screen code here, so it can be tested alone.
import * as M from './money.js';
const pad = n => String(n).padStart(2, '0');
export const addMonth = (m, n) => { const [y, k] = m.split('-').map(Number), d = new Date(y, k - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const lastDay = m => M.shift(addMonth(m, 1) + '-01', -1);
const sum = l => l.reduce((a, e) => a + e.amount, 0);

/** One month up to a day of it: what was spent, by category, and how the days went. */
export function month(s, entries, lines, m, today, upTo = 31) {
  const end = [lastDay(m), today, `${m}-${pad(upTo)}`].sort()[0], list = entries.filter(e => e.date.startsWith(m) && e.date <= end), daily = list.filter(e => !e.fixed), cats = {};
  for (const e of daily) cats[e.icon] = (cats[e.icon] || 0) + e.amount;
  let kept = 0, recorded = 0, frugal = null;
  for (let d = m + '-01'; d <= end; d = M.shift(d, 1)) {
    const on = daily.filter(e => e.date === d); if (!on.length && !s.nospend[d]) continue;
    recorded++; if (M.dayResult(s, entries, d, today) === 'kept') kept++;
    // By what was spent, not by what was left: the limit of the last day before payday is all the money that remains.
    if (d < today && (!frugal || sum(on) < frugal.spent)) frugal = { date: d, spent: sum(on) };
  }
  return { m, end, spent: sum(daily), fixed: sum(list.filter(e => e.fixed)), income: sum((s.income || []).filter(i => i.date.startsWith(m) && i.date <= end)), cats, kept, recorded, frugal: recorded > 2 ? frugal : null, lines: lines.filter(d => d.startsWith(m) && d <= end).length, n: list.length };
}
/** This month next to another one, both counted to the same day of the month. null when the other one has nothing. */
export function compare(s, entries, lines, m, other, today) {
  const a = month(s, entries, lines, m, today), now = a.end < lastDay(m), b = month(s, entries, lines, other, today, now ? +a.end.slice(8) : 31);
  if (!b.recorded || !a.recorded) return null;
  // A month with gaps looks cheaper than it was, so a smaller category is praised only after 20 recorded days in both.
  const less = a.recorded >= 20 && b.recorded >= 20 ? Object.keys(b.cats).map(k => ({ k, by: b.cats[k] - (a.cats[k] || 0) })).filter(x => x.by > 0).sort((x, y) => y.by - x.by)[0] : null;
  return { diff: a.spent - b.spent, day: now ? +a.end.slice(8) : null, less: less || null };
}
/** The last months, oldest first, from the first one in which the app was used. */
export function flow(s, entries, lines, m, today, n = 6) {
  const first = s.cycles[0]?.start.slice(0, 7) ?? m;
  return Array.from({ length: n }, (_, i) => addMonth(m, i - n + 1)).filter(x => x >= first).map(x => month(s, entries, lines, x, today));
}
/** Money kept at the end of the pay cycles that ended in this month: the savings plus what was left on the last day, once for each cycle. */
export function savedIn(s, entries, m, today) {
  const done = s.cycles.filter(c => c.end < today && c.end.startsWith(m) && c.snaps.length); if (!done.length) return null;
  return done.reduce((a, c) => a + (c.first == null ? c.saving ?? s.savings : 0) + c.snaps.at(-1).free - M.spent(entries.filter(e => e.date >= c.start && e.date <= c.end)), 0);
}

const real = d => M.iso(M.parse(d)) === d;
/** The same date in five years, the oldest first. A 29 February has only its leap years. */
export function fiveYears(date, firstYear) {
  const y = +date.slice(0, 4), from = y - firstYear > 4 ? y - 4 : Math.min(firstYear, y);
  return Array.from({ length: 5 }, (_, i) => `${from + i}${date.slice(4)}`).filter(real);
}
export const weekAgo = date => M.shift(date, -7);
/** The same day one month before, or null when that month is too short. */
export const monthAgo = date => { const d = addMonth(date.slice(0, 7), -1) + date.slice(7); return real(d) ? d : null; };
