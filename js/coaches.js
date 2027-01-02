'use strict';
// =====================================================================
//  Coaches: staffs, knobs, tendencies, archetypes, development, wear
//  See docs/DESIGN.md §6
// =====================================================================
const COACH_ROLES = ['HC', 'OC', 'DC', 'STC', 'SC'];
const ROLE_LABEL = { HC: 'Head Coach', OC: 'Offensive Coordinator', DC: 'Defensive Coordinator', STC: 'Special Teams Coordinator', SC: 'Strength & Conditioning' };
const ROLE_SHORT = { HC: 'HC', OC: 'OC', DC: 'DC', STC: 'ST', SC: 'S&C' };
// What each coach is rated on. One job per rating (DESIGN section 82). No rating makes plays: the playbook is the collection each man brings.
const KNOBS = {
  HC: ['gm', 'tb', 'prac', 'dis'],
  OC: ['know', 'camp', 'plan'],
  DC: ['know', 'camp', 'plan'],
  STC: ['cov', 'ret', 'kop', 'tech'],
  SC: ['dur', 'recov', 'cond', 'ath'],
};
const SPEC_KNOBS = ['film', 'adj', 'drl'], POS_KNOBS = ['dev', 'coh', 'acct']; // kept on the man himself (c.film ...), not in c.k
function asstKeys(c) { return SPEC_ROLES.includes(c.role) ? SPEC_KNOBS : POS_KNOBS; }
function asstAvg(c) { const v = asstKeys(c).map(k => c[k]).filter(x => typeof x === 'number'); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 50; }
// Play Calling belongs to whoever calls the plays. Every head coach and coordinator has it, but it is only known for a man who
// calls plays now, and remembered (as it was) for one who used to.
const CALL_KNOBS = ['pc'], CALLER_ROLES = ['HC', 'OC', 'DC'];
const KNOB_LABEL = {
  gm: 'Game Management', tb: 'Team Building', prac: 'Running Practice', dis: 'Discipline',
  know: 'Knowledge', camp: 'Running Camp', plan: 'Gameplanning', pc: 'Play Calling',
  film: 'Film Study', adj: 'Adjustments', drl: 'Running Drills',
  dev: 'Technique Coaching', coh: 'Unit Cohesion', acct: 'Accountability',
  cov: 'Coverage Units', ret: 'Return Units', kop: 'Kicking Operation', tech: 'Technique',
  dur: 'Durability', recov: 'Recovery', cond: 'Conditioning', ath: 'Athletic Development',
};
const KNOB_HELP = {
  gm: 'The clock, timeouts, fourth downs and two-point tries, and how much of what his staff spots in the first half reaches the players at halftime.',
  tb: 'How fast new players fit in with the men around them.', prac: 'How much the whole team gets out of a week of practice.', dis: 'Roughness, taunting and the other fouls that come from losing your head.',
  know: 'How fast his side of the ball grows mentally, and what he adds at halftime. He also covers for a head coach who is weak on game day.',
  camp: 'How ready his side is by the opener: the playbook, new positions and early-season rust. Late arrivals catch up faster too.',
  plan: 'How many of the opponent\'s core plays everybody on his side is ready for each week.',
  pc: 'The right call for the situation and the opponent, from the first snap to the last.',
  film: 'How many of the opponent\'s formations and looks players are ready for in his part of the game.', adj: 'How many problems he spots in his part of the game during the first half.', drl: 'Steady technical growth for everyone who uses his part of the game, starters and backups alike.',
  dev: 'Technical growth in the players he coaches.', coh: 'How far his room can get on the same page.', acct: 'Blown assignments and flags before the snap in his room.',
  cov: 'Kickoff and punt coverage.', ret: 'Blocking for your returners.', kop: 'Snap, hold and protection on kicks.', tech: 'Growth of your kicker and punter.',
  dur: 'How often players get hurt.', recov: 'How quickly injured players return.', cond: 'Stamina within a game and wear across a season.', ath: 'Speed, strength and burst in young players, and how long older players keep them.',
};
// Who teaches what (DESIGN section 82). Technical skills: the position coach, for everyone in his room, and the specialist, for
// the skills his part of the game uses. Mental skills: the coordinator. The body: the strength coach. Kicking: special teams.
const SPEC_SKILLS = {
  PGC: ['sacc', 'dacc', 'tor', 'rte', 'rel', 'hnd', 'cth', 'trk', 'pbk', 'ksl'], RGC: ['rbk', 'spc', 'elu', 'bal', 'bsec'],
  DPC: ['man', 'prs', 'bsk', 'hfi', 'rft'], DRC: ['shed', 'tkl', 'strp'],
};
const SPEC_SKILL_OF = {}; for (const r in SPEC_SKILLS) for (const a of SPEC_SKILLS[r]) SPEC_SKILL_OF[a] = r;

// ---------- traditions ----------
// What a coach draws his playbook from. No coach is one of these: see newMix below. The labels here are never shown for
// a coach; what a playbook is called is read off what is on it (offSheetLabel, defSheetLabel).
const OFF_ARCH = {
  WZ: { l: 'Wide Zone / Boot', t: { pers: { 11: 45, 12: 30, 21: 15, 13: 5, 22: 5 }, uc: 0.55, pass: 0.54, zone: 0.8, quick: 0.25, deep: 0.2, pa: 0.3, motion: 0.6, rpo: 0.05, boot: 0.12, screen: 0.06, trick: 0.03, qbRun: 0.03, rb1: 0.65 } },
  SPREAD: { l: 'Spread / Air Raid', t: { pers: { 11: 70, 10: 8, 12: 12, 13: 3 }, uc: 0.1, pass: 0.62, zone: 0.55, quick: 0.42, deep: 0.13, pa: 0.1, motion: 0.35, rpo: 0.25, boot: 0.03, screen: 0.12, trick: 0.03, qbRun: 0.06, rb1: 0.7 } },
  POWER: { l: 'Power / Gap', t: { pers: { 12: 35, 11: 35, 13: 12, 22: 10, 21: 8 }, uc: 0.55, pass: 0.5, zone: 0.3, quick: 0.25, deep: 0.25, pa: 0.26, motion: 0.3, rpo: 0.05, boot: 0.06, screen: 0.05, trick: 0.02, qbRun: 0.03, rb1: 0.6 } },
  WCO: { l: 'West Coast', t: { pers: { 11: 60, 12: 25, 21: 8, 13: 7 }, uc: 0.35, pass: 0.58, zone: 0.5, quick: 0.4, deep: 0.1, pa: 0.18, motion: 0.4, rpo: 0.08, boot: 0.06, screen: 0.12, trick: 0.02, qbRun: 0.03, rb1: 0.65 } },
  VERT: { l: 'Vertical', t: { pers: { 11: 72, 12: 18, 10: 2, 13: 4 }, uc: 0.25, pass: 0.6, zone: 0.5, quick: 0.25, deep: 0.27, pa: 0.2, motion: 0.3, rpo: 0.05, boot: 0.05, screen: 0.06, trick: 0.03, qbRun: 0.03, rb1: 0.7 } },
  RPO: { l: 'RPO / QB Run', t: { pers: { 11: 60, 10: 4, 12: 20, 13: 5 }, uc: 0.05, pass: 0.52, zone: 0.7, quick: 0.4, deep: 0.15, pa: 0.12, motion: 0.45, rpo: 0.35, boot: 0.04, screen: 0.08, trick: 0.04, qbRun: 0.18, rb1: 0.6 } },
};
const DEF_ARCH = {
  TWOHIGH: { l: 'Two-High (Fangio)', t: { front: 'Tite', base: 0.25, man: 0.25, high: 0.7, blitz: 0.18, sim: 0.15, stunt: 0.2 } },
  C3: { l: 'Cover 3 (Seattle)', t: { front: '4-3', base: 0.4, man: 0.25, high: 0.25, blitz: 0.25, sim: 0.05, stunt: 0.15 } },
  WIDE9: { l: 'Wide-9 Attack', t: { front: 'Wide-9', base: 0.3, man: 0.35, high: 0.35, blitz: 0.2, sim: 0.05, stunt: 0.25 } },
  MANBLITZ: { l: 'Man-Blitz', t: { front: '4-3', base: 0.25, man: 0.6, high: 0.3, blitz: 0.42, sim: 0.15, stunt: 0.15 } },
  TWOGAP: { l: '3-4 Two-Gap', t: { front: '3-4', base: 0.45, man: 0.35, high: 0.45, blitz: 0.28, sim: 0.1, stunt: 0.1 } },
};
function jitterTend(base) {
  const t = JSON.parse(JSON.stringify(base));
  for (const k in t) if (typeof t[k] === 'number') t[k] = round2(clamp(t[k] * Math.exp(gauss(0, 0.12)), 0, 0.95));
  if (t.pers) for (const k in t.pers) t.pers[k] = Math.max(0, Math.round(t.pers[k] * Math.exp(gauss(0, 0.15))));
  return t;
}
// ---------- a coach's own playbook ----------
// A new coach learned from two traditions (now and then just one). Each part of his playbook leans to one of the two: on
// offense the run game (with the play-action and bootlegs that ride on it), the pass game, and how he lines up; on
// defense the front, the coverage and the pressure. So a power run game can sit beside an Air Raid passing attack.
const OFF_PARTS = { run: ['zone', 'qbRun', 'rpo', 'pa', 'boot', 'wz', 'counter', 'duo', 'pistol'], pass: ['pass', 'quick', 'deep', 'screen', 'trick', 'optrt', 'maxp'],
  form: ['pers', 'uc', 'motion', 'rb1', 'trips', 'bunch', 'tight', 'empty', 'nohud'] };
function newMix(side) {
  const ks = Object.keys(side === 'O' ? OFF_ARCH : DEF_ARCH), a = pick(ks), b = rand() < 0.15 ? a : pick(ks.filter(k => k !== a));
  const lean = () => { const x = rand() * 0.35; return rand() < 0.5 ? x : 1 - x; };
  return { a, b, u: side === 'O' ? { run: lean(), pass: lean(), form: lean() } : { front: lean(), cover: lean(), rush: lean() } };
}
function pureMix(arch, side) { return { a: arch, b: arch, u: side === 'O' ? { run: 0, pass: 0, form: 0 } : { front: 0, cover: 0, rush: 0 } }; }
// a coach from an older save still carries the tradition he was rolled from
function mixOf(c, side) { const A = side === 'O' ? OFF_ARCH : DEF_ARCH; return c && A[c.arch] ? pureMix(c.arch, side) : newMix(side); }
function genOffSheet(mix) {
  const src = k => Object.assign({}, OFF_ARCH[k].t, OFF_NEW_TEMPLATE[k]), A = src(mix.a), B = src(mix.b), t = {};
  for (const part in OFF_PARTS) { const u = mix.u[part];
    for (const k of OFF_PARTS[part]) {
      if (k !== 'pers') { t[k] = (A[k] || 0) * (1 - u) + (B[k] || 0) * u; continue; }
      t.pers = {}; for (const p of new Set([...Object.keys(A.pers), ...Object.keys(B.pers)])) t.pers[p] = (A.pers[p] || 0) * (1 - u) + (B.pers[p] || 0) * u; } }
  const out = jitterTend(t);
  // the newer looks: a coach may not carry one his traditions use, and now and then carries one they do not
  for (const k of OFF_NEW_FIELDS) { let v = t[k] || 0; if (k !== 'wz') { if (v && rand() < 0.3) v = 0; else if (!v && rand() < 0.08) v = 0.15; } out[k] = round2(clamp(v * Math.exp(gauss(0, 0.25)), 0, 0.9)); }
  return out;
}
function genDefSheet(mix) {
  const A = DEF_ARCH[mix.a].t, B = DEF_ARCH[mix.b].t, u = mix.u, L = (k, w) => A[k] * (1 - w) + B[k] * w;
  const t = jitterTend({ front: u.front < 0.5 ? A.front : B.front, base: L('base', u.front), man: L('man', u.cover), high: L('high', u.cover), blitz: L('blitz', u.rush), sim: L('sim', u.rush), stunt: L('stunt', u.front) });
  return { t, pk: genDefPk(mix, t.front) };
}
function sheetSide(s) { return !s ? null : s.front !== undefined ? 'D' : 'O'; }
// a coach's own playbook for one side of the ball (a head coach keeps the one he had as a coordinator), or null
function sheetOf(c, side) { if (!c) return null; const s = c.role === 'HC' ? c.ct : c.role === (side === 'O' ? 'OC' : 'DC') ? c.t : null; return sheetSide(s) === side ? s : null; }
// a man who learned his playbook under another coach starts from that coach's, a little of it his own
function deriveSheet(from, side) {
  const s = sheetOf(from, side);
  if (side === 'O') { ensureOffSheet(s, from.arch); return { t: jitterTend(s) }; }
  const pk0 = from.pk || genDefPk(mixOf(from, 'D'), s.front), jit = o => { const r = {}; for (const k in o) r[k] = o[k] * Math.exp(gauss(0, 0.15)); return normShares(r); };
  return { t: jitterTend(s), pk: { fr: Object.assign({}, pk0.fr), sh: jit(pk0.sh), pr: jit(pk0.pr), stunt: round2(clamp(pk0.stunt * Math.exp(gauss(0, 0.12)), 0, 0.5)), disg: round2(clamp(pk0.disg * Math.exp(gauss(0, 0.12)), 0, 0.6)),
    lib: pk0.lib ? JSON.parse(JSON.stringify(pk0.lib)) : genDefLib(mixOf(from, 'D'), s.front) } };
}
// give a coach his playbook for one side: learned from `from` when there is one, otherwise his own mix of traditions
function giveSheet(c, side, from) {
  const got = sheetOf(from, side) ? deriveSheet(from, side) : side === 'O' ? { t: genOffSheet(newMix('O')) } : genDefSheet(newMix('D'));
  if (c.role === 'HC') c.ct = got.t; else c.t = got.t;
  if (got.pk) c.pk = got.pk; else if (side === 'O') delete c.pk;
  c.arch = null;
}

// ---------- generation ----------
function C(id) { return id == null ? null : state.coaches[id]; }
function cname(c) { return c ? c.first + ' ' + c.last : 'Vacant'; }
function knob(c, k) { return c && c.k[k] !== undefined ? c.k[k] : 35; } // vacancies are bad at everything
// What a rating is worth on Sunday: the first steps above ordinary are worth the most. A staff of geniuses still needs players, and a hopeless one still has them.
function onSunday(v) { return 54 + soft(v - 54, 26) * 1.1; }

