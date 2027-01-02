'use strict';
// =====================================================================
//  Attributes, positions (spots), measurables, fits, aging
//  See docs/DESIGN.md §2, §5, §7 and docs/PLAYBOOK_SPEC.md §1
// =====================================================================

// key: [label, short, aging group (E explosive / P power / T technique / M mental), pool]
const ATTRS = {
  spd: ['Speed', 'SPD', 'E', 'ath'], bur: ['Burst', 'BUR', 'E', 'ath'], agi: ['Agility', 'AGI', 'E', 'ath'], str: ['Strength', 'STR', 'P', 'ath'], jmp: ['Leaping', 'JMP', 'E', 'ath'],
  sacc: ['Short Accuracy', 'SAC', 'T', 'pass'], dacc: ['Deep Accuracy', 'DAC', 'T', 'pass'], arm: ['Arm Strength', 'ARM', 'P', 'pass'],
  proc: ['Processing', 'PRO', 'M', 'pass'], dec: ['Decision-Making', 'DEC', 'M', 'pass'], pkt: ['Pocket Presence', 'PKT', 'M', 'pass'], tor: ['Throw on the Run', 'TOR', 'T', 'pass'], ant: ['Anticipation Throws', 'ANT', 'M', 'pass'],
  vis: ['Vision', 'VIS', 'M', 'carry'], elu: ['Elusiveness', 'ELU', 'T', 'carry'], bal: ['Contact Balance', 'BAL', 'T', 'carry'], bsec: ['Ball Security', 'BSC', 'T', 'carry'],
  rte: ['Route Running', 'RTE', 'T', 'recv'], rel: ['Release', 'REL', 'T', 'recv'], hnd: ['Hands', 'HND', 'T', 'recv'], cth: ['Contested Catch', 'CTH', 'T', 'recv'], zfl: ['Zone Feel', 'ZFL', 'M', 'recv'], trk: ['Ball Tracking', 'TRK', 'T', 'recv'],
  pbk: ['Pass Block', 'PBK', 'T', 'block'], ksl: ['Kick Slide', 'KSL', 'T', 'block'], rbk: ['Run Block', 'RBK', 'T', 'block'], spc: ['Block in Space', 'SPC', 'T', 'block'], bawr: ['Blocking Awareness', 'BAW', 'M', 'block'],
  hfi: ['Hand Fighting', 'HFT', 'T', 'def'], rft: ['Rush Footwork', 'RFT', 'T', 'def'], btm: ['Blitz Timing', 'BTM', 'M', 'def'], shed: ['Block Shedding', 'SHD', 'T', 'def'], tkl: ['Tackling', 'TKL', 'T', 'def'], strp: ['Ball Stripping', 'STP', 'T', 'def'],
  pur: ['Pursuit', 'PUR', 'M', 'def'], prec: ['Instincts', 'INS', 'M', 'def'], man: ['Man Coverage', 'MAN', 'T', 'def'], zone: ['Zone Coverage', 'ZON', 'M', 'def'], prs: ['Press', 'PRS', 'T', 'def'], bsk: ['Ball Skills', 'BSK', 'T', 'def'],
  prp: ['Preparation', 'PRP', 'M', 'mind'],
  kcon: ['Kick Consistency', 'KCN', 'T', 'kick'], krng: ['Comfort Range', 'KRG', 'P', 'kick'], kfal: ['Range Falloff', 'KFL', 'T', 'kick'], ktrj: ['Trajectory', 'TRJ', 'T', 'kick'],
  st: ['Special Teams', 'ST', 'T', 'teams'],
  pdis: ['Punt Distance', 'PDS', 'P', 'punt'], pplc: ['Directional Placement', 'PPL', 'T', 'punt'], phng: ['Hang Time', 'HNG', 'P', 'punt'], pspn: ['Spin Control', 'SPN', 'T', 'punt'],
};
const POOL_LABELS = { ath: 'Athletic', pass: 'Passing', carry: 'Ball Carrying', recv: 'Receiving', block: 'Blocking', def: 'Defense', kick: 'Kicking', punt: 'Punting', teams: 'Special Teams', mind: 'Preparation' };
const SIDE_POOLS = { off: ['ath', 'pass', 'carry', 'recv', 'block', 'mind', 'teams'], def: ['ath', 'def', 'mind', 'teams'], k: ['ath', 'kick'], p: ['ath', 'punt'] };
const ATH_KEYS = ['spd', 'bur', 'agi', 'str'];
const AGE_GROUPS = ['E', 'P', 'T', 'M'];
const AGE_GROUP_LABEL = { E: 'Explosive', P: 'Power', T: 'Technique', M: 'Mental' };

