'use strict';
// =====================================================================
//  ENGINE · play calling (offense & defense)
//  Calls are simultaneous: each side only knows situation, film and what it has seen this game.
//  docs/PLAYBOOK_SPEC.md §2-§5, §7 · docs/DESIGN.md §6d-§6e
// =====================================================================
const RUN_TYPES = new Set(['RUN', 'DRAW', 'OPTION', 'SNEAK', 'JET']);
// A gadget is a trick play (DESIGN section 77): a way the ball changes hands, dressed as a run or a screen. The run tricks are runs, the
// rest are passes thrown off them. Each needs certain men on the field. A play caller carries a few of them; when he calls a gadget
// he picks one of his that this grouping can run. (oc.trick, when a playbook supplies it, names who throws, who catches and the route.)
const TRICK = {
  HBP: { n: 'halfback pass', run: 0 }, RVP: { n: 'reverse pass', run: 0 }, DBL: { n: 'double pass', run: 0 }, FLEA: { n: 'flea flicker', run: 0 },
  SFL: { n: 'screen flicker', run: 0 }, QTB: { n: 'QB throwback', run: 0 }, HKL: { n: 'hook and lateral', run: 0 },
  REV: { n: 'reverse', run: 1 }, DRV: { n: 'double reverse', run: 1 }, STAT: { n: 'Statue of Liberty', run: 1 },
};
const trickKey = oc => ({ reverse: 'REV', flea: 'FLEA' })[oc.gadget] || oc.gadget; // (saves and old calls name the first two this way)
function jetAction(oc) { return oc.type === 'JET' || (oc.type === 'GADGET' && (trickKey(oc) === 'REV' || trickKey(oc) === 'DRV')); }
function isRunCall(oc) { return RUN_TYPES.has(oc.type) || (oc.type === 'GADGET' && !!(TRICK[trickKey(oc)] || {}).run); }
// can this grouping run it: a back to toss to, receivers to reverse it, a quarterback off the ball to throw back to
function trickFits(k, pers, form) {
  const P0 = PERSONNEL[pers] || [], wr = P0.filter(s => ['X', 'Z', 'SLOT', 'SLOT2'].includes(s)).length, back = P0.includes('RB') || P0.includes('FB');
  switch (k) {
    case 'HBP': case 'FLEA': case 'SFL': case 'STAT': return back && form !== 'EMP';
    case 'QTB': return back && form !== 'UC' && form !== 'EMP'; // under center he takes the snap himself and is not an eligible receiver
    case 'RVP': return wr >= 2 && back && form !== 'EMP';
    case 'REV': return wr >= 1;
    case 'DBL': return wr >= 2;
    case 'HKL': return wr >= 1 && P0.length >= 4;
    case 'DRV': return P0.includes('X') && (P0.includes('Z') || P0.includes('SLOT'));
  }
  return false;
}
// the trick plays a play caller carries: a few of them, his own (until the live playbook gives every coach his own collection)
const TRICK_BOOKS = new Map();
function trickBook(c) {
  const id = c ? c.id : 0; if (TRICK_BOOKS.has(id)) return TRICK_BOOKS.get(id);
  const h = (a, b) => { let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); x ^= x >>> 13; x = Math.imul(x, 0x27d4eb2f); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
  const b = {}; for (const k in TRICK) { const code = k.charCodeAt(0) * 131 + k.charCodeAt(1) * 7 + k.length; if (h(id, code) < (k === 'REV' || k === 'FLEA' ? 0.6 : 0.3)) b[k] = 0.5 + h(id, code + 977) * 1.5; }
  TRICK_BOOKS.set(id, b); return b;
}
function pickTrick(g, o, call, run) {
  const book = trickBook(offCaller(T(g.tids[o]))), w = {};
  for (const k in book) if (!!TRICK[k].run === run && trickFits(k, call.pers, call.form)) w[k] = book[k];
  const k = wpick(w); if (k) return k;
  const legacy = run ? 'REV' : 'FLEA'; return trickFits(legacy, call.pers, call.form) ? legacy : null; // everyone has the old two
}
// tags allowed per play type (spec §7a). Rubs live in the concepts (mesh, drive, bunch releases), not in a tag; getting out of
// bounds is how the two-minute drill plays (call.twoMin), not something a play caller puts on the sheet.
const TAG_OK = {
  RUN_RB_IN: ['MOTION', 'RPO'], RUN_RB_OUT: ['MOTION', 'RPO'], RUN_QB: ['MOTION'], RUN_FB: [],
  DRAW: ['MOTION'], OPTION: ['MOTION'], SNEAK: [], JET: ['MOTION'],
  QUICK: ['MOTION', 'BOOT'], DROP: ['MOTION', 'PA', 'BOOT'], DEEP: ['MOTION', 'PA', 'BOOT'],
  RBSCR: ['MOTION'], WRSCR: ['MOTION'], GADGET: ['MOTION'],
};
function downBucket(g) {
  if (g.ydl >= 97 && g.togo >= 100 - g.ydl) return 'GL';
  if (g.down === 1) return 'D1';
  if (g.down === 2) return g.togo <= 3 ? 'D2S' : g.togo <= 7 ? 'D2M' : 'D2L';
  return g.togo <= 2 ? 'D3S' : g.togo <= 6 ? 'D3M' : 'D3L';
}
function situation(g) {
  const o = g.poss, diff = g.score[o] - g.score[1 - o];
  const b = downBucket(g);
  return {
    b, diff, hurry: isHurry(g), milk: g.q >= 4 && diff > 0 && g.clock < 420,
    short: g.togo <= 2 && g.down >= 2, passDown: (g.down === 3 && g.togo >= 5) || (g.down === 2 && g.togo >= 10) || isHurry(g),
    red: g.ydl >= 80, gl: g.ydl >= 95, backed: g.ydl <= 5, needClock: (g.q === 2 || g.q === 4) && g.clock <= 150 && (g.q === 2 || diff <= 0),
  };
}
// ---------- film (scouting tendencies, season-to-date) ----------
function filmKey(b, pers) { return b + '|' + pers; }
function filmRunRate(tid, b, pers, g, s) {
  const f = (T(tid).film || {})[filmKey(b, pers)] || [0, 0];
  const live = g.liveFilm[s][filmKey(b, pers)] || [0, 0];
  // the defensive caller's plan for this offense: how much of its film he walks in knowing
  const dS = 1 - s, pf = g.cx ? clamp((g.cx[dS].dpc - 30) / 60, 0, 1) * 0.76 : 0, af = 1;
  const runs = f[0] * pf * TUNE.filmRun + live[0] * 2 * af, passes = f[1] * pf * TUNE.filmRun + live[1] * 2 * af;
  return (runs + 2) / (runs + passes + 4);
}
// What this offense is beating people with, from its season so far and more with every snap today: +1 the pass is killing them,
// -1 nobody is afraid of it. A good running game pulls it the other way: a defense cannot take both away.
function passThreat(g, o) {
  const f0 = T(g.tids[o]).film, f = f0 && f0.s === state.season ? f0 : {}, ts = g.ts[o], W = TUNE.respPrior;
  const pass = (ts.passY + (f.pY || 0) + W * 7) / (ts.passA + (f.pA || 0) + W) - 7, run = (g.runY[o][0] + (f.rY || 0) + W * 4.4) / (g.runY[o][1] + (f.rA || 0) + W) - 4.4;
  return clamp(pass / 1.5 - run / 2.4, -1, 1);
}
function recordFilm(g, s, b, pers, isRun) {
  const k = filmKey(b, pers);
  const live = g.liveFilm[s][k] || (g.liveFilm[s][k] = [0, 0]);
  live[isRun ? 0 : 1]++;
}
function defFilm(tid) { return T(tid).dfilm || { n: 0, man: 0, blitz: 0, high: 0 }; }
// What this defense has shown so far today. The offense starts from what an ordinary defense does and believes its own eyes
// more with every snap, so a defense that does one thing all afternoon stops surprising anyone.
function newSeen() { return { n: 0, blitz: 0, man: 0, sl0: 0, sl1: 0, twist: 0, cov: {} }; }
// what coverage to expect from this defense: the league's mix to start with, its own habits more with every snap
function seenCov(g, s) { const f = g.dSeen && g.dSeen[s], out = {}, W = 10 * (g.cx ? seenWeight(g, s) : 1), fm = g.cx ? T(g.tids[s]).dfilm : null, pt = fm && fm.s === state.season && fm.n > 0 ? planTrust(g, s) : 0;
  for (const k in COV_MIX) { const prior = pt ? filmCov(g, s, k, COV_MIX[k]) : COV_MIX[k]; out[k] = ((f ? f.cov[k] || 0 : 0) + prior * W) / ((f ? f.n : 0) + W); } return out; }
