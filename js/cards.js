'use strict';
// =====================================================================
//  PLAYER CARDS: what a card says about a man, without a rating on it
//  Stars (0-10) for how good he is, a letter for each skill, and his vitals: morale, condition, playbook, chemistry.
//  All of it is what your staff and scouts think, never the true numbers.
// =====================================================================

// ---------- skills: one pool, a letter each ----------
// C is an ordinary starter at his position. The number is how far from the starter template a grade begins (the middle starter is about 2 above it).
const LETTERS = [['A+', 21], ['A', 17], ['A-', 14], ['B+', 11], ['B', 8.5], ['B-', 6.3], ['C+', 4.2], ['C', 0], ['C-', -2.7], ['D+', -5.2], ['D', -9], ['D-', -13], ['F', -Infinity]];
const letterOf = d => LETTERS.find(l => d >= l[1])[0];
// dark green through yellow to red, a step a letter; the yellows are deep enough to read on a white card
const LETTER_COLOR = ['#0b5226', '#14702f', '#2b8c35', '#4a9f35', '#6bab2c', '#8bb021', '#a9b01a', '#c9ab0c', '#d99a08', '#e28710', '#e26f16', '#d64a1c', '#b81f1a'];
const letterStyle = l => { const i = LETTERS.findIndex(x => x[0] === l); return `--g:${LETTER_COLOR[i]}`; };
const SKILL_NAME = { sacc: 'Short ball', dacc: 'Deep ball', arm: 'Arm', proc: 'Reads', dec: 'Decisions', pkt: 'Pocket', tor: 'On move', ant: 'Anticipation', elu: 'Elusive', bal: 'Balance', bsec: 'Security', rte: 'Routes', cth: 'Contested', zfl: 'Zone feel', trk: 'Tracking', jmp: 'Leaping',
  pbk: 'Pass block', ksl: 'Kick slide', rbk: 'Run block', spc: 'In space', bawr: 'Smarts', hfi: 'Hand fight', rft: 'Rush feet', btm: 'Blitzing', shed: 'Shedding', prec: 'Instincts', pur: 'Pursuit', prp: 'Preparation', strp: 'Strips', man: 'Man', zone: 'Zone', prs: 'Press', bsk: 'Ball skills',
  kcon: 'Accuracy', krng: 'Range', kfal: 'Long FG', ktrj: 'Trajectory', pdis: 'Distance', pplc: 'Placement', phng: 'Hang time', pspn: 'Spin', st: 'Kicks' };
const skillName = k => SKILL_NAME[k] || ATTRS[k][0];
// every skill his position is judged on, best first (what he is today, without the growth the scouts expect)
function skillsOf(p) {
  if (!p.a) return [];
  const grow = p.age <= 25 && p.per ? p.per.g * 0.7 : 0;
  return scoutRead(p).rows.filter(r => r.k !== 'siz').map(r => { const d = r.d - grow; return { k: r.k, d, core: r.core, l: letterOf(d) }; }).sort((a, b) => b.d - a.d);
}
// the three on the front of his card; special teams only counts there when that is the job
const topSkills = (p, st) => skillsOf(p).filter(s => st || s.k !== 'st').slice(0, 3);
const skillChip = s => `<span class="sk" style="${letterStyle(s.l)}"><b>${s.l.replace('-', '−')}</b><i>${esc(skillName(s.k))}</i></span>`;
function skillPoolHTML(p) { return `<div class="sk-pool">${skillsOf(p).map(skillChip).join('')}</div><div class="sc-fine">C is an ordinary starter at his position. ${clubOf(p) === state.userTid ? 'Your staff\'s view' : 'Your scouts\' view'}, not a certainty.</div>`; }

// ---------- stars: 0 to 10, five is an ordinary starter ----------
function starScore(p, v) {
  const t = th(p), pts = [[t.depth - 6, 0], [t.depth, 1.5], [t.rotation, 3], [t.starter, 4], [t.mid, 5], [t.hi, 6.3], [t.allpro, 7.8], [t.elite, 9.2], [t.elite + 4, 10]];
  if (v <= pts[0][0]) return 0;
  for (let i = 1; i < pts.length; i++) if (v < pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; return x + (y - x) * (v - a) / Math.max(0.01, b - a); }
  return 10;
}
// the range the staff would put him in: the less it has seen of him, the wider
function starRange(p, v) { const sd = readSd(p, state.userTid) * 0.7; return [Math.round(starScore(p, v - sd)), Math.round(starScore(p, v + sd))]; }
function star10HTML(p, v) {
  const [lo, hi] = starRange(p, v), say = lo === hi ? `${lo} of 10 stars` : `Between ${lo} and ${hi} of 10 stars: the pale ones are where your staff is not sure`;
  let h = ''; for (let i = 1; i <= 10; i++) h += `<i class="${i <= lo ? 'f' : i <= hi ? 'm' : ''}">★</i>`;
  return `<span class="st10" role="img" aria-label="${say}" title="${say}">${h}</span>`;
}

