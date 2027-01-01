// The look of the diary: pens, tapes, stamps and the small picture on top of a page. No saved data here.

// Pens, by language: [font, size]. The first is used until another is chosen. All fonts are OFL 1.1.
// The other language's pen stands behind each, so a line written before a change of language stays readable.
export const PENS = {
  vi: [['Pangolin', 1], ['Playwrite VN', .78], ['Mali', .95], ['Itim', 1]],
  ko: [['Nanum Pen Script', 1.25], ['Hi Melody', 1.1], ['Gaegu', 1.05], ['Gowun Dodum', .9]],
};
export function pen(lang, n) {
  const [f, k] = PENS[lang][n] || PENS[lang][0];
  return `font-family:'${f}','Pangolin','Nanum Pen Script','Apple SD Gothic Neo','Noto Sans KR',cursive;--k:${k}`;
}
export const TAPES = 5;    // .tape.t0 to .tape.t4 in app.css
const ring = '<g fill="none" stroke="#d93a62"><circle cx="50" cy="50" r="45" stroke-width="4"/><circle cx="50" cy="50" r="38" stroke-width="1.8"/></g>';
const STAMP = [
  ([a, b]) => `${ring}<g fill="#d93a62" text-anchor="middle" font-size="23" font-weight="700"><text x="50" y="47">${a}</text><text x="50" y="69">${b}</text></g>`,
  () => '<path d="M50 88C-12 46 20-2 50 30 80-2 112 46 50 88z" fill="none" stroke="#d93a62" stroke-width="5"/><path d="M50 72C14 46 32 20 50 40 68 20 86 46 50 72z" fill="#d93a62"/>',
  () => '<g fill="#8a5bbf"><circle cx="50" cy="25" r="17"/><circle cx="74" cy="42" r="17"/><circle cx="65" cy="70" r="17"/><circle cx="35" cy="70" r="17"/><circle cx="26" cy="42" r="17"/></g><circle cx="50" cy="50" r="11" fill="#fff8e8"/>',
  () => '<path d="M50 8l12 27 30 3-23 20 7 30-26-16-26 16 7-30L8 38l30-3z" fill="none" stroke="#3c83bd" stroke-width="5" stroke-linejoin="round"/><path d="M38 52q12 14 24 0" stroke="#3c83bd" stroke-width="4" fill="none" stroke-linecap="round"/>',
];
export const STAMPS = STAMP.length;
export const stamp = (n, words) => `<svg viewBox="0 0 100 100" aria-hidden="true">${STAMP[n](words)}</svg>`;
const ART = [
  '<path d="M46 40Q20 12 8 24q-8 20 6 34 16 4 32-10zM54 40Q80 12 92 24q8 20-6 34-16 4-32-10z" fill="#ff9dbd" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M46 50Q36 70 24 90l14-4 8 8 6-36zM54 50q10 20 22 40l-14-4-8 8-6-36z" fill="#ffc9d6" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><rect x="40" y="34" width="20" height="22" rx="8" fill="#e8537a" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>',
  '<path d="M50 96 46 54M50 96 32 52M50 96 68 52" stroke="#5f9a63" stroke-width="5" stroke-linecap="round"/><path d="M28 58h44L54 97h-8z" fill="#ffe59a" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><g transform="translate(27 42)"><circle cx="11.0" cy="0.0" r="8" fill="#c3abf5" stroke="#54352f" stroke-width="2.500"/><circle cx="3.4" cy="10.5" r="8" fill="#c3abf5" stroke="#54352f" stroke-width="2.500"/><circle cx="-8.9" cy="6.5" r="8" fill="#c3abf5" stroke="#54352f" stroke-width="2.500"/><circle cx="-8.9" cy="-6.5" r="8" fill="#c3abf5" stroke="#54352f" stroke-width="2.500"/><circle cx="3.4" cy="-10.5" r="8" fill="#c3abf5" stroke="#54352f" stroke-width="2.500"/><circle r="6" fill="#ffcf4d" stroke="#54352f" stroke-width="2.500"/></g><g transform="translate(73 42)"><circle cx="11.0" cy="0.0" r="8" fill="#ffb27d" stroke="#54352f" stroke-width="2.500"/><circle cx="3.4" cy="10.5" r="8" fill="#ffb27d" stroke="#54352f" stroke-width="2.500"/><circle cx="-8.9" cy="6.5" r="8" fill="#ffb27d" stroke="#54352f" stroke-width="2.500"/><circle cx="-8.9" cy="-6.5" r="8" fill="#ffb27d" stroke="#54352f" stroke-width="2.500"/><circle cx="3.4" cy="-10.5" r="8" fill="#ffb27d" stroke="#54352f" stroke-width="2.500"/><circle r="6" fill="#ffcf4d" stroke="#54352f" stroke-width="2.500"/></g><g transform="translate(50 26)"><circle cx="11.0" cy="0.0" r="8" fill="#ff9dbd" stroke="#54352f" stroke-width="2.500"/><circle cx="3.4" cy="10.5" r="8" fill="#ff9dbd" stroke="#54352f" stroke-width="2.500"/><circle cx="-8.9" cy="6.5" r="8" fill="#ff9dbd" stroke="#54352f" stroke-width="2.500"/><circle cx="-8.9" cy="-6.5" r="8" fill="#ff9dbd" stroke="#54352f" stroke-width="2.500"/><circle cx="3.4" cy="-10.5" r="8" fill="#ff9dbd" stroke="#54352f" stroke-width="2.500"/><circle r="6" fill="#ffcf4d" stroke="#54352f" stroke-width="2.500"/></g><path d="M30 74q20 8 40 0" fill="none" stroke="#e8537a" stroke-width="6"/>',
  '<path d="M12 50 76 26q14 8 14 24z" fill="#fff3e0" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 50h78v36H12z" fill="#ffd9a8" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M13 62h76v9H13z" fill="#ff9dbd"/><path d="M12 50h78v36H12z" fill="none" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M58 30q-9-12 2-17 14-3 12 9-2 9-14 8z" fill="#d93a62" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>',
  '<path d="M34 24q-6-7 1-14M50 22q-6-7 1-14" fill="none" stroke="#c9a58f" stroke-width="4" stroke-linecap="round"/><path d="M70 44h8q13 0 11 12-2 13-20 13" fill="none" stroke="#54352f" stroke-width="9"/><path d="M70 44h8q13 0 11 12-2 13-20 13" fill="none" stroke="#93d8ac" stroke-width="4"/><path d="M16 34h56v30q0 24-24 24h-8q-24 0-24-24z" fill="#93d8ac" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M24 44v16" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>',
  '<path d="M50 24Q32 12 10 18v62q22-6 40 7 18-13 40-7V18Q68 12 50 24z" fill="#8cc4f5" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M50 28Q34 18 17 22v50q18-3 33 7 15-10 33-7V22Q66 18 50 28z" fill="#fffdf8" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M50 28v51M25 34q9-1 17 4M25 46q9-1 17 4M58 38q8-5 17-4M58 50q8-5 17-4" fill="none" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M68 17v24l6-6 6 6V17" fill="#e8537a" stroke="#54352f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>',
];
/** A number that is always the same for the same day, so an untouched page keeps its look. */
export const seed = date => [...date].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
export const pagePicture = date => `<svg viewBox="-4 -4 108 108" aria-hidden="true">${ART[seed(date) % ART.length]}</svg>`;

/** Pen, tape and stamp of a day. What was not chosen follows the date; the stamp comes with the first line written. */
export function lookOf(date, doc) {
  const n = seed(date);
  return { pen: doc?.pen ?? 0, tape: doc?.tape ?? n % TAPES, stamp: doc?.stamp !== undefined ? doc.stamp : doc?.text ? 0 : null };
}

/** Between midnight and four, the day that is written about is still the one before. */
export const diaryDay = (M, now) => M.shift(M.iso(now), now.getHours() < 4 ? -1 : 0);
/** Whether the evening question should open now. from = the hour chosen in the settings, 24 = never. */
export const isEvening = (now, from) => from < 24 && (now.getHours() >= from || now.getHours() < 4);