function conceptEdge(name, mix) { const c = CONCEPTS[name]; let e = 0; for (const k in mix) e += mix[k] * (c.vs[k] || 0); return e; }
// The concept: from the coach's own book, leaning (as far as the play caller is sharp) toward what beats this defense's habits;
// inside the 20 toward what works on a short field; in the two-minute drill toward routes that break to the sideline.
// on third and fourth down he wants routes that get past the sticks
function pickConcept(g, o, d, book, sit, rg) {
  const mix = seenCov(g, d), cw = {}, vC = variety(g, o, 'O'), top = Object.keys(book).sort((a, b) => book[b] - book[a])[0], sticks = g.down >= 3 && g.togo >= 3 && g.togo <= 25 ? g.togo : 0;
  for (const k in book) { const c = CONCEPTS[k]; if (!c) continue;
    cw[k] = book[k] * (k === top ? 1 : vC) * Math.exp(conceptEdge(k, mix) * TUNE.conceptPlan * rg) * (sit.red ? c.rz || 1 : c.fld || 1) * (sit.needClock ? Math.exp((c.side - 0.3) * TUNE.clockSide) : 1)
      * (sticks ? Math.exp((conceptReach(c, sticks) - 0.5) * TUNE.sticks) : 1); }
  return wpick(cw) || null;
}
function recordSeen(g, s, dc) {
  const f = g.dSeen && g.dSeen[s]; if (!f) return;
  const pl = dc.plan || {};
  f.n++; if (pl.rush ? pl.rush.length >= 5 : dc.pres === 'BLITZ' || dc.pres === 'FZ') f.blitz++;
  if (MAN_SHELLS.includes(dc.cov)) f.man++;
  f.cov[dc.cov] = (f.cov[dc.cov] || 0) + 1;
  if (pl.slant) { const v = Object.values(pl.slant); if (v.some(x => x < 0)) f.sl0++; if (v.some(x => x > 0)) f.sl1++; }
  if (pl.twist ? pl.twist.length : dc.stunt) f.twist++;
}
// What the offense expects of this defense: the league's habits, corrected by its film as far as the game plan reaches, then by what it has seen today
function seenShare(g, s, k, prior) { const f = g.dSeen && g.dSeen[s]; if (!f) return prior; const W = 8 * (g.cx ? seenWeight(g, s) : 1), p0 = g.cx ? filmShare(g, s, k, prior) : prior; return (f[k] + p0 * W) / (f.n + W); }

