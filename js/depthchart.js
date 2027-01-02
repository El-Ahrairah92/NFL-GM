'use strict';
// =====================================================================
//  DEPTH CHART — your team's lineup by slot, package overrides, rotation shares
//  t.dch = { auto: {off, def, st}, lists: {KEY: [pid, ...]}, rot: {KEY: share} }
//  Units on auto follow the staff (best available by the engine's own read). Listed backups take
//  practice reps at that spot every week, which builds positional comfort.
// =====================================================================
const CHART_SECTIONS = [
  { unit: 'off', title: 'Offense', rows: [
    ['QB', 'Quarterback'], ['RB', 'Running back'], ['X', 'X receiver'], ['Z', 'Z receiver'], ['SLOT', 'Slot receiver'], ['Y', 'In-line tight end (Y)'], ['H', 'Move tight end (H)'],
    ['LT', 'Left tackle'], ['LG', 'Left guard'], ['C', 'Center'], ['RG', 'Right guard'], ['RT', 'Right tackle'],
    ['FB', 'Fullback (21/22)'], ['SLOT2', '4th receiver (10 pers.)'], ['Y2', 'Extra blocking tight end (13)'], ['OL6', '6th lineman (jumbo)'],
  ] },
  { unit: 'def', title: 'Defense', rows: [
    ['NOSE', 'Nose'], ['T3', '3-technique'], ['WE', 'Weak end'], ['SE', 'Strong end'], ['WOLB', 'Weak outside linebacker'], ['SOLB', 'Strong outside linebacker'], ['DT', 'Nickel tackle'], ['WEDGE', 'Weak edge (nickel)'], ['SEDGE', 'Strong edge (nickel)'],
    ['MLB', 'Mike linebacker'], ['WLB', 'Will linebacker'], ['SAM', 'Sam linebacker'], ['CB', 'Corner'], ['NCB', 'Nickel'], ['DIME', 'Dime back'], ['FS', 'Free safety'], ['SS', 'Strong safety'],
  ] },
  { unit: 'off', title: 'Offensive packages', pkg: true, rows: [['RB3D', 'Passing-down back (3rd & long, 2-minute)'], ['RBSY', 'Short-yardage / goal-line back'], ['Y3D', 'Passing-down tight end (3rd & long, 2-minute)']] },
  { unit: 'def', title: 'Defensive packages', pkg: true, rows: [['RUSHE', 'Edge rusher'], ['RUSHI', 'Inside rusher'], ['WLBP', 'Will on passing downs'], ['NCBP', 'Nickel on passing downs']] },
  { unit: 'st', title: 'Special teams', rows: [['K', 'Kicker'], ['P', 'Punter'], ['KR', 'Kick returner'], ['PRET', 'Punt returner']] },
  { unit: 'st', title: 'Special teams units', pkg: true, rows: [['KO', 'Kickoff coverage'], ['KRU', 'Kick return blockers'], ['PU', 'Punt team (first two are the gunners)'], ['PRU', 'Punt return (first two hold up the gunners)']] },
];
const CHART_DEPTH = { RB: 5, RB3D: 3, RBSY: 3, Y: 4, H: 4, Y2: 4, FB: 3, MLB: 5, WLB: 5, SAM: 5, FS: 4, SS: 4, NCB: 4, DIME: 4, NOSE: 4, T3: 4, WE: 4, SE: 4, WOLB: 4, SOLB: 4, DT: 4, WEDGE: 4, SEDGE: 4, CB: 5, WLBP: 2, NCBP: 2, RUSHE: 3, RUSHI: 3, RB3D: 2, RBSY: 2, Y3D: 2, K: 1, P: 1, KR: 2, PRET: 2, KO: 10, KRU: 10, PU: 10, PRU: 10 };
const ROT_KEYS = new Set(['RB', 'X', 'Z', 'SLOT', 'Y', 'H', 'NOSE', 'T3', 'WE', 'SE', 'WOLB', 'SOLB', 'DT', 'WEDGE', 'SEDGE', 'MLB', 'WLB', 'CB', 'NCB', 'FS', 'SS']);
// How much of a spot's work goes to the next man up: [least, usual, most]. Your setting moves inside the band and no further:
// nobody plays every snap on a defensive line, no back carries a whole offense, and a starting corner does not sit a third of the game.
const ROT_BAND = {
  RB: [0.2, 0.35, 0.5], X: [0, 0.03, 0.15], Z: [0, 0.03, 0.15], SLOT: [0, 0.06, 0.25], Y: [0, 0.08, 0.3], H: [0, 0.08, 0.3],
  WEDGE: [0.1, 0.2, 0.4], SEDGE: [0.1, 0.2, 0.4], WOLB: [0.1, 0.2, 0.4], SOLB: [0.1, 0.2, 0.4], WE: [0.15, 0.25, 0.45], SE: [0.15, 0.25, 0.45], T3: [0.15, 0.25, 0.45], DT: [0.15, 0.25, 0.45], NOSE: [0.15, 0.25, 0.5],
  MLB: [0, 0, 0.1], WLB: [0, 0, 0.2], CB: [0, 0, 0.1], NCB: [0, 0, 0.2], FS: [0, 0, 0.08], SS: [0, 0, 0.1],
};
function rotOf(c, key) { const b = ROT_BAND[key]; if (!b) return 0; const v = c && c.rot && c.rot[key] !== undefined ? c.rot[key] : b[1]; return clamp(v, b[0], b[2]); }
// the choices offered at a spot: the ends of its band, the usual share, and a step in between
function rotOpts(key) {
  const b = ROT_BAND[key]; if (!b) return [];
  const r = v => Math.round(v * 100) / 100, vals = [...new Set([b[0], b[1], r((b[1] + b[2]) / 2), b[2]].map(r))].sort((x, y) => x - y);
  const name = v => v === 0 ? 'Starter plays' : v === r(b[1]) ? 'Usual' : v < b[1] ? 'Lean on the starter' : v === r(b[2]) ? 'Heavy rotation' : 'Rotate more';
  return vals.map(v => [v, v === 0 ? name(v) : `${name(v)} (${Math.round(v * 100)}%)`]);
}