function genCoach(role, opts = {}) {
  const [first, last] = randomName();
  const c = {
    id: state.nextCid++, first, last, role, tid: -1,
    age: clamp(Math.round(gauss(role === 'HC' ? 52 : role === 'SC' || role === 'STC' ? 44 : 46, 7)), 30, 70),
    k: {}, t: {}, arch: null, rec: { w: 0, l: 0, t: 0, titles: 0 }, mentors: [], hist: [],
  };
  const q = opts.q !== undefined ? opts.q : gauss(0, 1);
  for (const k of KNOBS[role]) c.k[k] = gauss(52 + q * 7, 11);
  if (CALLER_ROLES.includes(role)) for (const k of CALL_KNOBS) c.k[k] = gauss(50 + q * 7, 11); // the brilliant teacher who cannot call a game exists
  // identity: a couple of real strengths and a weakness
  const pool = KNOBS[role].filter(k => k !== 'gm');
  shuffle(pool);
  if (pool[0]) c.k[pool[0]] += randInt(10, 18);
  if (pool[1] && rand() < 0.6) c.k[pool[1]] += randInt(6, 14);
  if (pool[2] && rand() < 0.7) c.k[pool[2]] -= randInt(8, 16);
  c.style = pick(COACH_STYLES); // the kind of man he is bends what he is good at
  for (const k in c.k) c.k[k] = Math.round(clamp(c.k[k] + styleBend(c, k), 15, 97));
  if (role === 'OC' || role === 'DC') giveSheet(c, role === 'OC' ? 'O' : 'D', opts.from);
  if ((role === 'OC' || role === 'DC') && rand() < 0.6) noteCalled(c, state.season - randInt(0, 3)); // most coordinators on the market have called plays somewhere
  if (role === 'HC') {
    c.t.aggr = round2(clamp(gauss(0.5, 0.17), 0.05, 0.95));
    c.t.clock = round2(clamp(gauss(0.5, 0.17), 0.05, 0.95));
    c.t.bg = opts.bg || weightedPick(['O', 'D', 'ST'], [45, 45, 10]);
    makeCaller(c);
    if (c.t.caller || (c.t.bg !== 'ST' && rand() < 0.6)) noteCalled(c, state.season - (c.t.caller ? 0 : randInt(1, 6)));
  }
  c.rv = COACH_RV; updateCoachOvr(c);
  state.coaches[c.id] = c;
  return c;
}
// some head coaches call plays for their side of the ball
function makeCaller(c) {
  c.t.caller = null; delete c.ct;
  if ((c.t.bg === 'O' && rand() < 0.5) || (c.t.bg === 'D' && rand() < 0.3)) { c.t.caller = c.t.bg; giveSheet(c, c.t.bg); }
}
function noteCalled(c, season) { c.called = season; c.seen = { pc: c.k.pc }; }
// 'now' he calls plays for his club, 'past' he has before, null he never has
function callerState(c) {
  if (!c || !CALLER_ROLES.includes(c.role)) return null;
  if (c.tid >= 0) { const t = T(c.tid); if (offCaller(t) === c || defCaller(t) === c) return 'now'; }
  return c.called !== undefined ? 'past' : null;
}
// what his card shows: [{ k, l, v, grey, note }]
function coachRatings(c) {
  if (isAsst(c)) return asstKeys(c).map(k => ({ k, l: KNOB_LABEL[k], v: c[k] }));
  const out = KNOBS[c.role].map(k => ({ k, l: KNOB_LABEL[k], v: c.k[k] })), st = callerState(c);
  if (st) for (const k of CALL_KNOBS) out.push({ k, l: KNOB_LABEL[k], v: st === 'now' ? c.k[k] : (c.seen && c.seen[k] !== undefined ? c.seen[k] : c.k[k]), grey: st !== 'now', note: st === 'now' ? 'He calls the plays' : `As of ${c.called}, the last time he called plays` });
  return out;
}
const OVR_W = { SP: { film: 0.4, adj: 0.2, drl: 0.4 }, PO: { dev: 0.5, coh: 0.25, acct: 0.25 } };
function updateCoachOvr(c) {
  const k = c.k, call = w => callerState(c) || c.tid < 0 ? k.pc * w : 50 * w;
  let v;
  if (isAsst(c)) { const W = OVR_W[SPEC_ROLES.includes(c.role) ? 'SP' : 'PO']; c.ovr = Math.round(Object.keys(W).reduce((s, x) => s + (typeof c[x] === 'number' ? c[x] : 50) * W[x], 0)); return; }
  if (c.role === 'HC') v = k.gm * 0.24 + k.tb * 0.2 + k.prac * 0.28 + k.dis * 0.18 + (c.t && c.t.caller ? k.pc * 0.1 : 5);
  else if (c.role === 'OC' || c.role === 'DC') v = k.know * 0.28 + k.camp * 0.18 + k.plan * 0.32 + call(0.22);
  else if (c.role === 'STC') v = k.cov * 0.3 + k.ret * 0.3 + k.kop * 0.2 + k.tech * 0.2;
  else v = k.dur * 0.3 + k.recov * 0.25 + k.cond * 0.25 + k.ath * 0.2;
  c.ovr = Math.round(clamp(v, 1, 99));
}
// A coach from a save made before the ratings were rebuilt: each old rating goes to its nearest new one, and the ones with
// no ancestor are rolled around what kind of coach he was.
const COACH_RV = 4;
function migrateCoach(c, teams, coaches) {
  if (!c || c.rv >= COACH_RV) return;
  if (c.rv >= 2) { if (c.rv === 2) migrateCoach3(c); migrateCoach4(c); return; }
  const k = c.k || (c.k = {}), q = c.ovr || 50, n = (v, sd) => Math.round(clamp((v === undefined || isNaN(v) ? q : v) + gauss(0, sd || 0), 15, 97));
  if (c.tier >= 3 || ASST_ROLES.includes(c.role)) {
    if (SPEC_ROLES.includes(c.role)) { if (c.cre === undefined) { c.cre = n(c.exp, 6); c.plan = n(c.exp, 6); } delete c.exp; delete c.disc; if (typeof c.dev === 'number') delete c.dev; }
    else { if (c.coh === undefined) c.coh = n(c.disc, 3); if (typeof c.dev !== 'number') c.dev = n(q, 8); delete c.disc; delete c.exp; }
  } else if (c.role === 'HC') { k.acc = n(k.cul, 3); k.tb = n((k.cul === undefined ? q : k.cul) * 0.5 + q * 0.5, 8); k.prac = n(q, 10); k.adj = n(k.adp); k.pc = n(k.pc); if (k.gm === undefined) k.gm = n(q, 8); delete k.cul; delete k.adp; }
  else if (c.role === 'OC') { k.protD = n(k.dcp !== undefined ? k.dcp : k.passD, 4); k.inst = n(q, 10); k.adj = n(k.adp); k.pc = n(k.pc); delete k.adp; delete k.dcp; }
  else if (c.role === 'DC') { k.inst = n(q, 10); k.adj = n(k.adp); k.pc = n(k.pc); delete k.adp; }
  else if (c.role === 'STC') { k.cov = n(k.units, 4); k.ret = n(k.units, 7); k.kop = n(q, 10); k.tech = n(k.dSPEC); delete k.units; delete k.dSPEC; }
  else if (c.role === 'SC') { k.dur = n(k.prev); k.cond = n(((k.prev || q) + (k.recov || q)) / 2, 9); k.ath = n(((k.dPOW || q) + (k.dSPD || q)) / 2); k.recov = n(k.recov); delete k.prev; delete k.dPOW; delete k.dSPD; }
  for (const x of ['dQB', 'dBC', 'dREC', 'dOL', 'dPR', 'dRD', 'dCOV']) delete k[x];
  if (CALLER_ROLES.includes(c.role) && c.called === undefined) {
    const t = c.tid >= 0 && teams ? teams.find(x => x.id === c.tid) : null, hc = t && coaches ? coaches[t.hc] : null;
    const now = t && (c.role === 'HC' ? !!(c.t && c.t.caller) : !(hc && hc.t && hc.t.caller === (c.role === 'OC' ? 'O' : 'D')));
    const past = (c.hist || []).filter(h => h.role === 'OC' || h.role === 'DC').map(h => h.s);
    if (now || past.length) { c.called = now ? (typeof state !== 'undefined' && state ? state.season : 0) : Math.max(...past); c.seen = { pc: k.pc }; }
  }
  c.rv = 2; migrateCoach3(c); migrateCoach4(c);
}
// Adjusting moved from the caller to the specialists: a specialist's Game Planning becomes his Adjustments, a caller keeps Play Calling alone
function migrateCoach3(c) {
  if (c.plan !== undefined) { if (c.adj === undefined) c.adj = c.plan; delete c.plan; }
  if (c.k && !ASST_ROLES.includes(c.role)) delete c.k.adj;
  if (c.seen) delete c.seen.adj;
  c.rv = 3;
}
// The ratings by level (DESIGN section 82): each old rating goes to the new one nearest to it, and the rest are rolled around how good he was
function migrateCoach4(c) {
  const q = c.ovr || 52, n = (v, sd) => Math.round(clamp((v === undefined || isNaN(v) ? q : v) + gauss(0, sd || 0), 15, 97)), k = c.k || (c.k = {}), av = ks => { const v = ks.map(x => k[x]).filter(x => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : q; };
  if (!c.style) c.style = pick(COACH_STYLES);
  if (SPEC_ROLES.includes(c.role)) { c.film = n(c.cre, 5); c.adj = n(c.adj); c.drl = n(((c.cre || q) + (c.adj || q)) / 2 + styleBend(c, 'drl'), 9); delete c.cre; }
  else if (POS_ROLES.includes(c.role)) { c.dev = n(c.dev); c.coh = n(c.coh); c.acct = n(q + styleBend(c, 'acct'), 9); delete c.cre; }
  else if (c.role === 'HC') { k.dis = n(k.acc); delete k.acc; for (const x of ['gm', 'tb', 'prac', 'pc']) k[x] = n(k[x]); }
  else if (c.role === 'OC' || c.role === 'DC') { const D = ['runD', 'passD', 'protD', 'frontD', 'covD', 'presD'], d = av(D); k.plan = n(d, 5); k.know = n(d * 0.5 + q * 0.5 + styleBend(c, 'know'), 8); k.camp = n(k.inst); k.pc = n(k.pc); delete k.inst; for (const x of D) delete k[x]; }
  c.rv = COACH_RV;
  if (typeof state !== 'undefined' && state && state.coaches) updateCoachOvr(c); else if (isAsst(c)) c.ovr = Math.round(asstAvg(c));
}
function coachTier(v) { return v >= 85 ? 'Elite' : v >= 70 ? 'Strong' : v >= 50 ? 'Average' : 'Weak'; }
function schemeLabel(c) {
  if (!c) return '';
  if (c.role === 'OC' || (c.role === 'HC' && c.t.caller === 'O')) { ensureOffPk(c); return offSheetLabel(c.role === 'HC' ? c.ct : c.t); }
  if (c.role === 'DC' || (c.role === 'HC' && c.t.caller === 'D')) { ensureDefPk(c); return defSheetLabel((c.role === 'HC' ? c.ct : c.t).front, c.pk); }
  return '';
}

function genStaff(t) {
  const hc = genCoach('HC');
  hireCoach(t.id, hc.id, true);
  for (const role of ['OC', 'DC', 'STC', 'SC']) {
    const c = genCoach(role, { from: (role === 'OC' && hc.t.caller === 'O') || (role === 'DC' && hc.t.caller === 'D') ? hc : undefined }); // a head coach who calls plays brought up his coordinator
    hireCoach(t.id, c.id, true);
    c.rec.w = 0;
  }
  hc.rec.w = randInt(0, 80); hc.rec.l = randInt(0, 80);
  ensureAssistants(t);
  for (const r of ASST_ROLES) asst(t, r).yrs = randInt(0, 6);
}
function fillCoachPool(n = 9) {
  for (const role of COACH_ROLES) {
    const have = Object.values(state.coaches).filter(c => c.tid < 0 && c.role === role).length;
    for (let i = have; i < n; i++) genCoach(role, { q: gauss(-0.2, 1) });
  }
}

// ---------- who calls plays / whose scheme ----------
function offCaller(t) { const hc = C(t.hc); return hc && hc.t.caller === 'O' ? hc : C(t.oc); }
function defCaller(t) { const hc = C(t.hc); return hc && hc.t.caller === 'D' ? hc : C(t.dc); }
function offTend(t) { return blendedTend(t, 'O'); }
// The pass concepts a play caller carries: three of the quick-game concepts, five of the dropback ones, two deep shots, two play-action
// concepts and one bootleg, weighted by how common each is and by his own taste. Read from who he is, like his formation habits.
// His taste follows his playbook: a caller who throws deep a lot leans to the deeper concepts of each family (Four verticals
// over Mesh, Yankee over Drift), one who lives underneath to the shorter ones. Each yard a concept's routes run past its
// family's average multiplies his taste for it by e^(his deep share - 0.18).
const BOOK_KEEP = { QUICK: 3, DROP: 5, DEEP: 2, PA: 2, BOOT: 1 };
// every book has an answer to man coverage: nobody gets to sit in it all afternoon for free
const BOOK_MAN = { QUICK: ['Slant-flat'], DROP: ['Mesh', 'Drive'] };
function conceptBook(t) { return conceptBookOf(offCaller(t)); }
function conceptBookOf(c) {
  const s = sheetOf(c, 'O'), dd = s ? (s.deep || 0) - 0.18 : 0, out = {}, fam = {};
  for (const k in CONCEPTS) { const f = CONCEPTS[k].f; fam[f] = fam[f] || [0, 0]; fam[f][0] += CONCEPTS[k].dep; fam[f][1]++; }
  const taste = k => CONCEPTS[k].w * (0.5 + coachTrait(c, 'cp' + k) * 1.5) * Math.exp(dd * (CONCEPTS[k].dep - fam[CONCEPTS[k].f][0] / fam[CONCEPTS[k].f][1]));
  for (const f in BOOK_KEEP) { const all = Object.keys(CONCEPTS).filter(k => CONCEPTS[k].f === f).map(k => [k, taste(k)]).sort((a, b) => b[1] - a[1]).slice(0, BOOK_KEEP[f]);
    const must = BOOK_MAN[f]; if (must && !all.some(x => must.includes(x[0]))) all[all.length - 1] = [must.slice().sort((a, b) => taste(b) - taste(a))[0], all[all.length - 1][1]];
    const tot = all.reduce((s, x) => s + x[1], 0) || 1; out[f] = {}; for (const [k, v] of all) out[f][k] = round2(v / tot); }
  return out;
}
// ---------- an offensive coach's habits with formations ----------
// Traits that belong to the man calling the offense and never change: read from who he is, so nothing has to be stored.
function coachTrait(c, k) { let h = 2166136261; const s = (c ? c.id : 0) + '|' + k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; }
function formTraits(t) {
  const c = offCaller(t), h = k => coachTrait(c, k);
  // yoff: how often he splits a tight end out of two-tight-end sets, nub: how often he puts three receivers away from a lone tight end (most a little, a few a lot)
  return { doubles: round2(0.08 + h('db') * 0.34), wing: round2(0.05 + h('wg') * 0.33), strR: round2(0.42 + h('sr') * 0.2), toField: round2(0.45 + h('tf') * 0.35), offI: round2(0.1 + h('oi') * 0.45), move: h('mv') < 0.25 ? 1 : 0,
    yoff: round2(0.03 + Math.pow(h('yo'), 2) * 0.5), nub: round2(Math.pow(h('nb'), 2) * 0.25) };
}

function defTend(t) { return blendedTend(t, 'D'); }

// ---------- the strength coach and decline ----------
// how fast the body goes: what the strength staff is worth to an older player
function ageMult(tid) { return tid < 0 ? 1.1 : clamp(1.25 - knob(C(T(tid).sc), 'ath') * 0.005, 0.8, 1.25); }

// ---------- in-season wear (S&C Recovery) ----------
function addWear(p, line, tid) {
  if (!p.h || !line || !line.gp) return;
  const sc = C(T(tid).sc);
  let w = line.gs ? 0.4 : 0.1;
  w += (line.rushA || 0) * 0.12 + (line.rec || 0) * 0.05 + (line.sacked || 0) * 0.5 + (line.tkl || 0) * 0.04;
  if (p.pos === 'DL' && line.gs) w += 0.5;
  w *= (1.4 - p.h.stam / 125) * (1.2 - knob(sc, 'cond') / 250); // conditioning: a workload costs a fit team less
  p.wear = round1((p.wear || 0) + w);
}
function weeklyRecovery() {
  for (const t of state.teams) {
    const rec = 1.2 + knob(C(t.sc), 'recov') / 80;
    for (const p of rosterOf(t.id)) if (p.wear) p.wear = round1(Math.max(0, p.wear - rec));
  }
}
function wearPenalty(p) { return Math.min(4, (p.wear || 0) * 0.2); }

// ---------- scheme familiarity ----------
// first season with a new playbook: a small, fading penalty. Whether a playbook is new is how much of the old one carries
// over (systemChangeKnowledge), not what it is called; each new season is one more year in it.
function updateSystems() {
  for (const t of state.teams) {
    t.sys = t.sys || { O: { yrs: -1 }, D: { yrs: -1 } };
    for (const side of ['O', 'D']) { t.sys[side].yrs++; delete t.sys[side].arch; }
  }
}
function familiarityPenalty(t, side) {
  if (!t.sys || !t.sys[side] || t.sys[side].yrs > 0 || state.phase !== 'REG') return 0;
  return 1.5 * Math.max(0, 1 - (state.week - 1) / 16);
}

// ---------- hiring / firing / carousel ----------
function fireCoach(tid, role) {
  const t = T(tid), c = C(t[role.toLowerCase()]);
  if (!c) return;
  t.staffDead = round2((t.staffDead || 0) + owedIfFired(c)); if (role === 'HC') { t.hcFired = (t.hcFired || 0) + 1; if (typeof gmHcFired === 'function') gmHcFired(tid, c); delete c.gmBy; } delete c.prom; delete c.sal;
  c.tid = -1; t[role.toLowerCase()] = null; TEND_VER++;
  addNews(`${t.abbr} fired ${role === 'SC' ? 'S&C coach' : role} ${cname(c)}.`, [tid], 'coach');
}
function hireCoach(tid, cid, quiet) {
  const c = C(cid), t = T(tid), key = c.role.toLowerCase();
  if (c.tid >= 0) return false;
  if (t[key]) C(t[key]).tid = -1;
  t[key] = c.id; c.tid = tid;
  if (c.role === 'HC') { if (t.gm != null && tid !== state.userTid) c.gmBy = t.gm; else delete c.gmBy; } // his GM's hire: it counts for or against the GM
  const hc = C(t.hc);
  if (hc && c.role !== 'HC' && !c.mentors.includes(hc.id)) c.mentors.push(hc.id);
  if (c.role === 'HC') for (const r of ['oc', 'dc', 'stc', 'sc']) { const a = C(t[r]); if (a && !a.mentors.includes(c.id)) a.mentors.push(c.id); }
  TEND_VER++;
  if (!quiet) addNews(`${t.abbr} hired ${ROLE_LABEL[c.role]} ${cname(c)}${schemeLabel(c) ? ' (' + schemeLabel(c) + ')' : ''}.`, [tid], 'coach');
  return true;
}
// AI preference: quality + coaching-tree ties + scheme family match with the head coach
function hireScore(t, c) {
  let s = c.ovr + gauss(0, 3);
  const hc = C(t.hc);
  if (hc && c.role !== 'HC') {
    if (c.mentors.includes(hc.id) || hc.mentors.includes(c.id)) s += 5;
    const side = c.role === 'OC' ? 'O' : c.role === 'DC' ? 'D' : null, mine = side && hc.t.bg === side ? coachBook(hc, side) : null, his = mine && coachBook(c, side);
    if (his) s += bookPref(pkOverlap(mine, his), side); // a head coach wants a coordinator who thinks like him
  }
  if (c.age > 64) s -= 3;
  return s;
}
function fillCoachVacancies() {
  fillCoachPool(6);
  // head coaches first so coordinators can be matched to them
  for (const role of COACH_ROLES) for (const t of shuffle([...state.teams])) {
    if (t[role.toLowerCase()]) continue;
    const pool = Object.values(state.coaches).filter(c => c.tid < 0 && c.role === role);
    if (!pool.length) { const c = genCoach(role); hireCoach(t.id, c.id); continue; }
    pool.sort((a, b) => hireScore(t, b) - hireScore(t, a));
    hireCoach(t.id, pool[0].id);
  }
  fillAsstVacancies();
}
function coachOffseason() {
  const recs = standings();
  // record the season on each coach's résumé
  const pf = state.teams.map(t => recs[t.id].pf), pa = state.teams.map(t => recs[t.id].pa);
  const rank = (arr, v, desc) => 1 + arr.filter(x => desc ? x > v : x < v).length;
  for (const t of state.teams) {
    const r = recs[t.id];
    for (const role of COACH_ROLES) {
      const c = C(t[role.toLowerCase()]);
      if (!c) continue;
      c.hist.push({ s: state.season, tid: t.id, role, w: r.w, l: r.l, off: rank(pf, r.pf, true), def: rank(pa, r.pa, false) });
      if (c.hist.length > 25) c.hist.shift();
    }
  }
  for (const t of state.teams) for (const c of [offCaller(t), defCaller(t)]) if (c && CALLER_ROLES.includes(c.role)) { for (const k of CALL_KNOBS) c.k[k] = Math.round(clamp(c.k[k] + gauss(c.age < 50 ? 0.5 : 0, 1.3), 15, 97)); noteCalled(c, state.season); }
  webSeason(); contractsOffseason();
  asstOffseason(recs, rank, pf, pa);
  // aging, growth, retirement
  for (const id in state.coaches) {
    const c = state.coaches[id];
    c.age++;
    const drift = c.age < 45 ? 0.4 : c.age < 60 ? -0.7 : -1.7; // (clubs keep the good ones, so men must not improve on average or the whole league creeps up)
    for (const k in c.k) c.k[k] = Math.round(clamp(c.k[k] + gauss(drift, 1.4), 15, 97));
    updateCoachOvr(c);
    if (c.age >= 72 || (c.age >= 64 && rand() < 0.15) || (c.tid < 0 && rand() < 0.2)) {
      if (c.tid >= 0) { const tid = c.tid; if (tid === state.userTid || (c.ovr >= 75 && !isAsst(c))) addNews(`${ROLE_SHORT[c.role] || c.role} ${cname(c)} (${T(tid).abbr}) retired.`, [tid]); vacateCoach(c); }
      delete state.coaches[id];
    }
  }
  // AI firings: HC on record; coordinators on their unit's rank
  for (const t of state.teams) {
    if (!isAI(t.id)) continue;
    const r = recs[t.id], wp = pct(r);
    const offR = rank(pf, r.pf, true), defR = rank(pa, r.pa, false);
    if (C(t.hc) && ((wp < 0.3 && rand() < 0.75) || (wp < 0.45 && rand() < 0.3) || (wp < 0.55 && rand() < 0.08))) fireCoach(t.id, 'HC');
    if (C(t.oc) && rand() < (offR > 24 ? 0.45 : offR > 16 ? 0.12 : 0.04)) fireCoach(t.id, 'OC');
    if (C(t.dc) && rand() < (defR > 24 ? 0.45 : defR > 16 ? 0.12 : 0.04)) fireCoach(t.id, 'DC');
    for (const role of ['STC', 'SC']) if (C(t[role.toLowerCase()]) && rand() < 0.07) fireCoach(t.id, role);
  }
  // hot coordinators get head-coaching chances; they keep their scheme and often call plays
  for (const c of Object.values(state.coaches)) {
    if ((c.role === 'OC' || c.role === 'DC') && c.ovr >= 70 && c.age < 60 && rand() < 0.18) {
      if (c.tid >= 0) { T(c.tid)[c.role.toLowerCase()] = null; addNews(`${T(c.tid).abbr} ${c.role} ${cname(c)} leaves to pursue head coaching jobs.`, [c.tid]); }
      c.tid = -1; promoteToHead(c);
    }
    // now and then a special teams coordinator gets his shot too: a manager of the whole game, not a play-caller
    else if (c.role === 'STC' && c.ovr >= 74 && c.age < 60 && rand() < 0.05) {
      if (c.tid >= 0) { T(c.tid).stc = null; addNews(`${T(c.tid).abbr} special teams coordinator ${cname(c)} leaves to pursue head coaching jobs.`, [c.tid]); }
      c.tid = -1; promoteToHead(c);
    }
  }
  fillCoachPool(9); fillAsstPool(3); TEND_VER++;
}

// ---------- scheme fit (DESIGN §6f): the same player is worth more in some systems ----------
const SCHEME_GROUP = { QB: 'QB', RB: 'RB', FB: 'RB', WRX: 'WR', WRZ: 'WR', SLOT: 'WR', TEY: 'TE', TEH: 'TE', LT: 'OL', LG: 'OL', C: 'OL', RG: 'OL', RT: 'OL',
  NT: 'IDL', DT: 'IDL', DE: 'IDL', EDGE: 'EDGE', MLB: 'LB', WLB: 'LB', CB: 'CB', NCB: 'CB', FS: 'S', SS: 'S' };
// Which attributes a system leans on, computed from the play caller's actual call mix: the engine runs those plays,
// so the attributes those plays read matter more (e.g. 80% zone -> agile linemen and vision backs).
function schemeMults(spot, side, tend) {
  if (!tend) return null;
  const g = SCHEME_GROUP[spot], m = {};
  const set = (k, v) => { m[k] = clamp((m[k] || 1) * v, 0.6, 1.6); };
  if (side === 'O') {
    const t = tend, dz = t.zone - 0.55, dd = t.deep - 0.18, dq = t.quick - 0.32, dp = t.pass - 0.56, dpa = t.pa + t.boot - 0.3, dr = t.qbRun + t.rpo * 0.5 - 0.1, ds = t.screen - 0.08;
    if (g === 'QB') { set('dacc', 1 + dd * 2.5); set('arm', 1 + dd * 2.5); set('sacc', 1 + dq * 1.5); set('proc', 1 + dq * 1.2 + dp); set('ant', 1 + dq * 1.2 + dp); set('spd', 1 + dr * 3); set('agi', 1 + dr * 2); set('elu', 1 + dr * 3); set('tor', 1 + dpa * 1.5); set('pkt', 1 + dd * 1.5); }
    if (g === 'RB') { set('vis', 1 + dz * 1.2); set('bal', 1 - dz); set('str', 1 - dz); set('hnd', 1 + ds * 3 + dp); set('rte', 1 + dp); set('pbk', 1 + dp * 1.2); }
    if (g === 'WR') { set('spd', 1 + dd * 2.5); set('rte', 1 + dq * 1.2); set('rel', 1 + dq); set('elu', 1 + ds * 3); set('cth', 1 + dd * 1.5); set('trk', 1 + dd * 2.5); set('zfl', 1 + dq * 1.2); set('rbk', 1 + dz * 0.8 - dp * 0.5); }
    if (g === 'TE') { set('spc', 1 + dz * 0.8 + ds * 2); set('rbk', 1 + dz * 0.6 - dp * 0.8); set('pbk', 1 + dd); set('rte', 1 + dp * 1.2); set('hnd', 1 + dp); }
    if (g === 'OL') { set('spc', 1 + dz * 0.8 + ds * 2); set('agi', 1 + dz * 1.4); set('str', 1 - dz * 1.2); set('pbk', 1 + dp * 1.2); set('ksl', 1 + dp * 1.2 + dd); set('rbk', 1 - dp * 1.2); set('bawr', 1 + dpa * 0.6); }
  } else {
    const t = tend, dm = t.man - 0.35, dh = t.high - 0.45, db = t.blitz - 0.25, dsim = t.sim + t.stunt - 0.3;
    const two = t.front === '3-4' || t.front === 'Tite', w9 = t.front === 'Wide-9';
    if (g === 'IDL') { set('shed', two ? 1.25 : 1); set('str', two ? 1.2 : 1); set('hfi', two ? 0.85 : w9 ? 1.1 : 1); set('rft', (two ? 0.85 : w9 ? 1.1 : 1) * (1 + dsim * 0.5)); set('bur', w9 ? 1.15 : two ? 0.9 : 1); }
    if (g === 'EDGE') { set('spd', w9 ? 1.25 : 1); set('bur', w9 ? 1.2 : 1); set('rft', w9 ? 1.15 : 1); set('shed', two ? 1.15 : 1); set('zone', 1 + dsim * 1.5); }
    if (g === 'LB') { set('man', 1 + dm * 1.5); set('zone', 1 - dm * 1.2 + dh * 0.5); set('btm', 1 + db * 2.5); set('spd', 1 + dh * 0.6); set('pur', 1 + dh * 0.6); }
    if (g === 'CB') { set('man', 1 + dm * 1.8); set('prs', 1 + dm * 1.5); set('zone', 1 - dm * 1.4 + dh * 0.6); set('prec', 1 - dm * 0.8 + dh * 0.5); set('btm', 1 + db * 2); }
    if (g === 'S') { set('pur', 1 + dh * 0.8); set('zone', 1 + dh * 1.2); set('spd', 1 + dh * 0.8); set('man', 1 + dm * 1.4); set('btm', 1 + db * 2); set('tkl', 1 - dh * 0.8); }
  }
  return m;
}
function schemeSpotRating(p, spot, mg) {
  const w = SPOTS[spot].w;
  let s = 0, n = 0, ts = 0;
  for (const k in w) { const wk = w[k] * (mg[k] || 1); s += wk * attrVal(p.a, k); ts += wk * attrVal(TEMPLATE_A[spot], k); n += wk; }
  return STARTER_CENTER + (s - ts) / n - bodyPenalty(p, spot);
}
// rating points gained/lost by playing in team tid's current system
function schemeFit(p, tid) {
  if (!p || !p.a || tid == null || tid < 0) return 0;
  const sideKey = SPOTS[p.spot].side === 'off' ? 'O' : SPOTS[p.spot].side === 'def' ? 'D' : null;
  if (!sideKey) return 0;
  const t = T(tid);
  const mg = schemeMults(p.spot, sideKey, sideKey === 'O' ? offTend(t) : defTend(t));
  if (!mg) return 0;
  return Math.round((schemeSpotRating(p, p.spot, mg) - spotRating(p, p.spot)) * 10) / 10;
}
function fitLabel(f) { return f >= 2.5 ? 'Ideal fit' : f >= 1 ? 'Good fit' : f > -1 ? 'Neutral fit' : f > -2.5 ? 'Poor fit' : 'Bad fit'; }

// =====================================================================
//  STAFF HIERARCHY
//  Tier 1-2: head coach and coordinators (full cards, above).
//  Tier 3: four specialists who bend their coordinator's playbook: pass game and run game coordinators on offense,
//          pass defense and run defense coordinators on defense. One lean, one expertise rating, a personality.
//  Tier 4: eight position coaches. Two ratings (Development, Discipline), a personality and keywords that say where
//          they come from. They run their room; on promotion the keywords become a real system and tendencies.
// =====================================================================
const SPEC_ROLES = ['PGC', 'RGC', 'DPC', 'DRC'];
const POS_ROLES = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'DB'];
const ASST_ROLES = [...SPEC_ROLES, ...POS_ROLES];
const ASST_LABEL = { PGC: 'Pass Game Coordinator', RGC: 'Run Game Coordinator', DPC: 'Pass Defense Coordinator', DRC: 'Run Defense Coordinator',
  QB: 'Quarterbacks Coach', RB: 'Running Backs Coach', WR: 'Receivers Coach', TE: 'Tight Ends Coach', OL: 'Offensive Line Coach', DL: 'Defensive Line Coach', LB: 'Linebackers Coach', DB: 'Defensive Backs Coach' };
