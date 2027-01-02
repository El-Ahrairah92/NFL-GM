'use strict';
// =====================================================================
//  PREPARATION: who is ready for what (DESIGN section 82)
//  Every play and every look a club shows goes on its film. Each week each man gets ready for some of what is on the next opponent's.
//  The coordinator covers their core plays for everybody, the specialists their main looks in the run and pass game, and a man's own
//  Preparation adds the rest: the better he prepares, the deeper into their book he gets. Nobody draws quite the same list.
//  A man is ready for a snap when he knows the play and the look it comes from. He starts a fifth of a second sooner. If he is not,
//  nothing happens to him: he just has to react. A play nobody has on film catches everybody.
// =====================================================================
const PREP = {
  plays: [8, 0.18, 2, 14], looks: [3, 0.075, 0.5, 6.5], own: [10, 0.3, 1, 21], // at an average rating, what each point adds, and the least and most
  notes: [4, 0.12, 0, 9], eye: [2, 0.09, 0, 5], share: [0.6, 0.0135, 0.15, 0.97], // halftime: what a specialist finds, what the coordinator adds, and how much of it the head coach gets across
  catchOn: 4,      // shown this many times today, everybody on the other side has it
  decay: 0.75, newYear: 0.6, newCaller: 0.2, base: 40, pow: 2, // film: older games fade; the league's ordinary plays fill in for what is not on it
  par: [0.655, 0.5], // the share of snaps an ordinary man is ready for, on defense and on offense: the engine's baselines are set there
  read: 0.6, fill: 0.7, block: 0.22, cover: 0.3, route: 0.12, pickup: 0.5, rush: 0.1, qbSee: 1.6, qbStep: 0.35, fake: 0.7, contain: 0.3, // what the head start is worth, job by job
};
const prepNum = (c, v, mid) => clamp(c[0] + (v - mid) * c[1], c[2], c[3]);
const prepRound = x => { const f = Math.floor(x); return f + (rand() < x - f ? 1 : 0); };
// what goes on film: the play, and the look it came from (an offense's formation, run or pass; a defense's package and front). The first
// letter says which: R, P and X are an offense's plays and F its looks, C is a coverage with its rush (T: with a line game) and B the men in front of it.
const OFF_KEY = /^[RPXF]/;
function offPlayKey(oc) {
  const t = oc.tags || new Set();
  return oc.type === 'GADGET' ? 'X.' + ((oc.trick && oc.trick.k) || oc.gadget || 'TRICK') : oc.isRun ? ['R', oc.type === 'RUN' ? '' : oc.type, oc.scheme || '', oc.dir || '', oc.counter ? 'ctr' : oc.duo ? 'duo' : oc.wide ? 'wide' : '', oc.carrier === 'FB' ? 'FB' : ''].join('.')
    : ['P', oc.type, oc.cpt || '', t.has('PA') ? 'PA' : '', t.has('BOOT') ? 'BT' : '', t.has('RPO') ? 'RPO' : ''].join('.');
}
const offLookKey = oc => `F.${oc.pers} ${oc.fm || oc.form || ''}|${oc.isRun ? 'r' : 'p'}`;
const coverKey = dc => `C.${dc.cov}.${dc.pres === 'THREE' ? 'FOUR' : dc.pres}${(dc.plan && dc.plan.twist ? dc.plan.twist.length : dc.stunt) ? '.T' : ''}`;
const frontLookKey = (dc, run) => `B.${dc.pkg}${dc.bign ? '+' : ''} ${dc.look || dc.front || ''}${dc.mug ? ' mug' : ''}${dc.disg ? ' *' : ''}|${run ? 'r' : 'p'}`;

