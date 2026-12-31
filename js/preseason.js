'use strict';
// =====================================================================
//  PRESEASON & CUTDOWN DAY
//  Three exhibition games after the draft: starters sit, the bubble plays. Those snaps are real film
//  (grades, sharper scouting reads, positional reps) and real injury risk, but nothing counts in the standings.
//  Then Cutdown Day: the staff makes its case on every player and you get the final say on the 53.
// =====================================================================
const PRESEASON_GAMES = 3;
function startPreseason() {
  state.pre = { wk: 0, sched: [] };
  for (const id in state.players) { const p = state.players[id]; if (p.a && p.exp === 0 && (p.tid >= 0 || p.tid === -3)) startRookieYear(p); } // the rookies arrive
  for (let w = 0; w < PRESEASON_GAMES; w++) {
    const ids = shuffle(state.teams.map(t => t.id)), wk = [];
    for (let i = 0; i < ids.length; i += 2) wk.push({ h: ids[i], a: ids[i + 1] });
    state.pre.sched.push(wk);
  }
  for (const id in state.players) { const p = state.players[id]; if (p.preS && p.preS.gp) { (p.preCar = p.preCar || []).push(Object.assign({ season: p.preS.season || state.season - 1, tid: p.tid, snp: p.preS.snp }, p.preS.st)); if (p.preCar.length > 8) p.preCar.shift(); } delete p.preS; } // last summer's exhibitions go into the record
  state.prePlan = { starters: 'auto', share: (state.prePlan && state.prePlan.share) || {}, feat: {}, hold: {} };
  if (typeof foShop === 'function') foShop('camp'); // first the veterans who fix a hole, then the bodies
  for (const t of shuffle(state.teams.slice())) if (isAI(t.id)) campSignings(t.id); // your camp roster is yours to build
  devSummer('camp');
  openCamp(); // the staff names the open jobs and the first week of practice is in the books
}
// every team brings extra bodies to camp: undrafted rookies and street free agents on minimum, non-guaranteed deals
const CAMP_TARGET = { QB: 4, RB: 6, WR: 12, TE: 6, OL: 16, DL: 16, LB: 9, CB: 11, S: 7, K: 2, P: 2 }; // 91: a second leg at punter as well as kicker, or the league runs out of punters
function campSignings(tid) {
  // the front office fills the camp roster for the jobs that are open, not just with the best bodies at a position
  if (typeof foCampSignings === 'function' && FO.on !== false && (!FO.extra || FO.extra(tid))) { const n = foCampSignings(tid); if (n && tid === state.userTid) addNews(`${T(tid).abbr} signed ${n} undrafted and street free agents to fill out the camp roster.`, [tid], 'sign'); return; }
  const counts = {}; rosterOf(tid).forEach(p => counts[p.pos] = (counts[p.pos] || 0) + 1);
  const pool = Object.values(state.players).filter(p => p.tid === -1 && !p.injury && p.age <= 27 && p.exp <= 4 && p.ask <= MIN_SALARY * 1.3)
    .sort((a, b) => viewCeil(b, tid) - viewCeil(a, tid));
  let n = 0;
  for (const pos of POSITIONS) {
    while ((counts[pos] || 0) < CAMP_TARGET[pos] && rosterOf(tid).length < OFFSEASON_MAX) {
      let p = pool.find(x => x.tid === -1 && x.pos === pos);
      if (!p) p = campBody(pos);
      setTid(p, tid); p.contract = makeContract(p, MIN_SALARY, 1, 0); delete p.ask;
      counts[pos] = (counts[pos] || 0) + 1; n++;
    }
  }
  if (n && tid === state.userTid) addNews(`${T(tid).abbr} signed ${n} undrafted and street free agents to fill out the camp roster.`, [tid], 'sign');
}
// =====================================================================
//  POST-DRAFT FREE AGENCY
//  Three rounds of bidding for undrafted rookies. Every team (yours included) makes offers: a guaranteed signing
//  bonus on a minimum deal. The player picks his spot on money, his path to a roster place, and personal preference.
//  Nobody is signed for you: what you do not go and get, you do not have in camp.
// =====================================================================
const UDFA_ROUNDS = 3, UDFA_KEEP = 540;
// young men kept on the street from one summer to the next, by position (about 320)
const STREET_AGE = 25, STREET_KEEP = { QB: 8, RB: 30, WR: 48, TE: 14, OL: 60, DL: 44, LB: 40, CB: 52, S: 22, K: 10, P: 10 };
// 32 teams passed on him seven times: nobody sees a starter here, whatever he really is
function undraftedView(p) { const t = th(p); p.per.b = Math.min(p.per.b, t.rotation - 1 - rand() * 5); p.per.h = Math.min(p.per.h || 0, 0); p.per.g = Math.min(p.per.g, Math.max(1, t.mid - p.per.b - rand() * 4)); }
// when the street really is empty at a position, the body a club finds is an undrafted-type rookie, no better than the ones it passed on
function campBody(pos) {
  const spot = SPOTS[pos] ? pos : spotForGroup(pos), kick = spot === 'K' || spot === 'P';
  const p = kick ? genVeteran(spot, 'fringe') : rookiePlayer(spot, DRAFT_Q.mean + DRAFT_Q.udfa - 0.4, DRAFT_Q.udfaSd, 24);
  if (kick) { p.age = randInt(22, 24); delete p.draft; } else { initPerception(p, 'prospect'); undraftedView(p); }
  p.exp = 0; if (typeof ensureST === 'function') ensureST(p); return p;
}
const UDFA_BONUS = [0, 0.02, 0.05, 0.1, 0.2]; // $M guaranteed
function fmtBonus(b) { return b ? '$' + Math.round(b * 1000) + 'K' : 'no bonus'; }
function isUdfa(p) { return p.tid === -1 && p.udfa === state.season + 1; }
// the players nobody drafted: mostly camp bodies, with the occasional one every team missed on
function genUdfaClass(year, n) {
  for (let i = 0; i < n; i++) {
    const spot = weightedPick(Object.keys(DRAFT_SPOT_W), Object.values(DRAFT_SPOT_W));
    const p = rookiePlayer(spot, DRAFT_Q.mean + DRAFT_Q.udfa, DRAFT_Q.udfaSd, 24); // the players nobody drafted: a clear step below the class
    p.exp = 0; initPerception(p, 'prospect'); p.draftYear = year; p.udfa = year;
    undraftedView(p);
    setTid(p, -1); p.ask = MIN_SALARY; p.contract = { amt: MIN_SALARY, yrs: 0 };
  }
}
function startUdfa() {
  const year = state.season + 1, have = Object.values(state.players).filter(isUdfa).length;
  genUdfaClass(year, Math.max(0, UDFA_KEEP - have));
  state.udfa = { round: 0, offers: {}, ai: {}, log: [] };
  udfaAiOffers();
}
// how he sees a team: is there a job to win there?
function udfaPath(p, tid) {
  const room = rosterOf(tid).filter(x => x.pos === p.pos);
  const cls = room.filter(x => x.id !== p.id && x.exp === 0 && perOvr(x) < perOvr(p) - 1).length; // other rookies already there are competition for the same looks, whatever their grade
  const ahead = room.filter(x => x.id !== p.id && perOvr(x) >= perOvr(p) - 1).length + cls * 0.6;
  return clamp((ROSTER_TEMPLATE[p.pos] - ahead) * 1.3, -5, 5) + clamp((CAMP_TARGET[p.pos] || 3) - room.length, -3, 4) * 0.5;
}
function udfaPathLabel(x) { return x >= 3 ? 'Clear path to a job' : x >= 0 ? 'Fair shot' : x >= -3 ? 'Crowded room' : 'Long odds'; }
function udfaAppeal(p, tid, bonus) { return Math.sqrt(bonus / 0.05) * 3 + udfaPath(p, tid) + hashGauss(p.id, 500 + tid, state.season) * 1.5; }
// how hot his market is: the best undrafted players draw real money
function udfaHeat(p) {
  const pool = Object.values(state.players).filter(isUdfa).map(x => perOvr(x) + x.per.g * 0.5).sort((a, b) => b - a);
  const v = perOvr(p) + p.per.g * 0.5, rank = pool.findIndex(x => x <= v);
  return pool.length ? 1 - (rank < 0 ? pool.length : rank) / pool.length : 0;
}
// every other front office lines up its targets for this round
function udfaAiOffers() {
  const u = state.udfa, share = [0.5, 0.65, 1][u.round] || 1;
  u.ai = {};
  const pool = Object.values(state.players).filter(isUdfa);
  const heat = {}; for (const p of pool) heat[p.id] = udfaHeat(p);
  for (const t of shuffle(state.teams.slice())) {
    if (!isAI(t.id)) continue;
    const counts = {}; rosterOf(t.id).forEach(p => counts[p.pos] = (counts[p.pos] || 0) + 1);
    const mine = pool.slice().sort((a, b) => viewCeil(b, t.id) - viewCeil(a, t.id));
    let room = OFFSEASON_MAX - rosterOf(t.id).length;
    for (const pos of POSITIONS) {
      const need = Math.ceil(Math.max(0, CAMP_TARGET[pos] - (counts[pos] || 0)) * share);
      // every staff has its own board: targets come from its top handful at the position, not a league-wide ranking
      const board = mine.filter(x => x.pos === pos).slice(0, need * 5 + 3), targets = [];
      while (targets.length < need && board.length) { const i = board.indexOf(weightedPick(board, board.map((_, k) => 1 / (k + 2)))); targets.push(board.splice(i, 1)[0]); }
      for (const p of targets) {
        if (room-- <= 0) break;
        const h = heat[p.id], bonus = h > 0.92 ? pick([0.1, 0.2, 0.2]) : h > 0.75 ? pick([0.05, 0.1]) : h > 0.5 ? pick([0, 0.02, 0.05]) : pick([0, 0, 0.02]);
        (u.ai[p.id] = u.ai[p.id] || []).push([t.id, bonus]);
      }
    }
  }
}
function udfaInterest(p) { const n = ((state.udfa && state.udfa.ai[p.id]) || []).length; return n >= 5 ? 'Bidding war' : n >= 3 ? 'Several teams' : n >= 1 ? 'A team or two' : 'Quiet'; }
function udfaOffer(pid, bonus) {
  const p = P(pid), u = state.udfa;
  if (!u || !p || !isUdfa(p)) return 'He is not available';
  if (bonus == null) { delete u.offers[pid]; return null; }
  const open = OFFSEASON_MAX - rosterOf(state.userTid).length - Object.keys(u.offers).filter(id => +id !== pid).length;
  if (open <= 0) return 'You have an offer out for every open roster spot';
  const others = Object.keys(u.offers).filter(id => +id !== pid).map(() => MIN_SALARY); // the bonus is guaranteed money, not a cap charge (udfaSign)
  if (!capFits(state.userTid, others.concat(MIN_SALARY))) return 'Not enough cap room for that offer';
  u.offers[pid] = bonus;
  return null;
}
function udfaSign(p, tid, bonus) {
  setTid(p, tid);
  p.contract = { amt: MIN_SALARY, yrs: 3, gtd: round2(bonus) };
  delete p.ask;
}
// players choose. Returns what happened to your offers.
function resolveUdfaRound() {
  const u = state.udfa, me = state.userTid, out = [];
  const ids = new Set([...Object.keys(u.ai), ...Object.keys(u.offers)].map(Number));
  const order = [...ids].map(id => P(id)).filter(p => p && isUdfa(p)).sort((a, b) => udfaHeat(b) - udfaHeat(a)); // the best ones sign first
  for (const p of order) {
    const bids = (u.ai[p.id] || []).slice();
    if (u.offers[p.id] !== undefined && !isAI(me)) bids.push([me, u.offers[p.id]]);
    const live = bids.filter(([tid]) => rosterOf(tid).length < OFFSEASON_MAX && capFits(tid, [MIN_SALARY]))
      .map(([tid, b]) => ({ tid, b, a: udfaAppeal(p, tid, b), path: udfaPath(p, tid) })).sort((x, y) => y.a - x.a);
    if (!live.length) { if (u.offers[p.id] !== undefined) out.push({ p, won: false, why: 'you had no roster spot or cap room left' }); continue; }
    const win = live[0], mine = live.find(x => x.tid === me);
    udfaSign(p, win.tid, win.b);
    if (mine) {
      if (win.tid === me) out.push({ p, won: true, rivals: live.length - 1, b: win.b });
      else out.push({ p, won: false, to: win.tid, b: win.b, why: win.b > mine.b && win.path <= mine.path + 1 ? `more guaranteed money (${fmtBonus(win.b)})` : win.path > mine.path + 1 ? 'a clearer path to a roster spot' : 'he simply liked the fit better' });
    }
    if (win.b >= 0.1 || win.tid === me) addNews(`${T(win.tid).abbr} signed undrafted ${p.lbl} ${pname(p)} (${fmtBonus(win.b)} guaranteed${live.length > 2 ? ', beat out ' + (live.length - 1) + ' teams' : ''}).`, [win.tid], 'sign');
  }
  u.offers = {}; u.round++;
  u.log.push(out);
  if (u.round >= UDFA_ROUNDS) finishUdfa(); else udfaAiOffers();
  return out;
}
function finishUdfa() {
  state.udfa = null;
  state.phase = 'PRESEASON';
  if (isAI(state.userTid)) startPreseason(); else state.pre = null; // you meet with the staff first, then open camp yourself
  addNews('Rookie free agency is over. Camp rosters are set; anyone still unsigned is a free agent.');
}
// positions where a roster is short of what it needs to line up
function rosterShortfalls(tid) {
  const counts = {}; rosterOf(tid).filter(p => !onIR(p)).forEach(p => counts[p.pos] = (counts[p.pos] || 0) + 1);
  return POSITIONS.filter(pos => (counts[pos] || 0) < ROSTER_MIN[pos]).map(pos => `${pos} ${counts[pos] || 0}/${ROSTER_MIN[pos]}`);
}

