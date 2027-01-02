'use strict';
// =====================================================================
//  DEVELOPMENT — growth is earned, not scheduled (DESIGN §24, §82)
//  A young player is born with room to grow in four areas: explosive (E), power (P), technique (T) and mental (M). The body matures in
//  the offseason. Skill builds up quietly all year, as fast as he is getting what HE needs (games, practice, coaching or his own work:
//  everyone's mix is different and nobody is told it), and shows on the field in jumps when it clicks. Each skill comes to him at its
//  own pace. About one in four also has upside nobody can see. That only comes out when he is getting plenty of what he needs and the
//  right kind of moment comes along. Decline is his own too.
// =====================================================================
const DEV = {
  off: 0.34, camp: 0.16, season: 0.50, // share of the year's technique/mental growth on offer in each period
  room: 1.45, roomP: 1.2,              // the room he is born with is larger than what a typical player realises (skills / body)
  expect: 0.69, expectP: 0.83,         // ...so this is what the scouts assume he keeps of what is left
  feed: 1.2, par: 0.70,                // how much what he is fed moves his growth, and what an ordinary young player in an ordinary place gets
  pace: 0.8, paceP: 0.4,               // how differently his skills come to him (technique and mental / the body)
  swing: 1.5,                          // good year / bad year, in rating points per skill area
  collapse: 0.018, tail: 0.12,
  cliff: [0.025, 0.015, 0.12],         // a veteran's sudden fall in one offseason: the chance at 29, more each year after, at most
  front: [2.2, 1.6, 1.2],              // the first seasons in the league are when most of it comes
  gameSnaps: 62,
};
// Hidden upside: how many have it, how much (in overall points), until what age, and how strongly the right moment opens it
const UPSIDE = { share: 0.25, med: 7, sd: 0.65, cap: 18, age: 27, open: 0.5, most: 16 };
const CP_WEEKS = [4, 8, 12, 17]; // regular-season checkpoints (after these weeks; the last is the end of the season)

// ---------- the rookie year: learning the pro game ----------
// A rookie plays below what he is until the speed, the playbook and the technique catch up. Game snaps close the gap fastest,
// practice slowly: a rookie who starts is usually himself within five or six games; one who waits closes about half of it by
// December. Gone by his second year. The staff sees it in practice, so it shapes who starts as well as how he plays.
const ROOKIE_GAP = { QB: 4.5, OL: 3, CB: 3, S: 2.6, LB: 2.6, TE: 2.6, WR: 2.2, DL: 2.2, RB: 1.5, FB: 1.5, K: 0.4, P: 0.4 };
function rookieGap(p) { return (p && p.rook) || 0; }
function startRookieYear(p) {
  if (!p || !p.a || p.exp > 0 || p.rookS === state.season) return;
  const ad = (p.h && p.h.adapt) || 55;
  p.rook = round1(Math.max(0, (ROOKIE_GAP[p.pos] || 3) * clamp(1.35 - ad / 150, 0.7, 1.15) * Math.max(0.3, gauss(1, 0.25)))); p.rookS = state.season;
}
function rookieLearn(p, snaps, practice) {
  if (!p.rook) return false;
  p.rook = round2(Math.max(0, p.rook - ((snaps || 0) / 60 * 0.6 + (practice ? 0.12 : 0)) * learnRate(p)));
  if (p.rook < 0.1) delete p.rook;
  return true;
}
const TRACK_LABEL = { surge: 'Breaking out', ahead: 'Ahead of schedule', on: 'On track', behind: 'Behind schedule', stalled: 'Stalled', late: 'Late bloomer', steady: 'Holding steady', slip: 'Lost a step', fall: 'Falling off', done: 'Finished product' };
const TRACK_CLS = { surge: 'good', ahead: 'good', on: '', behind: 'warn', stalled: 'bad', late: 'good', steady: '', slip: 'warn', fall: 'bad', done: '' };

// ---------- when a player starts to decline, and how ----------
// the typical age a position starts to slip; each player's own age is spread around it (genDecline), and some never fit the mould
const DECL_SPOT = { QB: 30, RB: 26, FB: 27.5, WRX: 27.5, WRZ: 27.5, SLOT: 27.5, TEY: 27.5, TEH: 27.5, LT: 28.5, LG: 28.5, C: 28.5, RG: 28.5, RT: 28.5, NT: 27.5, DT: 27.5, DE: 27.5, EDGE: 27,
  MLB: 27.5, WLB: 27.5, CB: 27, NCB: 27, FS: 28, SS: 28, K: 36, P: 36 };
const DECL_OFFSET = { E: -1, T: 0, P: 1, M: 2 }; // the legs go first, the mind last
const DECL_RATE = { g: 2.6, c: 2.6, a: 1.7 }; // the year-on-year slide; some of the fall comes as a sudden cliff instead (DEV.cliff)
const CLIFF_EXTRA = { E: 2.6, T: 2.2, P: 1.2, M: 0.6 }; // a cliff ager loses this much on top, every year once it starts
function genDecline(p) {
  const norm = DECL_SPOT[p.spot] || 29, dur = (p.h && p.h.dur) || 55;
  p.dc = { a: round1(clamp(norm + gauss(0, 2) + (dur - 55) / 45, norm - 3, norm + 5.5)), t: weightedPick(['g', 'c', 'a'], [65, 20, 15]) };
  return p.dc;
}
function declStart(p, g) { const dc = p.dc || genDecline(p); return dc.a + DECL_OFFSET[g] + (dc.t === 'a' ? 3 : 0); }
function declRate(p) { return DECL_RATE[(p.dc || genDecline(p)).t] * clamp(1.16 - (((p.h && p.h.dur) || 55) / 350), 0.88, 1.15); } // a durable body holds up
// growth window for an area (a late bloomer's window reopens)
function growPeak(p, g) { const pk = peakAge(p, g); return (g === 'T' || g === 'M') && p.lateTo ? Math.max(pk, p.lateTo) : pk; }
// total points an area has lost by a given age (used to age a generated veteran)
function declineTotal(p, g, age) {
  const ds = declStart(p, g); let d = 0;
  for (let y = 1; y <= Math.floor(age - ds); y++) d += declineAt(g, y) * declRate(p) + (p.dc.t === 'c' ? CLIFF_EXTRA[g] : 0);
  return d;
}

