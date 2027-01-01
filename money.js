// Dates, money and the daily limit. No screen code here, so it can be tested alone.
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const shift = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
export const vnd = n => num(n) + ' ₫';
export const short = n => n >= 1e6 ? String(Math.round(n / 1e5) / 10).replace('.', ',') + 'tr' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
export const digits = s => Number(String(s).replace(/\D/g, '').slice(0, 11));

// A monthly day of 31 means the last day in shorter months.
const isMonthDay = (date, day) => { const d = parse(date); return d.getDate() === Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()); };
const lastDayBeforePay = (date, payday) => { let d = date; while (!isMonthDay(shift(d, 1), payday)) d = shift(d, 1); return d; };

/*
 state: {salary, savings, payday, bills: [{id, name, icon, amount, day}], cycles}
 A cycle runs from one payday to the day before the next:
   {start, end, first, snaps: [{from, free, end}]}
 first  = the money left when the app was first used mid-cycle (null in a full cycle).
 snaps  = the money free for daily spending, from that date on. Changing the salary or a bill adds a snap
          from today, so the limits (and hearts) of past days stay as they were.
 income: [{id, date, name, amount}], money besides the salary; it is added to the cycle it came in.
 entries: {date, amount, fixed, bill, cycle, ...}; a paid bill is an entry with fixed = true.
*/
export const firstCycle = (date, payday, first) => ({ start: date, end: lastDayBeforePay(date, payday), first: isMonthDay(date, payday) ? null : first, snaps: [] });
export const isPayday = isMonthDay;
export const cycleOf = (s, date) => s.cycles.findLast(c => c.start <= date) ?? null;
export function dueDate(c, bill) { for (let d = c.start; d <= c.end; d = shift(d, 1)) if (isMonthDay(d, bill.day)) return d; return null; }

/** The due date in this cycle, or the first one after it. */
export function nextDue(c, bill) { let d = dueDate(c, bill); if (!d) for (d = shift(c.end, 1); !isMonthDay(d, bill.day);) d = shift(d, 1); return d; }

export const paidEntry = (entries, c, bill) => entries.find(e => e.fixed && e.bill === bill.id && e.cycle === c.start);
// Bills that this cycle still has to pay.
export const unpaid = (s, entries, c) => s.bills.filter(b => dueDate(c, b) && !paidEntry(entries, c, b));

export function freeMoney(s, entries, c) {
  const paid = entries.filter(e => e.fixed && e.cycle === c.start).reduce((a, e) => a + e.amount, 0);
  const waiting = unpaid(s, entries, c).reduce((a, b) => a + b.amount, 0);
  const extra = (s.income || []).filter(i => i.date >= c.start && i.date <= c.end).reduce((a, i) => a + i.amount, 0);
  return (c.first ?? s.salary - s.savings) + extra - paid - waiting;
}
/** Call after any change to salary, savings, bills or paid bills. */
export function refresh(s, entries, today) {
  const c = cycleOf(s, today); if (!c) return;
  const free = freeMoney(s, entries, c), last = c.snaps.at(-1); c.saving = s.savings;
  if (last && last.free === free && last.end === c.end) return;
  if (last?.from === today) Object.assign(last, { free, end: c.end });
  else c.snaps.push({ from: last ? today : c.start, free, end: c.end });
}
/** Opens the cycles that began since the last visit. Returns true if it added any. */
export function roll(s, entries, today) {
  let added = false;
  while (s.cycles.length && s.cycles.at(-1).end < today) {
    const start = shift(s.cycles.at(-1).end, 1), c = { start, end: lastDayBeforePay(start, s.payday), first: null, saving: s.savings, snaps: [] };
    s.cycles.push(c); c.snaps.push({ from: start, free: freeMoney(s, entries, c), end: c.end }); added = true;
  }
  return added;
}
export function changePayday(s, entries, day, today) {
  s.payday = day;
  const c = cycleOf(s, today);
  if (isMonthDay(today, day) && c.start < today) { c.end = shift(today, -1); s.cycles.push({ start: today, end: lastDayBeforePay(today, day), first: null, snaps: [] }); }
  else c.end = lastDayBeforePay(today, day);
}

export const spent = list => list.reduce((a, e) => a + (e.fixed ? 0 : e.amount), 0);
/** The limit of one day: {limit, short, left, days}, or null for a day before the app was used. */
export function limitOn(s, entries, date) {
  const c = cycleOf(s, date); if (!c?.snaps.length) return null;
  const n = c.snaps.findLast(x => x.from <= date) ?? c.snaps[0];
  const step = s.cur === 'KRW' ? 100 : 1000;   // the limit is rounded down to this
  const left = n.free - spent(entries.filter(e => e.date >= c.start && e.date < date)), days = daysBetween(date, n.end) + 1;
  return { limit: Math.max(0, Math.floor(left / days / step) * step), short: Math.max(0, -left), left, days };
}
export const mood = (sum, limit) => sum > limit ? 'over' : !sum ? 'zero' : sum >= limit * .8 ? 'warn' : sum >= limit * .5 ? 'half' : 'good';
/** 'kept', 'over' or null when nothing was recorded. Today counts as kept only after "I spent nothing". */
export function dayResult(s, entries, date, today) {
  const l = limitOn(s, entries, date); if (!l || date > today) return null;
  const list = entries.filter(e => e.date === date && !e.fixed), sum = spent(list);
  if (!list.length) return s.nospend[date] ? 'kept' : null;
  return sum > l.limit ? 'over' : date < today ? 'kept' : null;
}
export function streak(s, entries, date, today) { let n = 0; while (dayResult(s, entries, date, today) === 'kept') { n++; date = shift(date, -1); } return n; }
/** Things bought before, most often first: one entry for each, the latest. hasPic(id) tells if it has a photo sticker. */
export function regulars(entries, hasPic, from, max = 10) {
  const groups = new Map();
  for (const e of entries) {
    if (e.fixed || e.date < from) continue;
    // Without a name, a photo is one thing (also when it was used again), and a drawing is one thing for each price.
    const key = JSON.stringify(e.name ? [e.icon, e.name.toLowerCase()] : hasPic(e.id) ? [0, e.like || e.id] : [e.icon, e.amount, 0]);
    const g = groups.get(key) || { n: 0, e: null, pic: null }, later = (a, b) => !b || a.date + a.time > b.date + b.time || (a.date + a.time === b.date + b.time && a.at > b.at);
    g.n++; if (later(e, g.e)) g.e = e; if (hasPic(e.id) && later(e, g.pic)) g.pic = e; groups.set(key, g);
  }
  const when = g => g.e.date + g.e.time;
  return [...groups.values()].sort((a, b) => b.n - a.n || (when(a) < when(b) ? 1 : -1)).slice(0, max);
}