// who dresses for an exhibition: everyone healthy except the established starters (enough bodies are kept at every group)
// After halftime (g given) the players who carried the first half sit too, so the third string gets its tape.
// Playing-time plan. Starters: how long the ones play ('auto' follows the usual build-up: a series, a quarter, then
// the night off). feat: bubble players who stay in for extra film. hold: players kept out entirely.
const PRE_MODES = [['auto', 'Coach\'s plan (a series, a quarter, then sit)'], ['sit', 'Starters sit'], ['series', 'Starters play one series'], ['quarter', 'Starters play a quarter'], ['half', 'Starters play a half']];
const PRE_AUTO = ['series', 'quarter', 'sit'];
// how much of an exhibition the first group plays, as a share of the game: the usual build-up is a series, a quarter, then the night off
const PRE_SHARE_AUTO = [0.1, 0.25, 0], PRE_SHARE_OPTS = [[-1, "Coach's plan"], [0, 'Sit'], [0.1, 'A series'], [0.25, 'A quarter'], [0.5, 'A half'], [0.75, 'Three quarters']];
const PRE_GROUPS = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S'];
function prePlanFor(tid) {
  const pl = tid === state.userTid && !state.settings.autoUser && state.prePlan ? state.prePlan : null;
  const auto = PRE_SHARE_AUTO[state.pre ? Math.min(state.pre.wk, 2) : 0], sh = (pl && pl.share) || {};
  const js = (pl && pl.jobShare) || {};
  return { share: (pos, key) => key && js[key] !== undefined && js[key] >= 0 ? js[key] : sh[pos] !== undefined && sh[pos] >= 0 ? sh[pos] : auto, auto, js, feat: pl ? pl.feat : {}, hold: pl ? pl.hold : {} };
}
function preStarters(tid, g) {
  if (g && g.preStart && g.preStart[tid]) return g.preStart[tid];
  if (tid === state.userTid && repsOn() && state.reps) { const s2 = new Set(); for (const p of rosterOf(tid)) if (p.a && repsString(p.id) === 0) s2.add(p.id); if (s2.size >= 18) { if (g) (g.preStart = g.preStart || {})[tid] = s2; return s2; } }
  const dv = depthView(tid), s = new Set();
  for (const e of [...dv.off, ...dv.nickel, ...dv.base]) if (e.p.a) s.add(e.p.id);
  if (g) (g.preStart = g.preStart || {})[tid] = s;
  return s;
}
// how far into the game we are (0 to 1), and which string that puts on the field for a position group:
// the ones for their share, the twos to halftime (or halfway through what is left), then the threes
function preElapsed(g) { const q = g && g.q ? g.q : 1; return !g ? 0 : q > 4 ? 1 : ((q - 1) * 900 + (900 - Math.max(0, Math.min(900, g.clock === undefined ? 900 : g.clock)))) / 3600; }
function preString(tid, g, pos, key) { const s = Math.max(0, prePlanFor(tid).share(pos, key)), e = preElapsed(g); return e < s ? 0 : e < Math.max(0.5, s + (1 - s) / 2) ? 1 : 2; }
// a unit you run yourself plays the exhibitions straight off your depth chart: first, second and third at every spot
function preByChart(tid, p) { const t = T(tid), u = SPOTS[p.spot] ? SPOTS[p.spot].side : null; return (u === 'off' || u === 'def') && !!t.dch && !t.dch.auto[u] && !(state.settings.autoUser && tid === state.userTid); }
// the share you set for the jobs a man starts at (the first unit of each), if any
function preJobShare(tid, p, g, plan) {
  const keys = Object.keys(plan.js).filter(k => plan.js[k] >= 0); if (!keys.length) return undefined;
  const c = T(tid).dch; if (!c) return undefined;
  const jn = g ? ((g.preJt = g.preJt || {})[tid] || (g.preJt[tid] = (() => { try { return defJobs(T(tid)).n; } catch (e) { return {}; } })())) : (() => { try { return defJobs(T(tid)).n; } catch (e) { return {}; } })();
  let best; for (const k of keys) { const n = CHART_UNIT(k) === 'def' ? jn[k] || (k === 'RUSHE' || k === 'RUSHI' ? 2 : 1) : 1; if ((c.lists[k] || []).slice(0, n).includes(p.id)) best = Math.max(best === undefined ? -1 : best, plan.js[k]); }
  return best;
}
// ---------- exhibitions you run: a relay down each job's list ----------
// Each man on a job's list has a length of time: the first man (or the first two at a two-man job) starts, and when his time is up the
// next man on the list comes in. Changes happen between drives, never in the middle of one; a man who is hurt is replaced at once.
// If the list runs out, the last man stays on. A series counts for his side of the ball (a defender's series is the other side's drive).
const RELAY_OPTS = [['s1', 'One series'], ['s2', 'Two series'], ['q1', 'A quarter'], ['q2', 'Two quarters'], ['half', 'To halftime'], ['q3', 'Three quarters'], ['rest', 'Rest of game'], ['sit', 'Sit']];
function relayPer(tid, k) { if (CHART_UNIT(k) !== 'def') return 1; if (k === 'RUSHE' || k === 'RUSHI') return 2; try { return defJobs(T(tid)).n[k] || 1; } catch (e) { return 1; } }
// what a man plays if you have not chosen: the first unit the coach's plan for this game, the second to halftime, the third the rest
function relayDefault(k, i, per) { const pl = state.prePlan, u = Math.floor(i / Math.max(1, per)); if (u >= 2) return 'rest'; if (u === 1) return 'half';
  const a = pl && pl.jobShare && pl.jobShare[k] !== undefined && pl.jobShare[k] >= 0 ? pl.jobShare[k] : PRE_SHARE_AUTO[state.pre ? Math.min(state.pre.wk, 2) : 0];
  return a <= 0 ? 'sit' : a <= 0.12 ? 's1' : a <= 0.3 ? 'q1' : a <= 0.55 ? 'q2' : 'q3'; }