function teamFilm(tid, side) { // side 'O' or 'D': {c: plays, l: looks, s: season, id: who called them}
  const t = T(tid), pf = t.pf || (t.pf = {}), cl = side === 'O' ? offCaller(t) : defCaller(t), id = cl ? cl.id : -1;
  let f = pf[side]; if (!f) f = pf[side] = { c: {}, l: {}, s: state.season, id };
  const fade = (f.s !== state.season ? PREP.newYear : 1) * (f.id !== id ? PREP.newCaller : 1); f.s = state.season; f.id = id;
  if (fade < 1) for (const m of [f.c, f.l]) for (const k in m) { m[k] = round2(m[k] * fade); if (m[k] < 0.3) delete m[k]; }
  return f;
}
// the list a man studies, favorites first: the opponent's film, filled in with what everybody runs when there is not much of it
function studyList(tid, side) {
  const f = teamFilm(tid, side), B = BASE_FILM[side], out = {};
  for (const m of ['c', 'l']) { let n = 0; for (const k in f[m]) n += f[m][k]; const w = {}, b = PREP.base * 60 / (60 + n); for (const k in f[m]) w[k] = f[m][k]; for (const k in B[m]) w[k] = (w[k] || 0) + B[m][k] * b; out[m] = Object.entries(w).sort((x, y) => y[1] - x[1]); }
  return out;
}
// The week's work for one side of a club: what the coaches give everybody, and the rest of the list for each man to draw from
function weekPlan(g, s, unit) { // unit 'D': his defense against their offense
  const key = s + unit, c = g.prepC || (g.prepC = {}); if (c[key]) return c[key];
  const t = T(g.tids[s]), L = studyList(g.tids[1 - s], unit === 'D' ? 'O' : 'D'), co = C(unit === 'D' ? t.dc : t.oc);
  const know = new Set(), rest = [], n = prepRound(prepNum(PREP.plays, onSunday(knob(co, 'plan')), 54));
  L.c.slice(0, n).forEach(x => know.add(x[0])); rest.push(...L.c.slice(n));
  for (const [r, a] of unit === 'D' ? [['DRC', '|r'], ['DPC', '|p']] : [['RGC', '|r'], ['PGC', '|p']]) { const ls = L.l.filter(x => x[0].endsWith(a)), m = prepRound(prepNum(PREP.looks, onSunday(specVal(t, r, 'film')), 54)); ls.slice(0, m).forEach(x => know.add(x[0])); rest.push(...ls.slice(m)); }
  return c[key] = { know, rest: rest.slice(0, 90), men: {} };
}
function prepOf(g, s, unit, p) {
  const P = weekPlan(g, s, unit), had = P.men[p.id]; if (had) return had;
  const own = new Set(), n = prepRound(prepNum(PREP.own, p.a && p.a.prp !== undefined ? p.a.prp : 45, 60));
  P.rest.map(x => [x[0], Math.log(Math.max(1e-9, rand())) / Math.pow(x[1], PREP.pow)]).sort((a, b) => b[1] - a[1]).slice(0, n).forEach(x => own.add(x[0]));
  return P.men[p.id] = own;
}
// before the snap: who is ready for this one (e.rd 1 or 0). Exhibitions are not prepared for.
function readySnap(g, oc, dc, off, def) {
  if (g.pre || g.scrim) return;
  const o = g.poss, d = 1 - o, now = g.shown || (g.shown = [{}, {}]), miss = g.missed || (g.missed = [{}, {}]), got = g.caught || (g.caught = [new Set(), new Set()]);
  const go = (s, unit, es, keys) => {
    const P = weekPlan(g, s, unit), knows = (p, k) => P.know.has(k) || got[s].has(k) || prepOf(g, s, unit, p).has(k), trick = keys[0][0] === 'X';
    for (const e of es) { e.par = PREP.par[unit === 'D' ? 0 : 1]; if (!e.p || e.p.id < 0) { e.rd = 0; continue; } const a = keys.map(k => knows(e.p, k)); e.rd = a[0] && a[1] && !trick ? 1 : 0; keys.forEach((k, i) => { if (!a[i] && g.q <= 2 && !trick) miss[s][k] = (miss[s][k] || 0) + 1; }); if (g.prepN) { g.prepN[s][0]++; g.prepN[s][1] += e.rd; } }
    for (const k of keys) { const n = now[s][k] = (now[s][k] || 0) + 1; if (n >= PREP.catchOn) got[s].add(k); }
  };
  const run = !!oc.isRun;
  go(d, 'D', def, [offPlayKey(oc), offLookKey(oc)]);
  go(o, 'O', off, [coverKey(dc), frontLookKey(dc, run)]);
}
// how much sooner he is moving than an ordinary man on an ordinary snap (the baselines already hold the league's share of ready men)
const headStart = e => e && e.rd !== undefined ? e.rd - e.par : 0;
const headStarts = es => es.length ? es.reduce((s, e) => s + headStart(e), 0) / es.length : 0;