// ---------- spots ----------
// l: label · g: legacy engine group · side · body: [ht in, ht sd, wt lb, wt sd, arm in]
// t: starter-level template (number = mean, [mean, sd]) · w: value weights · sal: top-of-market $M · val: positional trade value
const SPOTS = {
  QB: { l: 'QB', g: 'QB', side: 'off', body: [75.5, 1.5, 222, 10, 32], sal: 55, val: 1.6,
    t: { spd: [56, 12], bur: [58, 10], agi: [58, 10], str: 50, sacc: 72, dacc: 66, arm: 75, proc: 68, dec: 66, pkt: 66, tor: 62, vis: 50, elu: [46, 12], bal: 46, bsec: 62, hnd: 45 },
    w: { sacc: 3, dacc: 2, arm: 2, proc: 3, dec: 2.5, pkt: 2, tor: 1, spd: 0.5, agi: 0.5, bsec: 0.5 } },
  RB: { l: 'RB', g: 'RB', side: 'off', body: [70.5, 1.5, 214, 10, 31], sal: 19, val: 0.7,
    t: { spd: 82, bur: 84, agi: 80, str: 60, vis: 72, elu: 72, bal: 72, bsec: 70, hnd: [60, 10], rte: [52, 10], rel: 45, cth: 40, pbk: [50, 10], bawr: [52, 10], rbk: 40 },
    w: { vis: 2, elu: 2, bal: 2, bur: 2, spd: 1.5, agi: 1, bsec: 1, hnd: 0.8, rte: 0.5, pbk: 0.5, bawr: 0.3, str: 0.5 } },
  FB: { l: 'FB', g: 'TE', side: 'off', body: [72, 1.2, 245, 8, 32], sal: 4, val: 0.3,
    t: { spd: 58, bur: 62, agi: 55, str: 75, rbk: 70, pbk: 62, bawr: 66, bal: 66, vis: 50, elu: 40, hnd: 58, rte: 42, rel: 40, cth: 45, bsec: 70 },
    w: { rbk: 3, bawr: 1.5, str: 2, pbk: 1, hnd: 0.7, bal: 0.7, bsec: 0.5 } },
  WRX: { l: 'X', g: 'WR', side: 'off', body: [74.5, 1.5, 212, 8, 32.6], sal: 35, val: 1.0,
    t: { spd: 84, bur: 80, agi: 78, str: 52, rte: 72, rel: 72, hnd: 72, cth: 72, elu: 62, bal: 56, vis: 50, bsec: 68, rbk: 45 },
    w: { rte: 2.5, rel: 2, hnd: 2, cth: 2, spd: 1.5, bur: 1, agi: 1, elu: 0.5, siz: 1 } },
  WRZ: { l: 'Z', g: 'WR', side: 'off', body: [72.5, 1.5, 198, 8, 31.6], sal: 33, val: 1.0,
    t: { spd: 87, bur: 84, agi: 82, str: 48, rte: 72, rel: 66, hnd: 70, cth: 62, elu: 70, bal: 55, vis: 52, bsec: 68, rbk: 42 },
    w: { rte: 2.5, rel: 1.5, hnd: 2, cth: 1, spd: 2, bur: 1.5, agi: 1, elu: 1 } },
  SLOT: { l: 'Slot', g: 'WR', side: 'off', body: [71, 1.4, 190, 8, 31], sal: 25, val: 0.8,
    t: { spd: 83, bur: 86, agi: 88, str: 45, rte: 76, rel: 64, hnd: 74, cth: 56, elu: 74, bal: 55, vis: 55, bsec: 68, rbk: 40 },
    w: { rte: 3, hnd: 2, agi: 2, bur: 1.5, spd: 1, elu: 1.5, rel: 1, cth: 0.5 } },
  TEY: { l: 'Y TE', g: 'TE', side: 'off', body: [77, 1, 256, 8, 33.6], sal: 17, val: 0.7,
    t: { spd: 64, bur: 64, agi: 62, str: 70, rbk: 70, pbk: 64, bawr: 62, rte: 60, rel: 58, hnd: 68, cth: 66, elu: 50, bal: 62, vis: 45, bsec: 68 },
    w: { rbk: 2.5, pbk: 1.5, bawr: 1, str: 1.5, hnd: 1.5, rte: 1.2, cth: 1, rel: 0.5, siz: 1 } },
  TEH: { l: 'H TE', g: 'TE', side: 'off', body: [76, 1.2, 246, 8, 33], sal: 18, val: 0.75,
    t: { spd: 72, bur: 72, agi: 72, str: 58, rbk: 55, pbk: 52, bawr: 55, rte: 70, rel: 64, hnd: 72, cth: 68, elu: 60, bal: 58, vis: 48, bsec: 68 },
    w: { rte: 2.2, hnd: 2, cth: 1.5, spd: 1.2, agi: 1, rel: 1, rbk: 1, elu: 0.8, bur: 0.8 } },
  LT: { l: 'LT', g: 'OL', side: 'off', body: [78, 1, 314, 8, 34.6], sal: 28, val: 1.0,
    t: { spd: 30, bur: 46, agi: 62, str: 76, pbk: 76, rbk: 70, bawr: 68 },
    w: { pbk: 3.5, rbk: 1.5, bawr: 1.5, agi: 1.5, str: 1.5 } },
  LG: { l: 'LG', g: 'OL', side: 'off', body: [76.5, 1, 318, 9, 33.6], sal: 21, val: 0.75,
    t: { spd: 26, bur: 44, agi: 52, str: 82, pbk: 70, rbk: 76, bawr: 66 },
    w: { pbk: 2.2, rbk: 2.8, bawr: 1.3, str: 2.2, agi: 1 } },
  C: { l: 'C', g: 'OL', side: 'off', body: [75.5, 1, 305, 8, 32.8], sal: 20, val: 0.75,
    t: { spd: 27, bur: 46, agi: 56, str: 78, pbk: 70, rbk: 72, bawr: 76 },
    w: { pbk: 2.2, rbk: 2.5, bawr: 2.5, str: 1.8, agi: 1 } },
  RG: { l: 'RG', g: 'OL', side: 'off', body: [76.5, 1, 318, 9, 33.6], sal: 21, val: 0.75,
    t: { spd: 26, bur: 44, agi: 52, str: 82, pbk: 70, rbk: 76, bawr: 66 },
    w: { pbk: 2.2, rbk: 2.8, bawr: 1.3, str: 2.2, agi: 1 } },
  RT: { l: 'RT', g: 'OL', side: 'off', body: [77.5, 1, 320, 9, 34.3], sal: 24, val: 0.85,
    t: { spd: 28, bur: 44, agi: 56, str: 80, pbk: 72, rbk: 74, bawr: 66 },
    w: { pbk: 3, rbk: 2, bawr: 1.2, agi: 1.2, str: 2 } },
  NT: { l: 'NT', g: 'DL', side: 'def', body: [75, 1.2, 330, 12, 33.5], sal: 16, val: 0.65,
    t: { spd: 30, bur: 55, agi: 45, str: 86, shed: 76, hfi: 50, tkl: 62, prec: 64, strp: 40 },
    w: { shed: 3, str: 3, prec: 1, tkl: 1, siz: 1.5, hfi: 0.5, bur: 0.5 } },
  DT: { l: 'DT', g: 'DL', side: 'def', body: [75.5, 1.2, 300, 10, 33.6], sal: 31, val: 1.0,
    t: { spd: 40, bur: 72, agi: 62, str: 78, hfi: 70, shed: 68, tkl: 62, prec: 62, strp: 48 },
    w: { hfi: 3, bur: 2, shed: 2, str: 1.5, agi: 1, tkl: 0.8, prec: 0.8, strp: 0.3 } },
  DE: { l: 'DE', g: 'DL', side: 'def', body: [76.5, 1.2, 288, 10, 34], sal: 20, val: 0.8,
    t: { spd: 50, bur: 66, agi: 58, str: 80, hfi: 64, shed: 74, tkl: 64, prec: 64, strp: 48 },
    w: { shed: 2.5, str: 2, hfi: 2, bur: 1, prec: 1, tkl: 1, siz: 0.8 } },
  EDGE: { l: 'EDGE', g: 'DL', side: 'def', body: [76, 1.2, 256, 10, 34], sal: 40, val: 1.1,
    t: { spd: 68, bur: 82, agi: 70, str: 70, hfi: 74, shed: 64, tkl: 64, prec: 60, strp: 58, zone: 36, man: 30 },
    w: { hfi: 3.5, bur: 2.5, agi: 1.5, spd: 1, shed: 1.5, str: 1, tkl: 0.8, prec: 0.8, strp: 0.5 } },
  MLB: { l: 'MLB', g: 'LB', side: 'def', body: [74, 1, 240, 7, 32.5], sal: 20, val: 0.75,
    t: { spd: 66, bur: 70, agi: 64, str: 66, shed: 66, tkl: 76, prec: 74, zone: 60, man: 52, hfi: [50, 10], bsk: 50, strp: 55, prs: 40 },
    w: { tkl: 2.5, prec: 2.5, shed: 1.5, zone: 1.5, spd: 1, bur: 0.8, man: 0.5, strp: 0.3, hfi: 0.3, str: 0.5 } },
  WLB: { l: 'WLB', g: 'LB', side: 'def', body: [73.5, 1, 231, 7, 32.4], sal: 16, val: 0.7,
    t: { spd: 74, bur: 74, agi: 72, str: 58, shed: 58, tkl: 72, prec: 70, zone: 66, man: 62, hfi: [50, 10], bsk: 54, strp: 52, prs: 42 },
    w: { tkl: 2, prec: 2, zone: 2, man: 1.2, spd: 1.5, agi: 1, shed: 0.8, bur: 0.8, bsk: 0.5 } },
  CB: { l: 'CB', g: 'CB', side: 'def', body: [72, 1.3, 192, 7, 31.5], sal: 29, val: 1.0,
    t: { spd: 86, bur: 82, agi: 82, str: 45, man: 74, zone: 70, prs: 70, bsk: 66, tkl: 58, prec: 62, shed: 40, strp: 50 },
    w: { man: 3, zone: 2, prs: 1.5, spd: 2, agi: 1.5, bsk: 1.5, bur: 1, tkl: 0.6, prec: 0.6 } },
  NCB: { l: 'Slot CB', g: 'CB', side: 'def', body: [70.5, 1.3, 188, 7, 31], sal: 17, val: 0.75,
    t: { spd: 84, bur: 86, agi: 88, str: 45, man: 72, zone: 72, prs: 60, bsk: 62, tkl: 64, prec: 68, shed: 42, strp: 50 },
    w: { man: 2.5, zone: 2.5, agi: 2, bur: 1.5, spd: 1, tkl: 1.2, prec: 1.2, bsk: 1, prs: 0.8 } },
  FS: { l: 'FS', g: 'S', side: 'def', body: [72.5, 1.2, 200, 7, 31.8], sal: 20, val: 0.8,
    t: { spd: 84, bur: 80, agi: 76, str: 52, zone: 74, man: 62, bsk: 68, prec: 70, tkl: 64, prs: 50, shed: 45, strp: 50 },
    w: { zone: 3, spd: 2, prec: 2, bsk: 2, man: 1, tkl: 1, agi: 0.8 } },
  SS: { l: 'SS', g: 'S', side: 'def', body: [72.5, 1.2, 208, 7, 32], sal: 18, val: 0.7,
    t: { spd: 78, bur: 78, agi: 72, str: 62, zone: 66, man: 62, bsk: 60, prec: 70, tkl: 72, shed: 56, prs: 52, strp: 54 },
    w: { tkl: 2.2, zone: 2, prec: 2, man: 1.2, shed: 1, spd: 1.2, bsk: 1, str: 0.6 } },
  K: { l: 'K', g: 'K', side: 'k', body: [72.5, 2, 195, 12, 31], sal: 6, val: 0.3,
    t: { spd: 45, bur: 45, agi: 45, str: 40, kcon: 78, krng: 72, kfal: 70, ktrj: 70 },
    w: { kcon: 3, krng: 3, kfal: 2, ktrj: 1 } },
  P: { l: 'P', g: 'P', side: 'p', body: [74.5, 2, 215, 12, 32], sal: 4, val: 0.25,
    t: { spd: 45, bur: 45, agi: 45, str: 42, pdis: 74, pplc: 70, phng: 72, pspn: 68 },
    w: { pdis: 3, phng: 2, pplc: 2, pspn: 1 } },
};
const SPOT_KEYS = Object.keys(SPOTS);
const SPOTS_BY_SIDE = { off: [], def: [], k: [], p: [] };
for (const s of SPOT_KEYS) SPOTS_BY_SIDE[SPOTS[s].side].push(s);

// roster construction: [spot, count, starters]
const ROSTER_BUILD = [['QB', 3, 1], ['RB', 3, 1], ['FB', 1, 0], ['WRX', 2, 1], ['WRZ', 2, 1], ['SLOT', 2, 1], ['TEY', 2, 1], ['TEH', 1, 0],
  ['LT', 2, 1], ['LG', 2, 1], ['C', 2, 1], ['RG', 2, 1], ['RT', 1, 1],
  ['NT', 1, 1], ['DT', 3, 2], ['DE', 2, 1], ['EDGE', 4, 2], ['MLB', 2, 1], ['WLB', 3, 1], ['CB', 4, 2], ['NCB', 2, 1], ['FS', 2, 1], ['SS', 2, 1], ['K', 1, 1], ['P', 1, 1]];
const DRAFT_SPOT_W = { QB: 3, RB: 3, FB: 0.6, WRX: 2.5, WRZ: 2.5, SLOT: 2, TEY: 1.6, TEH: 1.2, LT: 1.4, LG: 1.4, C: 1.2, RG: 1.4, RT: 1.4,
  NT: 1, DT: 2.6, DE: 1.8, EDGE: 3.4, MLB: 1.6, WLB: 2, CB: 3.6, NCB: 1.8, FS: 1.6, SS: 1.6, K: 0.5, P: 0.5 };
// roster page sections
const FAMILIES = [['QB', ['QB']], ['RB', ['RB']], ['FB', ['FB']], ['WR', ['WRX', 'WRZ', 'SLOT']], ['TE', ['TEY', 'TEH']], ['OL', ['LT', 'LG', 'C', 'RG', 'RT']],
  ['Interior DL', ['NT', 'DT', 'DE']], ['EDGE', ['EDGE']], ['LB', ['MLB', 'WLB']], ['CB', ['CB', 'NCB']], ['S', ['FS', 'SS']], ['K', ['K']], ['P', ['P']]];