// ---------- the coaching staff's read: one rule for who plays where ----------
// The staff keeps players in their own rooms: a man from another room has to be clearly better to take the job (a lineman or a
// quarterback almost never moves, a tight end rarely; a corner and a safety trade places easily).
function staffGuard(p, spot) {
  const g = SPOTS[spot].g; if (p.spot === 'FB' && spot !== 'FB') return 14;
  if (g === p.pos) return 0;
  const db = q => q === 'CB' || q === 'S';
  if (db(p.pos) && db(g)) return 2; // a corner and a safety trade places easily
  let v = typeof GROUP_GUARD !== 'undefined' && GROUP_GUARD[g] ? GROUP_GUARD[g] : p.pos === 'DL' && g === 'LB' ? 4 : p.pos === 'LB' && g === 'DL' ? (p.spot === 'SAM' ? 4 : 8) : 8; // a Sam backer rushes off the edge in plenty of fronts; a Mike or a Will needs to be clearly the better rusher
  if (g === 'LB' && db(p.pos)) v += 7; // a safety is not a linebacker because he grades out close
  if (db(g) && !db(p.pos)) v += 7;     // nor a linebacker a safety
  if (g === 'RB' && p.pos === 'WR') v += 16; // a receiver is the last resort in the backfield
  if (g === 'RB' && p.pos === 'TE') v += 8;
  return v;
}
function chartAx(key) { return RUSH_AX[key] !== undefined ? RUSH_AX[key] : null; }
// how the staff grades a man at one of its jobs (L: this week's lean toward the young, if any)
// a club gives its own high picks rope at a close call: it wants to see what it drafted (a first-rounder most, and less each year)
const DRAFT_ROPE = { 1: [2, 1], 2: [1, 0.5], 3: [0.5, 0] };
function draftRope(p, tid) { const d = p.draft; if (!d || d.tid !== tid || p.tid !== tid || p.exp > 1) return 0; const r = DRAFT_ROPE[d.round]; return r ? r[p.exp] || 0 : 0; }
function staffRead(p, tid, key, L, spot) {
  if (key === 'KR' || key === 'PRET') return returnScore(p);
  spot = spot || chartSpotFor(tid, key);
  const ax = chartAx(key), yb = (L && L.lean ? youthBoost(p, tid, L) : 0) + draftRope(p, tid), a = k => (p.a && p.a[k]) || 40;
  // the specialists' skills count for the men from that room (a passing-down back is a back who catches, not a receiver)
  const spec = key === 'RB3D' && p.pos === 'RB' ? ((a('hnd') + a('pbk') + a('rte')) / 3 - 60) * 0.9 : key === 'RBSY' && (p.pos === 'RB' || p.spot === 'FB') ? ((a('str') + a('bal')) / 2 - 70) * 1.6 : key === 'Y3D' && p.pos === 'TE' ? ((a('rte') + a('hnd')) / 2 - 60) * 0.6 : 0;
  const se = staffErr(p, tid); // the staff grades its own men as well as it knows them
  if (ax !== null) return lineSlotRating(p, ax) + (rushOf(p) - 60) * 0.35 - (p.pos === 'DL' ? 0 : p.pos === 'LB' ? 4 : 8) + yb + se; // the pass-down rushers
  // a seat on defense: how he grades where the coach lines that seat up, look by look
  const sg = CHART_UNIT(key) === 'def' && tid >= 0 ? seatGrade(p, T(tid), key) : null;
  if (sg !== null && LINE_SEATS.has(key)) return sg - (p.pos === 'DL' ? 0 : p.pos === 'LB' ? (STAND_SEATS.has(key) ? 0 : 4) : 8) + yb + se;
  return (sg !== null ? sg : slotRating(p, spot)) - staffGuard(p, spot) + spec + yb + se;
}
// the staff's chart, as the game uses it for a club the staff runs: rebuilt each week (and whenever the roster changes)
const STAFF_CHART = { key: null, m: {} };
function staffChart(tid) {
  const ro = rosterOf(tid), key = state.season + ':' + state.phase + ':' + (state.week || 0), sig = ro.length + ':' + ro.reduce((s, p) => s + p.id, 0) + ':' + ro.filter(p => onIR(p) || p.injury).map(p => p.id).join(',');
  if (STAFF_CHART.key !== key) { STAFF_CHART.key = key; STAFF_CHART.m = {}; }
  const hit = STAFF_CHART.m[tid]; if (hit && hit.sig === sig) return hit.c;
  const c = { lists: defaultChart(tid, true), auto: { off: false, def: false, st: true }, rot: {}, ov: {}, staff: true };
  STAFF_CHART.m[tid] = { sig, c }; return c;
}
// every job its own step, so the chart and the club's model always seat men in the same order
const PERS_KEYS = new Set(['FB', 'SLOT2', 'Y2', 'OL6']);
const CHART_PRI = { QB: 10, LT: 9, RT: 8.5, C: 8, LG: 7.6, RG: 7.5, RB: 7.2, X: 7.1, Z: 7, Y: 6.5, SLOT: 6, H: 5, FB: 4, SLOT2: 3.5, Y2: 3, OL6: 2.9,
  MLB: 9, WOLB: 8.9, WE: 8.8, WLB: 8.5, SE: 8.3, SOLB: 8.2, T3: 8.1, CB: 8, NOSE: 7.9, FS: 7.6, SS: 7.5, SAM: 6, WEDGE: 5.5, SEDGE: 5.4, DT: 5.3, NCB: 5, DIME: 4 };
