'use strict';
// ---------- players ----------
let state = null; // global league state (set in league.js)

function P(id) { return state.players[id]; }
function T(tid) { return state.teams[tid]; }
// rosters are indexed in one pass and rebuilt lazily after any move (always change teams through setTid)
let ROSTERS = null;
function rostersDirty() { ROSTERS = null; }
function setTid(p, tid) {
  // joining a club means learning its playbook (initial league rosters know theirs)
  if (tid >= 0 && p.pbTid !== tid) { if (typeof pbArrive === 'function' && state && state.schedule && state.schedule.length) pbArrive(p, tid); else p.pbTid = tid; }
  p.tid = tid; ROSTERS = null;
}
function rosterOf(tid) {
  if (!ROSTERS || ROSTERS.st !== state) {
    ROSTERS = { st: state, m: {} };
    for (const id in state.players) { const p = state.players[id]; (ROSTERS.m[p.tid] || (ROSTERS.m[p.tid] = [])).push(p); }
  }
  return (ROSTERS.m[tid] || []).slice();
}
function onIR(p) { return !!p.ir; }
function activeCount(tid) { return rosterOf(tid).filter(p => !onIR(p)).length; }
function pname(p) { return p ? p.first + ' ' + p.last : '—'; }
function pshort(p) { return p ? p.first[0] + '. ' + p.last : '—'; }

// randomName(pos) lives in names.js

// ---------- money / value ----------
// the market pays for perception (consensus value incl. hype), not the hidden truth
// how much the whole market pays, relative to where it started: a new league opens at 1.0 for its own contracts, then 1.3
function payLevel() { return state && state.lvl !== undefined ? state.lvl : 1.3; }
function marketValue(p, as) { // as: price him at this rating instead (one club's own read of him)
  const max = SPOTS[p.spot].sal * capFactor(), ov = as !== undefined ? as : typeof perOvr === 'function' ? perOvr(p) : p.ovr;
  const gr = p.per ? p.per.g : Math.max(0, p.pot - p.ovr);
  const f = clamp((ov - 58) / 37, 0, 1); // the very best reset the market, they don't double it
  // mkt flattens the curve: when teams have room, the middle class gets paid; the top of each position stays anchored to its ceiling
  let v = MIN_SALARY + (max - MIN_SALARY) * payLevel() * Math.pow(f, POS_SAL_EXP[p.pos] / (state && state.mkt || 1)) * 1.12;
  const ageStart = p.pos === 'QB' || p.pos === 'K' || p.pos === 'P' ? 34 : p.pos === 'RB' ? 28 : 30; // QBs keep getting paid into their mid-30s
  if (p.age >= ageStart) v *= Math.max(0.35, 1 - (p.age - ageStart + 1) * 0.09);
  if (p.age <= 25 && gr > 0) v *= 1 + Math.min(0.25, gr * 0.01);
  return round2(Math.max(MIN_SALARY, v));
}
function contractYears(p) {
  const a = p.age - (p.pos === 'QB' || p.pos === 'K' || p.pos === 'P' ? 2 : 0);
  if (a <= 24) return 4;
  if (a <= 27) return 3;
  if (a <= 30) return 2;
  return 1;
}
// abstract "asset value" used for trades and AI decisions
function playerValue(p, forTid) {
  let v = viewOvr(p, forTid) + (forTid != null && forTid >= 0 && typeof schemeFit === 'function' ? schemeFit(p, forTid) * 0.8 : 0);
  if (p.age < 25) v += viewGrowth(p, forTid) * 0.45 * Math.min(1, (25 - p.age) / 4);
  const piv = p.pos === 'RB' ? 26 : p.pos === 'QB' ? 30 : p.pos === 'K' || p.pos === 'P' ? 32 : 27; // most players are past their best from about 27
  if (p.age > piv) v -= (p.age - piv) * (p.pos === 'RB' ? 2.2 : p.pos === 'QB' || p.pos === 'K' || p.pos === 'P' ? 0.8 : 1.4);
  let val = Math.pow(Math.max(0, v - 45) / 10, 2.4) * SPOTS[p.spot].val;
  // contract surplus
  const surplus = marketValue(p) - p.contract.amt;
  val += surplus * Math.min(p.contract.yrs, 3) * 0.12;
  if (p.injury && p.injury.weeks > 8) val *= 0.75;
  return Math.max(0.1, val);
}
function pickValue(pk) {
  // once the order is set a pick is a slot, and a slot has a price
  { const o = state.draft && pk.season === state.draft.year && typeof draftChart === 'function' ? state.draft.order.find(z => z.pickId === pk.id) : null; if (o) return draftChart(o.pick) * 0.012; }
  const base = [0, 14, 6.5, 3.5, 2.2, 1.4, 0.9, 0.6][pk.round];
  // earlier-projected picks (from bad teams) are worth more
  const rec = teamRecord(pk.orig);
  const gp = rec.w + rec.l + rec.t;
  const pct = gp ? (rec.w + rec.t * 0.5) / gp : 0.5;
  let mult = 1.45 - pct * 0.9; // 1.45 for winless, 0.55 for unbeaten
  if (pk.round === 1) mult = 1.9 - pct * 1.6;
  const futureDiscount = pk.season > state.season + 1 ? 0.85 : 1;
  return base * mult * futureDiscount;
}