const ASST_SIDE = { PGC: 'O', RGC: 'O', DPC: 'D', DRC: 'D', QB: 'O', RB: 'O', WR: 'O', TE: 'O', OL: 'O', DL: 'D', LB: 'D', DB: 'D' };
const ROOM_COACH = { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'TE', OL: 'OL', DL: 'DL', LB: 'LB', CB: 'DB', S: 'DB' }; // player position → his position coach
const SPEC_OVER = { QB: 'PGC', WR: 'PGC', TE: 'PGC', RB: 'RGC', OL: 'RGC', DL: 'DRC', LB: 'DRC', DB: 'DPC' };      // which specialist a room answers to
for (const r of ASST_ROLES) { ROLE_LABEL[r] = ASST_LABEL[r]; ROLE_SHORT[r] = SPEC_ROLES.includes(r) ? r : r + ' coach'; }
// leans: what a specialist adds to (or takes from) his coordinator's call sheet. Values scale with his expertise.
const LEANS = {
  PGC: { VERT: ['Vertical', { deep: 1.5, pa: 0.6 }], TIMING: ['Timing', { quick: 1.2, deep: -0.8 }], PA: ['Play-action', { pa: 1.6, boot: 1.6 }], QUICK: ['Quick game', { quick: 0.9, screen: 1.6 }] },
  RGC: { ZONE: ['Zone', { zone: 0.8 }], GAP: ['Power / Gap', { zone: -0.8 }], OPTION: ['Option', { qbRun: 2.5, rpo: 1.6 }] },
  DPC: { PRESSURE: ['Pressure', { blitz: 1.6, sim: 1.6 }], MAN: ['Man-match', { man: 1.3 }], SHELL: ['Zone shell', { high: 0.9, blitz: -0.8 }] },
  DRC: { PENETRATE: ['Penetrating', { stunt: 1.6, base: -0.4 }], TWOGAP: ['Two-gap', { base: 0.8, stunt: -0.8 }] },
};
const COACH_STYLES = ['Demanding', "Players' coach", 'Teacher', 'Old school', 'Innovator', 'Motivator'];
// The kind of man he is: a little of what he is good and bad at, at every level, and what bends a promotion
const STYLE_BENT = {
  Demanding: { dis: 7, acct: 7, prac: 3, tb: -6, coh: -5 }, "Players' coach": { tb: 7, coh: 7, dis: -6, acct: -5 },
  Teacher: { dev: 7, know: 7, drl: 4, camp: 3, gm: -5, adj: -4 }, 'Old school': { prac: 6, drl: 5, dis: 4, plan: -5, film: -5 },
  Innovator: { plan: 7, film: 7, adj: 4, acct: -5, dis: -4, camp: -4 }, Motivator: { tb: 5, coh: 5, camp: 6, prac: 2, film: -4, know: -5 },
};
function styleBend(c, k) { const b = c && STYLE_BENT[c.style]; return (b && b[k]) || 0; }
// a new job's rating: about half of it follows what he did in the old one, the kind of man he is pushes it, and the rest nobody knows
const PROMO = { link: 0.5, sd: 11, style: 1.1 };
function linkRoll(c, k, old, w) { return Math.round(clamp(gauss(53 + ((old === undefined ? 54 : old) - 54) * (w === undefined ? PROMO.link : w) + styleBend(c, k) * PROMO.style, PROMO.sd), 15, 97)); }
function leanLabel(c) { const r = SPEC_ROLES.includes(c.role) ? c.role : SPEC_OVER[c.role]; return c.lean && LEANS[r] && LEANS[r][c.lean] ? LEANS[r][c.lean][0] : ''; }
// whose playbook an assistant has been learning: his club's play-caller on his side, or the last coach he worked under who had one
function rootsOf(c) {
  const side = c && ASST_SIDE[c.role]; if (!side) return null;
  if (c.tid >= 0) { const t = T(c.tid), k = side === 'O' ? offCaller(t) : defCaller(t); if (sheetOf(k, side)) return k; }
  for (let i = (c.mentors || []).length - 1; i >= 0; i--) { const m = C(c.mentors[i]); if (sheetOf(m, side)) return m; }
  return null;
}
// what that playbook is called: the system he would start from if he were promoted
function bgLabel(c) { const m = rootsOf(c), side = c && ASST_SIDE[c.role]; if (!m) return ''; const s = sheetOf(m, side); if (side === 'O') return offSheetLabel(s); ensureDefPk(m); return m.pk ? defSheetLabel(s.front, m.pk) : ''; }
function isAsst(c) { return !!c && ASST_ROLES.includes(c.role); }
function genAssistant(role, opts = {}) {
  const [first, last] = randomName(), spec = SPEC_ROLES.includes(role);
  const q = opts.q !== undefined ? opts.q : gauss(0, 1), r = () => Math.round(clamp(gauss(54 + q * 8, 11), 15, 97));
  const c = { id: state.nextCid++, first, last, role, tid: -1, tier: spec ? 3 : 4, age: clamp(Math.round(gauss(spec ? 45 : 40, 7)), 27, 68),
    k: {}, t: {}, arch: null, rec: { w: 0, l: 0, t: 0, titles: 0 }, mentors: [], hist: [], yrs: 0,
    style: pick(COACH_STYLES), lean: pick(Object.keys(LEANS[spec ? role : SPEC_OVER[role]])) };
  for (const k of spec ? SPEC_KNOBS : POS_KNOBS) c[k] = Math.round(clamp(r() + styleBend(c, k), 15, 97));
  if (!spec && opts.dev !== undefined) c.dev = Math.round(clamp(opts.dev, 15, 97));
  c.rv = COACH_RV; updateCoachOvr(c);
  state.coaches[c.id] = c;
  return c;
}
function asst(t, role) { return t && t.asst ? C(t.asst[role]) : null; }
function posCoach(tid, pos) { return tid >= 0 && ROOM_COACH[pos] ? asst(T(tid), ROOM_COACH[pos]) : null; }
function specOver(tid, pos) { return tid >= 0 && ROOM_COACH[pos] ? asst(T(tid), SPEC_OVER[ROOM_COACH[pos]]) : null; }
let TEND_VER = 1; // bumped on any staff change: blended tendencies are cached per team
function setAsst(t, role, c, quiet) {
  t.asst = t.asst || {};
  const old = C(t.asst[role]);
  if (old) old.tid = -1;
  t.asst[role] = c ? c.id : null;
  if (c) { c.tid = t.id; c.yrs = 0; const boss = C(ASST_SIDE[role] === 'O' ? t.oc : t.dc) || C(t.hc); if (boss && !c.mentors.includes(boss.id)) c.mentors.push(boss.id);
    if (!quiet && t.id === state.userTid) addNews(`${t.abbr} hired ${ASST_LABEL[role].toLowerCase()} ${cname(c)}.`, [t.id], 'coach'); }
  TEND_VER++;
}
// saves from before one man could hold only one job: a chair held by a man with another title gets a real assistant, and a man with
// a title but no chair is let go
function healStaff(st) {
  let n = 0;
  for (const t of st.teams) for (const r of ASST_ROLES) { const c = asst(t, r); if (c && c.role !== r) { t.asst[r] = null; setAsst(t, r, genAssistant(r), true); n++; } }
  for (const c of Object.values(st.coaches)) if (c.tid >= 0) { const t = T(c.tid), held = t && (isAsst(c) ? t.asst && t.asst[c.role] : t[c.role.toLowerCase()]); if (held !== c.id) { c.tid = -1; n++; } }
  return n;
}
function vacateCoach(c) { // he leaves his club, whatever his job was
  if (!c || c.tid < 0) return;
  const t = T(c.tid);
  if (isAsst(c)) { if (t.asst && t.asst[c.role] === c.id) t.asst[c.role] = null; } else if (t[c.role.toLowerCase()] === c.id) t[c.role.toLowerCase()] = null;
  c.tid = -1; TEND_VER++;
}
const DEV_HANDOFF = { QB: 'dQB', RB: 'dBC', WR: 'dREC', TE: 'dREC', OL: 'dOL', DL: 'dPR', LB: 'dRD', DB: 'dCOV' }; // old coordinator ratings seed the first position coaches
function ensureAssistants(t, seed) {
  t.asst = t.asst || {};
  for (const role of ASST_ROLES) {
    if (asst(t, role)) continue;
    const side = ASST_SIDE[role], coord = C(side === 'O' ? t.oc : t.dc);
    const old = seed && coord && coord.k[DEV_HANDOFF[role]] !== undefined ? coord.k[DEV_HANDOFF[role]] + gauss(0, 6) : undefined;
    setAsst(t, role, genAssistant(role, { dev: old }), true);
    asst(t, role).yrs = seed ? randInt(1, 5) : 0;
  }
}
function fillAsstPool(n = 3) {
  for (const role of ASST_ROLES) { const have = Object.values(state.coaches).filter(c => c.tid < 0 && c.role === role).length; for (let i = have; i < n; i++) genAssistant(role, { q: gauss(-0.2, 1) }); }
}
function fillAsstVacancies() {
  fillAsstPool(3);
  for (const t of shuffle([...state.teams])) for (const role of ASST_ROLES) {
    if (asst(t, role)) continue;
    const side = ASST_SIDE[role], mine = pkVector(t, side), sc = {};
    for (const c of Object.values(state.coaches)) if (c.tid < 0 && c.role === role) sc[c.id] = c.ovr + knowsBook(c, side, mine) + gauss(0, 4); // a man who already knows a playbook like ours
    const pool = Object.values(state.coaches).filter(c => sc[c.id] !== undefined).sort((a, b) => sc[b.id] - sc[a.id]);
    setAsst(t, role, pool[0] || genAssistant(role), true);
  }
}
// How alike two playbooks are beyond the basics every club runs: 0 for two that overlap no more than two clubs' books usually
// do (the median pair in a new league: 0.47 on offense, 0.4 on defense), 1 from about what the two most alike clubs in a league
// share (0.78, 0.75). A head coach's pull toward a coordinator who thinks like him, a club's toward an assistant who knows its
// playbook, and what an arriving player already knows all read it.
// (an offense is compared by how much of each package it calls, so two unrelated offenses share more than two defenses do)
const BOOK_ANCHORS = { O: [0.47, 0.78], D: [0.4, 0.75] };
function bookLike(ov, side) { const A = BOOK_ANCHORS[side] || BOOK_ANCHORS.D; return clamp((ov - A[0]) / (A[1] - A[0]), 0, 1); }
function bookPref(ov, side) { return 4 * bookLike(ov, side); }
function knowsBook(c, side, book) { const m = rootsOf(c), b = m && coachBook(m, side); return b ? bookPref(pkOverlap(b, book), side) : 0; }
// ---- what the lower tiers do ----
function roomDisc(tid, pos) { const pc = posCoach(tid, pos); return pc ? pc.acct : 38; } // blown assignments and flags before the snap: the position coach's Accountability
function teachMult(tid, pos) { const pc = posCoach(tid, pos); return 0.9 + (pc ? pc.dev : 38) / 500; } // ~0.95-1.1: learning a new position is the position coach's technique
// (a vacant job is done badly by somebody: 38)
function specVal(t, role, key) { const c = asst(t, role); return c && typeof c[key] === 'number' ? c[key] : 38; }
// tendencies: the play-caller's sheet, a share of the coordinator's when the head coach calls it, bent by each specialist
function applyLean(tn, role, lean, s) {
  const L = LEANS[role] && LEANS[role][lean];
  if (!L) return;
  for (const k in L[1]) { if (typeof tn[k] !== 'number') continue; tn[k] = k === 'zone' ? round2(clamp(tn[k] + L[1][k] * s, 0.05, 0.95)) : round2(clamp(tn[k] * (1 + L[1][k] * s), 0, 0.95)); }
}
const BOOK_SHARE = { lean: 0.135, pk: 0.115 }; // how much of his own a specialist puts in the book: the same for everyone, it is what he brings that differs
function leanStrength(t, sp) { // a touch more when his position coaches think the same way
  const echo = POS_ROLES.filter(r => SPEC_OVER[r] === sp.role).map(r => asst(t, r)).filter(c => c && c.lean === sp.lean).length;
  return BOOK_SHARE.lean * (1 + 0.15 * echo);
}
const TEND_CACHE = {};
function blendedTend(t, side) {
  const key = t.id + side, hit = TEND_CACHE[key];
  if (hit && hit.ver === TEND_VER && hit.st === state) return hit.t;
  const caller = side === 'O' ? offCaller(t) : defCaller(t), coord = C(side === 'O' ? t.oc : t.dc);
  let tn;
  [caller, coord, ...SPEC_ROLES.map(r => asst(t, r))].forEach(c => { ensureOffPk(c); });
  if (!caller) tn = Object.assign({}, side === 'O' ? OFF_ARCH.WCO.t : DEF_ARCH.C3.t);
  else if (caller.role === 'HC') { tn = Object.assign({}, caller.ct); if (coord && coord.t) for (const k in tn) if (typeof tn[k] === 'number' && typeof coord.t[k] === 'number') tn[k] = round2(tn[k] * 0.7 + coord.t[k] * 0.3); }
  else tn = Object.assign({}, caller.t);
  if (side === 'O') { // the pass game and run game coordinators install their packages on top of the caller's sheet
    tn.pers = Object.assign({}, tn.pers); ensureOffSheet(tn, caller ? caller.arch : 'WCO'); tn.by = {};
    for (const r of ['PGC', 'RGC']) { const sp = asst(t, r); if (!sp || !sp.pks) continue; const b = BOOK_SHARE.pk; for (const id of sp.pks) { if (!OFF_PK[id]) continue; const had = OFF_PK[id][3](tn); OFF_PK[id][2](tn, b); if (!had && !OFF_PK[id][3](tn)) OFF_PK[id][2](tn, b); if (!tn.by[id]) tn.by[id] = sp.id; } } // he brought it: more of it, and his name on it
    for (const k in tn) if (typeof tn[k] === 'number') tn[k] = round2(clamp(tn[k], 0, 0.95));
  } else { const sp = asst(t, 'DRC'); if (sp) applyLean(tn, 'DRC', sp.lean, leanStrength(t, sp)); }
  if (side === 'D') { const pk = teamDefPk(t); tn.pk = pk; tn.dime = pk.dime; tn.man = pkShare(pk.sh, MAN_SHELLS); tn.high = pkShare(pk.sh, HIGH_SHELLS); tn.blitz = pkShare(pk.pr, ['BLITZ', 'FZ']); tn.sim = pk.pr.SIM || 0; tn.stunt = pk.stunt; }
  TEND_CACHE[key] = { ver: TEND_VER, st: state, t: tn };
  return tn;
}
// where the call sheet's flavour comes from, for the Staff page
function tendInfluences(t, side) {
  const out = [], caller = side === 'O' ? offCaller(t) : defCaller(t), coord = C(side === 'O' ? t.oc : t.dc);
  if (caller && caller.role === 'HC' && coord) out.push(`${cname(coord)} (coordinator) shapes about 30% of the head coach's call sheet`);
  if (side === 'D') { const sp = asst(t, 'DPC'); if (sp) { ensureDefPk(sp); out.push(`${cname(sp)} (DPC) installed: ${sp.pks.map(id => PK_NAME[id]).join(', ') || 'nothing of his own'}`); } }
  if (side === 'O') for (const r of ['PGC', 'RGC']) { const sp = asst(t, r); if (sp) { ensureOffPk(sp); out.push(`${cname(sp)} (${r}) installed: ${sp.pks.map(id => PK_NAME[id]).join(', ')}`); } }
  for (const r of SPEC_ROLES) { if (ASST_SIDE[r] !== side || r !== 'DRC') continue; const sp = asst(t, r); if (!sp) continue; const s = leanStrength(t, sp), L = LEANS[r][sp.lean];
    out.push(`${cname(sp)} (${r}): ${Object.entries(L[1]).map(([k, v]) => `${{ deep: 'deep shots', pa: 'play-action', quick: 'quick game', boot: 'bootlegs', screen: 'screens', zone: 'zone runs', qbRun: 'QB runs', rpo: 'RPOs', blitz: 'blitzes', sim: 'simulated pressure', man: 'man coverage', high: 'two-high shells', stunt: 'stunts', base: 'base personnel' }[k] || k} ${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * s * 100)}%`).join(', ')}`); }
  return out;
}
// ---- the ladder ----
// what he was in the job he leaves: he is that again if he ever goes back to it
function keepPast(c, tier, keys) { const o = { role: c.role }; for (const k of keys) o[k] = c[k]; c.past = Object.assign(c.past || {}, { [tier]: o }); }
function promoteToSpecialist(c) {
  const role = SPEC_OVER[c.role];
  c.role = role; c.tier = 3; { const was = asstAvg(Object.assign({}, c, { role: 'QB' })), d = c.dev; keepPast(c, 'pos', POS_KNOBS); c.drl = linkRoll(c, 'drl', d); c.film = linkRoll(c, 'film', was, 0.25); c.adj = linkRoll(c, 'adj', was, 0.25); for (const k of POS_KNOBS) delete c[k]; } // a good teacher usually runs good drills; whether he can read film nobody knows yet
  if (!LEANS[role][c.lean]) c.lean = pick(Object.keys(LEANS[role]));
  delete c.pks; ensureDefPk(c); ensureOffPk(c);
  c.yrs = 0; updateCoachOvr(c); TEND_VER++;
  return c;
}
// his playbook becomes his own: the one he learned under (his club's, or the last coach he worked for who had one), with his
// lean baked in and his packages on top. A man who never learned one draws his own from two traditions.
function promoteToCoordinator(c, roots) {
  const side = ASST_SIDE[c.role], from = c.role, role = side === 'O' ? 'OC' : 'DC';
  giveSheet(c, side, roots === undefined ? rootsOf(c) : roots); delete c.bg;
  if (LEANS[from]) applyLean(c.t, from, c.lean, 0.22);
  keepPast(c, 'spec', SPEC_KNOBS);
  c.k = { plan: linkRoll(c, 'plan', c.film), know: linkRoll(c, 'know', c.film), camp: linkRoll(c, 'camp', c.drl), pc: linkRoll(c, 'pc', c.adj) }; // a good assistant is a good bet, not a sure thing
  if (role === 'DC') { for (const id of c.pks || []) { if (SHELLS[id]) c.pk.sh[id] = (c.pk.sh[id] || 0) + 0.15; else if (PRESSURES[id]) c.pk.pr[id] = (c.pk.pr[id] || 0) + 0.12; else if (id === 'DISG') c.pk.disg = Math.min(0.6, c.pk.disg + 0.25); else if (id === 'STUNT') c.pk.stunt = Math.min(0.5, c.pk.stunt + 0.1); } normShares(c.pk.sh); normShares(c.pk.pr); }
  if (role === 'OC') { c.t.pers = Object.assign({}, c.t.pers); for (const id of c.pks || []) if (OFF_PK[id]) OFF_PK[id][2](c.t, 0.15); for (const k in c.t) if (typeof c.t[k] === 'number') c.t[k] = round2(clamp(c.t[k], 0, 0.95)); }
  delete c.pks;
  c.role = role; c.tier = 2; for (const k of [...SPEC_KNOBS, ...POS_KNOBS]) delete c[k]; delete c.called; delete c.seen; c.promoted = state.season;
  updateCoachOvr(c); TEND_VER++;
  return c;
}
// a coordinator becomes a head coach: he keeps his side of the ball and often the play sheet; a special teams man runs the building and leaves the calls to his coordinators
function promoteToHead(c) {
  const from = c.role, side = from === 'OC' ? 'O' : from === 'DC' ? 'D' : 'ST', own = c.t, st = side === 'ST';
  c.role = 'HC'; c.past = Object.assign(c.past || {}, { co: { role: from, k: Object.assign({}, c.k) } });
  // what he did as a coordinator says something about his practices and a little about his game days. Nothing he did says whether he can
  // hold a building together or keep it in line: that is the gamble, and only the kind of man he is gives a hint.
  { const o = c.k, up = st ? 3 : 0, r = (k, old, w) => Math.round(clamp(linkRoll(c, k, old, w) + up, 15, 97)); // (a special teams coach has worked with the whole roster)
    c.k = { prac: r('prac', st ? o.tech : o.camp), gm: r('gm', st ? undefined : o.pc, 0.25), dis: r('dis', undefined, 0), tb: r('tb', undefined, 0), pc: st ? Math.round(clamp(gauss(42, 8), 20, 90)) : o.pc }; }
  c.t = { aggr: round2(clamp(gauss(0.5, 0.17), 0.05, 0.95)), clock: round2(clamp(gauss(0.5, 0.17), 0.05, 0.95)), bg: side };
  if (st) { c.t.caller = null; delete c.ct; c.arch = null; delete c.pk; }
  else { c.ct = own; c.t.caller = rand() < (side === 'O' ? 0.75 : 0.65) ? side : null; } // his playbook comes with him, called or not
  c.promoted = state.season; updateCoachOvr(c); TEND_VER++;
  return c;
}
function promoteHeadCost(c) { return round2(Math.max(c.sal || 0, coachAsk(c, 'HC') * 0.85)); } // an in-house promotion comes a little cheaper than the open market
function userPromote(cid) { // from the Staff page: move one of your own assistants up into an open job above him
  const c = C(cid), t = T(state.userTid);
  if (c && c.tid === t.id && ['OC', 'DC', 'STC'].includes(c.role)) {
    if (t.hc) return 'Let your head coach go first';
    const sal = promoteHeadCost(c);
    if (sal - (c.sal || 0) > staffRoom(t.id) + 0.001) return `Not enough staff budget: he would want ${fmtMoney(sal)} as head coach`;
    const was = ROLE_LABEL[c.role].toLowerCase(), key = c.role.toLowerCase();
    t[key] = null; c.tid = -1; delete c.prom; promoteToHead(c); hireCoach(t.id, c.id, true);
    signCoachContract(c, sal, askYears(c, 'HC'), askGtd(c, 'HC')); setCaller(t);
    addNews(`${t.abbr} promoted ${was} ${cname(c)} to head coach.`, [t.id], 'coach');
    return null;
  }
  if (!c || c.tid !== t.id || !isAsst(c)) return 'He is not on your staff';
  if (SPEC_ROLES.includes(c.role)) {
    const key = ASST_SIDE[c.role] === 'O' ? 'oc' : 'dc';
    if (t[key]) return 'Fire your coordinator first';
    const name = cname(c), roots = rootsOf(c); t.asst[c.role] = null; c.tid = -1; promoteToCoordinator(c, roots); hireCoach(t.id, c.id, true);
    addNews(`${t.abbr} promoted ${name} to ${ROLE_LABEL[c.role].toLowerCase()} (${schemeLabel(c)}).`, [t.id], 'coach');
  } else {
    const up = SPEC_OVER[c.role];
    if (asst(t, up)) return 'That job is not open';
    t.asst[c.role] = null; promoteToSpecialist(c); setAsst(t, up, c, true);
    addNews(`${t.abbr} promoted ${cname(c)} to ${ASST_LABEL[up].toLowerCase()}.`, [t.id], 'coach');
  }
  return null;
}
function asstOffseason(recs, rank, pf, pa) {
  for (const t of state.teams) {
    if (!t.asst) continue;
    const r = recs[t.id];
    for (const role of ASST_ROLES) { const c = asst(t, role); if (!c) continue; c.yrs = (c.yrs || 0) + 1; c.hist.push({ s: state.season, tid: t.id, role, w: r.w, l: r.l, off: rank(pf, r.pf, true), def: rank(pa, r.pa, false) }); if (c.hist.length > 25) c.hist.shift(); }
  }
  for (const c of Object.values(state.coaches)) {
    if (!isAsst(c)) continue;
    const drift = c.age < 42 ? 0.5 : c.age < 58 ? -0.5 : -1.4;
    for (const k of asstKeys(c)) if (typeof c[k] === 'number') c[k] = Math.round(clamp(c[k] + gauss(drift, 1.5), 15, 97));
    updateCoachOvr(c);
  }
  // the ladder: good position coaches get specialist jobs, good specialists get coordinator interviews
  for (const c of Object.values(state.coaches)) {
    if (!isAsst(c) || c.age >= 62) continue;
    const mine = c.tid === state.userTid && !isAI(state.userTid);
    if (SPEC_ROLES.includes(c.role) && asstAvg(c) >= 65 && (c.yrs || 0) >= 2 && rand() < 0.14) {
      const roots = rootsOf(c);
      if (c.tid >= 0) { if (mine) addNews(`${ASST_LABEL[c.role]} ${cname(c)} is leaving to interview for coordinator jobs.`, [c.tid], 'coach'); vacateCoach(c); }
      promoteToCoordinator(c, roots);
    } else if (POS_ROLES.includes(c.role) && asstAvg(c) >= 63 && (c.yrs || 0) >= 2 && rand() < 0.1) {
      if (c.tid >= 0) { if (mine) addNews(`${ASST_LABEL[c.role]} ${cname(c)} is leaving for a bigger job elsewhere.`, [c.tid], 'coach'); vacateCoach(c); }
      promoteToSpecialist(c);
    }
  }
  // other clubs turn over a few assistants every year
  for (const t of state.teams) { if (!isAI(t.id) || !t.asst) continue; for (const role of ASST_ROLES) { const c = asst(t, role); if (c && rand() < (c.ovr < 42 ? 0.3 : 0.05)) vacateCoach(c); } }
  TEND_VER++;
}
// ---- how you see them: words, and a little unsure until you have worked with a man ----
function asstSeen(c, key) { // your staff's read of him: rough until he has worked for you a while
  const mine = c.tid === state.userTid, sd = mine ? ((c.yrs || 0) >= 3 ? 2 : (c.yrs || 0) >= 1 ? 6 : 10) : 12;
  return clamp((c[key] === undefined ? 50 : c[key]) + hashGauss(c.id, 700 + key.charCodeAt(1), 5) * sd, 5, 99);
}
function asstWord(c, key) {
  if (!coachKnown(c)) return "Not interviewed"; // during the search you only know your own staff and the men you have sat down with
  const v = asstSeen(c, key);
  return v >= 78 ? 'Excellent' : v >= 64 ? 'Good' : v >= 46 ? 'Average' : v >= 34 ? 'Below average' : 'Poor';
}
function asstWordCls(w) { return w === 'Excellent' || w === 'Good' ? 'good' : w === 'Poor' || w === 'Below average' ? 'bad' : ''; }