// the staff's recommended chart (they know who's really better)
function defaultChart(tid, healthy) { // healthy: this week's chart for the game, the injured left off
  const ro = rosterOf(tid).filter(p => p.a && !onIR(p) && !(healthy && p.injury));
  const lists = {}, starters = { off: new Set(), def: new Set(), st: new Set(), sub: new Set() }, L = typeof youthLeanOf === 'function' ? youthLeanOf(tid) : null, YB = p => L && L.lean ? youthBoost(p, tid, L) : 0;
  let J = { n: {} }; try { J = defJobs(T(tid)); } catch (e) { J = { n: {} }; }
  // the staff seats its starters where they matter most first (the quarterback and the tackles, the corners and safeties before the
  // nickel and dime), so a sub-package job does not take a man the base defense needs; lists come out in the usual order
  for (const [sec, key] of CHART_SECTIONS.flatMap(sec => sec.rows.map(r => [sec, r[0]])).sort((a, b) => (CHART_PRI[b[1]] || 0) - (CHART_PRI[a[1]] || 0))) {
    const spot = chartSpotFor(tid, key), n = CHART_DEPTH[key] || 3;
    if (ST_UNIT[key]) { lists[key] = stStaffUnit(ro.filter(p => !p.injury), key, stStarters(ro)).map(p => p.id); continue; } // the staff's ten: the job each man does, less the risk to a starter
    const isRet = key === 'KR' || key === 'PRET';
    const ax = chartAx(key);
    if (sec.unit === 'def' && !sec.pkg && J.n && Object.keys(J.n).length && !J.n[key]) { lists[key] = []; continue; } // a seat his looks never use
    const ranked = ro.filter(p => SPOTS[p.spot].side === SPOTS[spot].side || isRet).map(p => [p, staffRead(p, tid, key, L, spot)])
      .sort((a, b) => b[1] - a[1]).map(x => x[0]);
    if (!ranked.length) { lists[key] = []; continue; }
    // starters are unique within a unit (packages may reuse anyone)
    // the pass-down rushers are simply the best men for it; the seats on the line are men, unique in base (the nickel's line may be the same men)
    if (ax !== null || key === 'WLBP' || key === 'NCBP') { lists[key] = key === 'WLBP' || key === 'NCBP' ? [] : ranked.slice(0, n).map(p => p.id); continue; }
    const need = key === 'CB' ? 2 : LINE_SEATS.has(key) ? Math.max(1, J.n[key] || 1) : 1, firsts = [], set = SUB_SEATS.has(key) ? starters.sub : starters[sec.unit];
    for (const p of ranked) { if (firsts.length >= need) break; if (sec.pkg || !set.has(p.id)) firsts.push(p); }
    if (!firsts.length) firsts.push(ranked[0]);
    if (!sec.pkg && !PERS_KEYS.has(key)) for (const p of firsts) set.add(p.id); // the personnel-only jobs (fullback, fourth receiver, third tight end, sixth lineman) never share the field, so they do not block each other
    lists[key] = [...firsts, ...ranked.filter(p => !firsts.includes(p))].slice(0, n).map(p => p.id);
  }
  return lists;
}
function returnScore(p) { if (!['RB', 'WRX', 'WRZ', 'SLOT', 'CB', 'NCB', 'FS', 'SS'].includes(p.spot)) return -1e9; return p.a.spd * 0.3 + p.a.bur * 0.2 + (p.a.elu || 30) * 0.25 + (p.a.vis || 30) * 0.15 + (p.a.bsec || 50) * 0.1 - (p.ovr >= 80 ? 6 : 0); }
// display names (chart keys stay stable for saves)
const CHART_NAME = { NCB: 'SLOT CB', DIME: 'SLOT CB2', RUSHE: 'EDGE RUSH', RUSHI: 'INT RUSH', IDL1: 'DT', IDL2: 'DT', EDGE1: 'EDGE', EDGE2: 'EDGE', CB1: 'CB', CB2: 'CB', RB3D: '3RD-DOWN RB', RBSY: 'SHORT-YD RB', Y3D: '3RD-DOWN TE', KR: 'KR', PRET: 'PR', KO: 'KO COVER', KRU: 'KO RETURN', PU: 'PUNT', PRU: 'PUNT RET', OL6: '6TH OL', SLOT2: 'WR4', Y2: 'TE3' };
const chartName = k => CHART_NAME[baseKey(k)] || baseKey(k);
// ---- the chart follows the scheme: which position a slot really is depends on the front you run ----
function teamFront(tid) { const t = T(tid); return t && typeof defTend === 'function' ? defTend(t).front : '4-3'; }
function chartSpotFor(tid, key0) {
  const key = baseKey(key0);
  if (LINE_SEATS.has(key)) { const t = tid >= 0 ? T(tid) : null, pl = t ? seatPlaces(t)[key] : null; if (pl && pl.length) return DEF_SLOT[pl[0].slot][0]; } // a 4-3 end is an edge, a 3-4 end a 5-technique
  return CHART_SPOT[key];
}
// ---- seats: where the coach lines each one up, look by look, and how a man grades there ----
// A seat's grade is his fit at each of its placements (rowFit), weighted by how often the coach is in that package and that look.
const PKG_W = { BASE: 0.35, NICKEL: 0.45, DIME: 0.15, GL: 0.05 };
const SEAT_CACHE = { st: null, v: -1, m: {} };
function seatPlaces(t) {
  if (SEAT_CACHE.st !== state || SEAT_CACHE.v !== TEND_VER) { SEAT_CACHE.st = state; SEAT_CACHE.v = TEND_VER; SEAT_CACHE.m = {}; }
  if (SEAT_CACHE.m[t.id]) return SEAT_CACHE.m[t.id];
  const out = {};
  for (const L of defLookList(t)) for (const [name, slot, x, depth] of packageLayout(L.front, L.pkg, lookTOf(L))) {
    const k = defRoleKey(name, slot, x, depth, L.front, L.pkg); (out[k] = out[k] || []).push({ L, name, slot, x, depth, w: (PKG_W[L.pkg] || 0.1) * (L.share === undefined ? 1 : L.share), seat: seatKey(name, L.front, L.pkg) }); }
  return (SEAT_CACHE.m[t.id] = out);
}
function seatGrade(p, t, key) {
  const pl = t ? seatPlaces(t)[key] : null; if (!pl || !pl.length) return null;
  const high = defTend(t).high; let s = 0, n = 0;
  for (const q of pl) { s += q.w * rowFit(p, q.slot, q.x, q.depth, q.seat, high); n += q.w; }
  return n ? s / n : null;
}
// the views of a depth chart: every look the play caller carries on defense, every personnel grouping on offense
function defLookList(t) {
  const dt = defTend(t), lib = dt.pk && dt.pk.lib, fr = (dt.pk && dt.pk.fr) || {}, fam = dt.front === '3-4' || dt.front === 'Tite' ? 'odd' : 'even';
  const base = (lib && lib.fam === fam ? lib.base : [[LOOK_HOME[dt.front] || 'Over', 1]]).filter(x => LOOKS[fam][x[0]] && !LOOKS[fam][x[0]].fr), sub = (lib ? lib.sub : [['Even', 1]]).filter(x => LOOKS.sub[x[0]]);
  const out = [], keep = clamp(1 - (fr.BEAR || 0) - (fr.UNDER || 0), 0.2, 1); // Under and Bear take their share of his base snaps
  for (const [k, w] of base) out.push({ id: 'BASE|' + k, pkg: 'BASE', front: dt.front, fam, look: k, label: k, group: dt.front + ' base', share: round2(w * keep) });
  for (const k of ['Under', 'Bear']) if (fr[k.toUpperCase()]) out.push({ id: 'BASE|' + k, pkg: 'BASE', front: dt.front, fam, look: k, label: k, group: dt.front + ' base', share: fr[k.toUpperCase()] });
  for (const [k, w] of sub) out.push({ id: 'NICKEL|' + k, pkg: 'NICKEL', front: dt.front, fam: 'sub', look: k, label: k, group: 'Nickel', share: w });
  out.push({ id: 'DIME|' + sub[0][0], pkg: 'DIME', front: dt.front, fam: 'sub', look: sub[0][0], label: 'Dime', group: 'Other' });
  out.push({ id: 'GL|', pkg: 'GL', front: dt.front, look: '', label: 'Goal line', group: 'Other' });
  return out;
}
function defLookOf(t, vid) { const l = defLookList(t); return l.find(x => x.id === vid) || l[0]; }
function lookTOf(L) { return L.look && LOOKS[L.fam] && LOOKS[L.fam][L.look] ? { t: LOOKS[L.fam][L.look].t, n: L.look } : null; }
function dcViews(t, tab) {
  if (tab === 'off') { const pers = offTend(t).pers, tot = Object.values(pers).reduce((a, b) => a + b, 0) || 1;
    const ks = Object.keys(PERSONNEL).sort((a, b) => (pers[b] || 0) - (pers[a] || 0));
    return ks.map(k => ({ id: k, label: k === 'JUMBO' ? 'Jumbo' : k + ' personnel', share: (pers[k] || 0) / tot })); }
  return defLookList(t);
}
// every job the caller's looks ask for, and how many men play it at once at most
function defJobs(t) {
  const n = {}, where = {};
  for (const L of defLookList(t)) { const c = {}; for (const [name, type, x, depth] of packageLayout(L.front, L.pkg, lookTOf(L))) { const k = defRoleKey(name, type, x, depth, L.front, L.pkg); c[k] = (c[k] || 0) + 1; }
    for (const k in c) { n[k] = Math.max(n[k] || 0, c[k]); (where[k] = where[k] || []).push(L.group === 'Other' ? L.label : L.label + (L.pkg === 'BASE' ? '' : ' nickel')); } }
  return { n, where };
}
const OFF_BOX = { X: [1, 1], OL6: [2, 1], LT: [3, 1], LG: [4, 1], C: [5, 1], RG: [6, 1], RT: [7, 1], Y: [8, 1], Z: [9, 1], SLOT: [2, 2], H: [2, 2], QB: [5, 2], SLOT2: [8, 2], Y2: [8, 2], FB: [5, 3], RB: [5, 4] };
const OFF_HOME = { H: '12', FB: '21', SLOT2: '10', Y2: '13', OL6: 'JUMBO' }, DEF_HOME = { NCB: 'NICKEL', DIME: 'DIME', BIGN: 'BIGN' };
function homeView(tab, key) { return tab === 'off' ? OFF_HOME[key] || '11' : DEF_HOME[key] || 'BASE'; }
// where everyone lines up in a view: [{ key, name, spot, col, row, label }]
const JOB_SHORT = { NOSE: 'NOSE', T3: '3-TECH', WE: 'W END', SE: 'S END', WOLB: 'W OLB', SOLB: 'S OLB', DT: 'DT', WEDGE: 'W EDGE', SEDGE: 'S EDGE', SHADE: 'SHADE', END: 'END', WIDE: 'WIDE', OLB: 'EDGE', MLB: 'MIKE', WLB: 'WILL', SAM: 'SAM', CB: 'CB', NCB: 'NICKEL', DIME: 'DIME', FS: 'FS', SS: 'SS', RUSHE: 'RUSH', RUSHI: 'RUSH', WLBP: 'WILL', NCBP: 'NICKEL' };
function dcLayout(t, tab, vid0, pass) { // on offense a view is a grouping ('11') or one of its formations ('11|Bunch')
  const vid = tab === 'off' ? vid0.split('|')[0] : vid0;
  if (tab === 'off') { const c = t.dch, own = c && !c.auto.off, oneTE = PERSONNEL[vid].includes('Y') && !PERSONNEL[vid].includes('H');
    // on a passing down or in short yardage the package job has the spot, if you have named one
    const jobOf = s => !own ? s : s === 'RB' ? (pass === 'pass' && hasList(c, 'RB3D') ? 'RB3D' : pass === 'short' && hasList(c, 'RBSY') ? 'RBSY' : s) : s === 'Y' && pass === 'pass' && oneTE && hasList(c, 'Y3D') ? 'Y3D' : s;
    return ['QB', ...OL_SLOTS, ...PERSONNEL[vid]].map(s => ({ key: jobOf(s), name: s, spot: OFF_SLOT[s][0], type: s, col: OFF_BOX[s][0], row: OFF_BOX[s][1], label: chartName(jobOf(s)) })); }
  const L = defLookOf(t, vid), c = t.dch;
  const rows = packageLayout(L.front, L.pkg, lookTOf(L)).map(([name, type, x, depth]) => {
    let key = defRoleKey(name, type, x, depth, L.front, L.pkg); const pk = pass ? defPassKey(name, type) : null;
    if (pk && (!c || c.auto.def || hasList(c, pk))) key = pk; // on a passing down the pass-down job has him, if one is named
    return { name, type, x, depth, key, baseKey: defRoleKey(name, type, x, depth, L.front, L.pkg), passKey: pk, spot: chartSpotFor(t.id, key), label: JOB_SHORT[key] || key, tech: depth < ON_LINE || (depth < 2 && Math.abs(x) >= 2.4) ? techOf(x) : '',
      row: depth === 0 ? 4 : DEF_SLOT[type][1] === 'LB' ? 3 : type === 'FS' || type === 'SS' ? 1 : 2 }; });
  for (const r of [1, 2, 3, 4]) { const used = new Set(); for (const b of rows.filter(x => x.row === r).sort((a, b) => a.x - b.x)) { let c2 = clamp(Math.round(5 + b.x * 1.05), 1, 9); while (used.has(c2) && c2 < 9) c2++; while (used.has(c2) && c2 > 1) c2--; used.add(c2); b.col = c2; } }
  return rows;
}
// who the engine would actually put out there in this view right now (your chart if you set one, the staff's read if not)
function dcLineup(tid, tab, vid, pass, without) {
  // 'without' previews the lineup if that man went down
  const gone = without ? P(without) : null, keepInj = gone ? gone.injury : null; if (gone) gone.injury = { weeks: 1, preview: true };
  try { return dcLineup0(tid, tab, vid, pass); } finally { if (gone) { if (keepInj) gone.injury = keepInj; else delete gone.injury; } }
}
function dcLineup0(tid, tab, vid, pass) {
  const short = tab === 'off' && pass === 'short', g = { tids: [tid, tid], side: [null, null], ps: {}, famPen: [0, 0], down: short ? 3 : 1, togo: short ? 1 : 10, ydl: 30, preview: true }; initSide(g, 0);
  const t = T(tid), L = tab === 'off' ? null : defLookOf(t, vid);
  const [pers, fm] = vid.split('|'), u = tab === 'off' ? offUnit(g, 0, pers, { passDown: pass === 'pass', fm }) : defUnit(g, 0, L.front, L.pkg, !!pass && (L.pkg === 'NICKEL' || L.pkg === 'DIME'), false, lookTOf(L));
  const m = {}, why = {}; for (const e of u) { m[e.name] = e.p; if (e.why) why[e.name] = e.why; } Object.defineProperty(m, '_why', { value: why }); return m;
}
// who plays on Sunday by your chart, and by the staff's for any unit you have left to them: everyone who starts somewhere (as many
// per job as it has spots), the four kicking units, the returners and the specialists, then the next man at each job. Anyone in
// none of that is not going to see the field, and is the first to sit when only 48 dress.
function chartDress(tid) {
  const t = T(tid), c = t && t.dch; if (!c || (typeof isAI === 'function' && isAI(tid)) || (state.settings.autoUser && tid === state.userTid)) return null;
  const keep = new Set(), core = new Set(), J = defJobs(t), sat = satSet(tid), staff = staffChart(tid).lists;
  // only men who can play this week hold a place: a hurt, sitting or departed man listed above someone does not use up his
  const ok = id => { const p = P(id); return !!p && p.tid === tid && !p.injury && !onIR(p) && !(sat && sat.has(id)); }, jobs = [];
  for (const k of new Set([...Object.keys(c.lists), ...Object.keys(staff)])) { if (k.includes(':')) continue; const u = CHART_UNIT(k), l = ((c.auto[u] ? staff[k] : c.lists[k]) || []).filter(ok);
    if (u === 'st') { l.slice(0, ST_UNIT[k] ? 10 : k === 'KR' ? 2 : 1).forEach(id => core.add(id)); continue; }
    jobs.push([k, u === 'def' ? (J.n[k] || (k === 'RUSHE' || k === 'RUSHI' ? 2 : 1)) : 1, l]); }
  // a man who starts at another job plays there, so he does not take the place of this job's next man either
  const starts = {}; for (const [k, n, l] of jobs) l.slice(0, n).forEach(id => (starts[id] = starts[id] || new Set()).add(k));
  for (const [k, n, l] of jobs) { let left = n + 1; for (const id of l) { if (left <= 0) break; keep.add(id); if (!starts[id] || starts[id].has(k)) left--; } }
  for (const id in starts) core.add(+id);
  for (const k in c.ov || {}) core.add(c.ov[k]);
  for (const id of core) keep.add(id);
  keep.core = core; // the men who play, ahead of the next men if not everyone fits in 48
  return keep;
}
// the side of the ball a one-look placement belongs to
const ovSide = k => PERSONNEL[k.split(/[|:]/)[0]] ? 'off' : 'def';
// the one-look placement in force at a spot of a view, if any (b: a row of dcLayout)
function subKeyAt(t, tab, vid, pass, b) {
  const c = t.dch; if (!c || c.auto[tab]) return null;
  if (tab === 'off') { const [pers, fm] = vid.split('|'), one = PERSONNEL[pers].includes('Y') && !PERSONNEL[pers].includes('H');
    return offSubKey(c, pers, fm, b.name, b.name === 'RB' ? (pass === 'pass' ? 'RB3D' : pass === 'short' ? 'RBSY' : null) : b.name === 'Y' && one && pass === 'pass' ? 'Y3D' : null); }
  const L = defLookOf(t, vid); return defSubKey(c, L.front, L.pkg, lookTOf(L), !!pass && (L.pkg === 'NICKEL' || L.pkg === 'DIME'), b.name, b.type);
}
// Put a man at a spot in one look, for the job named. Where your order already has him there, there is nothing to keep. mates: the
// job's other spots in the look. The man he replaces is the one who comes off, so anyone who would slide over to cover is held where he is.
function setFormSub(tid, tab, vid, pass, job, name, pid, mates = []) {
  const t = T(tid), c = ensureChart(tid); if (c.auto[tab]) setChartAuto(tid, tab, false); // your sub, your side: it starts from the staff's chart as it stands
  const a = (tab === 'off' ? vid : ovKeyFor(t, tab, vid, pass)) + ':', k = a + (['RB3D', 'RBSY', 'Y3D'].includes(job) ? job : name), was = dcLineup(tid, tab, vid, pass);
  for (const o in c.ov) if (o.startsWith(a) && c.ov[o] === pid) delete c.ov[o]; // one spot for him in a look
  delete c.ov[k]; const now = dcLineup(tid, tab, vid, pass)[name]; if (!now || now.id !== pid) c.ov[k] = pid;
  const is = dcLineup(tid, tab, vid, pass); for (const m of mates) if (was[m] && was[m].a && was[m].id !== pid && is[m] !== was[m]) c.ov[a + m] = was[m].id;
}
// the lineup as it would be without some of the one-look placements
function lineupWithout(tid, tab, vid, pass, keys) {
  const c = T(tid).dch, ov = c && c.ov; if (!ov || !keys.length) return dcLineup(tid, tab, vid, pass);
  c.ov = Object.fromEntries(Object.entries(ov).filter(([k]) => !keys.includes(k))); try { return dcLineup(tid, tab, vid, pass); } finally { c.ov = ov; }
}
function ovKeyFor(t, tab, vid, pass) { if (tab === 'off') return vid; const L = defLookOf(t, vid); return defLookKey(L.front, L.pkg, lookTOf(L), !!pass && (L.pkg === 'NICKEL' || L.pkg === 'DIME')); }
function setOverride(tid, tab, vid, pass, name, pid) {
  const c = ensureChart(tid); if (c.auto[tab]) setChartAuto(tid, tab, false);
  c.ov = c.ov || {}; const k = ovKeyFor(T(tid), tab, vid, pass) + ':' + name;
  if (pid) { for (const o in c.ov) if (o !== k && o.startsWith(ovKeyFor(T(tid), tab, vid, pass) + ':') && c.ov[o] === pid) delete c.ov[o]; c.ov[k] = pid; } else delete c.ov[k];
}
function ensureChart(tid) {
  const t = T(tid);
  if (!t.dch) t.dch = { auto: { off: true, def: true, st: true }, lists: defaultChart(tid), rot: {}, ov: {}, jv: 4 }; // a spot with no setting plays its usual rotation
  const c = t.dch;
  // older saves: the defense was a list per position per package, the offense a list per position per grouping. Now each side is a set of jobs
  // filled once, with overrides for single looks. The old order carries over; a starter who differed in one grouping becomes an override there.
  if (!(c.jv >= 2)) {
    const L = c.lists, uniq = a => [...new Set(a)], zip = (a, b) => { const o = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i] !== undefined) o.push(a[i]); if (b[i] !== undefined) o.push(b[i]); } return uniq(o); };
    // when you ran the old chart, the order you kept lived in the per-package lists; the plain list could be long out of date
    const VO = ['BASE', 'NICKEL', 'BIGN', 'DIME', 'GL', 'UNDER', 'BEAR'], here = new Set(rosterOf(tid).map(p => p.id));
    const def = defaultChart(tid), old = k => uniq([...VO.flatMap(v => L[v + ':' + k] || []), ...(L[k] || [])]).filter(id => here.has(id));
    for (const k of ['MLB', 'WLB', 'SAM', 'NCB', 'DIME', 'FS', 'SS']) { const o = old(k); if (o.length) L[k] = o.slice(0, 3); }
    const edges = zip(old('EDGE1'), old('EDGE2')), ins = zip(old('IDL1'), old('IDL2')), cbs = zip(old('CB1'), old('CB2'));
    c.ov = c.ov || {};
    for (const k of Object.keys(L)) { const i = k.indexOf(':'); if (i < 0) continue; const vid = k.slice(0, i), key = k.slice(i + 1);
      if (CHART_UNIT(key) === 'off' && PERSONNEL[vid] && L[k].length && L[key] && L[k][0] !== L[key][0] && !c.auto.off) c.ov[vid + ':' + key] = L[k][0];
      delete L[k]; }
    if (edges.length) { L.WIDE = uniq([...edges, ...(def.WIDE || [])]).slice(0, 4); L.OLB = L.WIDE.slice(); }
    if (ins.length) { L.T3 = uniq([...ins, ...(def.T3 || [])]).slice(0, 4); L.END = uniq([...ins, ...(def.END || [])]).slice(0, 4); L.SHADE = uniq([...old('NT'), ...ins, ...(def.SHADE || [])]).slice(0, 3); }
    if (old('NT').length) L.NOSE = uniq([...old('NT'), ...(def.NOSE || [])]).slice(0, 3);
    if (cbs.length) L.CB = uniq([...cbs, ...(def.CB || [])]).slice(0, 4);
    for (const k of ['EDGE1', 'EDGE2', 'IDL1', 'IDL2', 'NT', 'CB1', 'CB2', 'BIGN', 'RUSH']) delete L[k];
    for (const k in def) if (L[k] === undefined) L[k] = def[k];
    for (const k of ['EDGE1', 'EDGE2', 'IDL1', 'IDL2', 'CB1', 'CB2']) if (c.rot && c.rot[k] !== undefined) delete c.rot[k];
    delete c.vl; c.jv = 3;
  }
  // a chart converted before that fix can have a job left empty: the staff's order fills it once
  if (c.jv === 2) { const def = defaultChart(tid), here = new Set(rosterOf(tid).map(p => p.id)); for (const k in def) if (CHART_UNIT(k) !== 'st' && !['WLBP', 'NCBP', 'RUSHE', 'RUSHI', 'RB3D', 'RBSY', 'Y3D'].includes(k) && !(c.lists[k] || []).some(id => here.has(id))) c.lists[k] = def[k]; c.jv = 3; }
  // the line's jobs became seats (DESIGN section 74): each old stretch of the line seeds the seats that sit on it, your order kept;
  // overrides set for the old Under and Bear fronts are dropped (they are looks of the base men now)
  if (c.jv === 3) {
    const L = c.lists, odd = isOddFront(teamFront(tid)), here = new Set(rosterOf(tid).map(p => p.id)), uniq = a => [...new Set(a)].filter(id => here.has(id));
    const two = (a, i) => uniq(i && a.length > 1 ? [a[1], a[0], ...a.slice(2)] : a), ends = odd ? (L.END || []) : (L.WIDE || []), wide = L.WIDE || [], olb = L.OLB || [];
    const seed = { WE: two(ends, 0), SE: two(ends, 1), WOLB: two(olb, 0), SOLB: two(olb, 1), DT: uniq([...(L.T3 || []), ...(L.SHADE || [])]), WEDGE: two(wide, 0), SEDGE: two(wide, 1) };
    const was = { WE: odd ? 'END' : 'WIDE', SE: odd ? 'END' : 'WIDE', WOLB: 'OLB', SOLB: 'OLB', DT: 'T3', WEDGE: 'WIDE', SEDGE: 'WIDE' };
    if (!c.auto.def) { const def = defaultChart(tid); for (const k in seed) if (!(L[k] || []).length) L[k] = seed[k].length ? seed[k].slice(0, 4) : (def[k] || []); for (const k of ['NOSE', 'T3']) if (!(L[k] || []).length) L[k] = def[k] || [];
      // the old jobs overlapped; seats in base are different men: each seat's first man is the first one not already first at another
      const used = new Set(); for (const k of odd ? ['WOLB', 'SOLB', 'WE', 'SE', 'NOSE'] : ['WE', 'SE', 'T3', 'NOSE']) { const l = L[k] || [], i = l.findIndex(id => !used.has(id)); if (i > 0) l.unshift(l.splice(i, 1)[0]); if (i >= 0) used.add(l[0]); } }
    if (c.rot) for (const k in was) if (c.rot[was[k]] !== undefined && c.rot[k] === undefined) c.rot[k] = c.rot[was[k]];
    for (const k of ['SHADE', 'END', 'WIDE', 'OLB']) { delete L[k]; if (c.rot) delete c.rot[k]; }
    for (const k in c.ov || {}) if (k.startsWith('BEAR|') || k.startsWith('UNDER|')) delete c.ov[k];
    c.jv = 4;
  }
  if (!c.ov) c.ov = {};
  return c;
}
// units on auto are refreshed from the staff; manual units drop players who left
function refreshChart(tid) {
  const c = ensureChart(tid), def = defaultChart(tid);
  const mine = new Set([...rosterOf(tid), ...pendingElev(tid)].map(p => p.id)); // a squad man marked to come up keeps the place you gave him
  for (const sec of CHART_SECTIONS) for (const [key] of sec.rows) {
    if (c.auto[sec.unit]) c.lists[key] = def[key] || [];
    else c.lists[key] = (c.lists[key] || []).filter(id => mine.has(id));
  }
  for (const k in c.ov) if (!mine.has(c.ov[k])) delete c.ov[k];
}
// how many men a job's order can hold: five for any position, ten for a special teams unit
// room for three full units at every job: a job with two men on the field holds six
function chartMax(key, tid) { const k = baseKey(key), base = Math.max(CHART_DEPTH[k] || 5, 5); if (tid === undefined || CHART_UNIT(k) !== 'def' || ST_UNIT[k]) return base; let n = 1; try { n = defJobs(T(tid)).n[k] || (k === 'RUSHE' || k === 'RUSHI' ? 2 : 1); } catch (e) { n = 1; } return Math.max(base, 3 * n); }
function setChart(tid, key, i, pid) {
  const c = ensureChart(tid), unit = CHART_UNIT(key);
  if (c.auto[unit]) setChartAuto(tid, unit, false); // taking control starts from the staff's chart as it stands
  const list = (c.lists[key] || []).slice();
  if (pid) { const j = list.indexOf(pid); if (j >= 0) list.splice(j, 1); list.splice(Math.min(i, list.length), 0, pid); }
  else list.splice(i, 1);
  c.lists[key] = list.slice(0, chartMax(key, tid));
}
// a position only a specialist can play: nobody lands there by accident
function chartBlocked(tid, key, pid) {
  const k = baseKey(key), p = P(pid);
  if (!p || !['QB', 'K', 'P'].includes(k)) return null;
  return comfortOf(p, CHART_SPOT[k]) > 0 ? null : `${pname(p)} has never played ${SPOTS[CHART_SPOT[k]].l}.`;
}
const CHART_TABS = { off: 'off', def: 'def' };
function ensureViewLists() {}
function setChartAuto(tid, unit, on) {
  const c = ensureChart(tid);
  if (on) { for (const k in c.ov) if (ovSide(k) === unit) delete c.ov[k]; c.auto[unit] = true; refreshChart(tid); }
  else { c.auto[unit] = true; refreshChart(tid); c.auto[unit] = false; } // start from the staff's chart as it stands
}
// what is wrong with the charts you run: a job the system needs that nobody is listed at
const OFF_NEED = ['QB', 'RB', 'X', 'Z', 'SLOT', 'Y', 'LT', 'LG', 'C', 'RG', 'RT'];
function chartProblems(tid) {
  const t = T(tid), c = t.dch, out = [];
  if (!c || isAI(tid)) return out;
  const has = k => (c.lists[k] || []).some(id => P(id) && P(id).tid === tid), label = k => (CHART_SECTIONS.map(s => s.rows.find(r => r[0] === k)).find(Boolean) || [k, k])[1];
  if (!c.auto.off) for (const k of OFF_NEED) if (!has(k)) out.push({ tab: 'off', key: k, text: `Nobody at ${label(k).toLowerCase()}` });
  if (!c.auto.def) { const J = defJobs(t); for (const k in J.n) { const n = (c.lists[k] || []).filter(id => P(id) && P(id).tid === tid).length; if (n < J.n[k]) out.push({ tab: 'def', key: k, text: n ? `${label(k)} needs ${J.n[k]} men, has ${n}` : `Nobody at ${label(k).toLowerCase()}` }); } }
  return out;
}
// spots a player is listed at (other than his primary): where he cross-trains in camp
function userDepthSpots(p) {
  const c = T(p.tid).dch;
  if (!c) return [];
  // (listed anywhere in any grouping counts as practice time at that spot; the kicking units are not a position and teach none)
  const out = new Set();
  for (const key in c.lists) if (CHART_UNIT(key) !== 'st' && !c.auto[CHART_UNIT(key)] && c.lists[key].includes(p.id)) { const s = chartSpotFor(p.tid, key); if (s !== p.spot && comfortOf(p, s) < 100) out.add(s); }
  return [...out];
}
// The kicking units once counted as practice at the position each is filed under (kick and punt coverage at safety, punt return at
// corner, kick return at the move tight end, the returners at running back), so men who only covered kicks became "comfortable"
// there. Take that back from your men (and anyone who has played for you): not his own spot or one next to it, not a secondary spot
// for a defensive back, not where you are cross-training him or list him on offense or defense, and not where he has real game snaps.
function cleanSTComfort(st) {
  const u = st.userTid; if (u == null || u < 0) return 0;
  const t = st.teams.find(x => x.id === u), c = t && t.dch, listed = {}, DB = new Set(['CB', 'NCB', 'FS', 'SS']);
  if (c && c.lists) for (const key in c.lists) { if (CHART_UNIT(key) === 'st') continue; const s = CHART_SPOT[baseKey(key)]; if (s) for (const id of c.lists[key]) (listed[id] = listed[id] || new Set()).add(s); }
  let n = 0;
  for (const id in st.players) { const p = st.players[id]; if (!p || !p.cf || !p.a) continue;
    if (!(p.tid === u || (p.tid === -3 && p.psTid === u) || (p.career || []).some(x => x.tid === u))) continue;
    let changed = false;
    for (const s of ['SS', 'CB', 'TEH', 'RB']) {
      if (!p.cf[s] || s === p.spot || (SPOT_NEIGHBORS[p.spot] || []).includes(s) || (DB.has(p.spot) && DB.has(s)) || p.xt === s || (listed[p.id] && listed[p.id].has(s)) || (p.spSeason && (p.spSeason[s] || 0) >= 20)) continue;
      delete p.cf[s]; changed = true; n++;
    }
    if (changed) updateRatings(p);
  }
  return n;
}
// weekly practice reps for players listed away from their natural spot
function practiceReps(tid) {
  const c = T(tid).dch;
  if (!c) return;
  for (const p of rosterOf(tid)) {
    if (!p.a || p.injury) continue;
    const spots = userDepthSpots(p);
    if (!spots.length) continue;
    const L = learnRate(p);
    let changed = false;
    for (const s of spots) if (learnSpot(p, s, 1.4 * L / spots.length)) { changed = true; addNews(`${pname(p)} is now ${comfortLabel(comfortOf(p, s)).toLowerCase()} at ${SPOTS[s].l} after practice reps.`, [tid], 'prog'); }
    if (changed) updateRatings(p);
  }
}