// ---------- generation ----------
const TIER_Q = { starter: [0.8, 1.2], backup: [-1.2, 0.8], fringe: [-2.6, 0.8] };
function spotForGroup(group) {
  const opts = ROSTER_BUILD.filter(r => SPOTS[r[0]].g === group);
  return weightedPick(opts.map(r => r[0]), opts.map(r => r[1]));
}
// spotOrGroup: a spot key (e.g. 'EDGE') or a legacy group (e.g. 'DL', picks a spot within it)
function genVeteran(spotOrGroup, tier) {
  const spot = SPOTS[spotOrGroup] ? spotOrGroup : spotForGroup(spotOrGroup);
  const [qm, qs] = TIER_Q[tier] || TIER_Q.fringe;
  let q = gauss(qm, qs), age;
  if (tier === 'starter') age = clamp(Math.round(gauss(26.5, 3)), 22, 36); // the real league's starters are mostly 23-28
  else if (tier === 'backup') age = clamp(Math.round(gauss(25.5, 3)), 22, 34);
  else age = clamp(Math.round(gauss(25, 3)), 21, 33);
  if (spot === 'QB' && tier === 'starter') { q = gauss(0.8, 1.6); age = clamp(Math.round(gauss(28.5, 4)), 22, 40); }
  if (spot === 'K' || spot === 'P') { q = gauss(1.6, 1.2); age = clamp(Math.round(gauss(29, 4)), 22, 40); }
  const p = genPlayer(spot, q, age);
  p.exp = Math.max(0, age - 22 + randInt(-1, 0));
  if (rand() < 0.85) {
    const round = clamp(Math.round(gauss((85 - p.ovr) / 5, 1.6)), 1, 7), pk = randInt(1, 32);
    p.draft = { year: START_SEASON - p.exp, round, pick: (round - 1) * 32 + pk, tid: randInt(0, 31) };
  }
  initPerception(p, 'vet');
  const yrs = randInt(1, 5), full = makeContract(p, marketValue(p) * (0.8 + rand() * 0.35), yrs);
  // a deal already in progress: the guarantees mostly front-loaded, some already paid out
  p.contract = Object.assign(full, { gtd: round2(full.gtd * rand()) });
  if (p.exp <= 3 && p.draft && p.draft.round === 1 && rand() < 0.6) Object.assign(p.contract, { rookie: true, yrs: Math.min(yrs, 4 - Math.min(3, p.exp)), opt5: 'pending' });
  return p;
}