function wpick(obj) {
  const ks = Object.keys(obj).filter(k => obj[k] > 0);
  if (!ks.length) return null;
  return weightedPick(ks, ks.map(k => obj[k]));
}
// ---------- offense ----------
function offenseCall(g) {
  const o = g.poss, d = 1 - o, cx = g.cx[o], ot = cx.ot, T_ = g.side[o], sit = situation(g);
  const pcF = cx.pc / 99, adpF = cx.adp / 99;
  // rg: how sharply he acts on what this defense is showing: his own Play Calling.
  const rg = pcF;
  const call = { b: sit.b, tags: new Set(), passDown: sit.passDown };
  // --- run or pass intent
  let pr = g.basePass[o];
  if (g.down === 1) pr -= 0.07;
  else if (g.down === 2) pr += g.togo >= 8 ? 0.1 : g.togo <= 3 ? -0.12 : 0;
  else pr = g.togo >= 7 ? 0.9 : g.togo >= 4 ? 0.74 : g.togo <= 1 ? 0.3 : 0.52;
  if (g.ydl <= 10 && !sit.hurry) pr -= (sit.backed ? TUNE.backRun : TUNE.backRun * 0.4) * (0.6 + 0.8 * pcF); // his own goal line behind him: he runs it out of there, a good play caller most of all
  if (sit.gl) pr -= TUNE.glRun; else if (sit.red) pr -= TUNE.rzRun; // the league passes 60% between the 20s, about half the time in the red zone, 42% inside the 5
  if (sit.milk) pr -= 0.1 + 0.25 * cx.clock;
  else if (g.q >= 2 && g.q <= 4) pr -= clamp(sit.diff / 7, -3, 3) * TUNE.script[g.q - 2]; // the club in front runs, the club behind throws, more so the later it gets
  if (sit.hurry) pr = Math.max(pr, 0.84);
  if (sit.needClock && g.to[o] === 0 && g.clock <= 45 && (g.q === 2 || sit.diff <= 0)) pr = Math.max(pr, 0.98); // no timeouts and no time: a run (a draw least of all) lets the clock run out
  // play caller's plan + in-game adjustment toward what works
  pr += g.tilt[o] * pcF * TUNE.passLean;
  const fr = g.famStats[o];
  const sr = f => fr[f] && fr[f][0] >= 4 ? fr[f][1] / fr[f][0] : 0.45;
  pr += clamp((sr('PASS') - sr('RUN')) * 0.35, -0.07, 0.07) * pcF;
  const isRun = rand() >= clamp(pr, 0.05, 0.97);
  // --- personnel (intent shapes it; adaptability favors groupings that use the roster's best players)
  const pw = {};
  const runM = { 10: 0.35, 11: 0.85, 12: 1.35, 13: 1.7, 21: 1.55, 22: 1.9, JUMBO: 0 }, passM = { 10: 1.7, 11: 1.15, 12: 0.75, 13: 0.45, 21: 0.65, 22: 0.35, JUMBO: 0 };
  for (const k in ot.pers) pw[k] = ot.pers[k] * (isRun ? runM[k] : passM[k]);
  const te2 = T_.depth.TEH[1] || T_.depth.TEY[1], wr3 = T_.depth.SLOT[0];
  if (te2 && te2.r >= 70) pw[12] = (pw[12] || 0) * (1 + adpF * 0.5);
  if (wr3 && wr3.r < 64) { pw[10] = (pw[10] || 0) * (1 - adpF * 0.6); pw[11] = (pw[11] || 0) * (1 - adpF * 0.25); }
  if (!T_.depth.FB.length || T_.depth.FB[0].r < 55) { pw[21] = (pw[21] || 0) * 0.3; pw[22] = (pw[22] || 0) * 0.3; }
  if (sit.short || sit.gl) { pw[13] = (pw[13] || 0) + 8; pw[22] = (pw[22] || 0) + 6; if (isRun && g.togo <= 1) pw.JUMBO = 7; }
  if (sit.hurry || sit.b === 'D3L') { for (const k of ['12', '13', '21', '22', 'JUMBO']) pw[k] = (pw[k] || 0) * 0.15; pw[10] = (pw[10] || 0) * 1.5 + 1; pw[11] = (pw[11] || 0) + 12; } // a four-wide team goes to it most when it has to throw
  { const nTE = T_.roster.filter(p => p.pos === 'TE' && !p.injury).length; // a grouping needs the men to fill it: no three-tight-end set with two tight ends dressed
    if (nTE < 3) { pw[13] = (pw[13] || 0) * 0.08; }
    if (nTE < 2) { for (const k of ['12', '22']) pw[k] = (pw[k] || 0) * 0.12; } }
  call.pers = wpick(pw) || '11';
  // --- formation
  let uc = ot.uc + (isRun ? 0.15 : -0.12) + (PERSONNEL[call.pers].includes('FB') ? 0.3 : call.pers === '13' ? 0.2 : 0); // two backs and heavy sets belong under center
  if (sit.short || sit.gl) uc += 0.35;
  if (sit.passDown) uc -= 0.3;
  if (sit.hurry) uc = 0;
  uc = clamp(uc, 0, 0.92);
  call.form = rand() < uc ? 'UC' : rand() < (ot.pistol || 0) ? 'PI' : 'SG'; // the pistol is the coach's own habit
  if (!isRun && !sit.backed && call.form === 'SG' && ['10', '11', '12'].includes(call.pers) && ((sit.b === 'D3L' || sit.b === 'D3M') && rand() < 0.15 || rand() < (ot.empty || 0))) call.form = 'EMP';
  // --- play type
  const qb = starterQB(g, g.poss);
  const qbMob = qb && qb.a ? (qb.a.spd + qb.a.agi + qb.a.elu) / 3 : 40;
  const adv = g.advEst[o];
  const tilt = f => Math.exp(clamp(adv[f] || 0, -1, 1) * 0.25 * pcF) * Math.exp(clamp((sr(f) - 0.45) * 1.6, -0.4, 0.4) * pcF * 0.6);
  if (isRun) {
    const w = { RUN: 1 * tilt('RUN') };
    if (call.form !== 'EMP') w.RUN_QB = ot.qbRun * 2.6 * clamp((qbMob - 55) / 18, 0.1, 2.4) * tilt('RUN');
    else { w.RUN = 0; w.RUN_QB = 1; }
    if (call.form !== 'UC' && qbMob >= 66) w.OPTION = (ot.rpo + ot.qbRun) * 0.55 * tilt('OPTION');
    if (call.form !== 'UC') w.DRAW = (sit.passDown || g.down === 2 ? 0.32 : 0.06) * tilt('DRAW');
    if (g.togo <= 1 && call.form === 'UC') w.SNEAK = g.ydl >= 99 ? 0.6 : 0.5;
    const fastWR = Math.max(...['WRZ', 'SLOT', 'WRX'].map(sp => T_.depth[sp][0] && T_.depth[sp][0].p.a ? T_.depth[sp][0].p.a.spd : 0));
    if (!sit.gl && fastWR >= 86) w.JET = ot.motion * 0.12;
    if (PERSONNEL[call.pers].includes('FB') && g.togo <= 2) w.RUN_FB = 0.18;
    if (!sit.gl) w.GADGET = (ot.trick || 0) * 0.25; // a reverse: as often as the old trick-tagged jets and tosses together
    let t = wpick(w) || 'RUN';
    call.type = t === 'RUN_QB' || t === 'RUN_FB' ? 'RUN' : t;
    if (call.type === 'GADGET') { call.gadget = pickTrick(g, o, call, true); if (!call.gadget) { call.type = 'RUN'; delete call.gadget; t = 'RUN'; } }
    call.carrier = t === 'RUN_QB' ? 'QB' : t === 'RUN_FB' ? 'FB' : 'RB';
    call.scheme = rand() < ot.zone ? 'ZONE' : 'GAP';
    // which zone, which gap play: wide zone stretches the edge; counter and duo are the gap team's changeups
    const plain = call.type === 'RUN' && call.carrier === 'RB';
    const wide = call.scheme === 'ZONE' && rand() < (ot.wz !== undefined ? ot.wz : 0.4);
    if (plain && call.scheme === 'GAP') { if (rand() < (ot.counter || 0)) call.counter = true; else if (rand() < (ot.duo || 0)) call.duo = true; }
    else if (plain && rand() < (ot.duo || 0)) { call.scheme = 'GAP'; call.duo = true; } // zone teams run duo too: downhill, double teams, no puller
    if (plain && call.scheme === 'ZONE') call.wide = wide;
    call.dir = jetAction(call) || call.type === 'GADGET' ? 'OUT' : call.carrier === 'FB' || call.type === 'SNEAK' || call.duo ? 'IN' : rand() < (call.scheme === 'ZONE' ? (wide ? 0.72 : 0.32) : call.counter ? 0.5 : 0.36) ? 'OUT' : 'IN';
    call.side = rand() < 0.6 ? 1 : -1;
  } else {
    const blitzy = seenShare(g, d, 'blitz', 0.25);
    const quick = ot.quick, deep = ot.deep;
    const armF = clamp(1 + (deepArm(qb) - DEEP.ref) * DEEP.call, DEEP.callLo, DEEP.callHi); // shots are called for the man who can make them
    const w = { QUICK: quick * tilt('QUICK'), DROP: Math.max(0.1, 1 - quick - deep) * tilt('DROP'), DEEP: deep * tilt('DEEP') * armF,
      RBSCR: ot.screen * TUNE.screenW * tilt('RBSCR'), WRSCR: ot.screen * TUNE.screenW * tilt('WRSCR'), GADGET: ot.trick * 0.06 }; // the league throws nearly one pass in five behind the line
    if (sit.b === 'D3L') { w.DEEP *= 1.2; w.DROP *= 1.35; w.QUICK *= 0.55; }
    if (sit.b === 'D3S' || sit.b === 'D2S') { w.QUICK *= 1.8; w.DEEP *= 0.7; }
    if (sit.red) { w.DEEP *= 0.45; w.QUICK *= 1.35; w.GADGET *= 0.5; }
    if (sit.hurry) { w.QUICK *= 1.3; w.DROP *= 1.25; w.RBSCR *= 0.3; w.WRSCR *= 0.5; w.GADGET = 0; }
    if (sit.backed) { w.DEEP *= 0.3; w.RBSCR *= 0.4; w.QUICK *= TUNE.backQuick; } // the ball comes out before anyone can get to him
    if (call.form === 'EMP') { w.RBSCR = 0; w.DEEP *= 0.8; }
    if (g.togo >= 15) w.RBSCR *= 1.6;
    // a defense that has been coming all day gets the ball out quick and the screen; one that never comes gets tested deep
    { const b = clamp(blitzy - 0.25, -0.2, 0.6) * rg; w.QUICK *= 1 + b * 1.6; w.RBSCR *= 1 + b * 2.4; w.WRSCR *= 1 + b * 1.2; w.DEEP *= Math.max(0.3, 1 - b * 0.9); }
    call.type = wpick(w) || 'DROP';
    if (call.type === 'GADGET') { call.gadget = pickTrick(g, o, call, false); if (!call.gadget) { call.type = 'DEEP'; delete call.gadget; } }
    { const book = cx.cb && cx.cb[call.type]; if (book) call.cpt = pickConcept(g, o, d, book, sit, rg); }
  }
  // --- tags (spec §7a compatibility; Motion + one other, PA+Boot)
  const key = call.type === 'RUN' ? (call.carrier === 'QB' ? 'RUN_QB' : call.carrier === 'FB' ? 'RUN_FB' : call.dir === 'IN' ? 'RUN_RB_IN' : 'RUN_RB_OUT') : call.type;
  const ok = new Set(TAG_OK[key] || []);
  const vO = variety(g, o, 'O'); // how much of the book the unit can run
  if (ok.has('MOTION') && rand() < Math.min(0.85, ot.motion * (sit.hurry ? 0.25 : 1.25)) * vO) call.tags.add('MOTION');
  if (jetAction(call)) call.tags.add('MOTION');
  if (ok.has('PA') && !sit.hurry && (g.down <= 2 || g.togo <= 3) && call.form !== 'EMP' && rand() < ot.pa * (sit.backed ? 0.5 : 1) * (call.form === 'SG' ? 3.8 : 6.0) * Math.exp(clamp(adv.PA || 0, -1, 1) * 0.3 * pcF)) call.tags.add('PA');
  if (ok.has('BOOT') && !sit.hurry && call.form !== 'EMP' && rand() < ot.boot * (call.tags.has('PA') ? 1.8 : 0.4)) call.tags.add('BOOT');
  if (ok.has('RPO') && call.form !== 'UC' && rand() < ot.rpo * 1.3) call.tags.add('RPO');
  // enforce allowed stacks
  const t = [...call.tags].filter(x => x !== 'MOTION');
  if (t.length > 1 && !(t.length === 2 && t.includes('PA') && t.includes('BOOT'))) {
    call.tags = new Set(call.tags.has('MOTION') ? ['MOTION', t[0]] : [t[0]]);
  }
  // formation and concept packages (only if they are on the sheet)
  // the formation: the coach's own mix for this grouping, the same whether the play is a run or a pass. What it is called matters
  // less than where it puts people: that is read off the field once everyone is lined up.
  { const ft = cx.ft || {}, F = FORMS[call.pers] || {}, spread = ['10', '11'].includes(call.pers) && call.form !== 'UC'; let fm = null;
    if (call.form !== 'EMP') {
      const vF = variety(g, o, 'O');
      if (call.pers === '12' && rand() < (ft.yoff || 0) * vF) fm = rand() < 0.4 ? 'Trey' : 'Doubles'; // a tight end split out of the formation
      else if (call.pers === '11' && rand() < (ft.nub || 0) * vF) fm = 'Nub';
      else if (spread && F.Trips && rand() < (ot.trips || 0) * vF) fm = 'Trips'; else if (spread && F.Bunch && rand() < (ot.bunch || 0) * vF * clamp(1 + (seenShare(g, d, 'man', 0.35) - 0.35) * 3 * rg, 0.5, 2.5)) fm = 'Bunch'; // more bunch against a defense that keeps playing man
      else if (F.Tight && rand() < (ot.tight || 0) * vF) fm = 'Tight';
      else if (F.Doubles && FORM_HOME[call.pers] !== 'Doubles' && call.pers !== '12' && rand() < (ft.doubles || 0) * vF) fm = 'Doubles'; else if (F.Wing && rand() < (ft.wing || 0) * vF) fm = 'Wing';
      // two backs: in the gun they split either side of the quarterback; under center the fullback is in front of the tailback or offset to the strength
      if (!fm && F.Split) fm = call.form === 'SG' ? 'Split' : call.form === 'UC' && rand() < (ft.offI || 0) ? 'Offset' : null; }
    else if (call.pers === '12') fm = 'Doubles'; // empty out of two tight ends: one of them splits out
    // from a hash the strength goes to the wide side or into the boundary, as the coach likes it
    call.fm = fm || FORM_HOME[call.pers]; call.str = g.hash ? (rand() < (ft.toField || 0.6) ? -g.hash : g.hash) : rand() < (ft.strR || 0.5) ? 1 : -1; if (call.side) call.side *= call.str; } // runs go to the strength a little more often than away from it
  // a bootleg rolls to the strength, where its routes flood
  if (!isRun && call.tags.has('BOOT')) call.side = call.str;
  if (!isRun) {
    if ((call.type === 'DROP' || call.type === 'QUICK') && rand() < (ot.optrt || 0)) call.optrt = true;
    if ((call.type === 'DEEP' || (call.type === 'DROP' && call.tags.has('PA'))) && call.form !== 'EMP' && rand() < (ot.maxp || 0)) call.maxp = true;
  }
  if (!sit.milk && !(g.q >= 3 && sit.diff >= 9) && rand() < (ot.nohud || 0)) call.nohud = true;
  // a quarterback who is still learning the playbook gets a simpler menu
  { const qbP = starterQB(g, o); if (qbP && qbP.a) { const k = pbOf(qbP), need = offNeed(call); if (k < need && rand() < clamp((need - k) / 35, 0, 1)) { call.tags = new Set(); if (call.type === 'GADGET') { call.type = isRunCall(call) ? 'RUN' : 'DROP'; delete call.gadget; delete call.trick; } else if (call.type === 'DEEP') call.type = 'DROP'; else if (call.type === 'OPTION' || call.type === 'JET') call.type = 'RUN'; call.simple = true; call.fm = FORM_HOME[call.pers]; for (const f of ['trips', 'bunch', 'tight', 'optrt', 'maxp', 'nohud', 'counter', 'duo']) delete call[f]; } } }
  call.isRun = isRunCall(call);
  trimOffCall(g, call, sit);
  // a pass that was simplified or trimmed into another kind (a shot into a dropback, a flea flicker into a shot) is drawn from that kind's book
  if (!call.isRun && ['QUICK', 'DROP', 'DEEP'].includes(call.type) && (!call.cpt || !CONCEPTS[call.cpt] || CONCEPTS[call.cpt].f !== call.type)) { const book = cx.cb && cx.cb[call.type]; call.cpt = book ? pickConcept(g, o, d, book, sit, rg) : null; }
  // play-action and bootlegs have concepts of their own: off a fake he throws one of those, not the dropback he started from
  if (!call.isRun && call.type !== 'GADGET') { const fam = call.tags.has('BOOT') ? 'BOOT' : call.tags.has('PA') ? 'PA' : null, book = fam && cx.cb && cx.cb[fam]; if (book) call.cpt = pickConcept(g, o, d, book, sit, rg); }
  // the two-minute drill: the clock is the opponent, so a man who catches the ball near the sideline gets out of bounds
  if (sit.needClock) call.twoMin = true;
  return call;
}