// ---------- size & fit ----------
function sizeScore(ht, wt, arm) { return Math.round(clamp(50 + (ht - 74) * 3 + (wt - 245) * 0.25 + (arm - 33) * 3, 1, 99)); }
function bodyPenalty(p, spot) {
  const b = SPOTS[spot].body, side = SPOTS[spot].side;
  if (side === 'k' || side === 'p') return 0;
  const m = p.m;
  const wLo = b[2] - 2.2 * b[3], wHi = b[2] + 2.2 * b[3], hLo = b[0] - 2.5 * b[1], hHi = b[0] + 2.5 * b[1];
  return Math.max(0, wLo - m.wt, m.wt - wHi) * 0.4 + Math.max(0, hLo - m.ht, m.ht - hHi) * 1.5;
}
function attrVal(a, k) { const v = a[k]; return v === undefined ? 25 : v; }
function rawSpotValue(a, spot) {
  const w = SPOTS[spot].w;
  let s = 0, n = 0;
  for (const k in w) { s += w[k] * attrVal(a, k); n += w[k]; }
  return s / n;
}
// how high he gets off the ground: what a starter at each spot brings
const JMP_T = { QB: 55, RB: 78, FB: 62, WRX: 82, WRZ: 82, SLOT: 78, TEY: 68, TEH: 74, LT: 45, LG: 42, C: 42, RG: 42, RT: 44, NT: 42, DT: 50, DE: 60, EDGE: 68, MLB: 70, WLB: 72, CB: 84, NCB: 82, FS: 82, SS: 78, K: 40, P: 40 };
for (const s in JMP_T) if (SPOTS[s]) SPOTS[s].t.jmp = JMP_T[s];
// feel for a zone, and getting under a deep ball: what a starter at each spot that catches passes brings
const FEEL_T = { RB: [56, 50], FB: [48, 42], WRX: [68, 71], WRZ: [68, 72], SLOT: [73, 66], TEY: [66, 60], TEH: [71, 64] };
for (const s in FEEL_T) { SPOTS[s].t.zfl = FEEL_T[s][0]; SPOTS[s].t.trk = FEEL_T[s][1]; }
const tMean = t => Array.isArray(t) ? t[0] : t;
// The pass rush, at each spot: [hand fighting, rush footwork] for the men who rush, blitz timing for the men who come from depth, and the
// kick slide of the men who block them. A man's hands and feet are split out of one roll (RUSH_SEED, the level the spot rushes at), so the
// two average what that spot has always been: an edge is a little more feet, a tackle a little more hands.
const RUSH_T = { NT: [56, 44], DT: [75, 65], DE: [68, 60], EDGE: [71, 77], MLB: [48, 52], WLB: [48, 52] };
const BLITZ_T = { MLB: 62, WLB: 64, NCB: 58, SS: 60, FS: 52, CB: 48, EDGE: 50, DE: 38, DT: 34, NT: 32 };
const KICK_T = { LT: 77, RT: 72, LG: 62, RG: 62, C: 61, TEY: 58, TEH: 47, FB: 54, RB: 44 };
const RUSH_SEED = {};
for (const s in RUSH_T) { RUSH_SEED[s] = SPOTS[s].t.hfi; SPOTS[s].t.hfi = RUSH_T[s][0]; SPOTS[s].t.rft = RUSH_T[s][1]; }
for (const s in BLITZ_T) SPOTS[s].t.btm = BLITZ_T[s];
for (const s in KICK_T) SPOTS[s].t.ksl = KICK_T[s];
// Blocking on the move (climbing to a linebacker, pulling, getting out in front of a screen), throwing before a route has broken, and the
// angle a defender takes to the ball: what a starter at each spot brings.
const SPACE_T = { LT: 64, LG: 64, C: 68, RG: 64, RT: 62, TEY: 62, TEH: 62, FB: 66, RB: 42 };
const PURSUE_T = { NT: 44, DT: 50, DE: 54, EDGE: 62, MLB: 68, WLB: 70, CB: 60, NCB: 64, FS: 72, SS: 70 };
const ANTIC_T = 62;
const PREP_T = { QB: 66, RB: 57, FB: 60, WRX: 58, WRZ: 58, SLOT: 60, TEY: 61, TEH: 60, LT: 62, LG: 62, C: 66, RG: 62, RT: 62, NT: 57, DT: 57, DE: 59, EDGE: 58, MLB: 66, WLB: 63, CB: 60, NCB: 62, FS: 65, SS: 64 };
for (const s in PREP_T) SPOTS[s].t.prp = PREP_T[s];
for (const s in SPACE_T) SPOTS[s].t.spc = SPACE_T[s];
for (const s in PURSUE_T) SPOTS[s].t.pur = PURSUE_T[s];
SPOTS.QB.t.ant = ANTIC_T;
const rushOf = p => p.a && p.a.hfi !== undefined ? (p.a.hfi + (p.a.rft === undefined ? p.a.hfi : p.a.rft)) / 2 : 40; // how good a rusher he is, hands and feet together
// older players were built before leaping was a rating: read it from the vertical he was measured at, against the rest of his workout
function ensureLeap(p) {
  if (!p || !p.a || p.a.jmp !== undefined || !SPOTS[p.spot]) return;
  const S = SPOTS[p.spot], tb = S.t.bur !== undefined ? tMean(S.t.bur) : p.a.bur;
  const d = p.m && p.m.vert !== undefined && p.m.ten !== undefined ? clamp(((p.m.vert - 14) / 0.26 - (1.98 - p.m.ten) / 0.0055) * 0.6, -12, 12) : hashGauss(p.id || 0, 93, 1) * 5;
  p.a.jmp = clamp(Math.round(S.t.jmp + ((p.a.bur || tb) - tb) * 0.75 + d), 15, 99);
}
// Zone Feel and Ball Tracking are a man's own: they follow his routes and hands only a little, so a plain receiver can have either and a
// star can lack both. New players and players from older saves get them the same way (the same man always gets the same answer).
function ensureFeel(p) {
  if (!p || !p.a || !SPOTS[p.spot] || SPOTS[p.spot].side !== 'off' || (p.a.zfl !== undefined && p.a.trk !== undefined)) return;
  const a = p.a, t = SPOTS[p.spot].t, F = FEEL_T[p.spot], dev = k => t[k] === undefined || a[k] === undefined ? 0 : a[k] - tMean(t[k]);
  const roomOf = g => p.grow && p.grow[g] > 0 ? p.grow[g] * DEV.expect * 0.65 : 0; // a young man has these still to learn too: what his routes and hands do not already say about it
  const salt = (a.spd || 0) * 131 + (a.str || 0) * 17 + (a.hnd || 0) * 7 + (a.rte || 0), roll = n => hashGauss(p.id || 0, salt + n, 5);
  if (a.zfl === undefined) a.zfl = clamp(Math.round(F ? F[0] + clamp(dev('rte') * 0.35, -7, 7) + roll(1) * 9 - roomOf('M') : 28 + roll(1) * 7), 15, 99);
  if (a.trk === undefined) a.trk = clamp(Math.round(F ? F[1] + clamp(dev('hnd') * 0.35, -7, 7) + roll(2) * 9 - roomOf('T') : 28 + roll(2) * 7), 15, 99);
}
// Hand Fighting, Rush Footwork, Blitz Timing and Kick Slide. New players carry the old single pass-rush roll in hfi until they get here;
// players from older saves still have it as prsh. The quick and light lean to feet, the strong to hands, and the rest is his own.
function ensureRush(p) {
  if (!p || !p.a || !SPOTS[p.spot]) return;
  const a = p.a, side = SPOTS[p.spot].side, t = SPOTS[p.spot].t, dev = k => t[k] === undefined || a[k] === undefined ? 0 : a[k] - tMean(t[k]);
  const room = p.grow && p.grow.T > 0 ? p.grow.T * DEV.expect : 0;
  const salt = (a.spd || 0) * 131 + (a.str || 0) * 17 + (a.agi || 0) * 7, roll = n => hashGauss(p.id || 0, salt + n, 6), put = v => clamp(Math.round(v), 15, 99);
  if (side === 'def') {
    if (a.rft === undefined) {
      const seed = a.prsh !== undefined ? a.prsh : a.hfi === undefined ? 30 : a.hfi, T = RUSH_T[p.spot], d = T ? seed - tMean(RUSH_SEED[p.spot]) : 0;
      const lean = T ? clamp(((dev('bur') + dev('agi')) / 2 - dev('str')) * 0.15, -4, 4) + roll(1) * 5.5 : roll(1) * 3;
      a.hfi = put((T ? T[0] + d : seed) - lean + roll(2) * 2); a.rft = put((T ? T[1] + d : seed) + lean + roll(3) * 2);
    }
    delete a.prsh;
    if (a.btm === undefined) a.btm = put(BLITZ_T[p.spot] + roll(4) * 10 - (p.grow && p.grow.M > 0 ? p.grow.M * DEV.expect : 0));
  } else if (side === 'off' && a.ksl === undefined) {
    const K = KICK_T[p.spot]; a.ksl = put(K ? K + clamp(dev('pbk') * 0.55 + dev('agi') * 0.25, -14, 14) + roll(5) * 6 - room * 0.45 : 28 + roll(5) * 6);
  }
}
// Block in Space, Pursuit and Anticipation Throws: each leans a little on the skills around it and is mostly his own, so a mauler may be lost
// in the open field and a plain quarterback may throw a man open. New players and players from older saves get them the same way.
function ensureSpace(p) {
  if (!p || !p.a || !SPOTS[p.spot]) return;
  const a = p.a, S = SPOTS[p.spot], t = S.t, dev = k => t[k] === undefined || a[k] === undefined ? 0 : a[k] - tMean(t[k]);
  const room = g => p.grow && p.grow[g] > 0 ? p.grow[g] * DEV.expect * 0.65 : 0;
  const salt = (a.spd || 0) * 131 + (a.str || 0) * 17 + (a.agi || 0) * 7, roll = n => hashGauss(p.id || 0, salt + n, 7), put = v => clamp(Math.round(v), 15, 99);
  if (S.side === 'off') {
    if (a.spc === undefined) a.spc = put(SPACE_T[p.spot] ? SPACE_T[p.spot] + clamp(dev('rbk') * 0.3 + dev('agi') * 0.3, -8, 8) + roll(1) * 8 - room('T') : 30 + roll(1) * 7);
    if (a.ant === undefined) a.ant = put(p.spot === 'QB' ? ANTIC_T + clamp(dev('proc') * 0.25 + dev('sacc') * 0.2, -7, 7) + roll(2) * 9 - room('M') : 28 + roll(2) * 6);
  } else if (S.side === 'def' && a.pur === undefined) a.pur = put(PURSUE_T[p.spot] + clamp(dev('prec') * 0.25 + dev('tkl') * 0.2, -7, 7) + roll(3) * 8 - room('M'));
}
// Preparation: how much of the next opponent a man gets to know in a week. Everybody has it. Bright and ambitious men have a little more.
function ensurePrep(p) {
  if (!p || !p.a || !SPOTS[p.spot] || p.a.prp !== undefined || PREP_T[p.spot] === undefined) return;
  const h = p.h || {}, lean = ((h.int === undefined ? 55 : h.int) - 55) * 0.15 + ((h.amb === undefined ? 56 : h.amb) - 56) * 0.1;
  p.a.prp = clamp(Math.round(PREP_T[p.spot] + lean + hashGauss(p.id || 0, (p.a.spd || 0) * 131 + (p.a.str || 0) * 17 + 41, 8) * 9 - (p.grow && p.grow.M > 0 ? p.grow.M * DEV.expect * 0.65 : 0)), 15, 99);
}
// template (average starter) attribute sets, used to center ratings at 74
const TEMPLATE_A = {}, TEMPLATE_RAW = {};
for (const s of SPOT_KEYS) {
  const S = SPOTS[s], a = {};
  for (const k in S.t) a[k] = Array.isArray(S.t[k]) ? S.t[k][0] : S.t[k];
  a.siz = sizeScore(S.body[0], S.body[2], S.body[4]);
  TEMPLATE_A[s] = a; TEMPLATE_RAW[s] = rawSpotValue(a, s);
}
const STARTER_CENTER = 74;
function spotRating(p, spot, a) {
  return STARTER_CENTER + rawSpotValue(a || p.a, spot) - TEMPLATE_RAW[spot] - bodyPenalty(p, spot);
}