// unbiased fractional change to every attribute in an area (ratings are whole numbers)
function shiftSoft(p, g, delta) {
  if (!delta) return;
  const s = delta < 0 ? -1 : 1, m = Math.abs(delta), whole = Math.floor(m), frac = m - whole;
  for (const k in p.a) {
    if (!ATTRS[k] || ATTRS[k][2] !== g) continue;
    p.a[k] = clamp(p.a[k] + s * (whole + (rand() < frac ? 1 : 0)), 10, 99);
  }
}
// ---------- what is his alone ----------
// Four needs (games, practice, coaching, his own work), uneven and different for everyone. His character leans them a little, so a man
// can be read, but only a little: the best guess at anybody's main need is wrong more often than it is right.
const NEEDS = ['g', 'p', 'c', 'o'], NEED_MEAN = [0.27, 0.16, 0.38, 0.19], NEED_SD = 1.15, NEED_LEAN = 0.5;
function needLean(p) {
  const h = p.h || {}, z = (k, m, sd) => ((h[k] === undefined ? m : h[k]) - m) / sd, a = p.a || {}, t = SPOTS[p.spot].t;
  // a great athlete with raw technique is the one a teacher can do the most with
  let ath = 0, n = 0, tec = 0, m = 0; for (const k in t) { const d = ((a[k] === undefined ? tMean(t[k]) : a[k]) - tMean(t[k])) / 7, g = ATTRS[k] && ATTRS[k][2]; if (g === 'E' || g === 'P') { ath += d; n++; } else if (g === 'T') { tec += d; m++; } }
  const raw = clamp((n ? ath / n : 0) - (m ? tec / m : 0) - 0.6, -2, 2);
  return [z('ego', 45, 20) * 0.7 + z('temp', 56, 17) * 0.7, z('disc', 56, 12) * 0.7 + z('cons', 55, 18) * 0.7, raw * 0.6 + z('adapt', 55, 18) * 0.6 - z('ego', 45, 20) * 0.5, z('pas', 56, 17) * 0.7 + z('amb', 56, 17) * 0.7];
}
// p.gx: n his needs, h how readily stored growth clicks, b what is stored [technique, mental], u his hidden upside, f how much he has been
// playing and practicing lately, st whether he was starting at the last check, pc the position coach he knows
function genGrowth(p) {
  const L = needLean(p), w = NEED_MEAN.map((m, i) => m * Math.exp(gauss(0, NEED_SD) + NEED_LEAN * L[i])), tot = w.reduce((a, b) => a + b, 0);
  const late = clamp(1 - (p.age - 22) * 0.16, 0, 1), kick = p.pos === 'K' || p.pos === 'P'; // a man of 25 has had his chances: fewer still have it in them
  p.gx = { n: w.map(x => round2(x / tot)), h: round2(clamp(Math.exp(gauss(Math.log(0.16), 0.6)), 0.03, 0.6)), b: [0, 0], f: [0.5, 0.7] };
  if (!kick && p.age <= UPSIDE.age && rand() < UPSIDE.share * late) p.gx.u = round1(Math.min(UPSIDE.cap, Math.exp(gauss(Math.log(UPSIDE.med), UPSIDE.sd))));
  return p.gx;
}
function gxOf(p) { return p.gx || genGrowth(p); }
// how fast each skill comes to him, against the rest of his game: steady all his life, and it evens out to the same total
const PACE_SALT = {}; Object.keys(ATTRS).forEach((k, i) => PACE_SALT[k] = 2100 + i * 7);
function pacesOf(p, g, sd, salt) {
  const w = SPOTS[p.spot].w, t = SPOTS[p.spot].t, out = {}; let s = 0, n = 0;
  for (const k in p.a) { if (!ATTRS[k] || ATTRS[k][2] !== g) continue; const v = out[k] = Math.exp(hashGauss(p.id || 0, PACE_SALT[k] + (salt || 0), 9) * sd), x = w[k] || (t[k] !== undefined ? 0.05 : 0.001); s += v * x; n += x; }
  const mean = n ? s / n : 1; for (const k in out) out[k] = Math.min(3.2, out[k] / mean); return out;
}
function bump(p, k, d) { const m = Math.abs(d), w = Math.floor(m); p.a[k] = clamp(p.a[k] + Math.sign(d) * (w + (rand() < m - w ? 1 : 0)), 10, 99); }