// ---------- defense ----------
function defenseCall(g, oc) {
  const o = g.poss, d = 1 - o, cx = g.cx[d], dt = cx.dt, sit = situation(g);
  const pcF = callGain(g, d, true); // the defensive caller
  // what does the film say this offense does from this down & personnel?
  const runEst = filmRunRate(g.tids[o], sit.b, oc.pers, g, o);
  const call = { front: dt.front, runEst };
  // package answers personnel
  const p = oc.pers;
  let pkg;
  // no huddle: the defense cannot substitute, so it plays the snap with the package it already has out there
  if (oc.nohud && g.nh && g.nh.poss === o && g.nh.pkg !== 'GL') pkg = g.nh.pkg;
  // how readily this staff goes to six defensive backs: its own lean, 0 never to 1 at every chance (see teamDefPk)
  else if (p === '10') pkg = rand() < 0.2 + (dt.dime !== undefined ? dt.dime : 0.45) * 0.75 ? 'DIME' : 'NICKEL';
  else if (p === '11') { const dm = dt.dime !== undefined ? dt.dime : 0.45; pkg = rand() < clamp(TUNE.base11 + (dt.base - 0.33) * 0.6, 0, 0.5) * (1 + (runEst - 0.45) * pcF) ? 'BASE' : ((sit.b === 'D3L' || sit.hurry) && rand() < TUNE.dimeLong * dm ? 'DIME' : sit.b === 'D3M' && rand() < TUNE.dimeMid * dm ? 'DIME' : 'NICKEL'); }
  else if (p === '12') pkg = rand() < clamp(TUNE.base12 + (dt.base - 0.33) * 2.2, 0.05, 0.95) ? 'BASE' : 'NICKEL'; // a base-minded staff stays big against two tight ends; a nickel staff matches them with a fifth back
  else if (p === 'JUMBO' || ((p === '22' || p === '13') && (sit.gl || sit.short))) pkg = sit.gl || g.togo <= 1 ? 'GL' : 'BASE';
  else pkg = 'BASE';
  call.pkg = pkg;
  if (dt.pk && dt.pk.fr) { const fr = dt.pk.fr, heavy = ['12', '13', '21', '22', 'JUMBO'].includes(p);
    if (pkg === 'BASE') { if (rand() < fr.BEAR * (sit.short || sit.gl ? 2.5 : heavy ? 1.6 : runEst > 0.55 ? 1.2 : 0.5)) call.special = 'Bear'; else if (rand() < fr.UNDER) call.special = 'Under'; }
    if (pkg === 'NICKEL' && rand() < fr.BIGN * (p === '12' ? 1.7 : runEst > 0.5 ? 1.2 : 0.8)) call.bign = true; }
  // the coach's own look for this snap: his home alignment most of the time, a changeup that suits what he expects otherwise
  // Under and Bear are his base men in another look (see LOOKS): the same eleven, moved
  const lib = dt.pk && dt.pk.lib, odd = isOddFront(call.front);
  if (call.special) { const L = LOOKS[odd ? 'odd' : 'even'][call.special]; call.look = call.special; call.lookT = { t: L.t, n: call.special }; }
  else if (lib && pkg !== 'GL') {
    const fam = pkg === 'BASE' ? (odd ? 'odd' : 'even') : 'sub', list = fam === 'sub' ? lib.sub : lib.fam === fam ? lib.base : null;
    const vD = variety(g, d, 'D');
    if (list) { const w = {}; for (const [k, v] of list) { const L = LOOKS[fam][k]; if (L) w[k] = v * (k === list[0][0] ? 1 : vD) * (L.k === 'run' ? 0.4 + runEst * 1.4 : L.k === 'rush' ? (sit.passDown ? 2.2 : 1.3 - runEst) : 1); }
      const k = wpick(w); if (k) { call.look = k; call.lookT = { t: LOOKS[fam][k].t, n: k }; call.changeup = k !== list[0][0]; } }
    if (pkg !== 'BASE' && lib.mug && rand() < lib.mug * vD * (sit.passDown ? 2 : 0.6)) { call.lookT = Object.assign({}, call.lookT, { mug: true }); call.mug = true; }
  }
  // coverage
  let man = dt.man, high = dt.high + 0.08, blitz = dt.blitz;
  if (sit.b === 'D3L') { high += 0.2; man -= 0.08; }
  if (sit.gl || sit.red) { man += 0.18; high -= 0.2; blitz += 0.06; }
  if (sit.hurry && sit.diff < 0) { high += 0.15; blitz -= 0.08; } // offense trailing late: keep it in front
  // protecting a big lead in the second half: soft shells, rush four, trade yards for clock (sit.diff is the offense's margin)
  if (g.q >= 3 && sit.diff <= (g.q >= 4 ? -11 : -21)) { call.soft = true; high += 0.3; man -= 0.15; blitz -= 0.12; }
  // play caller: expecting run -> load the box (single-high) and run-blitz; expecting pass -> rush/cover
  high += (0.5 - runEst) * 0.25 * pcF + passThreat(g, o) * TUNE.respShell; // and what is hurting them decides how many stay back
  blitz += (runEst - 0.5) * 0.12 * pcF;
  let twoHigh;
  if (dt.pk) {
    // weight every installed shell by its share of the sheet, bent by the situation
    const base = dt.pk.sh, w = {}, m0 = pkShare(base, MAN_SHELLS) || 0.01, h0 = pkShare(base, HIGH_SHELLS) || 0.01;
    const manK = clamp(man, 0.05, 0.9) / clamp(dt.man, 0.05, 0.9), highK = clamp(high, 0.05, 0.95) / clamp(dt.high + 0.08, 0.05, 0.95);
    for (const k in base) { let v = base[k]; if (MAN_SHELLS.includes(k)) v *= manK; else v *= (1 - m0 * manK) / Math.max(0.05, 1 - m0); v *= HIGH_SHELLS.includes(k) ? highK * 1.12 : (1 - h0 * highK) / Math.max(0.05, 1 - h0);
      if (k === 'T2' && (sit.gl || sit.red)) v *= 0.4; if (k === 'C0' && !(sit.red || g.down >= 3)) v *= 0.3; w[k] = Math.max(0.001, v); }
    call.cov = wpick(w) || 'C3';
    twoHigh = HIGH_SHELLS.includes(call.cov);
    call.disg = rand() < (dt.pk.disg || 0) * variety(g, d, 'D');
  } else {
    const isMan = rand() < clamp(man, 0.05, 0.9); twoHigh = rand() < clamp(high, 0.05, 0.95);
    if (isMan) call.cov = twoHigh ? 'C2M' : 'C1';
    else call.cov = twoHigh ? (rand() < 0.5 ? 'C2' : 'C4') : 'C3';
  }
  // pressure
  const r = rand();
  if (r < clamp(blitz, 0.03, 0.6)) call.pres = dt.pk && rand() < (dt.pk.pr.FZ || 0) / Math.max(0.01, (dt.pk.pr.FZ || 0) + (dt.pk.pr.BLITZ || 0)) ? 'FZ' : 'BLITZ';
  else if (r < clamp(blitz, 0.03, 0.6) + dt.sim) call.pres = 'SIM';
  else if (sit.b === 'D3L' && twoHigh && rand() < Math.max(0, high - 0.35) * 0.35) call.pres = 'THREE';
  else call.pres = 'FOUR';
  if (call.cov === 'C1' && call.pres === 'BLITZ' && (sit.red || g.down >= 3) && rand() < 0.3) call.cov = 'C0';
  if (call.pkg === 'GL') call.cov = { C2: 'C3', T2: 'C3', C6: 'C3', C4: 'C3', C2M: 'C1' }[call.cov] || call.cov; // the goal-line package has one safety: no two-deep shell
  if (call.cov === 'C0') call.pres = 'BLITZ';
  // a fire zone is five rushers with three under and three deep behind them, whatever the sheet said
  if (call.pres === 'FZ') call.cov = 'C3';
  call.stunt = call.pres !== 'BLITZ' && rand() < dt.stunt;
  // obvious passing downs in nickel or dime: the pass-rush line. If you named rush specialists, they come in every time.
  const uc = userChart(g, d, 'def'), named = uc && !uc.staff && (hasList(uc, 'RUSHE') || hasList(uc, 'RUSHI'));
  if (lib && lib.travel && MAN_SHELLS.includes(call.cov)) call.travel = true;
  call.subRush = (pkg === 'NICKEL' || pkg === 'DIME') && sit.passDown && (named || rand() < 0.6);
  call.runBlitz = (call.pres === 'BLITZ' || call.pres === 'FZ') && runEst > 0.55;
  // line games out of his library: a slant (to the strength, away from it, or both tackles pinching), and which twist when one is called
  if (lib && pkg !== 'GL') {
    const base = pkg === 'BASE';
    const N = !base ? { e: ['LE', 'RE'], i: ['DT1', 'DT2'] } : odd ? { e: ['LOLB', 'ROLB'], i: ['LDE', 'RDE'], n: 'NT' } : { e: ['LE', 'RE'], i: ['NT', 'DT'] };
    const plan = {};
    if (rand() < lib.sl * variety(g, d, 'D') * (0.6 + runEst * 0.9)) { const d = wpick(lib.sd) || 'S';
      const sg = oc.str === -1 ? -1 : 1;
      if (d === 'P') plan.slant = { [N.i[0]]: sg, [N.i[1]]: -sg };
      else { const v = (d === 'S' ? 1 : -1) * sg; plan.slant = {}; for (const k of [...N.i, ...(N.n ? [N.n] : []), ...(base && odd ? [] : N.e)]) plan.slant[k] = v; } }
    if (call.stunt) { const s = rand() < 0.5 ? 0 : 1; plan.twist = rand() < lib.tt ? [rand() < 0.5 ? [N.i[0], N.i[1]] : [N.i[1], N.i[0]]] : [[N.i[s], N.e[s]]]; }
    if (plan.slant || plan.twist) call.plan = plan;
  }
  trimDefCall(g, call, sit);
  return call;
}