// Prospect quality by position: a level and a spread. Positions with many prospects per starting job (QB, RB) would otherwise
// out-select the league's established talent level over a decade, so their level sits lower; at quarterback, tight end and
// linebacker the spread is wider as well, so most prospects are ordinary and a few are special. Lowering the level alone held
// the average starter but starved the top: over 18 seasons the league's 85+ players fell from 77 to 54, its 85+ quarterbacks
// from 4 to 1. Both are set so the stars and the average starter at each position hold over 14 simulated seasons (DESIGN 70).
const DRAFT_Q_ADJ = { QB: -1.7, RB: -0.5, FB: -0.3, WRX: -0.6, WRZ: -0.6, SLOT: -0.6, TEY: -1.15, TEH: -1.15, LT: -0.15, LG: -0.15, C: -0.15, RG: -0.15, RT: -0.15,
  NT: -0.2, DT: -0.2, DE: -0.2, EDGE: -0.25, MLB: -0.95, WLB: -0.95, CB: -0.3, NCB: -0.3, FS: -0.3, SS: -0.3, K: 0.65, P: 1.15 };
const DRAFT_Q_SD = { QB: 1.3, TEY: 1.2, TEH: 1.2, MLB: 1.35, WLB: 1.35 }; // the spread of a class at a position, against DRAFT_Q.sd
const DRAFT_Q = { mean: -0.45, sd: 1.2, bust: 0.21, bustF: 0.3, boom: 0.16, boomF: 1.9, raw: 1.2, udfa: -1.8, udfaSd: 0.85, slope: 0.25 };
// The class is two populations on one board: the men every club has a draftable grade on, and the far larger group behind them
// who will mostly go undrafted. Nobody is told which is which: a club can draft from the second group and a draftable man can slide out.
const CLASS_DRAFT = 256, CLASS_DEPTH = 500;
// the depth of a class is shaped like a camp roster, not like a draft board: fewer passers, more backs, linebackers, linemen and legs
const DEPTH_MIX = { QB: 0.4, RB: 1.8, WRX: 1.2, WRZ: 1.2, SLOT: 1.2, TEY: 0.6, TEH: 0.6, LT: 1.5, LG: 1.5, C: 1.5, RG: 1.5, RT: 1.5, NT: 0.75, DT: 0.75, DE: 0.75, EDGE: 0.7, MLB: 2.1, WLB: 2, CB: 1.5, NCB: 1.5, FS: 0.9, SS: 0.9, K: 4, P: 1.4 };
// every rookie (drafted or not) is made the same way: raw on arrival, with a hidden amount of growth in him
function rookiePlayer(spot, qMean, qSd, maxAge) {
  const r = rand(), gf = r < DRAFT_Q.bust ? DRAFT_Q.bustF : r < DRAFT_Q.bust + DRAFT_Q.boom ? DRAFT_Q.boomF : 1;
  const q = gauss(qMean + (DRAFT_Q_ADJ[spot] || 0), qSd * (DRAFT_Q_SD[spot] || 1));
  // lesser prospects are closer to what they will ever be: below-average talent has less room to grow into
  const room = clamp(1 + DRAFT_Q.slope * (q - DRAFT_Q.mean - (DRAFT_Q_ADJ[spot] || 0)) / DRAFT_Q.sd, 0.5, 1);
  const p = genPlayer(spot, q, randInt(21, maxAge), gf * room, Math.max(0, gauss(DRAFT_Q.raw, 1.2)));
  if (gf !== 1) p.gf = gf;
  p.qz = round1((q - DRAFT_Q.mean - (DRAFT_Q_ADJ[spot] || 0)) / DRAFT_Q.sd); // how far above his class he stands
  return p;
}
// ---- the combine: not every prospect does every drill, and nobody is told why ----
const RUN_DRILLS = ['forty', 'ten', 'cone', 'shut'], KEY_DRILL = { QB: [], RB: ['forty'], FB: ['bench'], WR: ['forty'], TE: ['forty'], OL: ['bench'], DL: ['bench', 'ten'], LB: ['forty'], CB: ['forty'], S: ['forty'], K: [], P: [] };
const COMBINE_INJ = [['hamstring', ['forty', 'ten', 'cone', 'shut', 'vert', 'broad'], 4], ['shoulder', ['bench'], 2], ['pectoral', ['bench'], 1], ['knee', DRILL_KEYS, 2], ['foot', ['forty', 'ten', 'cone', 'shut', 'vert', 'broad'], 2]];
const PRO_DAY = { forty: -0.03, ten: -0.01, cone: -0.04, shut: -0.02, vert: 0.5, broad: 1, bench: 0 }; // a home track and a friendly stopwatch
// x: why a number is missing. i injured · s chose not to (standing on his tape, or hiding something: the sheet does not say which) · n never tested · c not asked of his position · p run at his pro day instead
function prospectWorkout(p, depth) {
  const m = p.m, x = {}, ms = p.h.dur + gauss(0, 20);
  m.med = ms < 15 ? 'flag' : ms < 31 ? 'minor' : 'clean'; // the doctors see durability through a fog: about one flag in three is a false alarm
  const blank = (k, why) => { if (m[k] !== undefined) { delete m[k]; x[k] = why; } };
  if (p.pos === 'QB' || p.pos === 'K' || p.pos === 'P') blank('bench', 'c');
  if (depth) { // not invited: whatever his pro day produced
    m.pd = 1;
    for (const k of DRILL_KEYS) { if (m[k] === undefined) continue; if (rand() < 0.25) blank(k, 'n'); else m[k] = DRILLS[k].r(m[k] + PRO_DAY[k]); }
  } else {
    if (rand() < 0.04 + (m.med === 'flag' ? 0.25 : m.med === 'minor' ? 0.08 : 0)) { const inj = weightedPick(COMBINE_INJ, COMBINE_INJ.map(i => i[2])); m.inj = inj[0]; for (const k of inj[1]) blank(k, 'i'); }
    const qz = p.qz || 0;
    if (rand() < (qz >= 1.8 ? 0.5 : qz >= 1.2 ? 0.22 : qz >= 0.8 ? 0.06 : 0)) { // nothing to gain: he stands on his tape
      for (const k of RUN_DRILLS) blank(k, 's');
      if (rand() < 0.5) for (const k of ['vert', 'broad', 'bench']) blank(k, 's');
      if (x.forty === 's' && rand() < 0.45) { m.forty = DRILLS.forty.r(drillDraw(p, 'forty', gauss(0, 1)) + PRO_DAY.forty); x.forty = 'p'; }
    }
    // hiding a weakness: the drill that is worst against the rest of his own workout, and short of a starter's, most of all the one his position is judged on
    const dev = {}; for (const k of DRILL_KEYS) { const D = DRILLS[k], t = SPOTS[p.spot].t; dev[k] = drillRaw(p, k) + 2 - (t[D.main] !== undefined ? tMean(t[D.main]) : p.a[D.main]); }
    const avg = DRILL_KEYS.reduce((s, k) => s + dev[k], 0) / DRILL_KEYS.length, key = KEY_DRILL[p.pos] || [];
    for (const k of DRILL_KEYS) if (m[k] !== undefined && dev[k] < 0 && rand() < clamp((avg - dev[k] - 3) * 0.07, 0, 0.45) * (key.includes(k) ? 1 : 0.35)) blank(k, 's');
  }
  if (Object.keys(x).length) m.x = x;
}
// what the league makes of a workout: it reads the stopwatch, not the man. A number from a pro day is believed less; a flag from the doctors costs him.
function workoutHype(p) {
  const m = p.m, t = SPOTS[p.spot].t; let s = 0;
  for (const [k, main] of [['forty', 'spd'], ['ten', 'bur']]) { if (m[k] === undefined) continue; s += ((drillOurs(p, k) - DRILLS[k].base) / DRILLS[k].per + 2 - (t[main] !== undefined ? tMean(t[main]) : 60)) * (m.pd || (m.x && m.x[k] === 'p') ? 0.7 : 1); }
  return round1(clamp(s * 0.07 + gauss(0, 0.7) - (m.med === 'flag' ? 1 : m.med === 'minor' ? 0.3 : 0), -2.5, 2.5));
}
function workoutDone(p, depth) { prospectWorkout(p, depth); p.per.h0 = p.per.h = workoutHype(p); }
function genProspect(draftYear, depth) {
  const spot = weightedPick(Object.keys(DRAFT_SPOT_W), depth ? Object.keys(DRAFT_SPOT_W).map(k => DRAFT_SPOT_W[k] * (DEPTH_MIX[k] || 1)) : Object.values(DRAFT_SPOT_W));
  if (depth) { const p = rookiePlayer(spot, DRAFT_Q.mean + DRAFT_Q.udfa, DRAFT_Q.udfaSd, 24); setTid(p, -2); p.exp = 0; initPerception(p, 'prospect'); workoutDone(p, true); p.draftYear = draftYear;
    // without the pedigree, a flash on tape is discounted by everyone: half of anything he shows above a rotation grade is believed
    p.college = classSchool(draftYear, p, p.per.b - 8, th(p).rotation); // the bottom of a class is where the small schools are
    const t = th(p), lim = t.rotation - 3; if (p.per.b > lim) p.per.b = round1(lim + (p.per.b - lim) * 0.5);
    p.per.g = round1(Math.min(p.per.g * 0.6, Math.max(2, t.starter - 2 - p.per.b))); return p; }
  // some prospects never develop and a few have far more in them than anyone can see: nobody knows which on draft day
  const p = rookiePlayer(spot, DRAFT_Q.mean, DRAFT_Q.sd, 23);
  setTid(p, -2); // draft prospect
  p.exp = 0;
  initPerception(p, 'prospect'); // scouting fog: everyone (you and the AI) sees prospects through it
  workoutDone(p);
  p.draftYear = draftYear;
  p.college = classSchool(draftYear, p, p.per.b, th(p).rotation); // the better the tape, the bigger the programme, most of the time
  return p;
}