// ---------- what he is being fed (each about 0.2 to 1.35; 0.78 is an ordinary amount) ----------
const feedOf = v => clamp(0.78 + (v - 54) * 0.0245, 0.1, 1.45); // a coach's rating as food: 0.25 from a poor one, 1.3 from a great one
function devTid(p) { return p.tid >= 0 ? p.tid : p.tid === -3 && p.psTid != null ? p.psTid : -1; }
function pracAvg(p) {
  if (p.pa && p.pa[1]) return p.pa[0] / p.pa[1];
  const h = (p.pracH || []); if (h.length) return h.reduce((s, x) => s + x, 0) / h.length;
  return PRAC.base + (((p.h && p.h.disc) || 56) - 56) * PRAC.disc; // what his habits would produce
}
// practice: how good his weeks are, and how much of the week he gets (the same for every club: first team, second, third)
function nPractice(p) { return devTid(p) < 0 ? 0.3 : clamp(0.78 + (pracAvg(p) - PRAC.base) * 0.022, 0.2, 1.3) * (0.2 + 0.8 * repShare(p)) * (p.injury ? 0.4 : 1); }
// his own work: passion and ambition
function nWork(p) { const h = p.h || {}; return clamp(0.78 + (((h.pas || 56) + (h.amb || 56)) / 2 - 56) * 0.0185 + (p.offLift !== undefined ? (p.offLift - ROOM_AVG.work) * 0.12 : 0), 0.15, 1.4); }
// coaching, for each area: technique is his position coach's and the drills of the specialist whose skills he uses, mental is the
// coordinator's Knowledge, the body is the strength coach's
function drillOf(tid, k) { const r = SPEC_SKILL_OF[k]; return r ? specVal(T(tid), r, 'drl') : null; }
function drillAvg(p, tid) { const w = SPOTS[p.spot].w; let s = 0, n = 0; for (const k in w) { const v = drillOf(tid, k); if (v !== null) { s += feedOf(v) * w[k]; n += w[k]; } } return n ? s / n : feedOf(54); }
function nCoach(p, g) {
  const tid = devTid(p); if (tid < 0) return 0.15; // working out on his own
  const t = T(tid); if (g === 'E' || g === 'P') return feedOf(knob(C(t.sc), 'ath'));
  if (!ROOM_COACH[p.pos]) return feedOf(knob(C(t.stc), 'tech'));
  if (g === 'M') return feedOf(knob(C(PRAC_SIDE[p.pos] === 'O' ? t.oc : t.dc), 'know'));
  const pc = posCoach(tid, p.pos); return 0.58 * feedOf(pc ? pc.dev : 38) + 0.42 * drillAvg(p, tid);
}
// share of his unit's snaps since the last checkpoint: 60% is full credit, straight line below that
function snapShare(p, weeks) { return p.tid < 0 ? 0 : clamp((((p.stats && p.stats.snp) || 0) - (p.cs || 0)) / (Math.max(1, weeks) * DEV.gameSnaps), 0, 1); }
function nSnaps(p, weeks) {
  if (p.tid < 0) return 0;
  if (p.pos === 'K' || p.pos === 'P') return p.stats && p.stats.gp ? 1 : 0;
  let c = clamp(snapShare(p, weeks) / 0.6, 0, 1);
  const f = (p.form || []).filter(x => x !== null && x !== undefined);
  if (c > 0 && f.length >= 2) c *= 0.7 + 0.3 * clamp((f.reduce((s, x) => s + x, 0) / f.length - 35) / 25, 0, 1); // badly overmatched: the snaps teach less
  return c;
}
// exhibition snaps count for everyone, more for players in their first three years
function nPreSnaps(p) {
  if (p.tid < 0 || !p.preS) return 0;
  if (p.pos === 'K' || p.pos === 'P') return 1;
  return clamp(p.preS.snp / (PRESEASON_GAMES * DEV.gameSnaps) / 0.3, 0, 1) * (p.exp <= 2 ? 1 : 0.4);
}
// how well he is fed in an area: his needs against what he is getting. In the offseason the last season is still sinking in.
function feedRate(p, g, kind, weeks) {
  const x = gxOf(p), tid = devTid(p), n = x.n;
  const G = kind === 'season' ? nSnaps(p, weeks) * 1.1 : kind === 'pre' ? 0.5 * x.f[0] + 0.55 * nPreSnaps(p) : x.f[0], Pr = kind === 'season' || kind === 'pre' ? nPractice(p) : x.f[1];
  if (kind === 'season') { x.f[0] = round2(0.6 * x.f[0] + 0.4 * G); x.f[1] = round2(0.6 * x.f[1] + 0.4 * Pr); }
  const run = tid >= 0 && ROOM_COACH[p.pos] ? (feedOf(knob(C(T(tid).hc), 'prac')) - 0.78) * 0.08 : 0; // a head coach who runs a good practice helps everybody a little
  return n[0] * G + n[1] * Pr + n[2] * nCoach(p, g) + n[3] * nWork(p) + run;
}
function growMult(e) { return Math.max(0.12, 1 + DEV.feed * (e - DEV.par)); }
// things that only change the speed: a playbook he does not know yet, and time lost to an injury
function growDrag(p) { return clamp(0.7 + 0.3 * pbOf(p) / 85, 0.75, 1) * (p.injury && p.injury.weeks >= 6 ? 0.6 : 1); }
// some of the year's growth goes into the bank (the room it came out of is spent either way)
function bankGrowth(p, g, amount, e) {
  if (amount <= 0 || !(p.grow[g] > 0)) return 0;
  amount = Math.min(amount, p.grow[g]); p.grow[g] = round2(p.grow[g] - amount);
  const got = amount * DEV.expect * growMult(e) * growDrag(p), x = gxOf(p), i = g === 'T' ? 0 : 1; x.b[i] = round2(x.b[i] + got); return got;
}
// it clicks: what he has stored goes on his ratings, each skill at its own pace, a little more on the ones his specialist drills well
function cashGrowth(p) {
  const x = gxOf(p), tid = devTid(p), was = p.ovr; if (x.b[0] + x.b[1] < 0.3) return 0;
  const dm = tid >= 0 && ROOM_COACH[p.pos] ? drillAvg(p, tid) : 0;
  ['T', 'M'].forEach((g, i) => { const b = x.b[i]; if (!b) return; const pc = pacesOf(p, g, DEV.pace);
    for (const k in pc) { const dv = g === 'T' && dm ? drillOf(tid, k) : null; bump(p, k, b * pc[k] * (dv !== null ? clamp(1 + DEV.feed * 0.35 * x.n[2] * (feedOf(dv) - dm), 0.6, 1.4) : 1)); } x.b[i] = 0; });
  updateRatings(p); return p.ovr - was;
}