// ---------- before the snap ----------
// Each side has one move at the line. The quarterback counts the box, the two sides and the shell he is shown (which may be a
// disguise, and which he may simply miscount) and, as far as he is trusted to, gets out of a bad play. The defense's
// signal-caller hears the check and may answer it, but he has to guess what it was, and quarterbacks make dummy calls,
// so answering is always a gamble. Nobody gets a second move: the ball is snapped.
function boxLook(off, def, dc) {
  const single = dc.cov === 'C1' || dc.cov === 'C3' || dc.cov === 'C0';
  const hats = off.filter(e => OL_SLOTS.includes(e.slot) || isInline(e) || e.slot === 'FB');
  const box = def.filter(e => e.depth <= 5.5 && Math.abs(e.x) <= 3.6), down = box.some(e => e.slot === 'SS' || e.slot === 'FS');
  const over = s => box.filter(e => e.x * s > 0.25).length - hats.filter(e => e.x * s > 0.25).length; // defenders he cannot block on that side
  return { single, down, hats: hats.length, men: box.length, over: [over(-1), over(1)] };
}
// Bodies at the point of attack if this run went to that side: the men on the line near the hole and the linebackers behind it,
// less the blockers who can get there. It is what a quarterback can count from under center.
function runAim(oc, side) { const out = oc.dir === 'OUT', zone = oc.scheme === 'ZONE'; return side * (out ? (zone ? 2.9 : 2.3) : (zone ? 0.6 : 1.0)); }
function holeCount(off, def, oc, side) {
  const t = runAim(oc, side), near = (e, r) => Math.abs(e.x - t) <= r;
  return def.filter(e => e.depth < ON_LINE ? near(e, 1.4) : e.depth <= 5.5 && near(e, 2)).length - off.filter(e => (OL_SLOTS.includes(e.slot) || isInline(e)) && near(e, 1.5)).length;
}
function preSnap(g, oc, dc, off, def) {
  const o = g.poss, d = 1 - o, qb = off.find(e => e.slot === 'QB');
  if (!qb || !qb.p.a || oc.simple || oc.type === 'SNEAK' || oc.type === 'GADGET') return;
  const sit = situation(g), proc = ea(g, qb, 'proc'), L = boxLook(off, def, dc);
  // what he sees: a disguised shell fools him unless he reads through it, and a poor processor miscounts now and then
  const fooled = dc.disg && rand() >= lgt((proc - 72) * 0.07 - 0.2);
  const single = fooled ? !L.single : L.single;
  const miss = rand() < clamp(0.22 - (proc - 50) * 0.005, 0.03, 0.3) ? (rand() < 0.5 ? -1 : 1) : 0;
  const extra = L.men + (single && !L.down ? 1 : 0) + miss - L.hats; // defenders in the box beyond the blockers: 1 is ordinary
  // how much he is allowed to change: his head, how well he knows the offense, and whether he can be heard
  const lic = clamp(0.18 + (proc - 60) * 0.014, 0.04, 0.7) * clamp(pbOf(qb.p) / 85, 0.4, 1.1) * (o === 1 ? 0.85 : 1) * TUNE.checkRate * (oc.mv ? TUNE.motionCheck : 1); // the play clock spent on the motion is not spent on a check
  const ot = g.cx[o].ot, keepTags = () => { oc.tags = new Set(oc.tags.has('MOTION') ? ['MOTION'] : []); };
  if (oc.isRun) {
    const plain = (oc.type === 'RUN' || oc.type === 'OPTION') && oc.carrier !== 'FB';
    const lean = holeCount(off, def, oc, oc.side) - holeCount(off, def, oc, -oc.side); // how many more bodies are waiting on the side he is running at
    if (plain && extra >= 2 && rand() < lic * (extra >= 3 ? 1.3 : 1) * (sit.short || sit.gl ? 0.3 : 1) * (sit.milk ? 0 : 1)) {
      // too many to block: throw it
      oc.type = rand() < 0.7 ? 'QUICK' : 'DROP'; oc.isRun = false; keepTags();
      for (const k of ['carrier', 'scheme', 'counter', 'duo', 'wide', 'dir']) delete oc[k];
      oc.checked = 'pass';
    } else if (plain && lean >= 1 && rand() < lic * (lean >= 2 ? 1 : 0.5)) { oc.side = -oc.side; oc.checked = 'flip'; }
  } else if (oc.type === 'QUICK' || oc.type === 'DROP' || oc.type === 'DEEP') {
    // pressure showing: keep the back in (as before), or get the ball out
    oc.sawBlitz = (dc.plan && dc.plan.rush ? dc.plan.rush.length >= 5 : dc.pres === 'BLITZ' || dc.pres === 'FZ') && !fooled && rand() < lgt((proc - 60) * 0.06 + (seenShare(g, d, 'blitz', 0.25) - 0.25) * 3); // easier to see coming from a defense that has been coming all day
    const long = g.down >= 3 && g.togo >= 7;
    if (oc.sawBlitz && oc.type !== 'QUICK' && rand() < lic * 0.5) { oc.type = 'QUICK'; delete oc.maxp; oc.checked = 'hot'; oc.cpt = null; }
    else if (extra <= 0 && !single && oc.form !== 'EMP' && !sit.hurry && rand() < lic * (extra < 0 ? 0.9 : 0.35) * (long ? 0.15 : 1)) {
      // a light box with both safeties back: run it
      oc.type = oc.form !== 'UC' && sit.passDown ? 'DRAW' : 'RUN'; oc.isRun = true; oc.carrier = 'RB'; oc.scheme = rand() < ot.zone ? 'ZONE' : 'GAP'; oc.dir = 'IN';
      { const a = holeCount(off, def, oc, 1), b = holeCount(off, def, oc, -1); oc.side = a < b ? 1 : b < a ? -1 : rand() < 0.5 ? 1 : -1; } keepTags();
      for (const k of ['optrt', 'maxp', 'sawBlitz', 'cpt']) delete oc[k];
      oc.checked = 'run';
    } else if (oc.cpt && CONCEPTS[oc.cpt] && g.cx[o].cb && g.cx[o].cb[CONCEPTS[oc.cpt].f]) {
      // he reads the coverage he is shown (the wrong shell if the disguise fooled him) and, if his concept is drawn up for something else, gets to a better one in his book
      const FAKE = { C3: 'C4', C4: 'C3', C1: 'C2M', C2M: 'C1', C2: 'C3', T2: 'C3', C6: 'C3', C0: 'C1' }, shown = fooled ? FAKE[dc.cov] || dc.cov : dc.cov;
      const book = g.cx[o].cb[CONCEPTS[oc.cpt].f], best = Object.keys(book).sort((a, b) => (CONCEPTS[b].vs[shown] || 0) - (CONCEPTS[a].vs[shown] || 0))[0];
      if (best !== oc.cpt && (CONCEPTS[oc.cpt].vs[shown] || 0) < -0.08 && rand() < lic * 0.5) { oc.cpt = best; oc.checked = 'concept'; }
    }
  }
  // a dummy call: it sounds like a check and changes nothing
  if (!oc.checked && rand() < lic * 0.3) oc.dummy = true;
  if (!oc.checked && !oc.dummy) return;
  // the answer
  const cap = dotOnField(g, d, def); // the man with the green dot, or whoever is making the calls in his place
  if (!cap || dc.pres === 'FZ') return;
  // how good he is at it (what he sees, how well he knows the system, whether they listen), and how well the unit plays together
  const prec = ea(g, cap, 'prec') + (dotScore(cap.p) - (cap.p.a.prec || 40)) * TUNE.dotWeight + (g.chem ? g.chem[d].D * TUNE.chemD * 100 : 0);
  if (rand() >= clamp(0.1 + (prec - 60) * 0.012 + (g.cx[d].dpc - 60) * 0.002, 0.03, 0.5) * (oc.nohud ? 0.6 : 1) * TUNE.answerRate) return;
  const truth = oc.isRun ? 'run' : 'pass', right = oc.dummy ? rand() < 0.5 : rand() < clamp(0.55 + (prec - 65) * 0.01, 0.4, 0.8);
  const think = right ? truth : truth === 'run' ? 'pass' : 'run';
  const BACK = { C3: 'C4', C1: 'C2M', C0: 'C1' }, DOWN = { C2: 'C3', C4: 'C3', C6: 'C3', T2: 'C3', C2M: 'C1' };
  if (think === 'pass') { if (BACK[dc.cov]) dc.cov = BACK[dc.cov]; dc.runBlitz = false; } // a safety backs out of the box
  else if (DOWN[dc.cov]) dc.cov = DOWN[dc.cov]; // a safety spins down into it
  dc.answer = think; dc.answerRight = right;
}

