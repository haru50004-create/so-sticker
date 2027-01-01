import test from 'node:test';import a from 'node:assert/strict';import * as M from '../money.js';
const S=(o={})=>({salary:30e6,savings:0,payday:1,bills:[],cycles:[],nospend:{},...o});const E=(date,amount,o={})=>({date,amount,...o});
const boot=(s,d,first)=>{s.cycles=[M.firstCycle(d,s.payday,first)];M.refresh(s,[],d);return s};
test('plan example 467k',()=>{const s=boot(S({bills:[{id:'r',amount:15.5e6,day:5}]}),'2026-12-01');a.equal(M.limitOn(s,[],'2026-12-01').limit,467000);a.equal(s.cycles[0].end,'2026-12-31')});
test('limit fixed during day, falls next day',()=>{const s=boot(S(),'2026-12-01'),e=[E('2026-12-01',3e6)];a.equal(M.limitOn(s,e,'2026-12-01').limit,967000);a.equal(M.limitOn(s,e,'2026-12-02').limit,900000)});
test('mid start uses money left; past due bill not subtracted',()=>{const s=boot(S({bills:[{id:'a',amount:1e6,day:5},{id:'b',amount:4e5,day:30}]}),'2026-12-28',2.4e6);a.equal(M.limitOn(s,[],'2026-12-28').limit,500000)});
test('roll + payday 31 + feb',()=>{const s=boot(S({payday:31}),'2026-12-31');a.equal(s.cycles[0].end,'2027-01-30');M.roll(s,[],'2027-03-01');a.deepEqual(s.cycles.map(c=>c.start),['2026-12-31','2027-01-31','2027-02-28'])});
test('salary change keeps past',()=>{const s=boot(S(),'2026-12-01');s.salary=20e6;M.refresh(s,[],'2026-12-10');a.equal(M.limitOn(s,[],'2026-12-09').limit,Math.floor(30e6/23/1000)*1000);a.equal(M.limitOn(s,[],'2026-12-10').limit,Math.floor(20e6/22/1000)*1000)});
test('paid bill replaces estimate',()=>{const s=boot(S({bills:[{id:'b',amount:4e5,day:13}]}),'2026-12-01');const e=[E('2026-12-13',5e5,{fixed:true,bill:'b',cycle:'2026-12-01'})];M.refresh(s,e,'2026-12-13');a.equal(M.limitOn(s,e,'2026-12-13').left,295e5);s.bills=[];a.equal(M.freeMoney(s,e,s.cycles[0]),295e5)});
test('payday change',()=>{const s=boot(S(),'2026-12-01');M.changePayday(s,[],10,'2026-12-05');M.refresh(s,[],'2026-12-05');a.equal(s.cycles[0].end,'2026-12-09');a.equal(M.limitOn(s,[],'2026-12-05').days,5);M.changePayday(s,[],7,'2026-12-07');M.refresh(s,[],'2026-12-07');a.equal(s.cycles.length,2);a.equal(M.limitOn(s,[],'2026-12-06').days,4)});
test('short, results, streak',()=>{const s=boot(S({salary:3.1e6}),'2026-12-01'),e=[E('2026-12-01',50000),E('2026-12-02',4e6)];s.nospend['2026-12-03']=1;a.equal(M.limitOn(s,e,'2026-12-03').short,950000);a.equal(M.dayResult(s,e,'2026-12-01','2026-12-04'),'kept');a.equal(M.dayResult(s,e,'2026-12-02','2026-12-04'),'over');a.equal(M.dayResult(s,e,'2026-12-03','2026-12-04'),'kept');a.equal(M.streak(s,e,'2026-12-03','2026-12-04'),1);a.equal(M.mood(1,0),'over');a.equal(M.mood(0,0),'zero')});

test('things bought before: most often first, latest price, bills left out', () => {
  const e = (id, date, amount, name, more) => ({ id, date, time: '09:00', at: 0, amount, name, icon: 'drink', ...more });
  const list = [e('a', '2026-12-01', 40000, 'Cà phê'), e('b', '2026-12-05', 45000, 'cà phê'), e('c', '2026-12-06', 90000, 'Trà sữa'), e('d', '2026-12-07', 3e6, 'Tiền nhà', { fixed: true }),
    e('p', '2026-12-02', 65000, ''), e('q', '2026-12-08', 70000, '', { like: 'p' }), e('r', '2026-12-08', 65000, ''), e('old', '2026-08-01', 5000, 'Kẹo')];
  const r = M.regulars(list, id => ['a', 'p', 'q', 'r'].includes(id), '2026-10-01');
  a.deepEqual(r.map(g => [g.n, g.e.id, g.pic?.id ?? null]), [[2, 'q', 'q'], [2, 'b', 'a'], [1, 'r', 'r'], [1, 'c', null]]);
});

test('next due date: in this cycle, else after it, also at the end of short months', () => {
  const c = M.firstCycle('2026-12-29', 1, 1e6);
  a.deepEqual([4, 30, 31, 1].map(day => M.nextDue(c, { day })), ['2027-01-04', '2026-12-30', '2026-12-31', '2027-01-01']);
  a.equal(M.nextDue({ start: '2027-02-01', end: '2027-02-28' }, { day: 30 }), '2027-02-28');
});

test('the daily limit is rounded to 100 in won and 1,000 in đồng', () => {
  const s = boot(S({ salary: 300000, cur: 'KRW' }), '2027-01-01');
  a.equal(M.limitOn(s, [], '2027-01-01').limit, 9600); a.equal(M.limitOn({ ...s, cur: 'VND' }, [], '2027-01-01').limit, 9000); delete s.cur; a.equal(M.limitOn(s, [], '2027-01-01').limit, 9000);
});