// ---------- hidden upside, and the moments that open it ----------
const TRIG_WHY = {
  job: 'winning the starting job', big: 'the game of his life', battle: 'winning a camp battle', weeks: 'a month of great practices', newcoach: 'a fresh start under a new position coach',
  year2: 'a second year with a coach who has figured him out', walk: 'a contract year', group: 'a summer working out with the veterans in his room', own: 'a summer with a private coach',
};
const TRIG_NEED = { job: [0], big: [0], battle: [1], weeks: [1], newcoach: [2], year2: [2], walk: [3], group: [1, 2], own: [3] };
const TRIG_ODDS = { battle: 2.5, walk: 1.6, own: 1.4, job: 0.85 }; // the rarer moments count for more, so no single one is the only way
function upsideOpen(e) { return clamp((e - 0.5) / 0.55, 0, 1); }
function tryUpside(p, why) {
  const x = gxOf(p); if (!x.u || p.age > UPSIDE.age) return false;
  const e = p.dv && p.dv.e !== undefined && p.dv.e !== null ? p.dv.e : 0.6, n = TRIG_NEED[why].reduce((s, i) => s + x.n[i], 0);
  if (rand() >= UPSIDE.open * (TRIG_ODDS[why] || 1) * n * upsideOpen(e)) return false;
  const was = p.ovr, want = x.u, r00 = spotRating(p, p.spot); cashGrowth(p); const goal = Math.min(r00 + UPSIDE.most, spotRating(p, p.spot) + want); // one leap has a limit, whatever he had stored up
  // spread over his skills at his own pace until he is that much better
  for (let pass = 0, left = goal - spotRating(p, p.spot); pass < 8 && left > 0.4; pass++) {
    const w = SPOTS[p.spot].w, P_ = Object.assign({}, pacesOf(p, 'T', DEV.pace * 0.6), pacesOf(p, 'M', DEV.pace * 0.6)); let tot = 0, hit = 0; for (const k in w) { tot += w[k]; if (P_[k] && p.a[k] < 97) hit += w[k] * P_[k]; }
    if (hit <= 0) break; const d = Math.min(5, left) * tot / hit; for (const k in P_) bump(p, k, Math.min(8, d * P_[k])); left = goal - spotRating(p, p.spot);
  }
  delete x.u; x.un = { s: state.season, w: why, d: Math.round(want) }; updateRatings(p);
  p.dv = Object.assign(p.dv || {}, { sg: (state.cp || 0) + 1, ev: 'breakout', evS: state.season });
  if (p.tid === state.userTid || p.psTid === state.userTid) addNews(`${p.lbl} ${pname(p)} has taken off since ${TRIG_WHY[why]}. Your staff thinks he is a different player.`, [state.userTid], 'prog');
  return p.ovr - was;
}
// the two summer events, in June, before camp: a respected veteran gathers his room, and now and then a young player hires his own coach
const SUMMER = { lead: 0.8, group: 0.45, own: [0.11, 0.35], age: 27 };
function summerEvents() {
  for (const t of state.teams) for (const pos in PRAC_SIDE) {
    const rs = roomState(t.id, pos), L = rs.work[0]; if (!L || L.w < SUMMER.lead || rand() >= SUMMER.group) continue;
    const kids = rs.room.filter(p => p !== L.p && p.age <= SUMMER.age && p.exp <= 5); if (!kids.length) continue;
    kids.forEach(p => gxOf(p).ev = ['group']);
    if (t.id === state.userTid) addNews(`${L.p.lbl} ${pname(L.p)} had the young ${ROOM_NAME[pos].toLowerCase()} working out together all June.`, [t.id], 'prog');
  }
  for (const p of Object.values(state.players)) {
    if (!p.a || p.tid < 0 || p.age > SUMMER.age || !PRAC_SIDE[p.pos] || rand() >= clamp(SUMMER.own[0] + (nWork(p) - 0.78) * SUMMER.own[1], 0, 0.4)) continue;
    const x = gxOf(p); (x.ev = x.ev || []).push('own');
    if (p.tid === state.userTid) addNews(`${p.lbl} ${pname(p)} spent the summer with a private coach.`, [p.tid], 'prog');
  }
}
// which moments came his way since the last check
function momentsOf(p, kind, weeks) {
  const x = gxOf(p), out = x.ev || []; delete x.ev;
  if (p.tid < 0) return out;
  if (kind === 'season') {
    const on = nSnaps(p, weeks) >= 0.8 || snapShare(p, weeks) >= 0.5; if (on && !x.st) out.push('job'); x.st = on ? 1 : 0;
    const f = (p.form || []).slice(-Math.min(6, weeks)).filter(v => v !== null && v !== undefined); if (on && f.length && Math.max(...f) >= 88) out.push('big');
    const h = (p.pracH || []).slice(-4); if (h.length >= 4 && h.reduce((a, b) => a + b, 0) / 4 >= 60) out.push('weeks');
    if (p.exp >= 2 && p.contract && p.contract.yrs === 1 && x.wk !== state.season) { x.wk = state.season; out.push('walk'); }
  } else if (kind === 'camp' && ROOM_COACH[p.pos]) {
    const c = posCoach(p.tid, p.pos); if (c) { if (x.pc !== undefined && x.pc !== c.id) out.push('newcoach'); else if (x.pc === c.id && (c.yrs || 0) === 1 && c.dev >= 60) out.push('year2'); x.pc = c.id; }
  } else if (kind === 'pre' && PRAC_SIDE[p.pos] && !x.st) { const i = repsOrder(p.tid, p.pos).indexOf(p); if (i >= 0 && repsTier(i, p.pos) === 0) out.push('battle'); }
  return out;
}
// One check: what was earned goes in the bank, it may click, and a moment may open what nobody knew was there
function growCheck(p, kind, weeks) {
  const x = gxOf(p), frac = kind === 'off' ? DEV.off : kind === 'camp' ? DEV.camp * 0.4 : kind === 'pre' ? DEV.camp * 0.6 : DEV.season * weeks / SEASON_WEEKS;
  let e = 0, n = 0, d = 0;
  for (const g of ['T', 'M']) { const s = yearSlice(p, g), r = feedRate(p, g, kind, weeks); e += r; n++; if (s > 0) bankGrowth(p, g, s * frac, r); }
  e /= n; p.dv = p.dv || {}; p.dv.e = p.dv.e === undefined || p.dv.e === null ? round2(e) : round2(0.55 * p.dv.e + 0.45 * e);
  const ms = kind === 'off' ? [] : momentsOf(p, kind, weeks); let un = false;
  if (x.u) { if (p.age > UPSIDE.age) delete x.u; else for (const w of ms) if (tryUpside(p, w) !== false) { un = true; break; } }
  const done = p.age >= growPeak(p, 'M') - 0.5 && p.age >= growPeak(p, 'T') - 0.5; // the window has closed: whatever is stored comes out
  if (!un && (x.b[0] || x.b[1]) && (done || rand() < x.h * (kind === 'season' ? weeks / 4 : 1))) { d = cashGrowth(p); if (d >= 4) { p.dv.sg = (state.cp || 0) + 1; p.dv.ev = 'surge'; p.dv.evS = state.season; } }
  return d || un;
}