// ---------- labels ----------
// On defense a man is one of five positions, read off the spots he plays best: interior line (nose, 3-technique, 5-technique),
// edge, linebacker, corner, safety. A tweener is a man whose best spots belong to two of them (a 5-technique who is as good at
// the 9 is IDL/EDGE). Where along the line or in the secondary he fits best is on his card, spot by spot.
const DEF_POSITION = { NT: 'IDL', DT: 'IDL', DE: 'IDL', EDGE: 'EDGE', MLB: 'LB', WLB: 'LB', CB: 'CB', NCB: 'CB', FS: 'S', SS: 'S' };
function positionLabel(elig) {
  if (DEF_POSITION[elig[0]]) return [...new Set(elig.map(s => DEF_POSITION[s]).filter(Boolean))].slice(0, 2).join('/');
  const has = s => elig.includes(s);
  const used = new Set(), tokens = [];
  const take = (spots, label) => { tokens.push(label); spots.forEach(s => used.add(s)); };
  for (const s of elig) {
    if (used.has(s)) continue;
    if ((s === 'LT' || s === 'RT') && has('LT') && has('RT')) take(['LT', 'RT'], 'OT');
    else if ((s === 'LG' || s === 'RG' || s === 'C') && (has('LG') || has('RG')) && has('C')) take(['LG', 'RG', 'C'], 'IOL');
    else if ((s === 'LG' || s === 'RG') && has('LG') && has('RG')) take(['LG', 'RG'], 'G');
    else if (['WRX', 'WRZ', 'SLOT'].includes(s) && ['WRX', 'WRZ', 'SLOT'].filter(has).length >= 2)
      take(['WRX', 'WRZ', 'SLOT'], ['WRX', 'WRZ', 'SLOT'].every(has) || (has('SLOT') && has('WRX')) ? 'WR' : has('SLOT') ? 'Z/Slot' : 'Outside WR');
    else if ((s === 'TEY' || s === 'TEH') && has('TEY') && has('TEH')) take(['TEY', 'TEH'], 'TE');
    else if ((s === 'CB' || s === 'NCB') && has('CB') && has('NCB')) take(['CB', 'NCB'], 'CB');
    else if ((s === 'FS' || s === 'SS') && has('FS') && has('SS')) take(['FS', 'SS'], 'S');
    else if ((s === 'MLB' || s === 'WLB') && has('MLB') && has('WLB')) take(['MLB', 'WLB'], 'LB');
    else take([s], SPOTS[s].l);
  }
  return tokens.slice(0, 2).join('/');
}

// Cost (OVR points) of playing a spot other than your primary: technique you'd have to learn
const MOVE_COST = {};
[['LG', 'RG', 0.5], ['LT', 'RT', 1], ['LG', 'C', 2], ['RG', 'C', 2], ['LT', 'LG', 1.5], ['LT', 'RG', 1.5], ['RT', 'LG', 1.5], ['RT', 'RG', 1.5], ['LT', 'C', 3], ['RT', 'C', 3],
 ['WRX', 'WRZ', 0.5], ['WRZ', 'SLOT', 1], ['WRX', 'SLOT', 1.5], ['TEY', 'TEH', 1], ['TEH', 'WRX', 2.5], ['TEH', 'SLOT', 2.5], ['TEY', 'FB', 2], ['RB', 'FB', 2.5], ['RB', 'SLOT', 10], ['RB', 'WRZ', 12], ['RB', 'WRX', 13],
 ['NT', 'DT', 1], ['DT', 'DE', 1], ['NT', 'DE', 1.5], ['DE', 'EDGE', 1.5], ['DT', 'EDGE', 2.5], ['EDGE', 'MLB', 3], ['EDGE', 'WLB', 3],
 ['MLB', 'WLB', 1], ['WLB', 'SS', 2.5], ['MLB', 'SS', 3], ['CB', 'NCB', 1], ['NCB', 'SS', 2], ['NCB', 'FS', 2.5], ['CB', 'FS', 2.5], ['CB', 'SS', 3], ['FS', 'SS', 1]]
  .forEach(([a, b, c]) => { MOVE_COST[a + '>' + b] = c; MOVE_COST[b + '>' + a] = c; });
function moveCost(from, to) { return from === to ? 0 : (MOVE_COST[from + '>' + to] || 4); }

