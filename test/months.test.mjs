import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../money.js';
import * as Y from '../months.js';
import * as V from '../diary.js';

const e = (date, amount, icon = 'food', more = {}) => ({ id: date + amount + icon, date, time: '12:00', amount, icon, name: '', at: 0, ...more });
function book(start, payday, today, entries = [], more = {}) {
  const s = { salary: 10000000, savings: 1000000, payday, bills: [], nospend: {}, cycles: [], ...more };
  s.cycles = [M.firstCycle(start, payday, 3000000)]; s.cycles[0].snaps.push({ from: start, free: M.freeMoney(s, entries, s.cycles[0]), end: s.cycles[0].end }); M.roll(s, entries, today); return s;
}
test('a month is counted to today, bills apart', () => {
  const l = [e('2027-02-01', 50000), e('2027-02-03', 70000, 'drink'), e('2027-02-05', 900000, 'home', { fixed: true, bill: 'x', cycle: '2027-02-01' }), e('2027-02-09', 10000)], s = book('2027-02-01', 1, '2027-02-08', l);
  const a = Y.month(s, l, ['2027-02-03', '2027-02-09', '2027-01-31'], '2027-02', '2027-02-08');
  assert.deepEqual([a.spent, a.fixed, a.recorded, a.kept, a.lines], [120000, 900000, 2, 2, 1]); assert.deepEqual(a.cats, { food: 50000, drink: 70000 });
  assert.equal(a.frugal, null);   // two days are too few
  assert.deepEqual(Y.month(s, l, [], '2027-02', '2027-02-20').frugal, { date: '2027-02-09', spent: 10000 });
});
test('months are compared to the same day', () => {
  const l = [e('2027-01-05', 100000), e('2027-01-20', 500000), e('2027-02-05', 130000)], s = book('2027-01-01', 1, '2027-02-10', l);
  assert.deepEqual(Y.compare(s, l, [], '2027-02', '2027-01', '2027-02-10'), { diff: 30000, day: 10, less: null });
  assert.equal(Y.compare(s, l, [], '2027-02', '2027-01', '2027-03-10').diff, -470000);
  assert.equal(Y.compare(s, l, [], '2027-02', '2026-02', '2027-02-10'), null);
});
test('a smaller category is praised only after 20 recorded days in both months', () => {
  const l = []; for (let d = 1; d <= 22; d++) { const x = String(d).padStart(2, '0'); l.push(e(`2027-01-${x}`, 50000, 'drink'), e(`2027-02-${x}`, 30000, 'drink')); }
  const s = book('2027-01-01', 1, '2027-03-02', l);
  assert.deepEqual(Y.compare(s, l, [], '2027-02', '2027-01', '2027-03-02').less, { k: 'drink', by: 440000 });
  const gaps = l.filter(x => x.date < '2027-02-15'); assert.equal(Y.compare(s, gaps, [], '2027-02', '2027-01', '2027-03-02').less, null);
});
test('kept money is counted once at the end of a pay cycle', () => {
  const l = [e('2027-02-10', 4000000)], s = book('2027-01-20', 1, '2027-03-05', l);
  assert.equal(Y.savedIn(s, l, '2027-01', '2027-03-05'), 3000000);               // first, partial cycle: what was left of the 3,000,000
  assert.equal(Y.savedIn(s, l, '2027-02', '2027-03-05'), 1000000 + 9000000 - 4000000);
  assert.equal(Y.savedIn(s, l, '2027-03', '2027-03-05'), null);
  s.savings = 5000000; assert.equal(Y.savedIn(s, l, '2027-02', '2027-03-05'), 6000000);   // a later change does not rewrite the past
});
test('other income raises the limit of the days that are left', () => {
  const s = book('2027-02-01', 1, '2027-02-10'), was = M.limitOn(s, [], '2027-02-10').limit, past = M.limitOn(s, [], '2027-02-05').limit;
  s.income = [{ id: 'i', date: '2027-02-10', amount: 1900000, name: '' }]; M.refresh(s, [], '2027-02-10');
  assert.equal(M.limitOn(s, [], '2027-02-10').limit, was + 100000); assert.equal(M.limitOn(s, [], '2027-02-05').limit, past);
  assert.equal(Y.month(s, [], [], '2027-02', '2027-02-28').income, 1900000);
});
test('the flow starts with the first month of use', () => {
  const s = book('2026-12-10', 1, '2027-02-10'); assert.deepEqual(Y.flow(s, [], [], '2027-02', '2027-02-10').map(x => x.m), ['2026-12', '2027-01', '2027-02']);
});
test('five years of a date', () => {
  assert.deepEqual(Y.fiveYears('2027-03-12', 2027), ['2027-03-12', '2028-03-12', '2029-03-12', '2030-03-12', '2031-03-12']);
  assert.deepEqual(Y.fiveYears('2033-03-12', 2027).map(d => +d.slice(0, 4)), [2029, 2030, 2031, 2032, 2033]);
  assert.deepEqual(Y.fiveYears('2028-02-29', 2027), ['2028-02-29']);
  assert.equal(Y.monthAgo('2027-03-31'), null); assert.equal(Y.monthAgo('2027-01-15'), '2026-12-15'); assert.equal(Y.weekAgo('2027-01-03'), '2026-12-27');
});
test('the diary day changes at four in the morning', () => {
  assert.equal(V.diaryDay(M, new Date(2027, 2, 1, 3, 59)), '2027-02-28'); assert.equal(V.diaryDay(M, new Date(2027, 2, 1, 4, 0)), '2027-03-01');
  const at = h => V.isEvening(new Date(2027, 2, 1, h), 20); assert.deepEqual([19, 20, 23, 1, 4, 9].map(at), [false, true, true, true, false, false]); assert.equal(V.isEvening(new Date(2027, 2, 1, 23), 24), false);
});