// ---------- the offseason: the body matures, the first share of skill growth, aging, rare events ----------
function progressPlayer(p) {
  const old = p.ovr, age = p.age, x = gxOf(p);
  if (!p.dc) genDecline(p);
  ensureCharacter(p);
  if (p.pos === 'RB' && p.dcW !== state.season) { const c = (p.career || [])[p.career.length - 1]; if (c && (c.rushA || 0) >= 280) { p.dc.a = round1(p.dc.a - 0.35); p.dcW = state.season; } } // heavy seasons add up
  const tid = devTid(p);
  // rare events first: a young player goes backwards, or a veteran falls off a cliff in one winter
  let ev = null;
  if (age <= 25 && rand() < DEV.collapse) { shiftSoft(p, 'T', -Math.max(2, gauss(5.5, 1.5))); shiftSoft(p, 'M', -Math.max(1, gauss(3.5, 1.2))); p.grow.T = round2(p.grow.T * 0.5); p.grow.M = round2(p.grow.M * 0.5); x.b = [0, 0]; ev = 'collapse'; }
  else if (age >= 29 && rand() < Math.min(DEV.cliff[2], DEV.cliff[0] + DEV.cliff[1] * (age - 29))) {
    shiftSoft(p, 'E', -Math.max(2, gauss(4, 1.2))); shiftSoft(p, 'P', -Math.max(1, gauss(2.5, 1))); shiftSoft(p, 'T', -Math.max(0.5, gauss(2, 1))); ev = 'cliff';
  }
  const yr = {}, body = (x.n[2] * nCoach(p, 'P') + x.n[3] * nWork(p) + 0.3 * 0.78) / (x.n[2] + x.n[3] + 0.3); // the strength coach and his own work, by how much he needs each
  for (const g of AGE_GROUPS) {
    const pk = growPeak(p, g), ds = declStart(p, g), skill = g === 'T' || g === 'M';
    if (age >= ds) {
      const y = Math.floor(age - ds) + 1, mf = tid >= 0 ? (skill ? 1 : ageMult(tid)) : 1.1, pc = pacesOf(p, g, 0.45, 5000); // each of them goes at its own rate
      const d = (declineAt(g, y) * declRate(p) + (p.dc.t === 'c' ? CLIFF_EXTRA[g] : 0)) * mf * Math.max(0.3, gauss(1, 0.3));
      for (const k in pc) bump(p, k, -d * pc[k]);
      p.grow[g] = 0;
    } else if (age < pk - 0.5 && p.grow[g] > 0.05) {
      let slice = pk - age <= 1 ? p.grow[g] : p.grow[g] / (pk - age) * Math.max(0.35, gauss(1, 0.3)) * (skill ? DEV.front[p.exp + 1] || 1 : 1);
      if (p.h.curve === 'early') slice *= 1.3; else if (p.h.curve === 'late') slice *= 0.8;
      slice = round2(Math.min(p.grow[g], slice));
      if (skill) yr[g] = slice;
      else { p.grow[g] = round2(p.grow[g] - slice); const got = slice * DEV.expectP * clamp(1 + 0.6 * (body - 0.78), 0.5, 1.45), pc = pacesOf(p, g, DEV.paceP); for (const k in pc) bump(p, k, got * pc[k]); }
    } else if (age >= pk - 0.5 && p.grow[g] > 0) p.grow[g] = 0; // the window closed
    if (skill) shiftSoft(p, g, fatTail(DEV.swing * (g === 'M' ? 0.7 : 1), DEV.tail, 2.2)); // good year, bad year
  }
  p.yr = yr; // what is on offer over the coming year: this winter, camp, then the season
  const un = growCheck(p, 'off', 0);
  delete p.pa; p.cs = 0; delete p.rook; // the rookie year is over
  if (p.lateTo && age >= p.lateTo) delete p.lateTo;
  p.age++;
  p.exp++;
  updateRatings(p);
  const d = p.ovr - old;
  p.dv = Object.assign(p.dv || {}, { d, ev: ev || (un ? p.dv.ev : undefined) });
  if (ev) p.dv.evS = state.season + 1;
  return d;
}