// =====================================================================
//  THE COACHING SEARCH
//  Coaches are a web: men who have worked together are tied to each other, and a coach on the market has "his guys".
//  Staff slots are currency. Promise one and the coach you are courting brings his man; keep it and the job is yours
//  to fill. Interviews reveal what a candidate wants: play-calling, staff slots, a player re-signed, money, security.
//  The carousel runs over four days, and every other club is hiring from the same pool.
// =====================================================================
const BOSS = { OC: 'HC', DC: 'HC', STC: 'HC', SC: 'HC', PGC: 'OC', RGC: 'OC', DPC: 'DC', DRC: 'DC', QB: 'PGC', WR: 'PGC', TE: 'PGC', RB: 'RGC', OL: 'RGC', DB: 'DPC', DL: 'DRC', LB: 'DRC' };
const ALL_ROLES = [...COACH_ROLES, ...ASST_ROLES];
const ROLE_TIER = { HC: 1, OC: 2, DC: 2, STC: 2, SC: 2, PGC: 3, RGC: 3, DPC: 3, DRC: 3, QB: 4, RB: 4, WR: 4, TE: 4, OL: 4, DL: 4, LB: 4, DB: 4 };
const CAROUSEL_DAYS = 4, DAY_NAME = ['Head coaches', 'Coordinators', 'Specialists', 'Position coaches'];
// interviews you get for each job, by level: head coach, coordinators, specialists, position coaches
const IV_TIER = { 1: 5, 2: 4, 3: 4, 4: 3 };
function ivLeftOf(role) { const car = state.car; return !car ? 0 : car.ivLeft[role] !== undefined ? car.ivLeft[role] : IV_TIER[ROLE_TIER[role]] || 0; }
function subRoles(role) { const out = []; const walk = r => { for (const k in BOSS) if (BOSS[k] === r) { out.push(k); walk(k); } }; walk(role); return out; }
function staffCoach(t, role) { return COACH_ROLES.includes(role) ? C(t[role.toLowerCase()]) : asst(t, role); }
function roleName(r) { return ROLE_LABEL[r] || r; }
// ---- the web ----
function linkOf(a, b) { return a && b && a.links ? (a.links[b.id] || 0) : 0; }
function addLink(a, b, v) { if (!a || !b || a === b) return; a.links = a.links || {}; b.links = b.links || {}; const n = round2(clamp((a.links[b.id] || 0) + v, 0, 1)); if (n <= 0.02) { delete a.links[b.id]; delete b.links[a.id]; } else a.links[b.id] = b.links[a.id] = n; }
function linkWord(v) { return v >= 0.7 ? 'right-hand man' : v >= 0.5 ? 'close' : v >= 0.3 ? 'has worked with him' : 'knows him'; }
function isAbove(a, b) { let r = b; while (BOSS[r]) { r = BOSS[r]; if (r === a) return true; } return false; }
// a season together ties a staff: strongest up and down the chain of command
function webSeason() {
  for (const c of Object.values(state.coaches)) if (c.links) for (const id in c.links) { const o = C(+id); if (!o) { delete c.links[id]; continue; } if (o.tid !== c.tid || c.tid < 0) c.links[id] = round2(c.links[id] * 0.95); if (c.links[id] < 0.05) delete c.links[id]; }
  for (const t of state.teams) { const st = ALL_ROLES.map(r => staffCoach(t, r)).filter(Boolean); for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) addLink(st[i], st[j], isAbove(st[i].role, st[j].role) || isAbove(st[j].role, st[i].role) ? 0.16 : 0.05); }
}
function seedWeb() { // a league that already has a history
  for (const t of state.teams) { const st = ALL_ROLES.map(r => staffCoach(t, r)).filter(Boolean); for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) if (!linkOf(st[i], st[j])) { const chain = isAbove(st[i].role, st[j].role) || isAbove(st[j].role, st[i].role); addLink(st[i], st[j], chain ? 0.15 + rand() * 0.6 : rand() * 0.3); } }
  const free = Object.values(state.coaches).filter(c => c.tid < 0);
  for (const c of free) { if (c.links && Object.keys(c.links).length) continue;     const n = c.college ? 0 : ROLE_TIER[c.role] <= 2 ? Math.round(repOf(c) * 8 + rand() * 2) : randInt(0, 2); // the longer a man has been around, the more people he has
    for (let i = 0; i < n; i++) { const o = pick(free); if (o !== c && ROLE_TIER[o.role] !== ROLE_TIER[c.role]) addLink(c, o, 0.25 + rand() * 0.65); } }
}
// ---- reputation, contracts, the staff budget ----
function repOf(c) { // 0..1: what the league thinks of him
  const yrs = Math.max(c.hist ? c.hist.length : 0, c.college ? 0 : clamp((c.age - 36) / 2, 0, 10)), wins = c.role === 'HC' && c.rec ? c.rec.w / Math.max(1, c.rec.w + c.rec.l) - 0.5 : 0;
  return clamp((c.ovr - 45) / 45 * 0.6 + Math.min(yrs, 10) / 10 * 0.3 + wins * 0.6 + (c.rec && c.rec.titles ? 0.15 : 0) - (c.college ? 0.25 : 0), 0, 1);
}
function repLabel(c) { const r = repOf(c); return c.college ? 'College ranks' : r >= 0.72 ? 'Proven winner' : r >= 0.52 ? 'Established' : r >= 0.34 ? 'On the rise' : 'Unproven'; }
function coachAsk(c, role) {
  role = role || c.role; const v = c.ovr, k = (state.cap || 280) / 280;
  const base = role === 'HC' ? 4 + (v - 50) * 0.24 : role === 'OC' || role === 'DC' ? 1.2 + (v - 50) * 0.09 : role === 'STC' || role === 'SC' ? 0.6 + (v - 50) * 0.03 : SPEC_ROLES.includes(role) ? 0.55 + (v - 50) * 0.02 : 0.32 + (v - 50) * 0.012;
  const floor = role === 'HC' ? 3 : role === 'OC' || role === 'DC' ? 0.9 : SPEC_ROLES.includes(role) ? 0.4 : 0.22;
  return round2(Math.max(floor, base) * k * (c.college ? 0.65 : 1));
}
function askYears(c, role) { const r = repOf(c); return (role || c.role) === 'HC' ? (r >= 0.6 ? 5 : 4) : ROLE_TIER[role || c.role] === 2 ? 3 : 2; }
function askGtd(c, role) { const r = repOf(c), y = askYears(c, role); return r >= 0.7 ? y : r >= 0.45 ? Math.min(y, 2) : 1; }
function ensureCoachContracts() {
  for (const c of Object.values(state.coaches)) if (c.tid >= 0 && c.sal === undefined) { c.sal = coachAsk(c); c.cyrs = randInt(1, askYears(c)); c.cgtd = Math.min(c.cyrs, randInt(0, 2)); }
  for (const t of state.teams) if (t.staffBud === undefined) t.staffBud = round1((27 + rand() * 9) * (state.cap || 280) / 280);
}
function staffPayroll(tid) { const t = T(tid); return round2(ALL_ROLES.reduce((s, r) => { const c = staffCoach(t, r); return s + (c ? c.sal || 0 : 0); }, 0) + (t.staffDead || 0)); }
function staffRoom(tid) { return round2(T(tid).staffBud - staffPayroll(tid)); }
function owedIfFired(c) { return round2((c.sal || 0) * Math.max(0, (c.cgtd || 0))); }
function signCoachContract(c, sal, yrs, gtd) { c.sal = round2(sal); c.cyrs = yrs; c.cgtd = Math.min(yrs, gtd); }
function contractsOffseason() { // a year comes off every deal; guaranteed money from firings clears; expired deals roll over at market
  for (const t of state.teams) { t.staffDead = 0; t.staffBud = round1(t.staffBud * 1.05); }
  for (const c of Object.values(state.coaches)) { if (c.tid < 0 || c.sal === undefined) continue; c.cyrs = (c.cyrs || 1) - 1; c.cgtd = Math.max(0, (c.cgtd || 0) - 1);
    if (c.cyrs <= 0) { signCoachContract(c, Math.max(c.sal, coachAsk(c)), 2, 1); if (c.tid === state.userTid && ROLE_TIER[c.role] <= 2) addNews(`${ROLE_SHORT[c.role]} ${cname(c)}'s contract rolled over: 2 years at ${fmtMoney(c.sal)}.`, [c.tid], 'coach'); } }
}
// ---- who is whose ----
// can coach x take job `role` on team t? Never a sideways move from another club; a step up is fine.
function fitsJob(x, role, t) {
  if (x.tid === t.id) return false;
  const same = x.role === role, up = (POS_ROLES.includes(x.role) && SPEC_OVER[x.role] === role) || (SPEC_ROLES.includes(x.role) && role === (ASST_SIDE[x.role] === 'O' ? 'OC' : 'DC'));
  if (x.tid < 0) return same || up;
  if (x.hiredS === state.season && state.car) return false; // he took a job this week
  return up || (same && t.id === state.userTid && !!state.car); // employed elsewhere: a promotion, or a sideways move if you make it worth his while
}
function isLateral(c, role) { return c.tid >= 0 && c.tid !== state.userTid && ROLE_TIER[role] >= ROLE_TIER[c.role]; }
// will his club fight to keep him? 0..1, falling as your offer pulls away from what he makes now
function clubMatchChance(c, sal) { const now = c.sal || coachAsk(c), r = sal / Math.max(0.05, now); return clamp(0.3 + (c.ovr - 62) * 0.02, 0.1, 0.8) * (r >= 1.5 ? 0.35 : r >= 1.3 ? 0.6 : 1); }
function clubMatchWord(p) { return p >= 0.55 ? 'His club will probably match to keep him' : p >= 0.3 ? 'His club may match to keep him' : 'His club is unlikely to fight for him'; }
function guysOf(c, role, t) { // the men he would bring, strongest tie first, one per job under him
  const out = [], used = new Set(), subs = subRoles(role), rep = repOf(c), cut = 0.75 - 0.45 * rep;
  const cands = Object.keys(c.links || {}).map(id => C(+id)).filter(Boolean).sort((a, b) => linkOf(c, b) - linkOf(c, a));
  for (const x of cands) { const w = linkOf(c, x); if (w < Math.max(0.3, cut) || used.has(x.id)) continue;
    const r = subs.find(s => fitsJob(x, s, t) && !out.some(o => o.role === s)); if (!r) continue;
    out.push({ role: r, cid: x.id, w, firm: w >= 0.72 && rep >= 0.55 }); used.add(x.id); }
  return out;
}
function wantsCall(c, role) {
  role = role || c.role;
  if (role === 'HC') return c.t && c.t.caller ? (repOf(c) >= 0.55 || c.k.pc >= 72 ? 'hard' : 'soft') : 'none';
  if (role === 'OC' || role === 'DC') return c.k.pc >= 72 && repOf(c) >= 0.45 ? 'hard' : c.k.pc >= 55 ? 'soft' : 'none';
  return 'none';
}
function callSide(c, role) { role = role || c.role; return role === 'HC' ? (c.t ? c.t.caller : null) : role === 'OC' ? 'O' : role === 'DC' ? 'D' : null; }
// what he wants from you (worked out once, when you first sit down with him)
function demandsOf(c, role) {
  const car = state.car, u = state.userTid, t = T(u); role = role || c.role;
  if (car && car.dem[c.id] && car.dem[c.id].role === role) return car.dem[c.id];
  const d = { role, call: wantsCall(c, role), slots: guysOf(c, role, t), resign: null, sal: coachAsk(c, role), yrs: askYears(c, role), gtd: askGtd(c, role) };
  if (c.tid >= 0 && c.tid !== u) d.sal = round2(Math.max(d.sal, (c.sal || 0) * (isLateral(c, role) ? 1.2 : 1.08))); // a man with a job does not move for the same money
  if (ROLE_TIER[role] <= 2 && role !== 'STC' && role !== 'SC' && hashGauss(c.id, 91, state.season) > 0.5) {
    const side = role === 'OC' ? 'off' : role === 'DC' ? 'def' : c.t && c.t.bg === 'D' ? 'def' : 'off';
    const p = rosterOf(u).filter(x => x.expiring && SPOTS[x.spot].side === side && ['Elite', 'All-Pro', 'Starter'].includes(tierOf(x))).sort((a, b) => uOvr(b) - uOvr(a))[0];
    if (p) d.resign = p.id;
  }
  if (car) car.dem[c.id] = d;
  return d;
}
// who already holds play-calling on a side (by promise)
function callHeldBy(t, side) { for (const r of ['HC', side === 'O' ? 'OC' : 'DC']) { const c = staffCoach(t, r); if (c && c.prom && c.prom.call === side) return c; } return null; }
function teamAppeal(t) {
  const qb = rosterOf(t.id).filter(p => p.pos === 'QB').sort((a, b) => perOvr(b) - perOvr(a))[0], r = standings()[t.id] || { w: 8, l: 9, t: 0 };
  return clamp(((qb ? perOvr(qb) : 60) - 72) * 0.5, -8, 8) + (r.w / Math.max(1, r.w + r.l + r.t) - 0.5) * 16 - 4 * (t.hcFired || 0);
}
function outsideOffer(c, role) { const open = state.teams.filter(x => x.id !== state.userTid && !staffCoach(x, role)).length; return 52 + (c.ovr - 60) * 0.9 + Math.min(open, 4) * 2 + hashGauss(c.id, 33, state.season) * 5; }
// how he feels about an offer: { score, need, ok, hard (deal-breaker text), notes }
function judgeOffer(c, o) {
  const t = T(state.userTid), d = demandsOf(c, o.role), notes = [];
  let s = 50 + teamAppeal(t), hard = null;
  if (ROLE_TIER[o.role] < ROLE_TIER[c.role]) { s += 12; notes.push(['+', 'A step up for him']); }
  if (c.tid < 0) s += 5;
  if (state.car && state.car.blocked && state.car.blocked[c.id]) hard = 'His club matched your offer and he is staying put';
  if (isLateral(c, o.role)) {
    const home = T(c.tid), tie = Math.max(0, ...ALL_ROLES.map(r => linkOf(c, staffCoach(t, r))));
    s -= 12 + clamp(teamAppeal(home), -8, 10) * 0.6; notes.push(['-', `Under contract with ${home.abbr} in the same job: it takes a clearly better offer`]);
    if (tie >= 0.3) { s += tie * 14; notes.push(['+', 'Has people he trusts on your staff']); }
    if ((c.cyrs || 1) <= 1) { s += 5; notes.push(['+', 'His deal there is almost up']); }
  }
  const ratio = o.sal / d.sal; s += clamp((ratio - 1) * 45, -30, isLateral(c, o.role) ? 30 : 18); // a man with a job can be bought, at a price if (ratio < 0.92) notes.push(['-', 'Money is light']); else if (ratio > 1.08) notes.push(['+', 'Strong money']);
  s += (o.yrs - d.yrs) * 3 + (o.gtd - d.gtd) * 5; if (o.gtd < d.gtd) notes.push(['-', 'Wants more guaranteed years']);
  if (d.call !== 'none') { if (o.call) s += d.call === 'hard' ? 2 : 6; else if (d.call === 'hard') hard = 'He will not come unless he calls the plays'; else { s -= 8; notes.push(['-', 'Would like to call plays']); } }
  for (const g of d.slots) { if (o.slots[g.role] === g.cid) { s += g.w * 6; } else { s -= g.w * (g.firm ? 15 : 6); notes.push(['-', `Wants ${cname(C(g.cid))} as his ${roleName(g.role).toLowerCase()}${g.firm ? ' (insists)' : ''}`]); } }
  if (d.resign) { if (o.resign) s += 2; else { s -= 15; notes.push(['-', `Wants ${pname(P(d.resign))} re-signed`]); } }
  else if (o.resign) s += 3;
  // a man tied to someone still on the market may hold out to follow him
  if (ROLE_TIER[o.role] >= 2 && state.car && state.car.day < CAROUSEL_DAYS - 1) {
    const boss = Object.keys(c.links || {}).map(id => C(+id)).find(b => b && b.tid < 0 && linkOf(c, b) >= 0.7 && ROLE_TIER[b.role] < ROLE_TIER[o.role] && isAbove(b.role, o.role));
    if (boss) hard = `He is waiting to see where ${cname(boss)} lands`;
  }
  const need = isLateral(c, o.role) ? 60 : Math.max(58, outsideOffer(c, o.role)); // he is not shopping himself: there is no outside market to beat, only his own comfort
  return { score: s, need, ok: !hard && s >= need, hard, notes };
}
function interestLabel(j) { if (j.hard) return ['Will not sign', 'bad']; const d = j.score - j.need; return d >= 0 ? ['Ready to sign', 'good'] : d >= -6 ? ['Close', 'warn'] : d >= -15 ? ['Needs more', 'warn'] : ['Not interested', 'bad']; }
function interview(cid, role) { // the job you are interviewing him for is the one that spends the interview
  const c = C(cid), car = state.car;
  if (!car || !c) return 'The search is closed';
  if (car.iv[cid]) return null;
  const key = role || c.role;
  if (ivLeftOf(key) <= 0) return `No interviews left for ${roleName(key).toLowerCase()} candidates`;
  car.ivLeft[key] = ivLeftOf(key) - 1;
  car.iv[cid] = 1; demandsOf(c, key);
  return null;
}
// during the search you only really know your own staff and the men you have sat down with
function coachKnown(c) { return !state.car || c.tid === state.userTid || !!state.car.iv[c.id]; }
// ---- putting a man in a job ----
function placeCoach(t, role, c, quiet) {
  const roots = isAsst(c) ? rootsOf(c) : null;
  if (c.tid >= 0 && staffCoach(t, role) !== c) vacateCoach(c); // he leaves the job he has, at another club or at this one
  if (c.role !== role) { if (POS_ROLES.includes(c.role) && SPEC_ROLES.includes(role)) promoteToSpecialist(c); else if (SPEC_ROLES.includes(c.role)) promoteToCoordinator(c, roots); else if (role === 'HC' && ['OC', 'DC', 'STC'].includes(c.role)) promoteToHead(c); }
  c.hiredS = state.season;
  const cur = staffCoach(t, role);
  if (cur && cur !== c) dismissCoach(t, cur, quiet);
  if (COACH_ROLES.includes(role)) hireCoach(t.id, c.id, true); else setAsst(t, role, c, true);
  if (c.sal === undefined || quiet) signCoachContract(c, coachAsk(c), askYears(c), askGtd(c));
  delete c.college;
}
function dismissCoach(t, c, quiet) { // let go: guaranteed years stay on the budget
  t.staffDead = round2((t.staffDead || 0) + owedIfFired(c));
  if (t.locks) for (const r in t.locks) if (t.locks[r] === c.id) delete t.locks[r];
  if (c.role === 'HC') t.hcFired = (t.hcFired || 0) + 1;
  delete c.prom; delete c.sal; vacateCoach(c);
  if (!quiet) addNews(`${t.abbr} let ${ROLE_SHORT[c.role] || c.role} ${cname(c)} go.`, [t.id], 'coach');
}
function setCaller(t) { // play-calling follows the promises; without one the head coach's own habit stands
  const hc = C(t.hc); if (!hc) return;
  for (const side of ['O', 'D']) { const co = C(side === 'O' ? t.oc : t.dc);
    if (co && co.prom && co.prom.call === side && hc.t.caller === side) { hc.t.caller = null; }
    if (hc.prom && hc.prom.call === side && hc.t.caller !== side) { hc.t.caller = side; if (!sheetOf(hc, side)) giveSheet(hc, side); } }
  TEND_VER++;
}
// you and the candidate have a deal
function userHire(cid, o) {
  const c = C(cid), t = T(state.userTid), j = judgeOffer(c, o);
  if (!j.ok) return j.hard || 'He turned the offer down';
  const cur = staffCoach(t, o.role);
  if (t.locks && t.locks[o.role] && cur) return `That job was promised to ${cname(C(t.locks[o.role]))}'s staff`;
  const cost = o.sal - (cur ? cur.sal || 0 : 0) + (cur ? owedIfFired(cur) : 0);
  if (cost > staffRoom(t.id) + 0.001) return 'Over your staff budget';
  if (isLateral(c, o.role) && state.car) { // his club gets one chance to match
    const car = state.car, home = T(c.tid); car.roll = car.roll || {}; car.blocked = car.blocked || {};
    if (car.roll[c.id] === undefined) car.roll[c.id] = rand();
    if (car.roll[c.id] < clubMatchChance(c, o.sal)) {
      car.blocked[c.id] = 1; signCoachContract(c, round2(Math.max(c.sal || 0, o.sal)), Math.max(c.cyrs || 1, 2), Math.max(c.cgtd || 0, 1));
      addNews(`${home.abbr} matched ${t.abbr}'s offer to keep ${roleName(c.role).toLowerCase()} ${cname(c)}: ${fmtMoney(c.sal)}/yr.`, [t.id, home.id], 'coach');
      return `${home.abbr} matched your offer. He is staying.`;
    }
    addNews(`${t.abbr} hired ${cname(c)} away from ${home.abbr}.`, [t.id, home.id], 'coach');
  }
  placeCoach(t, o.role, c);
  signCoachContract(c, o.sal, o.yrs, o.gtd);
  c.prom = { call: o.call ? callSide(c, o.role) : null, slots: Object.assign({}, o.slots), resign: o.resign ? (demandsOf(c, o.role).resign || o.resignPid || null) : null };
  addNews(`${t.abbr} hired ${roleName(o.role).toLowerCase()} ${cname(c)}${schemeLabel(c) ? ' (' + schemeLabel(c) + ')' : ''}: ${o.yrs} yr, ${fmtMoney(o.sal)}/yr.`, [t.id], 'coach');
  // the slots you promised: his men come with him, and those jobs are his to keep
  t.locks = t.locks || {};
  for (const role in o.slots) { const g = C(o.slots[role]); if (!g || !fitsJob(g, role, t)) continue; placeCoach(t, role, g, true); t.locks[role] = c.id; addNews(`${cname(c)} brought ${cname(g)} as his ${roleName(role).toLowerCase()}.`, [t.id], 'coach'); queueRequests(g, role); }
  setCaller(t);
  if (state.car) delete state.car.dem[c.id];
  return null;
}
// a man who arrives with his boss has people of his own: these come to you as requests, not demands
function queueRequests(g, role) {
  const t = T(state.userTid), car = state.car; if (!car) return;
  for (const x of guysOf(g, role, t)) if (!(t.locks && t.locks[x.role])) car.req.push({ by: g.id, role: x.role, cid: x.cid, w: x.w });
}
function answerRequest(i, yes) {
  const car = state.car, r = car.req[i], t = T(state.userTid); if (!r) return 'No such request';
  car.req.splice(i, 1);
  if (!yes) return null;
  const g = C(r.cid), by = C(r.by);
  if (!g || !by || !fitsJob(g, r.role, t)) return 'He is no longer available';
  const cur = staffCoach(t, r.role), cost = coachAsk(g, r.role) - (cur ? cur.sal || 0 : 0) + (cur ? owedIfFired(cur) : 0);
  if (cost > staffRoom(t.id) + 0.001) return 'Over your staff budget';
  placeCoach(t, r.role, g, true); (t.locks = t.locks || {})[r.role] = by.id; (by.prom = by.prom || { slots: {} }).slots[r.role] = g.id;
  addNews(`${cname(by)} brought ${cname(g)} as his ${roleName(r.role).toLowerCase()}.`, [t.id], 'coach');
  queueRequests(g, r.role);
  return null;
}
function userFire(role) {
  const t = T(state.userTid), c = staffCoach(t, role); if (!c) return 'Nobody holds that job';
  if (t.locks && t.locks[role] && C(t.locks[role]) && C(t.locks[role]).tid === t.id) return `You promised ${cname(C(t.locks[role]))} that job for his man. Promises are kept.`;
  dismissCoach(t, c); return null;
}
// ---- other clubs: a hire brings the men tied to him ----
function bringNetwork(t, c, role) {
  let n = 0;
  for (const g of guysOf(c, role, t)) { if (!fitsJob(C(g.cid), g.role, t)) continue; // the last man in may have brought him along already
    const cur = staffCoach(t, g.role); if (cur && linkOf(c, cur) >= g.w) continue; if (rand() < 0.35 + g.w * 0.5) { placeCoach(t, g.role, C(g.cid), true); n++; bringNetwork(t, C(g.cid), g.role); } }
  return n;
}
function aiHireRoles(roles) {
  for (const role of roles) for (const t of shuffle([...state.teams])) {
    if (!isAI(t.id) || staffCoach(t, role)) continue;
    const pool = Object.values(state.coaches).filter(c => c.tid < 0 && (c.role === role || fitsJob(c, role, t)) && !(c.role !== role && ROLE_TIER[c.role] - ROLE_TIER[role] !== 1));
    const boss = BOSS[role] ? staffCoach(t, BOSS[role]) : null;
    const sc = c => (c.role === role ? c.ovr : c.ovr - 4) + (boss ? linkOf(boss, c) * 14 : 0) + (COACH_ROLES.includes(role) && c.role === role ? hireScore(t, c) - c.ovr : 0) + gauss(0, 3);
    pool.sort((a, b) => sc(b) - sc(a));
    const c = pool[0] || (COACH_ROLES.includes(role) ? genCoach(role) : genAssistant(role));
    placeCoach(t, role, c, true);
    if (ROLE_TIER[role] <= 2 || t.id === state.userTid) addNews(`${t.abbr} hired ${roleName(role).toLowerCase()} ${cname(c)}${schemeLabel(c) ? ' (' + schemeLabel(c) + ')' : ''}.`, [t.id], 'coach');
    if (ROLE_TIER[role] <= 3) bringNetwork(t, c, role);
  }
  TEND_VER++;
}
// ---- other clubs come for your people ----
// A club with an open job can ask for one of yours: a step up for him, or the same job next to a man he is tied to.
// A sideways move you can match. A promotion is hard to talk a man out of.
// There is no limit on how many come calling: good coaches on winning clubs draw the most interest, each man is approached once a year,
// and every offer you match makes him dearer. What keeps a great staff together is money.
const RAID = { promo: 0.10, lateral: 0.12, tie: 0.3 };
function genRaids(roles) {
  const car = state.car, u = state.userTid, ut = T(u);
  if (!car || isAI(u)) return;
  car.raids = car.raids || []; car.raided = car.raided || {};
  const ur = standings()[u] || { w: 8, l: 9, t: 0 }, heat = 0.5 + clamp((ur.w / Math.max(1, ur.w + ur.l + ur.t) - 0.4) / 0.4, 0, 1); // winners get raided
  for (const role of roles) for (const t of shuffle([...state.teams])) {
    if (t.id === u || staffCoach(t, role) || car.raids.some(r => r.tid === t.id)) continue;
    const boss = BOSS[role] ? staffCoach(t, BOSS[role]) : null;
    const cands = ALL_ROLES.map(r => staffCoach(ut, r)).filter(c => c && c.hiredS !== state.season && !car.raided[c.id]).map(c => {
      const same = c.role === role, up = (POS_ROLES.includes(c.role) && SPEC_OVER[c.role] === role) || (SPEC_ROLES.includes(c.role) && role === (ASST_SIDE[c.role] === 'O' ? 'OC' : 'DC')) || (role === 'HC' && (c.role === 'OC' || c.role === 'DC'));
      if (!same && !up) return null;
      const tie = boss ? linkOf(boss, c) : 0;
      const q = clamp((c.ovr - 60) / 25, 0, 1.2); // how good the league thinks he is
      const p = up ? 0.01 + q * RAID.promo * heat + tie * RAID.tie : Math.max(0, q - 0.6) * RAID.lateral * heat + (tie >= 0.3 ? tie * RAID.tie : 0);
      return { c, up, tie, p };
    }).filter(x => x && rand() < x.p).sort((a, b) => b.c.ovr + b.tie * 10 - a.c.ovr - a.tie * 10);
    const x = cands[0]; if (!x) continue;
    const sal = round2(Math.max(coachAsk(x.c, role), (x.c.sal || 0) * (x.up ? 1.1 : 1.2)));
    car.raids.push({ cid: x.c.id, tid: t.id, role, promo: x.up, sal, yrs: askYears(x.c, role), tie: x.tie, roll: rand(), by: boss ? boss.id : null }); car.raided[x.c.id] = 1;
    addNews(`${t.abbr} want your ${roleName(x.c.role).toLowerCase()} ${cname(x.c)}${x.up ? ` as their ${roleName(role).toLowerCase()}` : ''}${boss && x.tie >= 0.4 ? ` (${cname(boss)} asked for him)` : ''}. Answer on the Staff page before you advance.`, [u], 'coach');
  }
}
function raidStayChance(r) { const c = C(r.cid), hc = C(T(state.userTid).hc); return r.promo ? 0.3 + (hc && linkOf(hc, c) >= 0.5 ? 0.2 : 0) : r.tie >= 0.6 ? 0.5 : 0.85; }
function raidLeave(r) {
  const c = C(r.cid), ut = T(state.userTid), t = T(r.tid); if (!c || c.tid !== ut.id || staffCoach(t, r.role)) return false;
  const was = roleName(c.role).toLowerCase();
  if (ut.locks) for (const k in ut.locks) if (ut.locks[k] === c.id) delete ut.locks[k];
  delete c.prom; placeCoach(t, r.role, c, true); signCoachContract(c, r.sal, r.yrs, askGtd(c, r.role));
  addNews(`${ut.abbr} ${was} ${cname(c)} left to become ${t.abbr}'s ${roleName(r.role).toLowerCase()}.`, [ut.id, t.id], 'coach');
  return true;
}
function resolveRaids() { const car = state.car; if (!car || !car.raids) return; for (const r of car.raids) raidLeave(r); car.raids = []; }
// keep = pay him what they offered to stay. Returns a message for the player.
function answerRaid(i, keep) {
  const car = state.car, r = car && car.raids ? car.raids[i] : null; if (!r) return 'That offer is gone';
  const c = C(r.cid), t = T(state.userTid), club = T(r.tid);
  car.raids.splice(i, 1);
  if (!c || c.tid !== t.id) return 'He is no longer on your staff';
  if (!keep) { raidLeave(r); return `${cname(c)} is off to ${club.abbr}.`; }
  if (r.sal - (c.sal || 0) > staffRoom(t.id) + 0.001) { car.raids.splice(i, 0, r); return 'Over your staff budget: you cannot match that'; }
  if (r.roll < raidStayChance(r)) {
    signCoachContract(c, Math.max(c.sal || 0, r.sal), Math.max(c.cyrs || 1, r.yrs), Math.max(c.cgtd || 0, 1));
    addNews(`${t.abbr} ${r.promo ? 'talked' : 'matched an offer to keep'} ${roleName(c.role).toLowerCase()} ${cname(c)}${r.promo ? ' out of leaving' : ''}: ${fmtMoney(c.sal)}/yr.`, [t.id], 'coach');
    return `${cname(c)} is staying.`;
  }
  raidLeave(r); return `${cname(c)} thanked you for the offer and took the ${club.abbr} job anyway.`;
}
function genCollegeClass() { // fresh faces: no ties, cheap, and nobody really knows
  for (const [role, n] of [['HC', 5], ['OC', 6], ['DC', 6], ['STC', 3], ['SC', 3], ...SPEC_ROLES.map(r => [r, 4]), ...POS_ROLES.map(r => [r, 6])]) for (let i = 0; i < n; i++) {
    const c = COACH_ROLES.includes(role) ? genCoach(role, { q: gauss(-0.15, 1.35) }) : genAssistant(role, { q: gauss(-0.15, 1.35) });
    c.college = true; c.age = clamp(c.age - randInt(2, 8), 28, 60); c.links = {};
  }
}
// where every coach stood before the carousel started, and the list of moves once it is over
function carouselSnap() {
  const jobs = {}, at = {};
  for (const t of state.teams) for (const r of ALL_ROLES) { const c = staffCoach(t, r); if (c) { jobs[t.id + ':' + r] = c.id; at[c.id] = { tid: t.id, role: r, name: cname(c) }; } }
  return { jobs, at };
}
function carouselWrap() {
  const snap = state.carSnap; if (!snap) return;
  const now = carouselSnap(), moves = [];
  for (const t of state.teams) for (const r of ALL_ROLES) {
    const was = snap.jobs[t.id + ':' + r], is = now.jobs[t.id + ':' + r]; if (was === is) continue;
    const c = C(is), old = snap.at[was], prev = is !== undefined ? snap.at[is] : null, oldNow = was !== undefined ? now.at[was] : null;
    moves.push({ tid: t.id, role: r, tier: ROLE_TIER[r] || 3,
      inName: c ? cname(c) : null, inId: is, scheme: c && schemeLabel(c) || '',
      from: !c ? '' : !prev ? ((snap.col || []).includes(c.id) ? 'from the college ranks' : 'was out of the league') : prev.tid === t.id ? `promoted from ${roleName(prev.role).toLowerCase()}` : `was ${T(prev.tid).abbr} ${roleName(prev.role).toLowerCase()}`,
      outName: old ? old.name : null, outId: was,
      to: !old ? '' : !oldNow ? (C(was) ? 'out of work' : 'left the league') : oldNow.tid === t.id ? `now ${roleName(oldNow.role).toLowerCase()}` : `now ${T(oldNow.tid).abbr} ${roleName(oldNow.role).toLowerCase()}` });
  }
  state.carWrap = { season: state.season, moves };
  delete state.carSnap;
}
function startCarousel() {
  state.car = { day: 0, iv: {}, ivLeft: {}, dem: {}, req: [], raids: [], raided: {}, blocked: {}, roll: {} };
  if (!state.carSnap) state.carSnap = carouselSnap();
  ensureCoachContracts(); genCollegeClass(); seedWeb();
  state.carSnap.col = Object.values(state.coaches).filter(c => c.college).map(c => c.id); // the college men in this year's pool
  genRaids(['HC']);
}
// the market moves a tier a day; whatever is still open on the last day gets filled
function advanceCarousel() {
  const car = state.car || (startCarousel(), state.car);
  const day = car.day;
  resolveRaids(); // anyone you did not fight for is gone
  if (day === 0) aiHireRoles(['HC']);
  else if (day === 1) aiHireRoles(['OC', 'DC', 'STC', 'SC']);
  else if (day === 2) aiHireRoles(SPEC_ROLES);
  car.day++;
  if (car.day >= CAROUSEL_DAYS) { finishCarousel(); return; }
  genRaids(car.day === 1 ? ['OC', 'DC'] : car.day === 2 ? SPEC_ROLES : POS_ROLES);
}
function finishCarousel() {
  const u = state.userTid, t = T(u);
  if (!isAI(u)) { // your open jobs: the men above them fill what you left (never a promised slot's holder)
    for (const role of ALL_ROLES) if (!staffCoach(t, role)) { const boss = BOSS[role] ? staffCoach(t, BOSS[role]) : null; const pool = Object.values(state.coaches).filter(c => c.tid < 0 && c.role === role).sort((a, b) => b.ovr + (boss ? linkOf(boss, b) * 14 : 0) - a.ovr - (boss ? linkOf(boss, a) * 14 : 0));
      const c = pool[0] || (COACH_ROLES.includes(role) ? genCoach(role) : genAssistant(role)); placeCoach(t, role, c, true); addNews(`${t.abbr} filled the open ${roleName(role).toLowerCase()} job with ${cname(c)}.`, [u], 'coach'); }
  }
  aiHireRoles(ALL_ROLES);
  for (const x of state.teams) { for (const r of ALL_ROLES) { const c = staffCoach(x, r); if (c && c.sal === undefined) signCoachContract(c, coachAsk(c), askYears(c), askGtd(c)); } setCaller(x); }
  // the college men nobody hired go back to campus
  for (const id in state.coaches) { const c = state.coaches[id]; if (c.college && c.tid < 0) { for (const o in c.links || {}) { const x = C(+o); if (x && x.links) delete x.links[c.id]; } delete state.coaches[id]; } }
  carouselWrap();
  state.car = null;
  leaveCoaches();
}
// promised re-signings: a market-value offer keeps your word (it is made for you if you forget)
function promisedResigns(tid) { const t = T(tid), out = []; for (const r of ALL_ROLES) { const c = staffCoach(t, r); if (c && c.prom && c.prom.resign) { const p = P(c.prom.resign); if (p && p.tid === tid && p.expiring) out.push({ c, p }); } } return out; }
function keepResignPromises(tid) {
  for (const { c, p } of promisedResigns(tid)) { const err = resignPlayer(p.id); addNews(err ? `You promised ${cname(c)} that ${pname(p)} would be re-signed, but there was no cap room to make the offer.` : `${T(tid).abbr} re-signed ${p.lbl} ${pname(p)}, as promised to ${cname(c)}.`, [tid], 'sign'); delete c.prom.resign; }
}