// ---------- retirement ----------
function shouldRetire(p) {
  const shift = { RB: -2, QB: 3, K: 5, P: 5 }[p.pos] || 0;
  const a = p.age - shift;
  if (p.age >= 41) return true;
  let prob = 0;
  if (a >= 31) prob += (a - 30) * 0.1;
  if (p.ovr < 60 && p.age >= 29) prob += (60 - p.ovr) * 0.04;
  if (p.tid === -1 && p.age >= 29) prob += 0.25;
  if (p.ovr >= 85) prob *= 0.5;
  return rand() < prob;
}

// ---------- season stat helpers ----------
const STAT_KEYS = ['pen', 'sts', 'stk', 'stv', 'gp', 'gs', 'passA', 'passC', 'passY', 'passTD', 'passInt', 'sacked', 'passLng', 'rushA', 'rushY', 'rushTD', 'rushLng', 'fum',
  'tgt', 'rec', 'recY', 'recTD', 'recLng', 'tkl', 'sck', 'dint', 'pd', 'ff', 'fr', 'dtd', 'fgm', 'fga', 'fgLng', 'xpm', 'xpa', 'pnt', 'pntY'];
const MAX_KEYS = new Set(['passLng', 'rushLng', 'recLng', 'fgLng']);
function addStats(into, line) {
  for (const k in line) {
    if (k === 'tid') continue;
    if (MAX_KEYS.has(k)) into[k] = Math.max(into[k] || 0, line[k]);
    else into[k] = (into[k] || 0) + line[k];
  }
}