// ---------- checkpoints: end of camp, end of preseason, every four weeks, end of the season ----------
// a player who has not been through an offseason here yet (a rookie, or an older save): this year's share from what he has left
function initYear(p) { const yr = {}; for (const g of ['T', 'M']) { const pk = growPeak(p, g); if (p.age < pk - 0.5 && p.grow[g] > 0.05) yr[g] = round2(pk - p.age <= 1 ? p.grow[g] : Math.min(p.grow[g], p.grow[g] / (pk - p.age) * (DEV.front[p.exp] || 1))); } return yr; }
function yearSlice(p, g) { return (p.yr && p.yr[g]) || 0; }
const RUST = { free: 0.22, sat: 0.05 }; // technique slips a little when it is not being used (points a month)
function devPay(kind, weeks) {
  if (kind === 'camp') summerEvents();
  for (const id in state.players) {
    const p = state.players[id];
    if (!p.a || p.tid === -2 || !p.grow) continue;
    if (!p.yr) p.yr = initYear(p);
    let changed = false;
    if (p.age <= UPSIDE.age || p.age < growPeak(p, 'M')) changed = !!growCheck(p, kind, weeks);
    if (kind === 'season' && p.exp > 0 && p.pos !== 'K' && p.pos !== 'P' && nSnaps(p, weeks) < 0.1) { shiftSoft(p, 'T', -(p.tid < 0 && p.tid !== -3 ? RUST.free : RUST.sat) * weeks / 4); changed = true; }
    if (kind === 'season') { p.cs = (p.stats && p.stats.snp) || 0; delete p.pa; }
    if (changed) updateRatings(p);
  }
}
function trackOf(p) {
  const dv = p.dv || {}, cp = state.cp || 0;
  if (dv.sg && cp - dv.sg < 3) return 'surge';
  if (p.lateTo) return 'late';
  if (dv.ev === 'cliff' && dv.evS >= state.season) return 'fall';
  const growing = isDeveloping(p);
  // is he getting what he needs here? Two men with the same coach and the same snaps can be on different tracks.
  if (growing && dv.e !== undefined && dv.e !== null) { const e = dv.e; return e >= 0.92 ? 'ahead' : e >= 0.62 ? 'on' : e >= 0.45 ? 'behind' : 'stalled'; }
  if (growing) return 'on';
  if (p.age >= declStart(p, 'E') - 1 && dv.d !== undefined) return dv.d <= -3 ? 'fall' : dv.d <= -1 ? 'slip' : 'steady';
  return p.age >= 26 ? 'steady' : 'done';
}

// What your own staff can tell you about a young player of yours: one line, and only when it is plain to see
function growthClue(p) {
  if (!isDeveloping(p) || devTid(p) !== state.userTid || (p.seenW || 0) < 6 || !p.gx) return null;
  const n = p.gx.n, f = p.gx.f, c = nCoach(p, 'T'), m = nCoach(p, 'M'), top = Math.max(...n); if (top < 0.42) return null;
  const pc = posCoach(devTid(p), p.pos), i = n.indexOf(top);
  if (i === 0) return f[0] >= 0.8 ? 'The more he plays, the better he gets.' : f[0] < 0.4 ? 'He is not going to get much better on the sideline.' : null;
  if (i === 1) return f[1] >= 0.8 ? 'He gets better on the practice field.' : f[1] < 0.5 ? 'He needs more out of his practice weeks than he is getting.' : null;
  if (i === 2) return pc && Math.max(c, m) >= 0.95 ? (c >= m ? `He has really taken to ${cname(pc)}.` : 'His coordinator is getting a lot out of him.') : Math.min(c, m) < 0.55 ? 'He is a man who needs more teaching than he is getting.' : null;
  return nWork(p) >= 0.9 ? 'He works at it on his own. Nobody has to push him.' : nWork(p) < 0.6 ? 'Nobody can want it for him.' : null;
}