// ---------- positional comfort: learned through reps, not implied by size or athleticism ----------
// p.cf[spot] 0–100. Natural 85+ · Comfortable 60+ · Decent 30+ · Raw <30 · Unfamiliar 0.
// Playing a spot you haven't learned costs technique & mental attributes (busted assignments, poor footwork).
const SPOT_NEIGHBORS = {
  QB: [], RB: ['FB'], FB: ['RB', 'TEH'], WRX: ['WRZ', 'SLOT'], WRZ: ['WRX', 'SLOT'], SLOT: ['WRZ', 'WRX'], TEY: ['TEH', 'FB'], TEH: ['TEY', 'FB'],
  LT: ['RT', 'LG'], LG: ['RG', 'C', 'LT'], C: ['LG', 'RG'], RG: ['LG', 'C', 'RT'], RT: ['LT', 'RG'],
  NT: ['DT'], DT: ['NT', 'DE'], DE: ['DT', 'EDGE'], EDGE: ['DE', 'WLB'], MLB: ['WLB'], WLB: ['MLB', 'EDGE', 'SS'],
  CB: ['NCB', 'FS'], NCB: ['CB', 'SS', 'FS'], FS: ['SS', 'NCB'], SS: ['FS', 'WLB', 'NCB'], K: ['P'], P: ['K'],
};
// Jobs that sit next to each other share most of what a man has to know. Along the line (nose - tackle - end - edge), from the
// box to the deep middle (middle linebacker - weak side - strong safety - free safety) and from outside in (corner - slot - strong
// safety), a man is never less at home than what carries over from the next job along: about two fifths of it one step away.
const CARRY_EDGES = [['NT', 'DT'], ['DT', 'DE'], ['DE', 'EDGE'], ['MLB', 'WLB'], ['WLB', 'SS'], ['SS', 'FS'], ['CB', 'NCB'], ['NCB', 'SS']];
const CARRY_NEXT = {}; for (const [a, b] of CARRY_EDGES) { (CARRY_NEXT[a] = CARRY_NEXT[a] || []).push(b); (CARRY_NEXT[b] = CARRY_NEXT[b] || []).push(a); }
function comfortOwn(p, s) { return p.cf ? (p.cf[s] || 0) : (s === p.spot ? 100 : 0); }
function comfortOf(p, s) { let c = comfortOwn(p, s); const n = CARRY_NEXT[s]; if (n && c < 40) for (const k of n) c = Math.max(c, comfortOwn(p, k) * 0.4); return c; }
function comfortLabel(c) { return c >= 85 ? 'Natural' : c >= 60 ? 'Comfortable' : c >= 30 ? 'Decent' : c > 0 ? 'Raw' : 'Unfamiliar'; }
function comfortPen(p, s) { return Math.round(16 * Math.pow(1 - comfortOf(p, s) / 100, 1.6) * 10) / 10; }
// ---------- the defensive line is one line ----------
// Nose, 3-technique, 5-technique and 9-technique are four points along it, not four positions. A man's rating and his comfort
// anywhere on the line are read between the points on either side: a 2i asks for some of what a nose does and some of what a
// 3-technique does, and a 7 or a 6 over the tight end is the big end, part 5-technique and part edge. ax is how far from the
// center he lines up (the same scale the fronts use); outside the 9 is all edge.
const LINE_ANCHORS = [['NT', 0.2], ['DT', 1.35], ['DE', 2.3], ['EDGE', 3.3]];
const LINE_SPOTS = new Set(LINE_ANCHORS.map(a => a[0]));
function linePos(ax) {
  const A = LINE_ANCHORS; if (ax <= A[0][1]) return 0;
  for (let i = 1; i < A.length; i++) if (ax <= A[i][1]) return i - 1 + (ax - A[i - 1][1]) / (A[i][1] - A[i - 1][1]);
  return A.length - 1;
}
function lineBlend(ax) { const u = linePos(ax), i = Math.min(LINE_ANCHORS.length - 2, Math.floor(u)), f = u - i; return f <= 0.001 ? [[LINE_ANCHORS[i][0], 1]] : f >= 0.999 ? [[LINE_ANCHORS[i + 1][0], 1]] : [[LINE_ANCHORS[i][0], 1 - f], [LINE_ANCHORS[i + 1][0], f]]; }
// comfort: what he has learned at the points either side, and never less than what carries over from the spot he knows best
// (a step along the line is a different job, half a step is nearly the same one)
function lineComfort(p, ax) {
  const u = linePos(ax); let lin = 0, best = 0;
  LINE_ANCHORS.forEach(([s], i) => { const c = comfortOwn(p, s), d = Math.abs(u - i); lin += Math.max(0, 1 - d) * c; best = Math.max(best, c * Math.max(0, 1 - 0.6 * d)); });
  return clamp(Math.max(lin, best), 0, 100);
}
function penOfComfort(c) { return Math.round(16 * Math.pow(1 - c / 100, 1.6) * 10) / 10; }
function linePen(p, ax) { return penOfComfort(lineComfort(p, ax)); }
function lineRating(p, ax) { let r = 0; for (const [s, w] of lineBlend(ax)) r += w * spotRating(p, s); return r; }
// how heavy he is for the spot, in steps of twelve pounds: a 256-pound edge at nose is six short, a 330-pound nose out wide is six over
function lineMass(p, ax) { if (!p || !p.m) return 0; let w = 0; for (const [k, v] of lineBlend(ax)) w += v * SPOTS[k].body[2]; return clamp((p.m.wt - w) / 12, -4, 4); }
function lineSlotRating(p, ax) { return p.a ? lineRating(p, ax) - linePen(p, ax) - (p.rook || 0) : p.ovr || 40; }
// history at neighboring spots: most players have a little, veterans more; true utility men are rare
// nearly the same job: most players at one have real reps at the other
const CLOSE_PAIRS = new Set(['DT>DE', 'DE>DT', 'DT>NT', 'NT>DT', 'LG>RG', 'RG>LG', 'LT>RT', 'RT>LT', 'MLB>WLB', 'WLB>MLB', 'FS>SS', 'SS>FS', 'WRX>WRZ', 'WRZ>WRX', 'TEY>TEH', 'TEH>TEY', 'CB>NCB', 'NCB>CB']);
function genComfort(p) {
  const cf = { [p.spot]: 100 }, yrs = Math.max(0, p.age - 21);
  for (const n of SPOT_NEIGHBORS[p.spot] || []) {
    const close = CLOSE_PAIRS.has(p.spot + '>' + n);
    if (rand() < (close ? 0.65 : 0.25) + yrs * 0.03) cf[n] = Math.round(clamp(gauss((close ? 55 : 28) + yrs * 3, 18), 5, 95));
  }
  if (rand() < 0.06) { const two = (SPOT_NEIGHBORS[pick(SPOT_NEIGHBORS[p.spot].length ? SPOT_NEIGHBORS[p.spot] : [p.spot])] || []).filter(s => s !== p.spot && !cf[s]); if (two.length) cf[pick(two)] = Math.round(clamp(gauss(40, 15), 10, 80)); }
  p.cf = cf;
}
// how fast he picks up a new spot: hidden Adaptability and Intelligence, football IQ, youth, and his coaches.
// book: the playbook instead, which is Intelligence alone
function learnRate(p, book) {
  const iq = Math.max(p.a.proc || 0, p.a.prec || 0, p.a.bawr || 0, 50), h = p.h || {}, int = h.int === undefined ? 55 : h.int;
  const camp = p.tid >= 0 && PRAC_SIDE[p.pos] ? clamp(1 + (installPlan(p.tid, PRAC_SIDE[p.pos]).camp - 53) * 0.006, 0.75, 1.27) : 1; // new jobs are taught the way the book is: the coordinator's Running Camp
  return clamp((0.55 + (book ? int : ((h.adapt === undefined ? 55 : h.adapt) + int) / 2) / 100) * (1 + (iq - 60) * 0.006) * (p.age <= 24 ? 1.1 : p.age >= 31 ? 0.75 : 1) * (book ? 1 : camp), 0.35, 1.9);
}
// add comfort points (slower as he nears Natural); returns true if his level changed
function learnSpot(p, s, pts) {
  if (!p.cf) genComfort(p);
  const c = Math.max(p.cf[s] || 0, comfortOf(p, s)), before = comfortLabel(c); // he starts from what already carries over
  p.cf[s] = Math.min(100, Math.round((c + pts * (c < 60 ? 1 : c < 85 ? 0.8 : 0.5)) * 10) / 10);
  return comfortLabel(p.cf[s]) !== before;
}

// Expected best rating over the rest of his career (no random shocks): the hidden Ceiling
function projectCeiling(p) {
  const q = { a: Object.assign({}, p.a), grow: Object.assign({}, p.grow), age: p.age, spot: p.spot, ag: p.ag, h: p.h, m: p.m, dc: p.dc, lateTo: p.lateTo };
  if (p.gx) ['T', 'M'].forEach((g, i) => { const b = p.gx.b[i]; if (b) for (const k in q.a) if (ATTRS[k] && ATTRS[k][2] === g) q.a[k] = clamp(q.a[k] + b, 10, 99); }); // learned already, just not showing yet
  let best = spotRating(q, p.spot);
  for (let i = 0; i < 12 && q.age < 36; i++) {
    for (const g of AGE_GROUPS) {
      const pk = growPeak(q, g), ds = declStart(q, g);
      let d = 0;
      if (q.age >= ds) d = -(declineAt(g, Math.floor(q.age - ds) + 1) * declRate(q) + (q.dc && q.dc.t === 'c' ? CLIFF_EXTRA[g] : 0));
      else if (q.age < pk - 0.5 && q.grow[g] > 0) { const s = pk - q.age <= 1 ? q.grow[g] : q.grow[g] / Math.max(1, pk - q.age); q.grow[g] -= s; d = s * (g === 'E' || g === 'P' ? DEV.expectP : DEV.expect); } // the scouts assume a typical path
      if (d) for (const k in q.a) if (ATTRS[k] && ATTRS[k][2] === g) q.a[k] = clamp(q.a[k] + d, 10, 99);
    }
    q.age++;
    best = Math.max(best, spotRating(q, p.spot));
  }
  return best;
}

// Recompute fits, primary spot, label, legacy pos/ovr and ceiling. Call after any attribute change.
function updateRatings(p) {
  const side = SPOTS[p.spot].side;
  const vals = {};
  if (!p.cf) genComfort(p);
  for (const s of SPOTS_BY_SIDE[side]) vals[s] = spotRating(p, s) - comfortPen(p, s);
  // primary spot sticks unless another spot is clearly better (position changes happen with age)
  let best = p.spot;
  for (const s in vals) if (vals[s] > vals[best] + 2) best = s;
  if (best !== p.spot) p.spot = best; // a learned position he's now better at becomes his primary
  const top = vals[best];
  const elig = Object.keys(vals).filter(s => vals[s] >= top - 2).sort((a, b) => (b === best) - (a === best) || vals[b] - vals[a]);
  p.fit = {};
  for (const s in vals) if (vals[s] >= top - 10) p.fit[s] = Math.round(vals[s]);
  p.lbl = positionLabel(elig);
  p.pos = SPOTS[best].g; // legacy group used by the current engine/AI
  p.ovr = clamp(Math.round(top), 20, 99);
  p.pot = clamp(Math.round(projectCeiling(p)), p.ovr, 99);
  if (typeof trackPeak === 'function' && typeof state !== 'undefined' && state) trackPeak(p);
}

// ---------- aging ----------
const BASE_PEAK = { E: 24, P: 26, T: 25, M: 27 }; // most players are near their best by 25 or 26 (the real league's starters are youngest at 24-26)
const GROW_RATE = { E: 1.0, P: 1.8, T: 2.4, M: 2.0 }; // points per year still to grow before peak
function peakAge(p, g) {
  let pk = BASE_PEAK[g] + p.ag[g][0];
  if (p.spot === 'RB' && (g === 'E' || g === 'T')) pk -= 1;
  if (p.spot === 'QB' && (g === 'M' || g === 'P')) pk += g === 'M' ? 2 : 1;
  if (p.spot === 'K' || p.spot === 'P') pk += 4;
  if (p.h.curve === 'early') pk -= 1.2; else if (p.h.curve === 'late') pk += 1.5;
  return pk;
}
function declineAt(g, y) { // points lost in the y-th year past peak
  if (g === 'E') return 0.4 + 0.35 * y;
  if (g === 'P') return 0.2 + 0.2 * y;
  if (g === 'T') return 0.3 + 0.3 * y;
  return 0.1 + 0.2 * y;
}
// mf: optional per-attribute multiplier on delta (coaching development)
function shiftGroup(p, g, delta, noise, mf) {
  for (const k in p.a) {
    if (!ATTRS[k] || ATTRS[k][2] !== g) continue;
    p.a[k] = clamp(Math.round(p.a[k] + delta * (mf ? mf(k) : 1) + gauss(0, noise)), 10, 99);
  }
}
function fatTail(sd, p, mult) { return gauss(0, sd) * (rand() < p ? mult : 1); }