function relayCode(k, pid, i, per) { const d = state.prePlan && state.prePlan.dur && state.prePlan.dur[k]; return d && d[pid] ? d[pid] : relayDefault(k, i, per); }
function relaySide(g, s) {
  if (!g || !g.pre || g.preview || g.scrim) return null; const tid = g.tids[s], c = T(tid).dch;
  if (!c || isAI(tid)) return null;
  g.relay = g.relay || [null, null]; return g.relay[s] || (g.relay[s] = { jobs: {}, drives: { off: 0, def: 0 } });
}
function relayLive(g, s, id) { const T_ = g.side[s]; return !!(T_ && T_.roster && T_.roster.some(p => p.id === id)); }
function relayOver(g, s, unit, m) { const R = g.relay[s], n = R.drives[unit] - m.d0, el = preElapsed(g) * 3600 - m.t0;
  switch (m.code) { case 's1': return n >= 1; case 's2': return n >= 2; case 'q1': return el >= 900; case 'q2': return el >= 1800; case 'q3': return el >= 2700; case 'half': return (g.q || 1) >= 3; default: return false; } }
function relayFill(g, s, k, J, hurtOnly) {
  const R = g.relay[s], unit = CHART_UNIT(k), el = preElapsed(g) * 3600;
  // a man can have his turn at two jobs at once (his corner job and the nickel, his back job and the third-down one); on any one snap he lines up at one of them
  const take = () => { while (J.next < J.q.length) { const x = J.q[J.next++]; if (!relayLive(g, s, x.id) || J.done.has(x.id)) continue; return x; } return null; };
  for (let i = 0; i < J.cur.length; i++) { const m = J.cur[i], hurt = !relayLive(g, s, m.id);
    if (hurt || (!hurtOnly && relayOver(g, s, unit, m))) { const x = take(); if (x) { J.done.add(m.id); J.cur[i] = { id: x.id, code: x.code, d0: R.drives[unit], t0: el }; } else if (hurt) { J.done.add(m.id); J.cur.splice(i--, 1); } } } // nobody left to come in: he stays on
  while (J.cur.length < J.per) { const x = take(); if (!x) break; J.cur.push({ id: x.id, code: x.code, d0: R.drives[unit], t0: el }); }
}
function relayJob(g, s, k) {
  const R = relaySide(g, s); if (!R || !k) return null; const unit = CHART_UNIT(k); if (unit === 'st') return null;
  const c = T(g.tids[s]).dch; if (c.auto[unit]) return null;
  let J = R.jobs[k]; if (J) { relayFill(g, s, k, J, true); return J; }
  const per = relayPer(g.tids[s], k), list = c.lists[k] || [];
  J = R.jobs[k] = { per, q: list.map((id, i) => ({ id, code: relayCode(k, id, i, per) })).filter(x => x.code !== 'sit'), sat: new Set(list.filter((id, i) => relayCode(k, id, i, per) === 'sit')), cur: [], next: 0, done: new Set() };
  relayFill(g, s, k, J); return J;
}
// a man whose time is over, or who you sat at a job, is not used to fill a hole elsewhere
function relayGone(g, s, pid) { const R = g.relay && g.relay[s]; if (!R) return false; let gone = false; for (const k in R.jobs) { const J = R.jobs[k]; if (J.cur.some(m => m.id === pid)) return false; if (J.done.has(pid) || J.sat.has(pid)) gone = true; } return gone; }
// a new drive: the side with the ball counts an offensive series, the other a defensive one, and every job of theirs checks its clock
function relayTick(g) { if (!g.relay) return; for (let s = 0; s < 2; s++) { const R = g.relay[s]; if (!R) continue; const unit = s === g.poss ? 'off' : 'def'; R.drives[unit]++; for (const k in R.jobs) if (CHART_UNIT(k) === unit) relayFill(g, s, k, R.jobs[k]); } }
function preseasonActives(tid, g) {
  const plan = prePlanFor(tid), starters = preStarters(tid, g), sit = new Set(), chartMen = new Set();
  const q = g && g.q ? g.q : 1, snp = id => (g && g.ps[id] ? g.ps[id].snp : 0);
  const ro = rosterOf(tid).filter(p => !p.injury);
  const elapsed = !g ? 0 : q > 4 ? 1 : ((q - 1) * 900 + (900 - Math.max(0, Math.min(900, g.clock === undefined ? 900 : g.clock)))) / 3600; // share of the game played so far
  for (const p of ro) {
    if (plan.hold[p.id]) sit.add(p.id);
    else if (preByChart(tid, p)) chartMen.add(p.id); // a unit you run: everyone dresses and your depth chart decides who is in, string by string
    else if (tid === state.userTid && repsOn() && state.reps && !plan.feat[p.id] && p.pos !== 'K' && p.pos !== 'P' && repsString(p.id) >= 2 && elapsed < 0.5 && preJobShare(tid, p, g, plan) === undefined) sit.add(p.id); // the threes get the second half
    else if ((starters.has(p.id) || preJobShare(tid, p, g, plan) !== undefined) && !plan.feat[p.id]) { const jsh = preJobShare(tid, p, g, plan), s = jsh !== undefined ? jsh : plan.share(p.pos); /* a man who starts at a job you set is a starter, whatever the reps chart says */ if (!(s > 0 && (elapsed < s || (s <= 0.12 && snp(p.id) < 8 && q <= 1)))) sit.add(p.id); } // each group plays its share; a "series" is at least a handful of snaps
  }
  // the twos give way to the threes after halftime, unless you want more film on someone
  const played = new Set(ro.filter(p => !sit.has(p.id) && !chartMen.has(p.id) && !plan.feat[p.id] && p.pos !== 'K' && p.pos !== 'P' && ((q >= 3 && snp(p.id) >= 22) || snp(p.id) >= 45)).map(p => p.id));
  const play = ro.filter(p => !sit.has(p.id) && !played.has(p.id));
  for (const pos of POSITIONS) {
    let n = play.filter(p => p.pos === pos).length;
    const need = (LINEUP_NEED[pos] || 1) + (pos === 'OL' || pos === 'DL' ? 1 : 0);
    // short on bodies: first-half players go back in before any starter does
    const bench = [...ro.filter(p => p.pos === pos && played.has(p.id)).sort((a, b) => a.ovr - b.ovr), ...ro.filter(p => p.pos === pos && sit.has(p.id) && !plan.hold[p.id]).sort((a, b) => a.ovr - b.ovr)];
    // a starter you sat only comes back if there are not enough bodies to line up at all, never just for a spare
    while (n < need && bench.length) { const b = bench[0]; if (!played.has(b.id) && n >= (LINEUP_NEED[pos] || 1)) break; play.push(bench.shift()); n++; }
  }
  return new Set(play.map(p => p.id));
}
function simPreseasonWeek() {
  if (!state.pre) startPreseason();
  if (!state.pre.camped) campRun();
  const n = state.pre.wk + 1, u = state.userTid;
  for (const m of state.pre.sched[state.pre.wk]) {
    const mine = m.h === u || m.a === u;
    const box = simGame(m.h, m.a, { pre: n, pbp: mine });
    box.pre = n; box.playoff = `Preseason ${n}`; // label only: exhibitions can end in a tie
    applyPreBox(box, mine);
    m.score = box.score.slice(); if (mine) m.gid = box.id;
    if (mine) state.games[box.id] = box;
  }
  pruneWatchFrames();
  injuryTick();
  state.pre.wk++;
  practiceWeekAll();
  refreshPerception();
  if (state.camp) { if (state.pre.wk < PRESEASON_GAMES) campWeek(`After game ${state.pre.wk}`, 0.7); else campBattles(state.camp.tid); } // a practice week follows each of the first two games; the last game goes straight onto the boards
  if (state.pre.wk >= PRESEASON_GAMES) { devSummer('pre'); state.phase = 'CUTDOWN'; state.cut = { plan: {} }; addNews('Preseason is over. Rosters must be down to 53 before Week 1.'); }
}
// exhibition snaps: film for the scouts, reps toward positional comfort, and a preseason line for every player
function applyPreBox(box, keep) {
  delete box.tplay;
  filmUpdate(box);
  for (const pid in box.stats) {
    const p = P(pid), l = box.stats[pid];
    if (!p || !l.snp) continue;
    const s = p.preS || (p.preS = { snp: 0, gp: 0, adv: {}, st: {}, season: state.season });
    s.snp += l.snp; s.gp++;
    if (l.sq) { s.sq = s.sq || [0, 0, 0]; l.sq.forEach((v, i) => s.sq[i] += v); }
    s.last = { wk: box.pre, snp: l.snp, sq: l.sq || null, g: box.adv && box.adv[pid] && l.snp >= 10 ? overallGrade(box.adv[pid], p.spot) : null, line: statSummary(l, p.pos) };
    (s.log = s.log || []).push(s.last); // every exhibition, for the tracker
    if (box.adv && box.adv[pid]) addAdv(s.adv, box.adv[pid]);
    const st = Object.assign({}, l); delete st.sp; delete st.nm; delete st.sq;
    addStats(s.st, st);
  }
  repsLearning(box);
  if (!keep) { delete box.adv; }
}
function preGrade(p) { return p.preS && p.preS.snp >= 15 ? overallGrade(p.preS.adv, p.spot) : null; }