// ---- what the staff believes after each checkpoint ----
const CP_LABEL = { camp: 'training camp', pre: 'the preseason', season: 'the last month', final: 'the season', off: 'the offseason' };
const UP_WHY = {
  1: { camp: 'a strong camp', pre: 'strong preseason film', season: 'what he has put on film this month', final: 'his season', off: 'outgrowing expectations this offseason', surge: 'a run where everything clicked', late: 'a late jump nobody saw coming', breakout: 'a jump nobody expected from a player they thought they knew' },
  '-1': { camp: 'a poor camp', pre: 'a rough preseason', season: 'what the film has shown this month', final: 'a season that did not answer the questions', off: 'another year without the progress they wanted', collapse: 'a step backwards', cliff: 'the years catching up with him all at once', inj: 'the injury' },
};
function perceptionCheckpoint(kind, weeks) {
  for (const id in state.players) {
    const p = state.players[id];
    if (!p.per || !p.a || p.tid === -2) continue;
    const sn = kind === 'season' || kind === 'final' ? clamp(snapShareSeen(p, weeks) / 0.6, 0, 1) : kind === 'pre' ? clamp(nPreSnaps(p) + 0.2, 0, 1) : kind === 'camp' ? 0.25 : 0.2;
    let rate = 0.06 + 0.3 * sn;
    if (Math.abs(p.ovr - p.per.b) >= 4 && sn >= 0.4) rate = Math.max(rate, 0.5); // the film is overwhelming
    if (p.dv && p.dv.sg === (state.cp || 0) + 1) rate = Math.max(rate, 0.45);
    // the staff's misreads hold for a season rather than re-rolling every month
    p.per.b += rate * (p.ovr + hashGauss(p.id, 78, state.season) * 1.5 * (1 - p.per.conf) - p.per.b);
    p.per.g = Math.max(0, p.per.g + rate * (Math.max(0, p.pot - p.ovr) + hashGauss(p.id, 77, state.season) * 2.5 * (1 - p.per.conf) - p.per.g));
    p.per.conf = Math.min(0.95, p.per.conf + 0.015 + 0.03 * sn);
    p.per.cc = round2(p.per.conf); // the confidence the finished-product report was written with
  }
}
function snapShareSeen(p, weeks) { return p.tid < 0 ? 0 : clamp((((p.stats && p.stats.snp) || 0) - (p.csP || 0)) / (Math.max(1, weeks) * DEV.gameSnaps), 0, 1); }
// the upside pill is sticky between checkpoints, and cannot reverse direction for two checkpoints
function upsideRaw(p) { return upsideOf(p, uCeil(p)); }
function stickyUpside(kind) {
  const cp = state.cp || 0, u = state.userTid;
  for (const id in state.players) {
    const p = state.players[id];
    if (!p.per || !p.a || p.tid === -2) continue;
    const cur = p.upL;
    if (!cur) { p.upL = upsideRaw(p); continue; }
    // he has to clear the line by a margin: a label does not move on a coin flip
    const c = uCeil(p), mg = p.age <= 25 ? 1.6 : 2.0, ix = l => UPSIDE_ORDER.indexOf(l), up = upsideOf(p, c - mg), dn = upsideOf(p, c + mg);
    const now = ix(up) < ix(cur) ? up : ix(dn) > ix(cur) ? dn : cur;
    if (now === cur) continue;
    const dir = ix(now) < ix(cur) ? 1 : -1;
    const hurt = p.injury && p.injury.weeks >= 8;
    if (p.upM && p.upM.d === -dir && cp - p.upM.cp < 2 && !hurt) continue;
    const ev = p.dv && p.dv.ev && p.dv.evS === state.season ? p.dv.ev : null;
    const why = dir < 0 && hurt ? UP_WHY[-1].inj : (ev && UP_WHY[dir][ev]) || UP_WHY[dir][kind] || UP_WHY[dir].season;
    const steps = Math.abs(UPSIDE_ORDER.indexOf(now) - UPSIDE_ORDER.indexOf(cur));
    p.upM = { d: dir, cp, from: cur, why, s: state.season, k: kind };
    p.upL = now;
    if ((p.tid === u || p.psTid === u) && !state.settings.autoUser && p.age <= 27 && (steps >= 2 || ['Elite', 'High-End Starter', 'Solid Starter'].includes(dir > 0 ? now : cur)))
      addNews(`${p.lbl} ${pname(p)}: upside ${dir > 0 ? 'raised' : 'lowered'} to ${now} after ${why}.`, [u], 'prog');
  }
}
// one checkpoint: pay what was earned, update what everyone believes, re-read the labels
function devCheckpoint(kind, weeks) {
  state.cp = state.cp || 0;
  if (kind !== 'off') devPay(kind === 'final' ? 'season' : kind, weeks || 4);
  perceptionCheckpoint(kind, weeks || 4);
  for (const id in state.players) { const p = state.players[id]; if (p.stats) p.csP = p.stats.snp || 0; }
  computeThresholds();
  state.cp++;
  stickyUpside(kind);
  state.cpInfo = { kind, season: state.season, week: state.phase === 'REG' ? state.week : 0 };
}
// the two summer checkpoints, exactly once a year (camp before the first exhibition, then after the last)
function devSummer(which) {
  const yr = state.draft ? state.draft.year : state.season + 1, d = state.devS || (state.devS = { y: 0, camp: 0, pre: 0 });
  if (d.y !== yr) { d.y = yr; d.camp = 0; d.pre = 0; }
  if (!d.camp) { d.camp = 1; devCheckpoint('camp'); }
  if (which === 'pre' && !d.pre) { d.pre = 1; devCheckpoint('pre'); }
}