// One offseason of development lives in develop.js (progressPlayer): growth is earned there.

// ---------- generation ----------
// character (DESIGN section 5): the traits overlap on purpose, so no one number is the whole man
//   pas  Passion        his own work (develop.js), the combine, how he leads
//   amb  Ambition       his own work, the playbook, the combine
//   disc Discipline     penalties, blown assignments, how he practices
//   int  Intelligence   the playbook, new spots, blown assignments
//   lead Leadership     the tone of his room: he spreads his own habits
//   temp Temperament    after-the-whistle fouls (high is even-keeled)
//   cond Conduct        the dirty fouls (high is clean)
//   ego  Ego            (high is a big one) who listens to him, and what he needs to get better
function genCharacter() {
  // (a trait that leans on another keeps its own full spread: rho is how far it leans)
  const r = (m, sd) => clamp(gauss(m, sd), 5, 99), lean = (x, m, sd, xm, xsd, rho) => clamp(m + sd * (rho * (x - xm) / xsd + Math.sqrt(1 - rho * rho) * gauss(0, 1)), 5, 99);
  const pas = r(56, 17), amb = lean(pas, 56, 17, 56, 17, 0.35), temp = r(56, 17);
  return {
    pas: Math.round(pas), amb: Math.round(amb), disc: Math.round(clamp(0.35 * pas + 0.65 * gauss(56, 17), 5, 99)), int: Math.round(r(55, 18)),
    lead: Math.round(r(45, 20)), temp: Math.round(temp), cond: Math.round(lean(temp, 56, 17, 56, 17, 0.45)), ego: Math.round(lean(amb, 45, 20, 56, 17, 0.3)),
  };
}
function genHidden() {
  return {
    dur: Math.round(clamp(gauss(55, 18), 5, 99)),
    cons: Math.round(clamp(gauss(55, 18), 5, 99)),
    stam: Math.round(clamp(gauss(60, 15), 10, 99)),
    curve: weightedPick(['early', 'normal', 'late'], [2, 6, 2]),
    adapt: Math.round(clamp(gauss(55, 18), 5, 99)), // handles change: a new spot, a new system, a new club, the pro game
    ...genCharacter(),
  };
}
function genAging() {
  const ag = {};
  for (const g of AGE_GROUPS) {
    const pk = clamp(fatTail(1.2, 0.1, 2.2), -5, 5);
    let rate = Math.exp(gauss(0, 0.28));
    if (rand() < 0.06) rate *= rand() < 0.5 ? 0.35 : 2.0;
    ag[g] = [round1(pk), round2(rate)];
  }
  return ag;
}
function fmtHeight(inches) { return `${Math.floor(inches / 12)}'${inches % 12}"`; }
// ---------- the workout ----------
// Each drill has a raw mark set by what it tests (per: the drill's units per rating point). Passion and Ambition set how far above the raw mark he can go
// (the ceiling: two months of rehearsed starts and turns), consistency how far below it (the floor). The result is drawn from inside that range,
// so a workout lies downward more easily than upward: a slow man cannot fake a fast time, but a fast man can run a bad one.
const DRILLS = {
  forty: { base: 5.55, per: -0.0125, mix: { spd: 0.7, bur: 0.3 }, main: 'spd', up: [0.02, 0.08], dn: [0.03, 0.10], lo: 4.2, hi: 5.8, r: round2 },
  ten: { base: 1.98, per: -0.0055, mix: { bur: 0.75, str: 0.25 }, main: 'bur', up: [0.01, 0.03], dn: [0.01, 0.04], lo: 1.38, hi: 2.0, r: round2 },
  vert: { base: 14, per: 0.26, mix: { jmp: 0.75, bur: 0.25 }, main: 'jmp', up: [0.5, 1.5], dn: [1, 3], lo: 20, hi: 46, r: v => Math.round(v * 2) / 2 },
  broad: { base: 70, per: 0.55, mix: { jmp: 0.5, bur: 0.3, str: 0.2 }, main: 'jmp', up: [1, 3], dn: [2, 6], lo: 88, hi: 147, r: Math.round },
  cone: { base: 8.2, per: -0.016, mix: { agi: 0.75, bur: 0.25 }, main: 'agi', up: [0.04, 0.16], dn: [0.05, 0.18], lo: 6.4, hi: 8.5, r: round2 },
  shut: { base: 4.95, per: -0.009, mix: { agi: 0.55, bur: 0.45 }, main: 'agi', up: [0.02, 0.08], dn: [0.03, 0.10], lo: 3.85, hi: 5.05, r: round2 },
  bench: { base: -9, per: 0.45, mix: { str: 1 }, main: 'str', up: [1, 5], dn: [1, 4], lo: 0, hi: 45, r: Math.round },
};
const DRILL_KEYS = Object.keys(DRILLS);
// The numbers on the sheet are the real combine's. What a drill reads of a man is worked out on the scale above, then placed at the same distance from the
// middle of his position on the real one. Per position: [real average, real spread, ours, ours], and for the broad jump ours as it used to be floored
// (men measured before this have no m.rv and are judged on the scale they were measured on). Real: every combine since 2010 (nflverse); the ten-yard
// split and the kickers' drills are not in that record and are estimates. sd: the spread of a man's average percentile, for the athletic score.
const REAL_DRILLS = {
  QB: { sd: 0.172, ht: [75.469, 1.522], wt: [221.848, 10.178], arm: [31.981, 0.813], hand: [9.594, 0.411], forty: [4.79, 0.17, 4.998, 0.161], ten: [1.66, 0.06, 1.724, 0.062], vert: [31.6, 3.2, 24.785, 3.073], broad: [113.2, 6.9, 91.625, 7.026, 93.016, 5.102], cone: [7.1, 0.2, 7.456, 0.194], shut: [4.33, 0.15, 4.546, 0.113] },
  RB: { sd: 0.167, ht: [70.534, 1.576], wt: [214.351, 10.02], arm: [31.014, 0.823], hand: [9.2, 0.41], forty: [4.55, 0.11, 4.639, 0.105], ten: [1.58, 0.05, 1.563, 0.046], vert: [34.6, 3.1, 31.612, 2.497], broad: [119.6, 5.3, 106.791, 5.661, 106.806, 5.72], cone: [7.06, 0.19, 7.058, 0.141], shut: [4.29, 0.15, 4.319, 0.083], bench: [19.2, 4.5, 16.134, 5.027] },
  FB: { sd: 0.161, ht: [71.98, 1.165], wt: [244.781, 7.723], arm: [31.99, 0.743], hand: [9.487, 0.402], forty: [4.79, 0.13, 4.897, 0.102], ten: [1.67, 0.05, 1.67, 0.043], vert: [33.2, 3.1, 28.436, 2.328], broad: [113.9, 5.1, 100.209, 5.136, 99.898, 5.377], cone: [7.22, 0.19, 7.411, 0.143], shut: [4.36, 0.14, 4.513, 0.082], bench: [22.8, 5.3, 22.75, 4.041] },
  WR: { sd: 0.161, ht: [72.735, 2.117], wt: [200.781, 11.921], arm: [31.789, 1.048], hand: [9.392, 0.447], forty: [4.5, 0.1, 4.583, 0.106], ten: [1.55, 0.05, 1.562, 0.046], vert: [35.6, 3.1, 32.685, 2.532], broad: [122.3, 5.9, 108.894, 5.702, 108.956, 5.625], cone: [6.96, 0.21, 7.001, 0.154], shut: [4.25, 0.15, 4.285, 0.088], bench: [14.5, 4.2, 10.559, 4.181] },
  TE: { sd: 0.157, ht: [76.521, 1.256], wt: [251.851, 9.44], arm: [33.331, 0.768], hand: [9.964, 0.417], forty: [4.73, 0.14, 4.836, 0.121], ten: [1.65, 0.06, 1.662, 0.05], vert: [33.7, 3.1, 29.403, 2.633], broad: [117.6, 5.8, 101.648, 6.086, 101.595, 5.949], cone: [7.16, 0.2, 7.291, 0.168], shut: [4.38, 0.14, 4.452, 0.094], bench: [20.2, 4.3, 16.982, 4.929] },
  OT: { sd: 0.161, ht: [77.75, 1.072], wt: [317.276, 8.938], arm: [34.461, 0.706], hand: [10.201, 0.401], forty: [5.2, 0.18, 5.269, 0.097], ten: [1.8, 0.07, 1.765, 0.042], vert: [28.6, 3.3, 23.526, 2.347], broad: [105.2, 6.7, 89.645, 5.335, 90.958, 3.541], cone: [7.81, 0.29, 7.351, 0.151], shut: [4.76, 0.19, 4.48, 0.083], bench: [24.2, 4.8, 24.138, 4.136] },
  OG: { sd: 0.169, ht: [76.482, 1.024], wt: [318.195, 8.776], arm: [33.549, 0.705], hand: [10.096, 0.406], forty: [5.25, 0.18, 5.292, 0.099], ten: [1.81, 0.07, 1.766, 0.046], vert: [27.6, 3.2, 23.119, 2.456], broad: [102.8, 6.7, 88.957, 5.662, 90.768, 3.568], cone: [7.82, 0.29, 7.455, 0.139], shut: [4.78, 0.2, 4.539, 0.081], bench: [26.2, 5.4, 26.223, 4.014] },
  C: { sd: 0.164, ht: [75.51, 1.037], wt: [304.504, 7.893], arm: [32.777, 0.714], hand: [10.004, 0.414], forty: [5.21, 0.16, 5.289, 0.101], ten: [1.79, 0.06, 1.756, 0.044], vert: [28.2, 3, 23.172, 2.437], broad: [103.6, 6.5, 89.006, 5.515, 90.712, 3.621], cone: [7.67, 0.26, 7.402, 0.146], shut: [4.66, 0.16, 4.506, 0.082], bench: [26, 4.9, 24.373, 4.148] },
  NT: { sd: 0.16, ht: [75.094, 1.28], wt: [326.343, 14.401], arm: [33.509, 0.771], hand: [10.069, 0.411], forty: [5.22, 0.17, 5.228, 0.104], ten: [1.8, 0.07, 1.692, 0.054], vert: [27.8, 3.1, 23.402, 2.321], broad: [101.8, 6.3, 89.429, 5.54, 91.084, 3.683], cone: [7.89, 0.24, 7.524, 0.151], shut: [4.8, 0.19, 4.573, 0.087], bench: [28.2, 5.6, 27.706, 4.24] },
  DT: { sd: 0.169, ht: [75.468, 1.244], wt: [299.181, 9.719], arm: [33.623, 0.739], hand: [10.006, 0.411], forty: [5.08, 0.15, 5.117, 0.101], ten: [1.75, 0.06, 1.612, 0.044], vert: [29.1, 2.9, 25.224, 2.507], broad: [106, 5.4, 93.643, 5.382, 94.108, 4.698], cone: [7.67, 0.25, 7.287, 0.14], shut: [4.68, 0.15, 4.44, 0.078], bench: [27.4, 5.3, 24.449, 4.129] },
  DE: { sd: 0.159, ht: [76.435, 1.193], wt: [288.699, 10.886], arm: [33.989, 0.728], hand: [9.996, 0.42], forty: [4.93, 0.15, 5.004, 0.121], ten: [1.7, 0.06, 1.639, 0.046], vert: [31.3, 2.8, 27.699, 2.669], broad: [111.9, 5.6, 98.747, 6.036, 98.709, 5.769], cone: [7.44, 0.27, 7.349, 0.142], shut: [4.53, 0.18, 4.477, 0.083], bench: [25.6, 4.4, 24.913, 4.28] },
  EDGE: { sd: 0.17, ht: [75.971, 1.234], wt: [256.211, 9.974], arm: [34.008, 0.743], hand: [9.893, 0.411], forty: [4.73, 0.14, 4.771, 0.103], ten: [1.64, 0.06, 1.558, 0.042], vert: [33.9, 3.1, 29.751, 2.429], broad: [118.3, 6.2, 102.962, 5.537, 103.039, 5.551], cone: [7.18, 0.21, 7.17, 0.139], shut: [4.38, 0.16, 4.375, 0.077], bench: [23.2, 4.4, 20.702, 4.08] },
  LB: { sd: 0.173, ht: [73.663, 1.044], wt: [234.933, 8.129], arm: [32.425, 0.723], hand: [9.64, 0.4], forty: [4.67, 0.13, 4.773, 0.132], ten: [1.61, 0.05, 1.626, 0.051], vert: [34.4, 3.2, 30.087, 2.73], broad: [119.1, 6, 103.099, 6.359, 103.274, 6.255], cone: [7.12, 0.21, 7.236, 0.165], shut: [4.32, 0.15, 4.414, 0.096], bench: [21.2, 4.2, 15.952, 4.794] },
  CB: { sd: 0.163, ht: [71.455, 1.52], wt: [190.503, 7.444], arm: [31.305, 0.813], hand: [9.157, 0.415], forty: [4.49, 0.09, 4.568, 0.104], ten: [1.54, 0.04, 1.555, 0.046], vert: [36, 2.8, 33.58, 2.471], broad: [123.2, 5.7, 111.002, 5.591, 110.993, 5.562], cone: [6.92, 0.19, 6.956, 0.148], shut: [4.17, 0.14, 4.256, 0.085], bench: [14.5, 4, 9.235, 4.025] },
  S: { sd: 0.159, ht: [72.468, 1.22], wt: [203.656, 8.213], arm: [31.883, 0.764], hand: [9.335, 0.416], forty: [4.54, 0.1, 4.61, 0.112], ten: [1.57, 0.05, 1.577, 0.043], vert: [35.5, 3, 32.836, 2.584], broad: [121.9, 6, 109.339, 5.744, 109.381, 5.68], cone: [6.96, 0.2, 7.108, 0.141], shut: [4.22, 0.13, 4.344, 0.081], bench: [16.8, 4, 14.722, 4.758] },
  K: { sd: 0.174, ht: [72.551, 1.933], wt: [194.415, 11.72], arm: [31.036, 0.904], hand: [9.087, 0.385], forty: [4.92, 0.14, 5.038, 0.101], ten: [1.72, 0.05, 1.753, 0.04], vert: [31, 2.5, 23.094, 2.199], broad: [112, 5, 89.051, 5.107, 90.614, 3.666], cone: [7.25, 0.2, 7.541, 0.135], shut: [4.42, 0.15, 4.582, 0.081] },
  P: { sd: 0.175, ht: [74.353, 1.967], wt: [215.078, 12.365], arm: [32.061, 0.907], hand: [9.183, 0.42], forty: [4.89, 0.16, 5.038, 0.106], ten: [1.71, 0.05, 1.749, 0.048], vert: [31.6, 2.3, 23.081, 2.453], broad: [114.1, 4.5, 88.994, 5.701, 90.772, 3.699], cone: [7.25, 0.2, 7.533, 0.155], shut: [4.42, 0.15, 4.582, 0.091] },
};
const DRILL_GROUP = { LT: 'OT', RT: 'OT', LG: 'OG', RG: 'OG', WRX: 'WR', WRZ: 'WR', SLOT: 'WR', TEY: 'TE', TEH: 'TE', MLB: 'LB', WLB: 'LB', NCB: 'CB', FS: 'S', SS: 'S' };
function drillGroup(spot) { return DRILL_GROUP[spot] || spot; }
const DRILL_PEERS = { QB: 'quarterbacks', RB: 'running backs', FB: 'fullbacks', WR: 'receivers', TE: 'tight ends', OT: 'tackles', OG: 'guards', C: 'centers', NT: 'nose tackles', DT: 'defensive tackles', DE: 'defensive ends', EDGE: 'edge rushers', LB: 'linebackers', CB: 'corners', S: 'safeties', K: 'kickers', P: 'punters' };
const REAL_LIMITS = { forty: [4.21, 6], ten: [1.4, 2.1], vert: [18, 46], broad: [78, 147], cone: [6.42, 9], shut: [3.81, 5.6], bench: [2, 49] };
function drillReal(group, k, v) { const r = (REAL_DRILLS[group] || {})[k]; return r ? clamp(r[0] + (v - r[2]) / r[3] * r[1], ...REAL_LIMITS[k]) : clamp(v, DRILLS[k].lo, DRILLS[k].hi); }
function drillOurs(p, k) { const r = p.m.rv && (REAL_DRILLS[p.m.rv] || {})[k]; return r ? r[2] + (p.m[k] - r[0]) / r[1] * r[3] : p.m[k]; } // back again, for whatever reads the stopwatch
for (const k of DRILL_KEYS) DRILLS[k].k = 1 / Math.sqrt(Object.values(DRILLS[k].mix).reduce((s, w) => s + w * w, 0)); // a blend of several ratings spreads men as widely as one would
// the raw mark, as a rating: a starter at his spot, moved by how he differs from one in what the drill tests, and by his build
// (taken around age 22, about two points short of his explosive peak)
function drillRaw(p, k, grown) { // grown: with the room he still has to grow added back, as he was measured the first time
  const D = DRILLS[k], S = SPOTS[p.spot], t = S.t, a = p.a, back = j => grown && p.grow && ATTRS[j] ? (p.grow[ATTRS[j][2]] || 0) / DEV.roomP : 0, T = j => t[j] !== undefined ? tMean(t[j]) : a[j] !== undefined ? a[j] : 40;
  let dev = 0; for (const j in D.mix) dev += D.mix[j] * ((a[j] !== undefined ? a[j] + back(j) : T(j)) - T(j));
  let r = T(D.main) + dev * D.k - 2;
  const b = S.body, dh = p.m.ht - b[0];
  if (k === 'broad') r += dh * 0.9;          // long legs
  else if (k === 'cone') r -= dh * 0.5;      // a tall man bends worse
  else if (k === 'bench') r += ((p.m.wt - b[2]) / 15 - ((p.m.arm || b[4]) - (b[4] + dh * 0.35))) * 2.2; // long arms cost about a rep an inch; mass helps
  return r;
}
function drillRange(p, k) {
  const D = DRILLS[k], h = p.h || {}, wq = clamp((((h.pas === undefined ? 56 : h.pas) + (h.amb === undefined ? 56 : h.amb)) / 2 - 20) / 70, 0, 1), cq = clamp(((h.cons === undefined ? 55 : h.cons) - 20) / 70, 0, 1);
  return { up: D.up[0] + (D.up[1] - D.up[0]) * wq, dn: D.dn[1] - (D.dn[1] - D.dn[0]) * cq, cq };
}
// day: how his whole day is going (shared by every drill he runs)
function drillDraw(p, k, day) {
  const D = DRILLS[k], g = drillRange(p, k), good = D.per > 0 ? 1 : -1;
  let off = -g.dn + clamp(0.5 + (day || 0) * 0.1 + gauss(0, 0.17), 0, 1) * (g.up + g.dn);
  if (rand() < 0.02 + 0.05 * (1 - g.cq)) off = -g.dn * (1.3 + rand()); // a slip or a false step: the one way to land under his floor
  const v = D.base + D.per * drillRaw(p, k, 1) + good * off;
  return D.r(p.m.rv ? drillReal(p.m.rv, k, v) : clamp(v, D.lo, D.hi));
}
const HAND_T = { QB: 9.6, RB: 9.2, FB: 9.5, WRX: 9.6, WRZ: 9.3, SLOT: 9.2, TEY: 10, TEH: 9.9, LT: 10.2, LG: 10.1, C: 10, RG: 10.1, RT: 10.2, NT: 10.1, DT: 10, DE: 10, EDGE: 9.9, MLB: 9.7, WLB: 9.6, CB: 9.2, NCB: 9.1, FS: 9.3, SS: 9.4, K: 9.1, P: 9.2 };
function handSize(spot, ht, z) { return Math.round(clamp((HAND_T[spot] || 9.5) + (ht - SPOTS[spot].body[0]) * 0.07 + z * 0.4, 8, 11.75) * 8) / 8; }
function genMeasurables(p) {
  p.m.rv = drillGroup(p.spot);
  const day = gauss(0, 1); for (const k of DRILL_KEYS) p.m[k] = drillDraw(p, k, day);
  return p.m;
}
// older players were measured before jumps were recorded: fill them in from their explosiveness (a drill a man chose not to do stays blank)
function ensureJumps(p) {
  if (!p.m || p.m.vert !== undefined || !p.a || p.m.x) return;
  const bu = p.a.bur - 2;
  p.m.vert = Math.round(clamp(14 + bu * 0.26 + hashGauss(p.id, 91, 1) * 1.6, 22, 45) * 10) / 10;
  p.m.broad = Math.round(clamp(70 + bu * 0.55 + hashGauss(p.id, 92, 1) * 3, 90, 145));
}
// and before hands were measured: sized to his position and height, a little bigger on a sure-handed man
function ensureHand(p) {
  if (!p || !p.m || p.m.hand !== undefined || !SPOTS[p.spot]) return;
  const t = SPOTS[p.spot].t, tilt = p.a && p.a.hnd !== undefined && t.hnd !== undefined ? clamp((p.a.hnd - tMean(t.hnd)) / 12, -1, 1) * 0.4 : 0;
  p.m.hand = handSize(p.spot, p.m.ht, clamp(hashGauss(p.id || 0, 94, 1) * 0.9 + tilt, -2.6, 2.6));
}
// Relative Athletic Score, the way the real one works: each test as a percentile against his position, averaged, and the average itself
// graded on the curve of the position, so a 5 is ordinary, one man in ten is a 9 and one in ten is under a 1.
const RAS_TESTS = ['ht', 'wt', ...DRILL_KEYS], LOW_BEST = { forty: 1, ten: 1, cone: 1, shut: 1 };
function drillNorm(p, k) { const R = REAL_DRILLS[drillGroup(p.spot)], r = R && R[k]; return !r ? null : r.length === 2 || p.m.rv ? r : r.slice(r.length === 6 ? 4 : 2); }
// 0 to 1, better is higher; v: another number for the same test (a private workout)
function testPct(p, k, v) {
  if (v === undefined) v = p.m && p.m[k]; const n = v === undefined || v === null ? null : drillNorm(p, k); if (!n) return null;
  return normCdf((LOW_BEST[k] ? -1 : 1) * (v - n[0]) / n[1]);
}
function rasOf(p) {
  if (!p.m) return null;
  ensureJumps(p);
  if (DRILL_KEYS.filter(k => p.m[k] !== undefined).length < 4) return null; // too little of a workout to score
  let s = 0, n = 0; for (const k of RAS_TESTS) { const q = testPct(p, k); if (q !== null) { s += q; n++; } }
  return n < 6 ? null : clamp(Math.round(1000 * normCdf((s / n - 0.5) / REAL_DRILLS[drillGroup(p.spot)].sd)) / 100, 0.01, 10);
}