// Pre-game estimate of where each offense has an edge vs this opponent (what a good play caller would see on film)
function gamePlanAdvantage(g, s) {
  const o = g.side[s], dside = g.side[1 - s];
  const best = (side, spot, k) => { const x = side.depth[spot][0]; return x && x.p.a ? (x.p.a[k] || 30) : 40; };
  const avgTop = (side, spot, n, k) => { const xs = side.depth[spot].slice(0, n); return xs.length ? avg(xs.map(x => x.p.a ? (x.p.a[k] || 30) : 40)) : 40; };
  const runBlk = avg(OL_SLOTS.map(sp => best(o, sp, 'rbk'))), passBlk = avg(OL_SLOTS.map(sp => best(o, sp, 'pbk') * 0.7 + best(o, sp, 'ksl') * 0.3)) + 1.4;
  const front = (avgTop(dside, 'DT', 2, 'shed') + best(dside, 'NT', 'shed') + avgTop(dside, 'MLB', 1, 'tkl')) / 3;
  const rush = (avgTop(dside, 'EDGE', 2, 'hfi') + avgTop(dside, 'EDGE', 2, 'rft') + best(dside, 'DT', 'hfi') + best(dside, 'DT', 'rft')) / 4;
  const wr = (best(o, 'WRX', 'rte') + best(o, 'WRZ', 'spd') + best(o, 'SLOT', 'rte')) / 3;
  const cb = (avgTop(dside, 'CB', 2, 'man') + best(dside, 'NCB', 'man') + best(dside, 'FS', 'zone')) / 3;
  const qbP = best(o, 'QB', 'proc'), lbCov = (best(dside, 'WLB', 'zone') + best(dside, 'MLB', 'zone')) / 2;
  const fd = defFilm(g.tids[1 - s]), blitzy = fd.n > 20 ? fd.blitz / fd.n : 0.25;
  const RUN = (runBlk - front) / 12 + (best(o, 'RB', 'vis') - 70) / 25;
  const PASS = (wr - cb) / 12 + (passBlk - rush) / 15 + (qbP - 70) / 25;
  g.tilt[s] = clamp((PASS - RUN) * 0.06, -0.08, 0.08);
  return {
    RUN, PASS, DRAW: RUN + (blitzy - 0.25) * 2, OPTION: RUN,
    QUICK: PASS + (blitzy - 0.25) * 2 - (passBlk - rush < -6 ? -0.4 : 0), DROP: PASS, DEEP: PASS + (passBlk - rush) / 12 + (best(o, 'WRZ', 'spd') - best(dside, 'CB', 'spd')) / 10,
    RBSCR: (blitzy - 0.25) * 3 + (best(o, 'RB', 'hnd') - lbCov) / 15, WRSCR: (best(o, 'SLOT', 'elu') - best(dside, 'NCB', 'tkl')) / 15,
    PA: RUN * 0.5 + (60 - (best(dside, 'MLB', 'prec') + best(dside, 'SS', 'prec')) / 2) / 15,
  };
}