// ---------- the finished product: what the staff thinks he becomes ----------
// fog on how much growth is left in each area: fixed per player, fades as film piles up
function projError(p, g) { return hashGauss(p.id, 900 + g.charCodeAt(0), 5) * 7 * (1 - ((p.per && (p.per.cc || p.per.conf)) || 0.5)); }
function projectedAttrs(p, best) {
  const a = Object.assign({}, p.a), young = p.age < growPeak(p, 'M') - 0.5;
  if (!young) return a;
  for (const g of AGE_GROUPS) {
    const left = (p.grow[g] || 0) * (best ? 0.95 : g === 'E' || g === 'P' ? DEV.expectP : DEV.expect) + (p.gx && g === 'T' ? p.gx.b[0] : p.gx && g === 'M' ? p.gx.b[1] : 0);
    const d = Math.max(0, left + (left > 0.5 || g === 'T' ? projError(p, g) * (g === 'E' || g === 'P' ? 0.3 : 1) : 0) + (best ? 2 : 0));
    if (!d) continue;
    for (const k in a) if (ATTRS[k] && ATTRS[k][2] === g) a[k] = clamp(Math.round(a[k] + d), 10, 99);
  }
  return a;
}
// a stand-in for the player he is expected to become, so the usual scouting language can describe him
function finishedPlayer(p, best) {
  const a = projectedAttrs(p, best), ceil = uCeil(p) + (best ? 3 : 0);
  return { id: p.id, a, spot: p.spot, pos: p.pos, lbl: p.lbl, age: 27, tid: -9, ovr: ceil, m: p.m, h: p.h, exp: 5,
    per: { b: ceil, h: 0, g: 0, h0: 0, conf: (p.per && (p.per.cc || p.per.conf)) || 0.5 } };
}
function isDeveloping(p) { return !!p.grow && p.pot - p.ovr >= 2 && p.age < growPeak(p, 'M') - 0.5; } // real room left, not a point of late polish
function finishedRemark(p) {
  const q = finishedPlayer(p), line = scoutProfile(q), t = scoutTraits(q);
  return { line, str: t.str.slice(0, 2), weak: t.weak.slice(0, 2) };
}
// ---- comps: who in this league (or its history) plays like the finished product ----
const COMP_CACHE = { key: null, m: {} };
function compPool(spotGrp) {
  const live = Object.values(state.players).filter(c => c.a && c.tid !== -2 && c.exp >= 3 && PROFILE_GROUP[c.spot] === spotGrp).map(c => ({ id: c.id, n: pname(c), tid: c.tid, a: c.a, m: c.m, v: perOvr(c), spot: c.spot }));
  const old = Object.values(state.retired || {}).filter(r => r.a && PROFILE_GROUP[r.spot] === spotGrp && r.pk >= 74).map(r => ({ rid: r.id, n: r.n, tid: -9, a: r.a, m: { ht: r.ht, wt: r.wt }, v: r.pk, yrs: r.to, spot: r.spot }));
  return live.concat(old);
}
function compFor(p, best) {
  const key = state.season + ':' + (state.cp || 0) + ':' + state.phase;
  if (COMP_CACHE.key !== key) { COMP_CACHE.key = key; COMP_CACHE.m = {}; }
  const ck = p.id + (best ? 'b' : 'e');
  if (COMP_CACHE.m[ck] !== undefined) return COMP_CACHE.m[ck];
  const grp = PROFILE_GROUP[p.spot], keys = (PROFILE_ATTRS[grp] || []).filter(k => k !== 'siz'), w = SPOTS[p.spot].w || {};
  const a = projectedAttrs(p, best), level = uCeil(p) + (best ? 4 : 0);
  const mean = o => keys.reduce((s, k) => s + (o[k] || 25), 0) / Math.max(1, keys.length), ma = mean(a);
  let bestC = null, bestD = 1e9;
  const fam = s => ({ LT: 'OT', RT: 'OT', LG: 'IOL', RG: 'IOL', C: 'IOL' }[s] || PROFILE_GROUP[s]); // a tackle is compared to tackles, a guard to guards and centers
  let pool = compPool(grp).filter(c => fam(c.spot) === fam(p.spot)); if (pool.length < 4) pool = compPool(grp);
  for (const c of pool) {
    if (c.id === p.id) continue;
    const mc = mean(c.a);
    let d = 0;
    for (const k of keys) { const x = (a[k] || 25) - ma - ((c.a[k] || 25) - mc); d += x * x * (w[k] !== undefined ? 1.6 : 1); } // shape of the game first
    d = d / Math.max(1, keys.length);
    d += Math.pow((p.m.ht - c.m.ht) * 2.2, 2) * 0.25 + Math.pow((p.m.wt - c.m.wt) / 5, 2) * 0.35; // build
    d += Math.pow((level - c.v) * 1.1, 2) * 0.5 + (best && c.v < level - 3 ? 60 : 0);                 // then how good
    if (d < bestD) { bestD = d; bestC = c; }
  }
  return (COMP_CACHE.m[ck] = bestC);
}

// ---------- the record book: nobody disappears when he retires ----------
const CAREER_SUM = ['gp', 'gs', 'passA', 'passC', 'passY', 'passTD', 'passInt', 'rushA', 'rushY', 'rushTD', 'rec', 'recY', 'recTD', 'tkl', 'sck', 'dint', 'pd', 'ff', 'fgm', 'fga', 'tpc', 'tpp', 'sfty'];
function trackPeak(p) {
  if (!p.a || p.tid === -2) return;
  if (!p.pkR || p.ovr > p.pkR.o) p.pkR = { o: p.ovr, s: state.season, a: Object.assign({}, p.a) };
}
function archiveRetired(p) {
  const car = p.career || [];
  if (!car.length && !(p.awards && p.awards.length)) return;
  const tot = {}; for (const c of car) for (const k of CAREER_SUM) if (c[k]) tot[k] = (tot[k] || 0) + c[k];
  const teams = []; for (const c of car) if (c.tid >= 0 && teams[teams.length - 1] !== c.tid) teams.push(c.tid);
  const pk = p.pkR || { o: p.ovr, a: p.a, s: state.season };
  (state.retired = state.retired || {})[p.id] = {
    id: p.id, n: pname(p), pos: p.pos, spot: p.spot, lbl: p.lbl, ht: p.m.ht, wt: p.m.wt, col: p.college,
    from: car.length ? car[0].season : state.season, to: state.season, yrs: p.exp, age: p.age,
    dr: p.draft ? [p.draft.year, p.draft.round, p.draft.pick, p.draft.tid] : null,
    pk: pk.o, pkS: pk.s, a: pk.a, tm: teams, tot, aw: (p.awards || []).slice(), best: car.reduce((b, c) => c.adv && c.adv.g && (!b || c.adv.g > b) ? Math.round(c.adv.g) : b, 0) || undefined,
  };
  ensureFeel(state.retired[p.id]); ensureRush(state.retired[p.id]); ensureSpace(state.retired[p.id]); ensurePrep(state.retired[p.id]); // his best year may have been kept before these were ratings
}