// =====================================================================
//  DEFENSIVE PACKAGES
//  A play-caller no longer has "a tendency to play man 35% of the time". He carries packages: coverage shells and
//  pressures, each with a share of his call sheet. His pass defense coordinator brings a few of his own. The
//  familiar numbers (man rate, two-high rate, blitz rate) are read off the result.
// =====================================================================
const SHELLS = { C3: 'Cover 3', C1: 'Cover 1', C2: 'Cover 2', C4: 'Quarters', C2M: '2-Man', C0: 'Cover 0', T2: 'Tampa 2', C6: 'Cover 6' };
const PRESSURES = { FOUR: 'Four-man rush', BLITZ: 'Man blitz', FZ: 'Fire zone', SIM: 'Simulated pressure', THREE: 'Three-man rush' };
const EXTRAS = { STUNT: 'Stunts and twists', DISG: 'Disguise and rotation' };
const PK_NAME = Object.assign({}, SHELLS, PRESSURES, EXTRAS);
const MAN_SHELLS = ['C1', 'C2M', 'C0'], HIGH_SHELLS = ['C2', 'C2M', 'C4', 'T2', 'C6'];
// what each school of defense is built from
const DEF_PK_TEMPLATE = {
  TWOHIGH: { sh: { C4: 0.3, C6: 0.2, C2: 0.2, C3: 0.15, C1: 0.1, C2M: 0.05 }, pr: { FOUR: 0.62, SIM: 0.2, BLITZ: 0.08, FZ: 0.07, THREE: 0.03 }, disg: 0.35 },
  C3: { sh: { C3: 0.55, C1: 0.2, C2: 0.1, C4: 0.1, C0: 0.05 }, pr: { FOUR: 0.72, BLITZ: 0.15, FZ: 0.08, SIM: 0.05 }, disg: 0 },
  WIDE9: { sh: { C1: 0.27, C3: 0.33, C2: 0.15, C4: 0.17, C2M: 0.08 }, pr: { FOUR: 0.75, BLITZ: 0.13, SIM: 0.05, FZ: 0.04, THREE: 0.03 }, disg: 0 },
  MANBLITZ: { sh: { C1: 0.42, C0: 0.08, C2M: 0.14, C3: 0.2, C4: 0.16 }, pr: { FOUR: 0.42, BLITZ: 0.36, SIM: 0.14, FZ: 0.08 }, disg: 0 },
  TWOGAP: { sh: { C3: 0.28, C2: 0.2, C4: 0.17, C1: 0.22, C2M: 0.08, T2: 0.05 }, pr: { FOUR: 0.56, FZ: 0.18, BLITZ: 0.13, SIM: 0.1, THREE: 0.03 }, disg: 0 },
};
function normShares(o) { const s = Object.values(o).reduce((a, b) => a + b, 0) || 1; for (const k in o) o[k] = round2(o[k] / s); return o; }
// a coach's packages from his two traditions (see newMix): the shells follow his coverage lean, the pressures his pressure lean,
// the stunts his front. `mix` may be a tradition's key (one tradition); `front` is the front on his own sheet.
function genDefPk(mix, front) {
  if (typeof mix === 'string') mix = pureMix(DEF_ARCH[mix] ? mix : 'C3', 'D');
  const TA = DEF_PK_TEMPLATE[mix.a] || DEF_PK_TEMPLATE.C3, TB = DEF_PK_TEMPLATE[mix.b] || DEF_PK_TEMPLATE.C3, u = mix.u, jit = o => { const r = {}; for (const k in o) r[k] = o[k] * Math.exp(gauss(0, 0.25)); return r; };
  const blend = (a, b, w) => { const r = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) r[k] = (a[k] || 0) * (1 - w) + (b[k] || 0) * w; return r; };
  const top = (o, n, keep) => { const e = Object.entries(o).sort((a, b) => b[1] - a[1]); const r = {}; e.forEach(([k, v], i) => { if (i < n || k === keep) r[k] = v; }); return normShares(r); };
  front = front || DEF_ARCH[mix.a].t.front;
  const odd = ['3-4', 'Tite'].includes(front), stunt = DEF_ARCH[mix.a].t.stunt * (1 - u.front) + DEF_ARCH[mix.b].t.stunt * u.front, disg = (TA.disg || 0) * (1 - u.cover) + (TB.disg || 0) * u.cover;
  const fr = { UNDER: !odd && rand() < 0.5 ? round2(0.1 + rand() * 0.25) : 0, BEAR: rand() < (odd ? 0.4 : 0.3) ? round2(0.05 + rand() * 0.14) : 0, BIGN: rand() < 0.35 ? round2(0.12 + rand() * 0.28) : 0 };
  return { fr, sh: top(jit(blend(TA.sh, TB.sh, u.cover)), 4), pr: top(jit(blend(TA.pr, TB.pr, u.rush)), 3, 'FOUR'), stunt: round2(clamp(stunt * Math.exp(gauss(0, 0.2)), 0, 0.5)),
    disg: round2(disg >= 0.05 ? clamp(disg * Math.exp(gauss(0, 0.2)), 0, 0.6) : rand() < 0.15 ? 0.2 : 0), lib: genDefLib(mix, front) };
}
// ---------- a coach's own fronts ----------
// A look is one sound way to line the front up: where each lineman puts his hand down ('S3' = strong side, 3 technique).
// A slot a look does not mention stays where the base front has it. 'run' looks are leaned on when a run is expected,
// 'rush' looks on passing downs. Every look keeps a man in or over every interior gap and an edge outside each tackle.
const LOOKS = {
  even: { // 4-3 base: LE, NT, DT, RE
    'Over': { k: '', t: { LE: 'W7', NT: 'W1', DT: 'S3', RE: 'S7' } },
    'Weak shade': { k: 'run', t: { LE: 'W5', NT: 'S1', DT: 'W3', RE: 'S6' } },
    'G': { k: 'run', t: { LE: 'W7', NT: 'W2i', DT: 'S3', RE: 'S7' } },
    'Wide': { k: 'rush', t: { LE: 'WW9', NT: 'W1', DT: 'S3', RE: 'SW9' } },
    'Double 3': { k: 'rush', t: { LE: 'W7', NT: 'W3', DT: 'S3', RE: 'S7' } },
    // Under and Bear: called from the coach's own share of each (pk.fr), not his menu, with the same eleven. Under: the line shifts
    // weak, the nose shades the center strong and the Sam walks up over the tight end. Bear (the 46): the center and both guards
    // covered, the strong end pinched to a 3 and the Sam on the line outside the tight end.
    'Under': { k: 'run', fr: 1, t: { LE: 'W5', DT: 'W3', NT: 'S1', RE: 'S5', SAM: ['S9', 1.5] } },
    'Bear': { k: 'run', fr: 1, t: { LE: 'W9', DT: 'W3', NT: 'S0', RE: 'S3', SAM: ['S9', 0] } },
  },
  odd: { // 3-4 base: LOLB, LDE, NT, RDE, ROLB
    'Okie': { k: '', t: { LOLB: 'W9', LDE: 'W5', NT: 'S0', RDE: 'S5', ROLB: 'S9' } },
    'Tite': { k: '', t: { LOLB: 'W9', LDE: 'W4i', NT: 'S0', RDE: 'S4i', ROLB: 'S9' } },
    'Eagle': { k: 'rush', t: { LOLB: 'W9', LDE: 'W4i', NT: 'S1', RDE: 'S5', ROLB: 'S9' } },
    'Heavy': { k: 'run', t: { LOLB: 'W6', LDE: 'W4', NT: 'S0', RDE: 'S4', ROLB: 'S6' } },
    'Wide': { k: 'rush', t: { LOLB: 'WW9', LDE: 'W4i', NT: 'S0', RDE: 'S4i', ROLB: 'SW9' } },
    // from 3-4 personnel: Under puts the weak outside backer down at a 5 and the strong one stands over the tight end as the Sam;
    // Bear pinches the ends to 3s over the guards
    'Under': { k: 'run', fr: 1, t: { LOLB: 'W5', LDE: 'W3', NT: 'S1', RDE: 'S5', ROLB: 'S9' } },
    'Bear': { k: 'run', fr: 1, t: { LOLB: 'W9', LDE: 'W3', NT: 'S0', RDE: 'S3', ROLB: 'S9' } },
  },
  sub: { // nickel and dime: LE, DT1, DT2, RE
    'Even': { k: '', t: {} },
    'Tilt': { k: 'run', t: { DT1: 'W1', DT2: 'S3' } },
    'Pinch': { k: 'run', t: { LE: 'W5', DT1: 'W2i', DT2: 'S2i', RE: 'S5' } },
    'Wide': { k: 'rush', t: { LE: 'WW9', DT1: 'W3', DT2: 'S3', RE: 'SW9' } },
  },
};
const LOOK_HOME = { '4-3': 'Over', 'Wide-9': 'Wide', '3-4': 'Okie', 'Tite': 'Tite' };
// What a coach carries: his home look and a few changeups in base and in sub, how often his line slants and which way,
// which twist he likes, and how often he walks linebackers up into the gaps. Generated once and kept with him.
// (slants follow his front's tradition, walking linebackers up his pressure's, a corner who travels his coverage's)
function genDefLib(mix, front) {
  if (typeof mix === 'string') mix = pureMix(DEF_ARCH[mix] ? mix : 'C3', 'D');
  front = front || DEF_ARCH[mix.a].t.front; const fam = front === '3-4' || front === 'Tite' ? 'odd' : 'even';
  const menu = (table, home, n) => { const rest = Object.keys(table).filter(k => k !== home && !table[k].fr); shuffle(rest); const w = 0.52 + rand() * 0.25, pick = rest.slice(0, n), ws = pick.map(() => 0.3 + rand());
    const tot = ws.reduce((a, b) => a + b, 0) || 1; return [[home, round2(w)], ...pick.map((k, i) => [k, round2((1 - w) * ws[i] / tot)])]; };
  const j = (m, s) => m * Math.exp(gauss(0, s)), by = (o, d, w) => (o[mix.a] !== undefined ? o[mix.a] : d) * (1 - w) + (o[mix.b] !== undefined ? o[mix.b] : d) * w;
  const sl = by({ TWOHIGH: 0.06, C3: 0.08, WIDE9: 0.1, MANBLITZ: 0.12, TWOGAP: 0.04 }, 0.07, mix.u.front), mug = by({ TWOHIGH: 0.1, MANBLITZ: 0.12 }, 0.03, mix.u.rush);
  const sd = normShares({ S: 0.2 + rand(), W: 0.2 + rand(), P: 0.1 + rand() * 0.6 });
  return { fam, base: menu(LOOKS[fam], LOOK_HOME[front] || Object.keys(LOOKS[fam])[0], 1 + randInt(0, 2)), sub: menu(LOOKS.sub, front === 'Wide-9' ? 'Wide' : 'Even', 1 + randInt(0, 2)),
    travel: rand() < by({ MANBLITZ: 0.45 }, 0.15, mix.u.cover) ? 1 : 0, sl: round2(clamp(j(sl, 0.45), 0, 0.3)), sd, tt: round2(clamp(0.2 + rand() * 0.6, 0, 1)), mug: rand() < 0.3 ? 0 : round2(clamp(j(mug, 0.5), 0, 0.25)) };
}
// a pass defense coordinator's own packages, by what he believes in
const SPEC_PK_POOL = { PRESSURE: ['FZ', 'BLITZ', 'SIM', 'C0', 'STUNT'], MAN: ['C1', 'C2M', 'C0', 'BLITZ'], SHELL: ['T2', 'C6', 'C4', 'C2', 'DISG', 'BIGN'], PENETRATE: ['STUNT', 'UNDER'], TWOGAP: ['BEAR', 'BIGN'] };
function genSpecPk(c) { const pool = (SPEC_PK_POOL[c.lean] || []).slice(); shuffle(pool); return pool.slice(0, c.role === 'DPC' ? 3 : 2); }
// every defense carries some man coverage and brings an extra rusher now and then
function floorDefPk(pk) {
  if (!pk || pk.fl) return pk; pk.fl = 1;
  if (!MAN_SHELLS.some(k => (pk.sh[k] || 0) >= 0.05)) { pk.sh.C1 = Math.max(pk.sh.C1 || 0, 0.07); normShares(pk.sh); }
  if ((pk.pr.BLITZ || 0) + (pk.pr.FZ || 0) < 0.05) { pk.pr.BLITZ = Math.max(pk.pr.BLITZ || 0, 0.06); normShares(pk.pr); }
  return pk;
}
function ensureDefPk(c) {
  if (c && c.pk) floorDefPk(c.pk);
  if (!c) return;
  const own = c.role === 'DC' || (c.role === 'HC' && c.t && c.t.caller === 'D'), s = sheetOf(c, 'D'); // a coach from an older save, built before his packages were
  if (own && !c.pk) { c.pk = genDefPk(mixOf(c, 'D'), s && s.front); }
  if (c.pk && !c.pk.lib) c.pk.lib = genDefLib(mixOf(c, 'D'), s && s.front);
  if ((c.role === 'DPC' || c.role === 'DRC') && !c.pks) c.pks = genSpecPk(c);
}
// the call sheet a team actually carries: the caller's packages (with the coordinator's when the head coach calls it),
// plus whatever the specialists installed
function teamDefPk(t) {
  const caller = defCaller(t), coord = C(t.dc);
  [caller, coord, asst(t, 'DPC'), asst(t, 'DRC')].forEach(ensureDefPk);
  const src = caller && caller.pk ? caller.pk : genDefPk('C3');
  const pk = { sh: Object.assign({}, src.sh), pr: Object.assign({}, src.pr), fr: Object.assign({ UNDER: 0, BEAR: 0, BIGN: 0 }, src.fr || {}), stunt: src.stunt, disg: src.disg, lib: src.lib || null, by: {} };
  if (caller && caller.role === 'HC' && coord && coord.pk) { for (const cat of ['sh', 'pr']) { for (const k in pk[cat]) pk[cat][k] *= 0.7; for (const k in coord.pk[cat]) pk[cat][k] = (pk[cat][k] || 0) + coord.pk[cat][k] * 0.3; } pk.stunt = pk.stunt * 0.7 + coord.pk.stunt * 0.3; pk.disg = pk.disg * 0.7 + coord.pk.disg * 0.3; }
  for (const r of ['DPC', 'DRC']) { const sp = asst(t, r); if (!sp || !sp.pks) continue; const b = BOOK_SHARE.pk;
    for (const id of sp.pks) { if (SHELLS[id]) pk.sh[id] = (pk.sh[id] || 0) + b; else if (PRESSURES[id]) pk.pr[id] = (pk.pr[id] || 0) + b; else if (id === 'STUNT') pk.stunt = Math.min(0.6, pk.stunt + b); else if (id === 'DISG') pk.disg = Math.min(0.7, pk.disg + b * 2); else if (pk.fr[id] !== undefined) pk.fr[id] = round2(Math.min(0.5, pk.fr[id] + b * (id === 'BEAR' ? 1 : 2))); pk.by[id] = sp.id; } }
  // how readily the staff goes to six defensive backs: the caller's own lean (most coaches go sometimes, a few nearly never and a few
  // at every chance), and a pass defense coordinator who believes in shells or in matching up pushes it further
  { const own = c => 0.1 + 0.9 * Math.pow(coachTrait(c, 'dm'), 1.5); pk.dime = caller ? own(caller) : 0.45; if (caller && caller.role === 'HC' && coord) pk.dime = pk.dime * 0.7 + own(coord) * 0.3;
    const dpc = asst(t, 'DPC'); if (dpc && (dpc.lean === 'SHELL' || dpc.lean === 'MAN')) pk.dime += (dpc.lean === 'SHELL' ? 0.12 : 0.06) + 0.09; pk.dime = round2(clamp(pk.dime, 0, 1)); }
  normShares(pk.sh); normShares(pk.pr); pk.stunt = round2(pk.stunt); pk.disg = round2(pk.disg);
  return pk;
}
function pkShare(o, ids) { return round2(ids.reduce((s, k) => s + (o[k] || 0), 0)); }
function pkList(o, names) { return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${names[k]} ${Math.round(v * 100)}%`).join(' · '); }

// =====================================================================
//  OFFENSIVE PACKAGES · FRONTS · WHAT A PLAYBOOK IS CALLED
//  The offense's call sheet is a set of numbers (how often it goes quick, deep, play-action, zone, ...). A package is
//  a named piece of that sheet. Coordinators carry a core; the pass game and run game coordinators install three
//  each. New looks (trips, bunch, tight splits, counter, duo, option routes, max protect, no-huddle) only exist on a
//  sheet if somebody on the staff brought them.
// =====================================================================
const OFF_PK = {
  QUICK: ['Quick game', 'Pass', (t, b) => { t.quick += b * 0.8; }, t => t.quick >= 0.3, t => t.quick],
  SHOT: ['Shot plays', 'Pass', (t, b) => { t.deep += b * 0.6; }, t => t.deep >= 0.17, t => t.deep],
  PA: ['Play-action', 'Pass', (t, b) => { t.pa += b * 0.8; }, t => t.pa >= 0.17, t => t.pa],
  BOOT: ['Bootlegs', 'Pass', (t, b) => { t.boot += b * 0.5; }, t => t.boot >= 0.07, t => t.boot],
  RPO: ['Run-pass options', 'Pass', (t, b) => { t.rpo += b * 0.7; }, t => t.rpo >= 0.1, t => t.rpo],
  SCREEN: ['Screen game', 'Pass', (t, b) => { t.screen += b * 0.5; }, t => t.screen >= 0.09, t => t.screen],
  OPTRT: ['Option routes', 'Pass', (t, b) => { t.optrt += b * 2.2; }, t => t.optrt >= 0.08, t => t.optrt],
  MAXP: ['Max protect', 'Pass', (t, b) => { t.maxp += b * 2; }, t => t.maxp >= 0.1, t => t.maxp],
  IZ: ['Inside zone', 'Run', (t, b) => { t.zone += b; t.wz -= b; }, t => t.zone >= 0.45 && t.wz < 0.5, t => t.zone * (1 - t.wz)],
  WZ: ['Wide zone', 'Run', (t, b) => { t.zone += b; t.wz += b * 2; }, t => t.zone >= 0.45 && t.wz >= 0.5, t => t.zone * t.wz],
  POWER: ['Power', 'Run', (t, b) => { t.zone -= b; }, t => t.zone < 0.55, t => (1 - t.zone) * Math.max(0, 1 - t.counter - t.duo)],
  COUNTER: ['Counter', 'Run', (t, b) => { t.counter += b * 2.5; t.zone -= b * 0.4; }, t => t.counter >= 0.1, t => (1 - t.zone) * t.counter],
  DUO: ['Duo', 'Run', (t, b) => { t.duo += b * 2.5; t.zone -= b * 0.4; }, t => t.duo >= 0.1, t => (1 - t.zone) * t.duo],
  OPTION: ['Zone read', 'Run', (t, b) => { t.qbRun += b * 0.6; t.rpo += b * 0.3; }, t => t.qbRun >= 0.08, t => t.qbRun],
  TRIPS: ['Trips', 'Formation', (t, b) => { t.trips += b * 3; }, t => t.trips >= 0.1, t => t.trips],
  BUNCH: ['Bunch and stack', 'Formation', (t, b) => { t.bunch += b * 3; }, t => t.bunch >= 0.1, t => t.bunch],
  TIGHT: ['Tight splits', 'Formation', (t, b) => { t.tight += b * 3; }, t => t.tight >= 0.1, t => t.tight],
  EMPTY: ['Empty', 'Formation', (t, b) => { t.empty += b * 1.2; }, t => t.empty >= 0.05, t => t.empty],
  PISTOL: ['Pistol', 'Formation', (t, b) => { t.pistol += b * 3; }, t => t.pistol >= 0.1 || t.rpo + t.qbRun > 0.25, t => Math.max(t.pistol, t.rpo + t.qbRun > 0.25 ? 0.35 : 0)],
  FOURWIDE: ['Four-wide', 'Formation', (t, b) => { t.pers[10] = (t.pers[10] || 0) + b * 100; }, t => (t.pers[10] || 0) >= 12, t => (t.pers[10] || 0) / 100],
  TWOTE: ['Two tight ends', 'Formation', (t, b) => { t.pers[12] = (t.pers[12] || 0) + b * 120; t.uc += b; }, t => (t.pers[12] || 0) >= 26, t => (t.pers[12] || 0) / 100],
  HEAVY: ['Heavy sets', 'Formation', (t, b) => { t.pers[13] = (t.pers[13] || 0) + b * 60; t.pers[22] = (t.pers[22] || 0) + b * 40; }, t => (t.pers[13] || 0) + (t.pers[22] || 0) >= 14, t => ((t.pers[13] || 0) + (t.pers[22] || 0)) / 100],
  TWOBACK: ['Two-back', 'Formation', (t, b) => { t.pers[21] = (t.pers[21] || 0) + b * 100; }, t => (t.pers[21] || 0) >= 10, t => (t.pers[21] || 0) / 100],
  MOTION: ['Pre-snap motion', 'Tempo', (t, b) => { t.motion += b * 2; }, t => t.motion >= 0.45, t => t.motion],
  NOHUD: ['No-huddle', 'Tempo', (t, b) => { t.nohud += b * 3; }, t => t.nohud >= 0.1, t => t.nohud],
};
// What a sheet calls, as shares, read the way offenseCall reads it over an ordinary spread of downs: run packages as shares of
// runs, pass packages of passes (play-action and bootlegs of dropbacks), formations and tempo of snaps. A package is installed
// when he calls it at least PK_MIN of the time: the page shows what he runs, and the size of the book and how much of it carries
// over to a new staff read the same list.
const PK_MIN = 0.05;
function offPlan(tn) {
  const g = k => tn[k] || 0, z = g('zone'), wz = tn.wz !== undefined ? tn.wz : 0.4, duo = g('duo'), cnt = g('counter'), uc = clamp(g('uc'), 0, 0.92);
  const ucRun = clamp(uc + 0.15, 0, 0.92), ucPass = clamp(uc - 0.12, 0, 0.92);
  // runs: the back's runs, his quarterback's, draws out of the gun, jet sweeps and reverses
  const wq = g('qbRun') * 0.6, wd = 0.19 * (1 - ucRun), wj = g('motion') * 0.1, wr = g('trick') * 0.25, W = 1 + wq + wd + wj + wr, rb = 1 / W;
  const run = { IZ: rb * z * (1 - duo) * (1 - wz), WZ: rb * z * (1 - duo) * wz, DUO: rb * (z * duo + (1 - z) * (1 - cnt) * duo), COUNTER: rb * (1 - z) * cnt, POWER: rb * (1 - z) * (1 - cnt) * (1 - duo),
    OPTION: wq / W, DRAW: wd / W, JET: wj / W, REV: wr / W, RPO: rb * Math.min(1, g('rpo') * 1.3) * (1 - ucRun) };
  // passes: quick, dropback, deep, screens and the flea flicker; play-action off the dropbacks and shots on early downs
  const q = g('quick'), dp = g('deep'), wP = { QUICK: q * 1.15, DROP: Math.max(0.1, 1 - q - dp), DEEP: dp * 0.85, SCREEN: g('screen') * 1.6 * TUNE.screenW, FLEA: g('trick') * 0.06 }, WP = Object.values(wP).reduce((x, y) => x + y, 0) || 1;
  const pass = {}; for (const k in wP) pass[k] = wP[k] / WP;
  const paRate = Math.min(1, g('pa') * (ucPass * 6 + (1 - ucPass) * 3.8)) * 0.45; // on early downs and short yardage, not in a hurry
  pass.PA = paRate * (pass.DROP + pass.DEEP); pass.BOOT = (pass.QUICK + pass.DROP + pass.DEEP) * g('boot') * (paRate * 1.8 + (1 - paRate) * 0.4) * 0.5;
  pass.OPTRT = (pass.QUICK + pass.DROP) * g('optrt'); pass.MAXP = (pass.DEEP + pass.DROP * paRate) * g('maxp');
  // formations, and the tempo
  const PM = { 10: 1.45, 11: 1.05, 12: 0.8, 13: 0.85, 21: 0.8, 22: 0.8, JUMBO: 0.5 }, pers0 = tn.pers || { 11: 1 }, pers = {}; for (const k in pers0) pers[k] = pers0[k] * (PM[k] || 1); // hurry-up and third and long thin out the big sets
  const pt = Object.values(pers).reduce((x, y) => x + y, 0) || 1, P = k => (pers[k] || 0) / pt, spread = (P(10) + P(11)) * (1 - uc);
  const form = { FOURWIDE: P(10), TWOTE: P(12), HEAVY: P(13) + P(22), TWOBACK: P(21) + P(22), PISTOL: (1 - uc) * g('pistol'),
    EMPTY: clamp(g('pass'), 0.3, 0.8) * (1 - uc - (1 - uc) * g('pistol')) * (P(10) + P(11) + P(12)) * Math.min(1, g('empty') + 0.04),
    TRIPS: spread * g('trips'), BUNCH: spread * (1 - g('trips')) * g('bunch'), TIGHT: g('tight') * (1 - spread * (g('trips') + g('bunch'))), MOTION: Math.min(0.85, g('motion') * 1.25) * 0.9, NOHUD: g('nohud') };
  const persShare = {}; for (const k in pers) persShare[k] = pers[k] / pt;
  return { run, pass, form, uc, persShare, passRate: g('pass') };
}
// a package's share in that plan (of runs, passes or snaps, as its kind is)
const PK_PLAN = { QUICK: ['pass', 'QUICK'], SHOT: ['pass', 'DEEP'], PA: ['pass', 'PA'], BOOT: ['pass', 'BOOT'], RPO: ['run', 'RPO'], SCREEN: ['pass', 'SCREEN'], OPTRT: ['pass', 'OPTRT'], MAXP: ['pass', 'MAXP'],
  IZ: ['run', 'IZ'], WZ: ['run', 'WZ'], POWER: ['run', 'POWER'], COUNTER: ['run', 'COUNTER'], DUO: ['run', 'DUO'], OPTION: ['run', 'OPTION'],
  TRIPS: ['form', 'TRIPS'], BUNCH: ['form', 'BUNCH'], TIGHT: ['form', 'TIGHT'], EMPTY: ['form', 'EMPTY'], PISTOL: ['form', 'PISTOL'], FOURWIDE: ['form', 'FOURWIDE'], TWOTE: ['form', 'TWOTE'], HEAVY: ['form', 'HEAVY'], TWOBACK: ['form', 'TWOBACK'],
  MOTION: ['form', 'MOTION'], NOHUD: ['form', 'NOHUD'] };
function offPkShare(tn, id) { const m = PK_PLAN[id]; if (!m || !tn) return 0; const p = offPlan(tn); return p[m[0]][m[1]] || 0; }
for (const k in OFF_PK) { OFF_PK[k][3] = t => offPkShare(t, k) >= PK_MIN; OFF_PK[k][4] = t => offPkShare(t, k); }
for (const k in OFF_PK) PK_NAME[k] = OFF_PK[k][0];
Object.assign(PK_NAME, { UNDER: 'Under', BEAR: 'Bear (46)', BIGN: 'Big nickel' });
const OFF_NEW_FIELDS = ['wz', 'counter', 'duo', 'trips', 'bunch', 'tight', 'optrt', 'maxp', 'nohud', 'empty', 'pistol'];
// what each school installs of the newer looks (a coach may not carry all of them)
const OFF_NEW_TEMPLATE = {
  WZ: { wz: 0.72, tight: 0.3, duo: 0.15, counter: 0.05, pistol: 0.06, empty: 0.04 }, SPREAD: { wz: 0.3, trips: 0.3, nohud: 0.25, bunch: 0.1, empty: 0.3, optrt: 0.06, duo: 0.1, pistol: 0.03 },
  POWER: { wz: 0.2, counter: 0.3, duo: 0.3, tight: 0.15, maxp: 0.2, pistol: 0.03, empty: 0.03 }, WCO: { wz: 0.35, bunch: 0.25, optrt: 0.16, trips: 0.15, counter: 0.1, duo: 0.12, empty: 0.12, pistol: 0.02 },
  VERT: { wz: 0.3, maxp: 0.3, trips: 0.25, duo: 0.15, counter: 0.1, empty: 0.08, pistol: 0.02 }, RPO: { wz: 0.4, trips: 0.2, nohud: 0.2, counter: 0.15, bunch: 0.1, pistol: 0.25, duo: 0.1, empty: 0.1 },
};
function ensureOffSheet(tn, arch) { // fill in the newer fields on a play-caller's sheet (older saves, new coaches)
  if (!tn || tn.wz !== undefined) return tn;
  const T_ = OFF_NEW_TEMPLATE[arch] || {};
  for (const k of OFF_NEW_FIELDS) { let v = T_[k] || 0; if (k !== 'wz') { if (v && rand() < 0.3) v = 0; else if (!v && rand() < 0.08) v = 0.15; } tn[k] = round2(clamp(v * Math.exp(gauss(0, 0.25)), 0, 0.9)); }
  return tn;
}
const OFF_SPEC_POOL = { VERT: ['SHOT', 'PA', 'MAXP', 'TRIPS'], TIMING: ['QUICK', 'OPTRT', 'BUNCH', 'MOTION'], PA: ['PA', 'BOOT', 'TIGHT', 'TWOTE'], QUICK: ['QUICK', 'SCREEN', 'RPO', 'TRIPS', 'NOHUD', 'EMPTY'],
  ZONE: ['WZ', 'IZ', 'TIGHT', 'BOOT'], GAP: ['POWER', 'COUNTER', 'DUO', 'HEAVY', 'TWOBACK'], OPTION: ['OPTION', 'RPO', 'PISTOL', 'COUNTER'] };
function ensureOffPk(c) {
  if (!c) return;
  if (c.role === 'OC') ensureOffSheet(c.t, c.arch);
  if (c.role === 'HC' && c.t && c.t.caller === 'O') ensureOffSheet(c.ct, c.arch);
  if ((c.role === 'PGC' || c.role === 'RGC') && !c.pks) { const pool = (OFF_SPEC_POOL[c.lean] || []).slice(); shuffle(pool); c.pks = pool.slice(0, 3); }
}
function offInstalled(tn) { return Object.keys(OFF_PK).filter(k => OFF_PK[k][3](tn)); }
// What he calls, as the share of his runs, his passes or his snaps, with who brought what. Anything under 5% is in grey: he has it,
// but it is not part of the book his players have to learn.
function offPkHTML(tn) {
  const by = tn.by || {}, pl = offPlan(tn), pc = v => Math.round(v * 100) + '%';
  const it = (k, l, v) => v < 0.005 ? '' : `<span class="${v >= PK_MIN ? '' : 'muted'}">${l} ${pc(v)}${k && by[k] && C(by[k]) ? ` <span class="muted">(${esc(C(by[k]).last)})</span>` : ''}</span>`;
  const line = (title, items, note) => { const h = items.filter(x => x[2] >= 0.005).sort((a, b) => b[2] - a[2]).map(x => it(...x)).join(' · '); return h ? `<div class="pkl"><b>${title}</b> <span class="muted">${note}</span><br>${h}</div>` : ''; };
  const r = pl.run, p = pl.pass, f = pl.form, ps = pl.persShare;
  return line('Runs', [['IZ', 'Inside zone', r.IZ], ['WZ', 'Wide zone', r.WZ], ['POWER', 'Power', r.POWER], ['COUNTER', 'Counter', r.COUNTER], ['DUO', 'Duo', r.DUO], [null, 'Draws', r.DRAW], ['OPTION', 'QB runs', r.OPTION], [null, 'Jet sweeps', r.JET], [null, 'Reverses', r.REV]], 'of his runs')
    + line('Passes', [['QUICK', 'Quick game', p.QUICK], [null, 'Dropback', p.DROP], ['SHOT', 'Shot plays', p.DEEP], ['SCREEN', 'Screens', p.SCREEN], [null, 'Flea flicker', p.FLEA]], 'of his passes')
    + line('Off the pass game', [['PA', 'Play-action', p.PA], ['BOOT', 'Bootlegs', p.BOOT], ['OPTRT', 'Option routes', p.OPTRT], ['MAXP', 'Max protect', p.MAXP], ['RPO', 'Run-pass options', r.RPO]], 'of his passes (RPOs of his runs)')
    + line('Personnel', Object.keys(ps).map(k => [{ 10: 'FOURWIDE', 12: 'TWOTE', 21: 'TWOBACK' }[k] || null, k === 'JUMBO' ? 'Jumbo' : k, ps[k]]), 'of his snaps')
    + line('Formations', [[null, 'Under center', pl.uc], ['PISTOL', 'Pistol', f.PISTOL], ['EMPTY', 'Empty', f.EMPTY], ['TRIPS', 'Trips', f.TRIPS], ['BUNCH', 'Bunch', f.BUNCH], ['TIGHT', 'Tight splits', f.TIGHT]], 'of his snaps')
    + line('Tempo', [['MOTION', 'Motion', f.MOTION], ['NOHUD', 'No-huddle', f.NOHUD]], 'of his snaps');
}
// ---- what a sheet is called: read off what is on it ----
function offSheetLabel(t) {
  if (!t) return '';
  const p10 = (t.pers && t.pers[10]) || 0;
  if (t.qbRun >= 0.12 && t.rpo >= 0.22) return 'RPO / QB Run';
  if ((t.optrt || 0) >= 0.2 && t.quick >= 0.3) return 'Erhardt-Perkins';
  if (t.pass >= 0.6 && p10 >= 10 && t.quick >= 0.36) return 'Air Raid';
  if (t.zone >= 0.66 && (t.wz || 0) >= 0.5 && t.pa + t.boot >= 0.32) return 'Shanahan Wide Zone';
  if (t.zone <= 0.4) return 'Power / Gap';
  if (t.deep >= 0.24) return 'Air Coryell';
  if (t.quick >= 0.36) return 'West Coast';
  if (t.pass >= 0.58) return 'Spread';
  return 'Pro-Style';
}
function defSheetLabel(front, pk) {
  if (!pk) return '';
  const s = k => pk.sh[k] || 0, man = pkShare(pk.sh, MAN_SHELLS), high = pkShare(pk.sh, HIGH_SHELLS), blitz = (pk.pr.BLITZ || 0) + (pk.pr.FZ || 0), odd = front === '3-4' || front === 'Tite';
  if (man >= 0.48 && blitz >= 0.3) return 'Man-Pressure';
  if ((pk.pr.FZ || 0) >= 0.15 && odd) return '3-4 Zone Blitz';
  if (s('T2') + s('C2') >= 0.4) return 'Tampa 2';
  if (s('C3') >= 0.42) return 'Cover 3';
  if (s('C4') + s('C6') >= 0.4) return high >= 0.55 && (pk.pr.SIM || 0) >= 0.12 ? 'Fangio Two-High' : 'Quarters / Match';
  if (front === 'Wide-9') return 'Wide-9 Attack';
  if (odd) return '3-4 Two-Gap';
  if (high >= 0.55) return 'Two-High';
  return 'Multiple';
}
function teamSchemeLabel(t, side) { const tn = blendedTend(t, side); return side === 'O' ? offSheetLabel(tn) : defSheetLabel(tn.front, tn.pk); }
// ---- how much of a playbook carries over ----
// An offense is its packages and its pass concepts (each family's concepts weigh 1 between them); a defense its shells,
// pressures and front.
function bookVector(tn, side, caller) {
  const v = {};
  if (side === 'O') { const pl = offPlan(tn); for (const k in PK_PLAN) { const x = pl[PK_PLAN[k][0]][PK_PLAN[k][1]] || 0; if (x > 0.005) v[k] = round2(x); } const cb = conceptBookOf(caller); for (const f in cb) for (const k in cb[f]) v['cp:' + k] = cb[f][k]; }
  else { for (const k in tn.pk.sh) v[k] = tn.pk.sh[k] * 4; for (const k in tn.pk.pr) v[k] = tn.pk.pr[k] * 3; v['F_' + tn.front] = 2; if (tn.pk.disg) v.DISG = 1; for (const k of ['UNDER', 'BEAR', 'BIGN']) if (tn.pk.fr && tn.pk.fr[k]) v[k] = 0.5; }
  return v;
}
function pkVector(t, side) { const v = bookVector(blendedTend(t, side), side, side === 'O' ? offCaller(t) : null); v._v = 2; return v; } // _v: installed means called 5% of the time (see PK_MIN)
// one coach's own playbook, for comparing two men (null if he has none on that side)
function coachBook(c, side) {
  const s = sheetOf(c, side); if (!s) return null;
  if (side === 'O') { ensureOffSheet(s, c.arch); return bookVector(s, 'O', c); }
  ensureDefPk(c); return c.pk ? bookVector(Object.assign({}, s, { pk: c.pk }), 'D') : null;
}
// a snapshot from an older save has no concepts in it: compare like with like
function pkOverlapSnap(prev, cur) {
  const cp = Object.keys(prev).some(k => k.startsWith('cp:')), c = {};
  // a snapshot from before installed meant "called 5% of the time" counted fewer packages: compare only the ones it knew
  for (const k in cur) { if (k.startsWith('cp:') ? !cp : (!prev._v && !(k in prev))) continue; c[k] = cur[k]; }
  return pkOverlap(prev, c);
}
function pkOverlap(a, b) { let mn = 0, mx = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (k[0] === '_') continue; mn += Math.min(a[k] || 0, b[k] || 0); mx += Math.max(a[k] || 0, b[k] || 0); } return mx ? mn / mx : 1; }
function snapPlaybooks() { for (const t of state.teams) t.pkSnap = { O: pkVector(t, 'O'), D: pkVector(t, 'D') }; }