// ---------- cutdown day ----------
// The injured at cutdown, by the league's rules. A man put on injured reserve before the final cut is done for the year. A man
// hurt before camp who has not practiced can open on reserve/PUP: he does not count and misses at least the first four games.
// Anyone else a club wants back this season has to make the 53, then goes to IR the day after with a designation to return
// (two at cutdown, eight a season, at least four games out).
const CUT_DTR = 2;
function campHurt(p) { return !!(p.injury && (p.injury.camp || Object.values(state.games).some(b => b && b.pre && b.season === state.season && (b.injuries || []).some(x => x.pid === p.id)))); }
function pupEligible(p) { return !!(p.injury && !p.injury.preview) && !campHurt(p); }
const IR_CALL_TXT = { pup: 'Reserve/PUP', ir: 'IR: out for the year', dtr: 'IR after cuts: back this year' };
// what the staff would do with each injured man: 'pup', 'ir' (the season), 'dtr' (on the 53 at cuts, IR the day after), or nothing (stays on the 53)
function staffIRCalls(tid) {
  const out = {}, hurt = rosterOf(tid).filter(p => p.injury && !p.injury.preview), long = [];
  const rank = {}; rosterOf(tid).slice().sort((a, b) => cutValue(b) - cutValue(a)).forEach((p, i) => rank[p.id] = i);
  for (const p of hurt) { const w = p.injury.weeks;
    if (pupEligible(p) && w >= 3) out[p.id] = 'pup';
    else if (w >= SEASON_WEEKS - 2) out[p.id] = 'ir';
    else if (w >= IR_WEEKS) long.push(p); }
  // the two designations go to men the staff would keep anyway; a fringe player who is hurt is let go, not stashed
  let n = 0; long.sort((a, b) => rank[a.id] - rank[b.id]).forEach(p => { const c = rank[p.id] >= 46 ? null : n < CUT_DTR ? 'dtr' : rank[p.id] < 30 && p.injury.weeks <= 6 ? null : 'ir'; if (c === 'dtr') n++; if (c) out[p.id] = c; });
  return out;
}
let IR_CALLS = { key: null, m: {} };
// the call for one man: yours on cut day comes from your plan (nothing is decided for you); everyone else's, and yours before cut day, is the staff's
function irCallOf(p, staff) {
  if (!p.injury || p.tid < 0) return null;
  if (!staff && p.tid === state.userTid && !isAI(p.tid) && state.cut) return (state.cut.ir && state.cut.ir[p.id]) || null;
  const key = state.season + ':' + state.phase + ':' + (state.pre ? state.pre.wk : '') + ':' + (state.week || 0);
  if (IR_CALLS.key !== key) IR_CALLS = { key, m: {} };
  const m = IR_CALLS.m[p.tid] || (IR_CALLS.m[p.tid] = staffIRCalls(p.tid));
  return m[p.id] || null;
}
function countsOn53(p, staff) { const c = irCallOf(p, staff === true); return c !== 'pup' && c !== 'ir'; } // staff must be exactly true: filter() passes an index here
// the staff's recommendation: who they'd release to reach 53, and who is on the bubble
function cutPreview(tid) {
  if (typeof foCutPlan === 'function' && FO.on !== false) { const plan = foCutPlan(tid, ROSTER_MAX); return { cuts: plan.cuts, bubble: plan.bubble }; }
  const ro = rosterOf(tid).filter(countsOn53);
  const counts = {}; ro.forEach(p => counts[p.pos] = (counts[p.pos] || 0) + 1);
  const sorted = ro.slice().sort((a, b) => cutValue(a) - cutValue(b));
  const cuts = new Set(); let n = ro.length;
  for (const p of sorted) { if (n <= ROSTER_MAX) break; if (counts[p.pos] > ROSTER_MIN[p.pos]) { cuts.add(p.id); counts[p.pos]--; n--; } }
  const bubble = new Set(sorted.filter(p => !cuts.has(p.id) && counts[p.pos] > ROSTER_MIN[p.pos]).slice(0, 7).map(p => p.id)); // the last men in (never a lone specialist)
  const lastOut = sorted.filter(p => cuts.has(p.id)).slice(-5).map(p => p.id); lastOut.forEach(id => bubble.add(id));
  return { cuts, bubble };
}
// what the position coach says about a player in the meeting
function cutNote(p, prev) {
  const g = preGrade(p), d = deadIfCut(p), dead = d.now + d.next, notes = [];
  if (p.injury && !p.injury.preview) { const c = irCallOf(p, true); return c === 'pup' ? `Hurt before camp (${p.injury.weeks} wk): reserve/PUP, he does not count and misses at least the first four games.` : c === 'ir' ? `Out ${p.injury.weeks} weeks: injured reserve now, which ends his season.` : c === 'dtr' ? `Out ${p.injury.weeks} weeks: keep him on the 53 today, then IR with a designation to return.` : `Out ${p.injury.weeks} week${p.injury.weeks === 1 ? '' : 's'}: he stays on the 53.`; }
  if (g !== null && g >= 78) notes.push(`Flashed this preseason (${g} grade).`);
  else if (g !== null && g <= 48) notes.push(`Struggled this preseason (${g} grade).`);
  else if (g === null && p.preS === undefined && p.exp <= 2) notes.push('Barely played this preseason.');
  if (p.exp === 0 && p.draft) notes.push(p.draft.round <= 3 ? `Round ${p.draft.round} pick: he is making this team.` : `Rookie (Rd ${p.draft.round}): we would like more time with him.`);
  if (dead > MIN_SALARY * 2 && prev.cuts.has(p.id)) notes.push(`Cutting him costs ${fmtMoney(dead)} in dead money.`);
  else if (dead > p.contract.amt * 0.9 && p.contract.amt > 3) notes.push('His money is guaranteed either way.');
  if (p.age >= 31 && !['Elite', 'All-Pro', 'Starter'].includes(tierOf(p))) notes.push('Veteran savvy, but the legs are going.');
  if (prev.cuts.has(p.id) && p.exp <= 2 && p.age <= 25) notes.push('Practice-squad candidate if he clears.');
  const up = upsideOf(p);
  if (p.age <= 24 && ['Elite', 'High-End Starter', 'Solid Starter'].includes(up) && !['Elite', 'All-Pro', 'Starter'].includes(tierOf(p))) notes.push('Raw, but the upside is real.');
  if (!notes.length) notes.push(prev.cuts.has(p.id) ? 'Odd man out in this room.' : prev.bubble.has(p.id) ? 'On the bubble: could go either way.' : 'Safe.');
  return notes.slice(0, 2).join(' ');
}
function applyCutPlan() {
  const plan = (state.cut && state.cut.plan) || {};
  for (const id in plan) { const p = P(+id); if ((plan[id] === 'cut' || plan[id] === 'ps') && p && p.tid === state.userTid) releasePlayer(p.id); }
  state.cut = null;
}
// Newer modules are pulled in from here rather than listed in index.html, so a browser holding an older copy of that page still loads a complete game.
if (typeof document !== 'undefined' && typeof CAMP_BLOCKS === 'undefined') document.write('<script src="js/camp.js?v=' + Date.now() + '"></script>');