// =====================================================================
//  PRACTICE · PLAYBOOK KNOWLEDGE · CHARACTER
//  Every week each position room practices, and every man gets a score for it, against his own standard: talent is not in it, so a
//  backup can have a great week. It comes from his Discipline, how well the head coach runs practice, whether the room has a
//  veteran who sets the tone, and whether he knows the playbook (a new man is behind until he does). Consistency raises his floor.
//  A good week is a small edge on game day, a bad one a small drag, and the score feeds his growth (develop.js).
//  Playbook knowledge (0-100) is learned through reps. Calls have a complexity; a player who does not know a call
//  loses the snap to someone who does when possible, and risks a bust when he has to play it anyway.
// =====================================================================
const PRAC_ROOMS = [['O', 'Offense', ['QB', 'RB', 'WR', 'TE', 'OL']], ['D', 'Defense', ['DL', 'LB', 'CB', 'S']]];
const PRAC_SIDE = { QB: 'O', RB: 'O', WR: 'O', TE: 'O', OL: 'O', DL: 'D', LB: 'D', CB: 'D', S: 'D' };
const ROOM_NAME = { QB: 'Quarterbacks', RB: 'Running backs', WR: 'Receivers', TE: 'Tight ends', OL: 'Offensive line', DL: 'Defensive line', LB: 'Linebackers', CB: 'Cornerbacks', S: 'Safeties' };
const PB_RATE = { QB: 0.10, OL: 0.11, LB: 0.11, S: 0.11, TE: 0.12, WR: 0.14, CB: 0.14, RB: 0.15, DL: 0.15 }; // share of what is left that he learns in a week
const REPS_FIRST = { QB: 1, RB: 2, WR: 4, TE: 2, OL: 5, DL: 6, LB: 3, CB: 4, S: 3 };
const REPS_MULT = [1, 0.8, 0.6], REPS_NAME = ['First team', 'Second team', 'Scout team'];
// (a player from before the character rework keeps his discipline and leadership; his work ethic becomes his passion)
function ensureCharacter(p) {
  if (!p.h || p.h.pas !== undefined) return;
  const c = genCharacter(), h = p.h;
  if (h.work !== undefined) { c.pas = h.work; c.disc = h.disc; c.lead = h.lead; delete h.work; }
  Object.assign(h, c);
}
function pbOf(p) { return p.pb === undefined ? 96 : p.pb; }
function pbLabel(k) { return k >= 85 ? 'Full playbook' : k >= 68 ? 'Most of it' : k >= 50 ? 'Core calls' : k >= 35 ? 'Base package' : 'Just arrived'; }
// a new arrival: how much of this system does he walk in knowing?
function pbArrive(p, tid) {
  const side = PRAC_SIDE[p.pos], t = T(tid), from = p.pbTid;
  p.pbTid = tid;
  if (!side || !t) { p.pb = 100; return; }
  const inSeason = state.phase === 'REG' || state.phase === 'PLAYOFFS', was = from >= 0 && from !== tid ? T(from) : null;
  let v = (inSeason ? 26 : 36) + rand() * 8 + (p.exp >= 3 ? 6 : 0);
  if (was) v += 28 * bookLike(pkOverlap(pkVector(was, side), pkVector(t, side)), side); // he ran a playbook like this one at his last club
  p.pb = Math.round(clamp(v, 10, 100)); delete p.pbArch;
  delete p.xt; // a new club has its own plans for him
}
// a bigger book takes longer to learn: every look past a coach's home ones, and the more his line moves and his linebackers walk up
function libSize(lib) { return lib ? Math.max(0, lib.base.length + lib.sub.length - 2) * 0.05 + (lib.sl || 0) * 0.8 + (lib.mug || 0) * 0.8 : 0; }
function libLearn(tid) { const t = T(tid), pk = t ? teamDefPk(t) : null; return 1 / (1 + libSize(pk && pk.lib)); }
function pbLearn(p, reps, room, weeks) {
  if (!PB_RATE[p.pos] || pbOf(p) >= 100) return;
  ensureCharacter(p);
  const tid = p.tid >= 0 ? p.tid : p.psTid;
  const on = tid >= 0 && tid !== undefined, side = PRAC_SIDE[p.pos], pl = on ? installPlan(tid, side) : { lvl: 55, fast: 1, slow: 1 };
  const f = (0.72 + p.h.amb / 200 + (learnRate(p, true) - 1) * 0.4) * reps * (1 + room * 0.08) * (on ? sysLearn(tid, side) : 1);
  let k = pbOf(p);
  for (let i = 0; i < (weeks || 1); i++) k = Math.min(100, k + PB_RATE[p.pos] * Math.max(0.12, f * (k < pl.lvl ? pl.fast : pl.slow)) * (104 - k)); // the pace is his coordinator's
  p.pb = Math.min(100, Math.round(k * 10) / 10);
}
// a new coordinator with a new system: everyone on that side starts over (partly)
function systemChangeKnowledge() {
  for (const t of state.teams) {
    if (!t.sys) continue;
    for (const side of ['O', 'D']) {
      const cur = pkVector(t, side), prev = t.pkSnap && t.pkSnap[side];
      (t.pkSnap = t.pkSnap || {})[side] = cur;
      if (!prev) continue;
      const ov = pkOverlapSnap(prev, cur);
      if (ov >= 0.97) continue; // same book
      // players keep what carries over and relearn the rest; an adaptable man carries more of it over
      for (const p of [...rosterOf(t.id), ...psOf(t.id)]) if (PRAC_SIDE[p.pos] === side) { const o = 1 - (1 - ov) * clamp(1 + (55 - ((p.h && p.h.adapt) || 55)) / 100, 0.6, 1.4); p.pb = Math.round(clamp(pbOf(p) * (0.45 + 0.55 * o) + 10 * (1 - o), 10, 100)); }
      const added = Object.keys(cur).filter(k => !prev[k] && PK_NAME[k]).map(k => PK_NAME[k]);
      if (bookLike(ov, side) < 0.57) t.sys[side].yrs = -1; // a new system: less carries over than between two ordinary books (0.6 on a defense)
      if (t.id === state.userTid) addNews(bookLike(ov, side) < 0.57 ? `A new ${side === 'O' ? 'offense' : 'defense'} in ${t.region}: only about ${Math.round(ov * 100)}% of the old playbook carries over.` : `${t.region}'s ${side === 'O' ? 'offensive' : 'defensive'} playbook changed (${Math.round(ov * 100)}% carries over)${added.length ? ': new this year: ' + added.slice(0, 4).join(', ') : ''}.`, [t.id]);
    }
  }
}
// ---- reps order: yours to set, by position group ----
function repsOrder(tid, pos) {
  const t = T(tid), ro = rosterOf(tid).filter(p => p.pos === pos && !onIR(p));
  const saved = !isAI(tid) && t.reps && t.reps[pos] ? t.reps[pos] : [];
  const idx = id => { const i = saved.indexOf(id); return i < 0 ? 999 : i; };
  return ro.sort((a, b) => idx(a.id) - idx(b.id) || viewOvr(b, tid) - viewOvr(a, tid));
}
function moveReps(pid, dir) {
  const p = P(pid), t = T(state.userTid);
  if (!p || p.tid !== t.id) return;
  const order = repsOrder(t.id, p.pos).map(x => x.id), i = order.indexOf(pid), j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return;
  [order[i], order[j]] = [order[j], order[i]];
  (t.reps = t.reps || {})[p.pos] = order;
}
function repsTier(i, pos) { const n = REPS_FIRST[pos] || 1; return i < n ? 0 : i < n * 2 ? 1 : 2; }
// ---- the leaders of a room ----
// Leadership works two ways: whether the room works (Leadership and his Passion: practice, the offseason program) and
// whether it behaves (Leadership, held back by his Ego: tempers and cheap shots). A leader only lifts; a room without one
// is just the men in it. He has to be senior in the room to be heard. Effects are read against the league's average room.
const ROOM_AVG = { work: 0.48, temp: 2.85, dirty: 2.8 }; // the average room has a leader: about a third have none, a third a strong one
function workVoice(p) { return p.h.lead + (p.h.pas - 55) * 0.35; }
function condVoice(p) { return p.h.lead - (p.h.ego - 45) * 0.35; }
function voiceLift(v, p, medExp) { return clamp((v - 50) / 30, 0, 1.3) * clamp((p.exp - medExp + 3) / 5, 0, 1.3); }
function roomState(tid, pos) {
  const room = rosterOf(tid).filter(p => p.pos === pos && p.h);
  room.forEach(ensureCharacter);
  const exps = room.map(p => p.exp).sort((a, b) => a - b), med = exps.length ? exps[exps.length >> 1] : 0;
  const rank = f => room.map(p => ({ p, w: voiceLift(f(p), p, med) })).filter(v => v.w > 0.05).sort((a, b) => b.w - a.w);
  const work = rank(workVoice), calm = rank(condVoice);
  return { room, med, work, calm, tone: roomLift(work, null), calmTone: roomLift(calm, null) };
}
// the room's best voice and a little of the next one; a leader does not lead himself
function roomLift(vs, p) { const o = vs.filter(v => v.p !== p); return o.length ? Math.min(1.5, o[0].w + (o[1] ? o[1].w * 0.35 : 0)) : 0; }
function roomEffectOn(p, rs) { return roomLift(rs.work, p); }
function roomCalmOn(p, rs) { return roomLift(rs.calm, p); }
function pracGradeLabel(g) { return g >= 72 ? 'Great week' : g >= 59 ? 'Good week' : g >= 42 ? 'Solid' : g >= 30 ? 'Poor week' : 'Bad week'; }
// ---- cross-training: practice time at a second position ----
// Any spot on his side of the ball. Neighbouring jobs come quickest; a real position change takes most of a season
// per comfort level. The time comes out of his own work: a slightly worse week and slower playbook learning.
const XT_GROUPS = [['RB', 'FB', 'WRX', 'WRZ', 'SLOT', 'TEY', 'TEH'], ['LT', 'LG', 'C', 'RG', 'RT'], ['NT', 'DT', 'DE', 'EDGE', 'MLB', 'WLB'], ['MLB', 'WLB', 'CB', 'NCB', 'FS', 'SS']]; // a back can learn receiver; nobody is turning him into a tackle
function crossTrainSpots(p) { const ok = new Set(); for (const g of XT_GROUPS) if (g.includes(p.spot)) g.forEach(s => ok.add(s)); ok.delete(p.spot); return SPOT_KEYS.filter(s => ok.has(s)); }
function setCrossTrain(pid, spot) { const p = P(pid); if (!p) return; if (spot && crossTrainSpots(p).includes(spot)) p.xt = spot; else delete p.xt; }
function crossTrainRate(p, spot) { return (SPOT_NEIGHBORS[p.spot] || []).includes(spot) ? 1 : 0.7; }
function crossTrainWeek(p, weeks) {
  if (!p.xt || !p.a || p.injury) return;
  if (comfortOf(p, p.xt) >= 100) { delete p.xt; return; }
  ensureCharacter(p);
  const pts = 2.47 * learnRate(p) * crossTrainRate(p, p.xt) * clamp((p.xts || 0.3) / 0.3, 0.5, 3) * (weeks || 1) * (p.tid >= 0 ? teachMult(p.tid, p.pos) : 1);
  if (learnSpot(p, p.xt, pts)) {
    updateRatings(p);
    if (p.tid === state.userTid) addNews(`${pname(p)} is now ${comfortLabel(comfortOf(p, p.xt)).toLowerCase()} at ${SPOTS[p.xt].l} after cross-training.`, [p.tid], 'prog');
  }
  if (comfortOf(p, p.xt) >= 100) delete p.xt;
}
// what an ordinary week of his looks like: what his habits, his head coach and his room make of it
const PRAC = { base: 47, disc: 0.4, run: 0.25, lead: 7, pb: 0.35, noise: 10 };
function pracBase(p, rp, eff) { return PRAC.base + (p.h.disc - 56) * PRAC.disc + (rp - 53) * PRAC.run + eff * PRAC.lead + Math.min(0, pbOf(p) - 92) * PRAC.pb * 0.5; }
function practiceTeam(tid) {
  const rp = knob(C(T(tid).hc), 'prac'), wk = state.season * 100 + (state.phase === 'REG' ? state.week : 0);
  for (const pos in PRAC_SIDE) {
    const rs = roomState(tid, pos), order = repsOrder(tid, pos);
    const squad = psOf(tid).filter(p => p.pos === pos);
    for (const p of [...rs.room, ...squad]) {
      ensureCharacter(p);
      const onPS = p.tid === -3, i = order.indexOf(p), tier = onPS || i < 0 ? 2 : repsTier(i, pos), eff = roomEffectOn(p, rs) - ROOM_AVG.work;
      if (p.injury) { p.prac = { g: null, t: tier, wk, dnp: 1 }; pbLearn(p, 0.35, eff); continue; } // meetings only
      let noise = gauss(0, PRAC.noise);
      if (noise < 0) noise *= clamp(1.3 - p.h.cons / 90, 0.3, 1.25); // steady players rarely have a bad week
      const xt = p.xt && (p.tid === tid || (onPS && p.psTid === tid)) ? 1 : 0; // splitting his week between two jobs
      const g = clamp(pracBase(p, rp, eff) - xt * 3 + noise, 5, 99);
      p.prac = { g: Math.round(g), t: tier, wk };
      (p.pracH = p.pracH || []).push(Math.round(g)); if (p.pracH.length > 6) p.pracH.shift();
      p.pa = p.pa ? [p.pa[0] + g, p.pa[1] + 1] : [g, 1]; // what he has shown since the last checkpoint
      pbLearn(p, REPS_MULT[tier] * (xt ? 0.85 : 1), eff);
      if (xt) crossTrainWeek(p);
      if (p.tid === state.userTid || p.psTid === state.userTid) p.seenW = (p.seenW || 0) + 1; // your staff gets to know him
    }
  }
  ensureChem(); chemCamp(tid); chemWeek(tid); // a week together
}
function practiceWeekAll() { if (typeof staffLearnWeek === 'function') staffLearnWeek(); /* a week of practice: every staff sees its men a little better */ if (state.userTid >= 0 && !isAI(state.userTid) && typeof ensureReps === 'function') { ensureReps(); repsSyncWork(); } for (const t of state.teams) practiceTeam(t.id); }
// game day: the week of practice shows up as a small edge or drag; taking snaps without the reps costs a little
function pracBump(p) { return p.prac && p.prac.g !== null && p.prac.g !== undefined ? clamp((p.prac.g - 50) * 0.09, -3, 3) : 0; }
function repPenalty(p) { const t = p.prac ? p.prac.t : 0; return !t ? 0 : (p.pos === 'QB' ? 1.2 : p.pos === 'OL' ? 0.8 : 0.4) * (t >= 2 ? 1 : 0.6); }
// ---- call complexity: how much of the playbook a snap asks for ----
function offNeed(oc) {
  let n = 35;
  for (const t of ['PA', 'BOOT', 'RPO', 'MOTION']) if (oc.tags && oc.tags.has(t)) n += 10;
  n = Math.min(n, 60);
  n += { DEEP: 8, OPTION: 15, GADGET: 30, JET: 10, RBSCR: 10, WRSCR: 10, DRAW: 5 }[oc.type] || 0;
  n += (oc.trips ? 4 : 0) + (oc.bunch ? 8 : 0) + (oc.tight ? 3 : 0) + (oc.counter ? 8 : 0) + (oc.duo ? 4 : 0) + (oc.optrt ? 15 : 0) + (oc.maxp ? 4 : 0) + (oc.nohud ? 6 : 0);
  return Math.min(80, n);
}
function defNeed(dc) {
  let n = 35 + ({ BLITZ: 12, SIM: 25, THREE: 8, FZ: 22 }[dc.pres] || 0) + (dc.stunt ? 10 : 0) + ({ C2M: 10, C4: 10, C0: 5, T2: 12, C6: 18 }[dc.cov] || 0) + (dc.subRush ? 5 : 0) + (dc.disg ? 8 : 0) + (dc.special === 'Bear' ? 10 : dc.special === 'Under' ? 4 : 0) + (dc.bign ? 5 : 0) + (dc.changeup ? 6 : 0) + (dc.plan && dc.plan.slant ? 8 : 0) + (dc.mug ? 8 : 0);
  return Math.min(80, n);
}
// after the huddle breaks: anyone on the field who does not know this call may blow his assignment
// how much the position coach's Accountability cuts blown assignments and flags before the snap: about 1.2 under a poor one, 0.75 under a great one
function acctMult(tid, pos) { return clamp(1 + (53 - roomDisc(tid, pos)) * 0.009, 0.6, 1.4); }
function playbookBusts(g, units) {
  for (const e of units) {
    if (!e.p.a || !PRAC_SIDE[e.p.pos]) continue;
    const need = g.pbNeed[e.s], k = pbOf(e.p);
    if (k >= need) continue;
    if (rand() < (need - k) / 100 * 0.55 * (1.35 - (e.p.h && e.p.h.disc !== undefined ? (e.p.h.disc + e.p.h.int) / 2 : 55) / 100) * (e.p.tid >= 0 ? acctMult(e.p.tid, e.p.pos) : 1)) { e.bust = true; if (typeof avInc === 'function') avInc(g, e.p, 'bust'); }
  }
}
// your staff's read on a player's character: vague at first, sharper the longer he is in the building
const CHAR_LABELS = {
  pas: [[80, 'Tireless'], [64, 'Hard worker'], [45, 'Professional'], [30, 'Coasts'], [0, 'Poor habits']],
  disc: [[80, 'Assignment-sure'], [64, 'Disciplined'], [45, 'Sound'], [30, 'Freelances'], [0, 'Undisciplined']],
  lead: [[80, 'Captain'], [62, 'Leader'], [40, 'Lets his play talk'], [0, 'Keeps to himself']],
};
function charRead(p, k) {
  ensureCharacter(p);
  const w = p.seenW || 0;
  if (w < 2) return null; // not enough time around him yet
  const est = p.h[k] + hashGauss(p.id, 600 + k.charCodeAt(0), 3) * 20 * (1 - Math.min(1, w / 16));
  return (CHAR_LABELS[k].find(([min]) => est >= min) || CHAR_LABELS[k][CHAR_LABELS[k].length - 1])[1];
}
function charCls(l) { return ['Tireless', 'Hard worker', 'Assignment-sure', 'Disciplined', 'Captain', 'Leader'].includes(l) ? 'good' : ['Coasts', 'Poor habits', 'Freelances', 'Undisciplined'].includes(l) ? 'bad' : ''; }