// ---------- vitals ----------
const VIT = ['#8c1d1d', '#bd2f25', '#d9552a', '#e07b1f', '#d39a12', '#a3a01c', '#6f9f2a', '#37913f', '#128074', '#1b68b8']; // ten steps, 0 to 100
const vitColor = v => VIT[clamp(Math.floor(v / 10), 0, 9)];
// the men who start somewhere on your chart
function chartStarters(tid) {
  const c = ensureChart(tid), s = new Set();
  for (const k in c.lists) if (!ST_UNIT[k]) c.lists[k].slice(0, REP_JOB[k] ? REP_JOB[k][3] : 1).forEach(id => s.add(id));
  return s;
}
// his mood, read off his situation: how the club is doing, whether he plays as much as his level says he should, how he is playing,
// his contract. It is only shown; nothing in a game or a negotiation uses it yet.
function moraleOf(p, starters) {
  const t = T(p.tid), why = []; let v = 65;
  const add = (n, s) => { v += n; if (Math.abs(n) >= 3) why.push([n, s]); };
  const g = t ? (t.w || 0) + (t.l || 0) + (t.t || 0) : 0, h = p.h || {}, ego = h.ego === undefined ? 50 : h.ego;
  if (g) { const e = ((t.w + (t.t || 0) / 2) / g - 0.5) * 36 * Math.min(1, g / 5); add(e, e > 0 ? 'the team is winning' : 'the team is losing'); }
  const good = TIER_ORDER.indexOf(tierOf(p)) <= 2, on = starters && starters.has(p.id);
  if (good && starters && !on && !p.injury) add(-12 - ego * 0.16, 'thinks he should start'); else if (!good && on) add(10, 'has a starting job');
  const f = (p.form || []).filter(x => x !== null); if (f.length) { const e = clamp((f.reduce((a, b) => a + b, 0) / f.length - 62) * 0.7, -12, 12); add(e, e > 0 ? 'playing well' : 'playing poorly'); }
  if (p.contract && p.contract.yrs === 1) add(-4, 'last year of his contract');
  if (p.injury) add(-8, 'hurt');
  return { v: Math.round(clamp(v, 0, 100)), why: why.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).map(w => w[1]) };
}
// how fresh he is: the wear of the season (at 8 the game calls him worn), or how long he is out
function conditionOf(p) { return p.injury ? clamp(24 - p.injury.weeks * 4, 0, 20) : Math.round(clamp(100 - (p.wear || 0) * 7, 20, 100)); }
// with his unit; a back, receiver or tight end with the starting quarterback; a quarterback with his targets
function chemShown(p) {
  if (p.pos === 'QB') { const r = ['WR', 'TE', 'RB'].flatMap(pos => repsOrder(p.tid, pos).slice(0, pos === 'WR' ? 3 : 1)); return r.length ? Math.round(r.reduce((s, x) => s + chemPair(x, p), 0) / r.length) : 0; }
  return Math.round(CH_UNIT[p.pos] ? chemOf(p) : chemPair(p, repsOrder(p.tid, 'QB')[0]));
}
const FACE = v => { const c = 15.2 + (v - 50) / 50 * 3.6; return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.6" cy="9.6" r="1.5"/><circle cx="15.4" cy="9.6" r="1.5"/><path d="M7.4 ${(30.4 - c).toFixed(1)}Q12 ${(c * 2 - 15.2 + 0).toFixed(1)} 16.6 ${(30.4 - c).toFixed(1)}"/></svg>`; };
const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s" d="M13.4 4 6.8 13.2h4.3L10.2 20l7-9.6h-4.5z"/></svg>';
function vitalsHTML(p, starters) {
  const m = moraleOf(p, starters), c = conditionOf(p), pb = Math.round(pbOf(p)), ch = chemShown(p);
  const ico = (v, svg, say) => `<span class="vt" style="--v:${vitColor(v)}" role="img" aria-label="${esc(say)}" title="${esc(say)}">${svg}</span>`;
  return `<span class="vits">${ico(m.v, FACE(m.v), `Morale ${m.v}${m.why.length ? ': ' + m.why.join(', ') : ''}`)}${ico(c, BOLT, `Condition ${c}${p.injury ? `: out ${p.injury.weeks} wk` : (p.wear || 0) >= 8 ? ': worn down' : ''}`)}
    <span class="vn" title="How much of the playbook he knows: ${esc(pbLabel(pb))}"><b>${pb}%</b><i>Playbook</i></span><span class="vn" title="Chemistry ${CH_UNIT[p.pos] ? 'with his unit' : p.pos === 'QB' ? 'with his targets' : 'with the starting quarterback'}: ${esc(chemWord(ch))}"><b>${ch}%</b><i>Chemistry</i></span></span>`;
}