// Create a player at `spot` with peak talent q (0 = average starter, +1 ≈ +5 OVR) and current age.
// gf: hidden growth factor (prospects only): how much of the usual room is really there
// raw: extra polish a prospect still lacks on draft day (he is further from his peak than his age alone says)
// Skills that do not follow a player's overall quality as closely as the rest: [how far quality moves them, how wide the individual roll is].
// A back's hands, routes, pass protection and strength are his own: a modest runner can catch and block, a feature back may not.
// That spread is what gives the league its passing-down backs and its short-yardage backs, with every shade in between.
// Skills in the same family share one roll per player (a back is a receiver or he is not), plus a smaller roll of their own.
const GEN_LOOSE = { RB: { hnd: [2.5, 6, 'rec'], rte: [2.5, 6, 'rec'], pbk: [2.5, 6, 'rec'], str: [1.5, 9] } }, GEN_BENT = { rec: 15 };
// Talent by position group, on the q scale (about 5 rating points to 1). The game engine is tuned to each group's level of play;
// this keeps every group there under the league's aging curve (a group that peaks before it declines would otherwise run hot).
const GEN_POS_Q = { QB: -0.08, RB: -0.6, WR: -0.12, TE: -0.08, OL: -0.16, DL: 0, LB: 0, CB: -0.1, S: -0.07 };
const LEG_GAP = 0.5; // a rookie kicker or punter is most of the way to what he will be: half the climb of anyone else his age
function genPlayer(spot, q, age, gf, raw) {
  const S = SPOTS[spot];
  if (typeof q === 'number') q += GEN_POS_Q[S.g] || 0;
  const [first, last] = randomName(S.g);
  const ht = Math.round(gauss(S.body[0], S.body[1]));
  const wt = Math.round(gauss(S.body[2], S.body[3]));
  const arm = Math.round((S.body[4] + (ht - S.body[0]) * 0.35 + gauss(0, 0.6)) * 8) / 8;
  const dw = (wt - S.body[2]) / S.body[3];
  const a = {}, bent = {};
  for (const pool of SIDE_POOLS[S.side]) for (const k in ATTRS) {
    if (ATTRS[k][3] !== pool || k === 'zfl' || k === 'trk' || k === 'rft' || k === 'btm' || k === 'ksl' || k === 'spc' || k === 'ant' || k === 'pur' || k === 'prp') continue; // those are read off the finished man (ensureFeel, ensureRush, ensureSpace, ensurePrep)
    const t = k === 'hfi' ? RUSH_SEED[spot] : S.t[k], ath = pool === 'ath';
    let v;
    if (k === 'st') v = genST(spot, q); // its own skill: tied to the position, barely to how good he is from scrimmage
    else if (t === undefined) v = gauss(30, 8);
    else {
      const [mean, sd] = Array.isArray(t) ? t : [t, ath ? 6 : 5], L = GEN_LOOSE[spot] && GEN_LOOSE[spot][k];
      v = mean + q * (L ? L[0] : ath ? 3 : 6) + gauss(0, L ? L[1] : sd);
      if (L && L[2]) v += bent[L[2]] !== undefined ? bent[L[2]] : (bent[L[2]] = gauss(0, GEN_BENT[L[2]]));
    }
    a[k] = v;
  }
  a.jmp += (a.bur - tMean(S.t.bur !== undefined ? S.t.bur : 30) - q * 3) * 0.45 - dw * 2; // an explosive man jumps; a heavy one less so
  a.spd -= dw * 2; a.agi -= dw * 1.5; a.str += dw * 3;
  // hands: big ones hold on to the ball. A quarterback's most of all.
  const hz = clamp(gauss(0, 1), -2.6, 2.6);
  for (const [k, v] of [['hnd', 1.5], ['bsec', S.g === 'QB' ? 2 : 1.5], ['cth', 1], ['bsk', 1]]) if (a[k] !== undefined) a[k] += hz * v;
  for (const k in a) a[k] = clamp(Math.round(a[k]), 15, 99);
  a.siz = sizeScore(ht, wt, arm);
  const p = {
    id: state.nextPid++, first, last, age, spot, pos: S.g, lbl: S.l, a,
    m: { ht, wt, arm, hand: handSize(spot, ht, hz) }, h: genHidden(), ag: genAging(), grow: { E: 0, P: 0, T: 0, M: 0 },
    ovr: 0, pot: 0, fit: {}, tid: -1, college: pickSchool(clamp(1 + ((q || 60) - 62) / 20, 0.85, 1.6)),
    contract: { amt: MIN_SALARY, yrs: 1 }, injury: null, stats: {}, career: [], draft: null, exp: 0,
  };
  genMeasurables(p);
  genDecline(p);
  // age the peak profile back (still growing) or forward (declining) to the current age
  for (const g of AGE_GROUPS) {
    const pk = peakAge(p, g);
    if (age < pk) {
      const gap = Math.max(0, (pk - age) * GROW_RATE[g] * (raw !== undefined && (spot === 'K' || spot === 'P') ? LEG_GAP : 1) * Math.max(0.45, gauss(1, 0.3))) + (raw && (g === 'T' || g === 'M') ? raw : 0);
      p.grow[g] = round1(gap * (g === 'E' || g === 'P' ? DEV.roomP : DEV.room * (gf || 1))); // more is on offer than a typical player keeps
      shiftGroup(p, g, -gap, 1);
    } else {
      const d = declineTotal(p, g, age); // a plateau between his peak and the age his decline starts
      if (d) shiftGroup(p, g, -d, 1);
    }
  }
  ensureFeel(p); ensureRush(p); ensureSpace(p); ensurePrep(p); genGrowth(p);
  state.players[p.id] = p; if (typeof rostersDirty === 'function') rostersDirty();
  updateRatings(p);
  return p;
}