// Halftime: the staff has been writing down what the players were not ready for. Each specialist brings the worst of it from his half of
// the game, the coordinator adds what he saw, and the head coach can only get so much of it across, biggest problems first.
function halftimeNotes(g) {
  if (g.pre || g.scrim || !g.missed) return;
  g.half = [0, 1].map(s => {
    const t = T(g.tids[s]), got = g.caught[s], all = [];
    for (const unit of ['D', 'O']) {
      const isRun = k => k[0] === 'R' || k.endsWith('|r'), mine = k => OFF_KEY.test(k) === (unit === 'D'); // a coverage is the pass specialist's
      const list = Object.entries(g.missed[s]).filter(([k]) => !got.has(k) && mine(k)).sort((a, b) => b[1] - a[1]), used = new Set();
      for (const [r, run] of unit === 'D' ? [['DRC', true], ['DPC', false]] : [['RGC', true], ['PGC', false]]) list.filter(([k]) => isRun(k) === run).slice(0, prepRound(prepNum(PREP.notes, onSunday(specVal(t, r, 'adj')), 54))).forEach(x => used.add(x));
      list.filter(x => !used.has(x)).slice(0, prepRound(prepNum(PREP.eye, onSunday(knob(C(unit === 'D' ? t.dc : t.oc), 'know')), 54))).forEach(x => used.add(x)); all.push(...used);
    }
    all.sort((a, b) => b[1] - a[1]); const n = Math.min(all.length, prepRound(all.length * prepNum(PREP.share, g.cx[s].gm, 54)));
    all.slice(0, n).forEach(x => got.add(x[0]));
    return { found: all.length, told: n, top: all.slice(0, Math.min(3, n)).map(x => filmName(x[0])) };
  });
}
// what a play or a look is called when somebody has to say it out loud
function filmName(k) {
  if (k.includes('|')) {
    const [a, b] = k.slice(2).split('|'), i = a.indexOf(' '), set = a.slice(0, i), look = a.slice(i + 1), on = b === 'r' ? 'run' : 'pass';
    if (k[0] === 'F') return `${on === 'run' ? 'runs' : 'passes'} from ${look} (${set})`;
    return `the ${look.replace(' *', '').replace(' mug', '')} front in ${set.endsWith('+') ? 'big ' : ''}${set.replace('+', '').toLowerCase()} on ${on} downs${look.includes(' mug') ? ' with linebackers up' : ''}${look.includes(' *') ? ', disguised' : ''}`;
  }
  const x = k.split('.');
  if (x[0] === 'R') return x[1] === 'OPTION' ? 'the option' : x[1] === 'DRAW' ? 'draws' : x[1] === 'SNEAK' ? 'the sneak' : x[5] === 'FB' ? 'fullback runs' : x[4] === 'ctr' ? 'counter' : x[4] === 'duo' ? 'duo' : x[4] === 'wide' ? 'the stretch' : `${x[3] === 'OUT' ? 'outside' : 'inside'} ${x[2] === 'GAP' ? 'power runs' : 'zone'}`;
  if (x[0] === 'P') { const n = x[2] || { RBSCR: 'running back screens', WRSCR: 'receiver screens', QUICK: 'quick throws', DEEP: 'deep shots' }[x[1]] || 'dropback passes'; return (x[4] ? 'bootleg ' : x[3] ? 'play-action ' : '') + n; }
  if (x[0] === 'X') return 'trick plays';
  return ({ C0: 'Cover 0', C1: 'Cover 1', C2: 'Cover 2', C2M: '2-Man', C3: 'Cover 3', C4: 'Quarters', T2: 'Tampa 2', C6: 'Cover 6' }[x[1]] || x[1]) + ({ BLITZ: ' blitzes', FZ: ' fire zones', SIM: ' simulated pressure' }[x[2]] || '') + (x[3] ? ' with a line stunt' : '');
}
// after the game: what each side showed goes on its film
function foldShown(g) {
  if (g.pre || g.scrim || !g.shown) return;
  for (const s of [0, 1]) for (const k in g.shown[s]) { // shown[s]: what side s was shown, by the other club
    const f = teamFilm(g.tids[1 - s], OFF_KEY.test(k) ? 'O' : 'D'), m = k.includes('|') ? f.l : f.c;
    f.n_ = f.n_ || {}; (m === f.l ? (f.n_.l = f.n_.l || {}) : (f.n_.c = f.n_.c || {}))[k] = g.shown[s][k];
  }
  for (const s of [0, 1]) for (const side of ['O', 'D']) { const f = teamFilm(g.tids[s], side), n = f.n_; if (!n) continue; delete f.n_;
    for (const m of ['c', 'l']) { for (const k in f[m]) { f[m][k] = round2(f[m][k] * PREP.decay); if (f[m][k] < 0.3) delete f[m][k]; } for (const k in n[m] || {}) f[m][k] = round2((f[m][k] || 0) + n[m][k]); } }
}
// what an ordinary club runs, as shares of its snaps: fills in when a season or a caller is new
const BASE_FILM = {
  O: {
    c: { 'P.QUICK.Stick...': 0.075, 'R..ZONE.IN..': 0.073, 'R..GAP.IN..': 0.069, 'P.QUICK.Slant-flat...': 0.068, 'R..ZONE.OUT.wide.': 0.052, 'R..GAP.IN.duo.': 0.047, 'R..ZONE.OUT..': 0.035, 'R..GAP.OUT..': 0.034, 'P.DROP.Curl-flat...': 0.034, 'P.WRSCR....': 0.03, 'P.DROP.Yankee.PA..': 0.028, 'P.DROP.Levels...': 0.026, 'P.DROP.Drift.PA..': 0.025, 'P.RBSCR....': 0.024, 'P.DEEP.Post-dig...': 0.023, 'P.DROP.Drive...': 0.021, 'R..ZONE.IN.wide.': 0.02, 'R..GAP.OUT.ctr.': 0.02, 'P.DROP.Mesh...': 0.018, 'R..GAP.IN.ctr.': 0.018, 'P.QUICK.Snag...': 0.017, 'P.DROP.Y-cross...': 0.017, 'P.DEEP.Sail shot...': 0.017, 'P.QUICK.Hitch-seam...': 0.015, 'P.DEEP.Yankee.PA..': 0.013, 'P.DROP.Flood...': 0.012, 'R.DRAW.ZONE.IN..': 0.011, 'R.DRAW.GAP.IN..': 0.011, 'P.DROP.Boot flood.PA.BT.': 0.01, 'P.DROP.Post-wheel.PA..': 0.01, 'P.DEEP.Drift.PA..': 0.01, 'P.QUICK.Fade...': 0.009, 'R.DRAW.ZONE.OUT..': 0.008, 'P.QUICK....': 0.008, 'P.QUICK.Spacing...': 0.008, 'P.DEEP.Double move...': 0.007, 'P.DROP.Smash...': 0.007, 'R.JET.ZONE.OUT..': 0.007, 'R.JET.GAP.OUT..': 0.005, 'P.DROP.Four verticals...': 0.005, 'P.DROP.Leak.PA.BT.': 0.004, 'P.DEEP.Post-wheel.PA..': 0.004, 'R.SNEAK.ZONE.IN..': 0.004, 'P.DROP.Dagger...': 0.004, 'R.DRAW.GAP.OUT..': 0.004, 'P.DEEP.Boot flood.PA.BT.': 0.004, 'R.SNEAK.GAP.IN..': 0.003, 'P.QUICK.Boot flood..BT.': 0.003, 'P.QUICK..PA..': 0.003 },
    l: { 'F.11 Trey|p': 0.19, 'F.11 Trey|r': 0.09, 'F.11 Trips|p': 0.079, 'F.12 Ace|r': 0.06, 'F.11 Tight|p': 0.054, 'F.11 Doubles|p': 0.046, 'F.13 Heavy|r': 0.036, 'F.12 Ace|p': 0.033, 'F.11 Bunch|p': 0.031, 'F.11 Trips|r': 0.031, 'F.11 Nub|p': 0.03, 'F.11 Tight|r': 0.029, 'F.11 Doubles|r': 0.028, 'F.12 Tight|r': 0.024, 'F.10 Doubles|p': 0.021, 'F.11 Nub|r': 0.017, 'F.12 Wing|r': 0.016, 'F.12 Tight|p': 0.014, 'F.11 Bunch|r': 0.013, 'F.21 I|r': 0.013, 'F.12 Doubles|p': 0.012, 'F.12 Doubles|r': 0.012, 'F.13 Heavy|p': 0.01, 'F.22 Heavy|r': 0.009, 'F.13 Tight|r': 0.009, 'F.12 Wing|p': 0.008, 'F.10 Trips|p': 0.007, 'F.12 Trey|r': 0.007, 'F.21 Tight|r': 0.007, 'F.21 Split|p': 0.006, 'F.21 Offset|r': 0.005, 'F.21 I|p': 0.005, 'F.21 Split|r': 0.004, 'F.22 Tight|r': 0.004, 'F.12 Trey|p': 0.004, 'F.21 Tight|p': 0.004, 'F.10 Doubles|r': 0.003, 'F.10 Tight|p': 0.003, 'F.22 Offset|r': 0.003, 'F.10 Bunch|p': 0.003, 'F.22 Split|r': 0.003 },
  },
  D: {
    c: { 'C.C3.FOUR': 0.116, 'C.C1.FOUR': 0.108, 'C.C4.FOUR': 0.099, 'C.C2.FOUR': 0.075, 'C.C1.BLITZ': 0.055, 'C.C3.BLITZ': 0.054, 'C.C3.FZ': 0.048, 'C.C3.FOUR.T': 0.039, 'C.C4.BLITZ': 0.038, 'C.C1.FOUR.T': 0.035, 'C.C0.BLITZ': 0.033, 'C.C4.FOUR.T': 0.031, 'C.C2M.FOUR': 0.027, 'C.C2.BLITZ': 0.026, 'C.C2.FOUR.T': 0.025, 'C.C6.FOUR': 0.024, 'C.C1.SIM': 0.02, 'C.C4.SIM': 0.019, 'C.C3.SIM': 0.017, 'C.C2M.BLITZ': 0.015, 'C.C3.FZ.T': 0.014, 'C.C2.SIM': 0.011, 'C.C2M.FOUR.T': 0.009, 'C.C6.FOUR.T': 0.008, 'C.C4.SIM.T': 0.007, 'C.T2.FOUR': 0.007, 'C.C1.SIM.T': 0.007, 'C.C6.BLITZ': 0.006, 'C.C3.SIM.T': 0.006, 'C.C6.SIM': 0.006, 'C.C2M.SIM': 0.005, 'C.C2.SIM.T': 0.004, 'C.T2.BLITZ': 0.003, 'C.T2.FOUR.T': 0.003 },
    l: { 'B.NICKEL Even|p': 0.116, 'B.NICKEL Even|r': 0.082, 'B.NICKEL Wide|p': 0.057, 'B.DIME Even|p': 0.042, 'B.NICKEL Wide|r': 0.037, 'B.DIME Wide|p': 0.032, 'B.NICKEL+ Even|p': 0.028, 'B.NICKEL Pinch|p': 0.027, 'B.BASE Over|r': 0.025, 'B.NICKEL+ Even|r': 0.024, 'B.BASE Bear|r': 0.024, 'B.NICKEL Tilt|p': 0.024, 'B.BASE Under|r': 0.021, 'B.BASE Wide|r': 0.02, 'B.NICKEL Tilt|r': 0.019, 'B.NICKEL Pinch|r': 0.018, 'B.BASE Okie|r': 0.017, 'B.NICKEL+ Wide|p': 0.017, 'B.BASE Over|p': 0.016, 'B.NICKEL Even *|p': 0.016, 'B.BASE Wide|p': 0.015, 'B.BASE Bear|p': 0.014, 'B.BASE Under|p': 0.014, 'B.BASE Okie|p': 0.014, 'B.NICKEL+ Wide|r': 0.013, 'B.NICKEL Even *|r': 0.011, 'B.BASE Tite|r': 0.01, 'B.DIME Tilt|p': 0.009, 'B.DIME Pinch|p': 0.009, 'B.NICKEL+ Pinch|p': 0.008, 'B.NICKEL Wide *|p': 0.008, 'B.NICKEL Even mug|p': 0.007, 'B.DIME Even|r': 0.007, 'B.NICKEL+ Pinch|r': 0.007, 'B.DIME Even *|p': 0.007, 'B.NICKEL+ Tilt|p': 0.007, 'B.NICKEL+ Tilt|r': 0.007, 'B.BASE Tite|p': 0.007, 'B.BASE G|r': 0.006, 'B.BASE Weak shade|r': 0.006, 'B.DIME Wide|r': 0.005, 'B.NICKEL+ Even *|p': 0.005, 'B.DIME Wide *|p': 0.005, 'B.BASE Heavy|r': 0.004, 'B.BASE Heavy|p': 0.004, 'B.BASE G|p': 0.004, 'B.NICKEL Wide *|r': 0.004, 'B.GL 4-3|r': 0.004, 'B.DIME Even mug|p': 0.004, 'B.BASE Weak shade|p': 0.004, 'B.NICKEL Pinch *|p': 0.004, 'B.NICKEL+ Even *|r': 0.004, 'B.BASE Bear *|r': 0.004, 'B.NICKEL Wide mug|p': 0.003, 'B.BASE Double 3|r': 0.003, 'B.NICKEL Tilt *|p': 0.003, 'B.NICKEL+ Wide *|p': 0.003, 'B.BASE Double 3|p': 0.003, 'B.NICKEL Even mug|r': 0.003, 'B.DIME Wide mug|p': 0.003, 'B.NICKEL Pinch *|r': 0.003 },
  },
};
