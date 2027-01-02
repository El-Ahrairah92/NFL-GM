'use strict';
// =====================================================================
//  ENGINE · play resolution: runs, passes, screens, gadgets, contact
//  docs/PLAYBOOK_SPEC.md §3, §4, §8
// =====================================================================

// ---------- contact & tackling ----------
// levels: [{e, at}] potential tacklers in the order they reach the ball carrier (at = yards from LOS)
// Returns { yds, tackler, assist, fumble, broke (missed tackles), breakaway }
function runToContact(g, carrier, levels, opts = {}) {
  const res = { yds: 0, tackler: null, assist: null, fumble: false, missed: [], breakaway: false };
  const elu = ea(g, carrier, 'elu'), bal = ea(g, carrier, 'bal'), cs = ea(g, carrier, 'str'), spd = ea(g, carrier, 'spd');
  // a run starts behind the line: a man who got into the backfield meets the back where he got to, not at the line
  let pos = opts.start !== undefined ? opts.start : Math.min(0, ...levels.filter(l => l.e).map(l => l.at));
  for (const lv of levels) {
    if (!lv.e) continue;
    pos = Math.max(pos, lv.at);
    const d = lv.e;
    const space = lv.at >= 5 ? 1 : 0; // open-field tackles are harder
    const DB_ = bod(d), CB_ = bod(carrier), zz = TUNE.size;
    const tk = (space ? DB_.w * 0.4 + DB_.len * 0.8 : DB_.w * 1.8 + DB_.len * 0.3) * zz + (space ? ea(g, d, 'tkl') * 0.5 + ea(g, d, 'spd') * 0.2 + ea(g, d, 'agi') * 0.2 + ea(g, d, 'str') * 0.1 : ea(g, d, 'tkl') * 0.6 + ea(g, d, 'spd') * 0.15 + ea(g, d, 'str') * 0.25); // in space he has to mirror the runner first; a bigger man wins at the line and is a step late in the open
    let ev = 70 + (elu * (0.4 + 0.12 * space) + bal * (0.32 - 0.15 * space) + ea(g, carrier, 'agi') * (0.08 + 0.03 * space) + cs * 0.1 + spd * 0.1 - 70) * TUNE.carrierW + (space ? CB_.w * 0.5 : CB_.w * 1.6 - CB_.h * 0.7) * zz; // a heavy back runs through arm tackles, a short one is hard to find; neither helps him in the open field
    if (ev > TUNE.evCap) ev = TUNE.evCap + (ev - TUNE.evCap) * TUNE.evSlope; // the very best make men miss more often, with diminishing returns
    if (res.contactAt === undefined) res.contactAt = pos;
    // making a man miss is its own skill: elusiveness in the open field most of all, burst through the hole before the tackler is set
    const slip = (elu - TUNE.eluMid) * TUNE.eluMiss * (space ? 1.4 : 0.8) + ((space ? ea(g, carrier, 'agi') : ea(g, carrier, 'bur')) - 72) * TUNE.burMiss; // agility in the open field, burst at the line
    const read = opts.vis !== undefined && lv.at >= 2 ? (opts.vis - 70) * TUNE.visMiss : 0; // past the line, vision is setting up the next defender before he gets there
    // A receiver with the ball: balance and strength run through an arm tackle, and so does thirty pounds on the man trying to make it.
    const power = opts.power && carrier.p.m && d.p.m ? clamp(((bal + cs) / 2 - 66) * 0.014 + (carrier.p.m.wt - d.p.m.wt) * 0.006, -0.3, 0.5) * opts.power : 0;
    const make = lgt(TUNE.tackleBase - power - space * 0.55 + soft(tk - ev, 15) * TUNE.tackleScale - clamp(slip + read, -TUNE.slipCap, TUNE.slipCap) + (lv.bonus || 0) + (opts.tackleBonus || 0));
    { const ad = avgEnt(g, d); let x = make;
      if (ad) { const AD_ = bod(ad), tkA = (space ? AD_.w * 0.4 + AD_.len * 0.8 : AD_.w * 1.8 + AD_.len * 0.3) * zz + (space ? ea(g, ad, 'tkl') * 0.5 + ea(g, ad, 'spd') * 0.2 + ea(g, ad, 'agi') * 0.2 + ea(g, ad, 'str') * 0.1 : ea(g, ad, 'tkl') * 0.6 + ea(g, ad, 'spd') * 0.15 + ea(g, ad, 'str') * 0.25);
        x = lgt(TUNE.tackleBase - power - space * 0.55 + soft(tkA - ev, 15) * TUNE.tackleScale - clamp(slip + read, -TUNE.slipCap, TUNE.slipCap) + (lv.bonus || 0) + (opts.tackleBonus || 0)); }
      (res.tk = res.tk || []).push({ e: d, x }); }
    if (rand() < make) {
      res.tk[res.tk.length - 1].made = true;
      res.tackler = d;
      // yards after contact: little when hit in the backfield, more when met downhill at the second level
      const ab = (opts.afterBase || 1.2) * (lv.at <= 0 ? 0.25 : lv.at <= 2 ? 0.7 : 1) + (lv.far ? TUNE.meetCarry : 0); // past the line the tackler meets him sooner and he carries him: same spot, more of it after contact
      const after = Math.max(0, gauss(ab + (bal - ea(g, d, 'tkl')) * TUNE.afterBal + (cs - ea(g, d, 'str')) * TUNE.afterStr + (CB_.w - DB_.w) * 0.12 * zz, 0.4 + ab * 0.45));
      res.yds = Math.round(pos + after);
      // gang tackle / assist
      const next = levels[levels.indexOf(lv) + 1];
      if (next && next.e && rand() < clamp(0.1 + chaseMod(next.e) * 0.006, 0.03, 0.25)) res.assist = next.e;
      // ball security vs. punch-outs
      const pf = 0.0105 * (1 + (ea(g, d, 'strp') - 55) * 0.03) * (1 + (68 - ea(g, carrier, 'bsec')) * 0.035) * (opts.fumbleMult || 1);
      if (rand() < Math.max(0.0005, pf)) res.fumble = true;
      return res;
    }
    res.missed.push(d);
    pos += Math.max(1, gauss(opts.missGain || 2.5, opts.missGain ? 3 : 1.5)); // a broken tackle in the open field is worth a lot more than one in the hole
  }
  // nobody left in front: race the pursuit
  res.breakaway = true;
  const runDown = e => 78 + (ea(g, e, 'spd') - 78) * 0.7 + modOf(e, 'pur') * TUNE.purRace; // speed, and the angle he takes with it
  const chase = (opts.pursuit || []).filter(Boolean).map(runDown);
  const fastest = chase.length ? Math.max(...chase) : 70, edge = soft(spd - fastest, TUNE.raceCap); // a step on the pursuit is worth a lot; ten steps are not worth ten times as much
  res.yds = Math.round(pos + 6 + expRand(Math.max(3, 11 + edge * 1.1)) + (rand() < clamp(0.34 + edge * 0.02, 0.08, 0.65) ? expRand(30) : 0));
  res.tackler = (opts.pursuit || []).filter(Boolean).sort((a, b) => runDown(b) - runDown(a))[0] || null;
  return res;
}
function defBySlot(def, ...slots) { for (const s of slots) { const e = def.find(x => x.slot === s && !x.used); if (e) return e; } return null; }
function nearestDef(list, x) { return list.filter(Boolean).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] || null; }
// deception check: does this defender bite? His Instincts, whether he was ready for it, and how believable the call is
function bites(g, e, strength) {
  return rand() < lgt(strength - headStart(e) * PREP.fake - soft(ea(g, e, 'prec') - 70, 18) * 0.045 - g.key * 0.9);
}

// =====================================================================
//  RUNS
// =====================================================================
function resolveRun(g, off, def, oc, dc) {
  const o = g.poss;
  const res = { kind: 'run', yds: 0, carrier: null, tackler: null, assist: null, fumble: false, tfl: false, desc: '' };
  const qb = off.find(e => e.slot === 'QB');
  let carrierSlot = oc.carrier || 'RB';
  if (oc.type === 'SNEAK') return sneak(g, off, def, oc, res, qb);
  if (jetAction(oc)) carrierSlot = oc.mv && off.some(e => e.slot === oc.mv.slot) ? oc.mv.slot : ['SLOT', 'Z', 'SLOT2', 'X'].find(s => off.some(e => e.slot === s)) || 'RB';
  const tk = oc.type === 'GADGET' ? trickKey(oc) : null, spec = oc.trick || {};
  if (tk === 'REV' && spec.car && off.some(e => e.slot === spec.car)) carrierSlot = spec.car;
  if (tk === 'DRV') { // the second reverse: a receiver from the other side brings it back again
    const first = spec.car && off.some(e => e.slot === spec.car) ? spec.car : carrierSlot, fx = (off.find(e => e.slot === first) || {}).x || 1;
    const two = spec.car2 && off.some(e => e.slot === spec.car2) ? spec.car2 : ['X', 'Z', 'SLOT', 'SLOT2'].filter(s => s !== first && off.some(e => e.slot === s)).sort((a, b) => (Math.sign((off.find(e => e.slot === b).x) || 1) !== Math.sign(fx)) - (Math.sign((off.find(e => e.slot === a).x) || 1) !== Math.sign(fx)))[0];
    carrierSlot = two || first;
  }
  if (tk === 'STAT') carrierSlot = spec.car && off.some(e => e.slot === spec.car) ? spec.car : off.some(e => e.slot === 'RB') ? 'RB' : 'FB';
  // option: QB reads the unblocked edge defender and gives or keeps
  let readRemoved = null;
  if (oc.type === 'OPTION') {
    const readE = def.filter(e => e.depth === 0 && Math.sign(e.x) === oc.side).sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0];
    if (readE) {
      const right = lgt(0.8 + (ea(g, qb, 'proc') * 0.5 + ea(g, qb, 'dec') * 0.5 - ea(g, readE, 'prec')) * 0.05 - headStart(readE) * PREP.fake + headStart(qb) * PREP.fake);
      readE.used = true;
      if (rand() < right) readRemoved = readE; // read made: that defender is wrong-footed
      carrierSlot = rand() < 0.5 ? 'QB' : 'RB';
      if (rand() < 0.012 * (1 + (65 - ea(g, qb, 'bsec')) * 0.03)) { res.fumble = true; }
    }
  }
  // RPO: a conflict defender decides the play; the QB reads him
  if (oc.tags.has('RPO')) {
    const conflict = def.filter(e => ['MLB', 'WLB', 'SAM', 'SS', 'NCB'].includes(e.slot)).sort((a, b) => Math.abs(a.x - oc.side * 2) - Math.abs(b.x - oc.side * 2))[0];
    // a defense that has seen it all day plays it sound: a safety rotates down and the conflict defender plays it straight
    const A0 = g.tadv && g.tadv[g.poss], sound = A0 && rand() < clamp((A0.u_tagRPO || 0) / Math.max(12, A0.plays || 0) * TUNE.rpoSeen, 0, 0.7);
    if (conflict && !sound) {
      const playsRun = bites(g, conflict, 0.3);
      const reads = lgt(0.9 + ((ea(g, qb, 'proc') + ea(g, qb, 'dec')) / 2 - 70) * 0.05); // reading him is seeing it (processing) and trusting it (decision-making)
      const pull = rand() < reads ? playsRun : rand() < 0.5;
      // pulled on a man who bit: the window behind him is empty. Pulled on a man who dropped: the throw goes where he is standing.
      if (pull) { if (playsRun) conflict.used = true; return resolvePass(g, off, def, Object.assign({}, oc, { type: 'QUICK', rpoThrow: true, rpoVacated: playsRun ? conflict : null }), dc); }
      if (!playsRun) conflict.used = true; // he dropped: one fewer in the box
    }
  }
  const carrier = off.find(e => e.slot === carrierSlot) || off.find(e => e.slot === 'RB') || qb;
  res.carrier = carrier;
  const outside = oc.dir === 'OUT';
  const target = oc.side * (outside ? (oc.scheme === 'ZONE' ? 2.9 : 2.3) : (oc.scheme === 'ZONE' ? 0.6 : 1.0));
  const blk = runBlocking(g, off, def.filter(e => !e.used || e === readRemoved), oc, dc, target, carrierSlot);
  if (readRemoved) { const r = blk.find(r => r.e === readRemoved); if (r) { r.state = 'blocked'; r.win = 0; } }
  // draws: rushers who rush upfield take themselves out unless they read it
  const draw = oc.type === 'DRAW';
  // misdirection: a reverse lives or dies on the defense reading it
  let trickHit = null;
  if (tk) {
    // the end the play comes back to has to chase the flow (or, on the Statue, the pass fake); a double reverse has to fool the other end too
    const endOn = s => def.filter(e => e.depth === 0 && Math.sign(e.x) === s).sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0];
    const keyD = endOn(-oc.side) || def[0];
    trickHit = bites(g, keyD, tk === 'STAT' ? 0.45 : tk === 'DRV' ? 0.35 : 0.1) ? 'fooled' : 'read'; // (the first reverse of a double is itself the fake)
    if (tk === 'DRV' && trickHit === 'fooled' && !bites(g, endOn(oc.side) || keyD, 0.6)) trickHit = 'read2'; // the man who stayed home is waiting for the second one
    // every exchange can go on the ground
    for (let i = 0; i < (tk === 'DRV' ? 2 : 1); i++) if (rand() < TRICK_TUNE.run * clamp(1 + (65 - ea(g, carrier, 'hnd')) * 0.03, 0.5, 2)) res.fumble = true;
  }
  // motion and zone flow: linebackers have to read it
  const motion = !!oc.mv && oc.mv.kind === 'jet';
  const lbChem = chemEdge(def, ['LB']) * TUNE.chemLB; // linebackers who have played together fit the run the same way // a man running across the formation at the snap: flow the other way
  // ---- build the contact sequence ----
  // (a function of who carries it: the same blocking is run again with an ordinary back, to say what the play was worth without this one)
  const fronts0 = blk.filter(r => r.lvl === 1), seconds0 = blk.filter(r => r.lvl === 2);
  const nearPOA = r => Math.abs(r.px - target) <= (outside ? 1.8 : 1.4);
  const finish = (carrier, real) => {
  const fronts = real ? fronts0 : fronts0.map(r => Object.assign({}, r)), seconds = real ? seconds0 : seconds0.map(r => Object.assign({}, r));
  const levels = [];
  let lane = 'designed';
  const threatR = passThreat(g, g.poss); // linebackers worried about the pass are late to the run
  const burstD = ea(g, carrier, 'bur') - 72; // how much quicker than an ordinary back he is to the line
  // vision. A zone run is a read: when the playside is jammed the cutback is there, and whether he finds it is vision (and the feet to make the cut).
  // A back without it runs into the pile. When it is not jammed, vision is pressing the lane until the crease shows.
  const visD = ea(g, carrier, 'vis') - 70;
  const jammed = fronts.filter(nearPOA).some(r => r.win > 0.55);
  if (oc.scheme === 'ZONE' && jammed && rand() < lgt(TUNE.visLaneBase + (visD * 0.8 + (ea(g, carrier, 'agi') - 70) * 0.2) * TUNE.visLane)) lane = 'cutback';
  // behind pullers there is one hole, and vision is only the patience to let it open: it counts for much less than in a zone scheme
  const patience = clamp(1 - visD * (oc.scheme === 'ZONE' ? TUNE.visZone : TUNE.visGap), 0.88, 1.12);
  for (const r of fronts) {
    if (trickHit === 'fooled') break;
    const relevant = lane === 'cutback' ? Math.sign(r.px) === -Math.sign(target) && Math.abs(r.px) < 3 : nearPOA(r);
    if (!relevant) continue;
    let w = r.win;
    if (oc.duo && Math.abs(r.px) < 2) w *= 0.97;  // double teams at the point of attack
    if (oc.scheme === 'GAP' && !oc.counter) w *= 0.94; // a hat on a hat at the point of attack
    if (oc.wide) w *= 0.88;                          // the stretch gets the line moving and cuts off pursuit
    w *= patience;
    if (oc.tight && outside) w *= 0.92;              // receivers in close seal the edge
    if (draw && r.state !== 'free') w *= bites(g, r.e, 0.6) ? 0.35 : 1.1;
    if (r.state !== 'free') w *= clamp(1 - burstD * TUNE.burHole, 0.75, 1.25); // a blocked defender has to get off the block before the back is through: burst is how long he has
    if (r.state === 'free' && r.backside && lane === 'designed') { // nobody blocked him because he is behind the play: a man with an angle and the legs can still run it down
      if (rand() < lgt(TUNE.backside + (modOf(r.e, 'pur') * 0.45 + modOf(r.e, 'bur') * 0.3 + modOf(r.e, 'spd') * 0.25) * TUNE.purBack)) levels.push({ e: r.e, at: randInt(1, 5), bonus: -0.3 });
      continue;
    }
    if (rand() < w) {
      const pen = r.state === 'free' || rand() < r.pen / Math.max(0.05, w);
      r.won = true; r.penetrated = pen;
      // a man a gap away who beats his block without getting upfield is chasing the play, not standing in it
      if (pen || Math.abs(r.px - target) <= (outside ? TUNE.edgeNear : TUNE.holeNear)) levels.push({ e: r.e, at: pen ? -(randInt(0, TUNE.tflShallow) + (rand() < TUNE.tflDeep ? randInt(1, 4) : 0)) : randInt(0, 2), pen }); // through clean, he meets the back a yard or two deep, now and then deeper
    } else r.won = false;
  }
  // outside runs: the edge must be set by someone
  if (outside && trickHit !== 'fooled') {
    const edgeR = fronts.filter(r => Math.sign(r.px) === Math.sign(target)).sort((a, b) => Math.abs(b.px) - Math.abs(a.px))[0];
    // he gets one chance to set the edge: if the blocking already decided it above, that stands
    if (edgeR && edgeR.won === undefined) edgeR.won = rand() < edgeR.win * (oc.wide ? 0.82 : 1);
    const lost = !edgeR || !edgeR.won;
    const noContain = lost && (!edgeR || Math.abs(edgeR.px) < Math.abs(target) - 0.3); // the widest man was inside the play to begin with: once he is beaten there is nobody to turn it back
    if (!lost && !levels.some(l => l.e === edgeR.e)) levels.push({ e: edgeR.e, at: randInt(0, 3) });
    // corner / force player
    const force = def.filter(e => e.slot.startsWith('CB') || e.slot === 'CB' || e.slot === 'NCB').sort((a, b) => Math.abs(a.x - target * 1.4) - Math.abs(b.x - target * 1.4))[0];
    // the receiver on that side has to block him: a willing, strong blocker springs the run; a poor one lets the corner make the play
    const wrB = off.filter(e => ['X', 'Z', 'SLOT', 'SLOT2', 'Y', 'H'].includes(e.slot) && Math.sign(e.x || 1) === Math.sign(target)).sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0];
    const edgeBlk = wrB && force ? clamp((ea(g, wrB, 'rbk') * 0.5 + ea(g, wrB, 'str') * 0.3 + ea(g, wrB, 'agi') * 0.2 + bod(wrB).w * 2 * TUNE.size) - (ea(g, force, 'shed') * 0.4 + ea(g, force, 'tkl') * 0.3 + ea(g, force, 'str') * 0.3 + bod(force).w * 1.5 * TUNE.size) + TUNE.wrBlock, -30, 30) * 0.02 : 0;
    const forceP0 = (oc.wide || oc.tight ? 0.5 : 0.62) * TUNE.force * (noContain ? TUNE.noContain : 1), forceHit = !!force && rand() < clamp(forceP0 - edgeBlk, 0.15, 0.85);
    if (real && wrB && force) { const aw = avgEnt(g, wrB), self = q => ea(g, q, 'rbk') * 0.5 + ea(g, q, 'str') * 0.3 + ea(g, q, 'agi') * 0.2 + bod(q).w * 2 * TUNE.size;
      res.edge = { b: wrB, d: force, hit: forceHit, x: clamp(forceP0 - (aw ? clamp(edgeBlk / 0.02 - self(wrB) + self(aw), -30, 30) * 0.02 : edgeBlk), 0.15, 0.85) }; } // x: the corner's chance of getting there past an ordinary blocker
    if (forceHit) levels.push({ e: force, at: Math.max(1, (lost ? randInt(4, 8) : randInt(3, 6)) + Math.round(edgeBlk * 5)), bonus: (lost ? -0.3 : 0) - edgeBlk * 0.5 }); // the corner has a receiver's block to beat first
  }
  // linebackers: blocked, or free to fill (if they read it)
  const contain0 = outside && trickHit !== 'fooled' && (() => { const eR = fronts.filter(r => Math.sign(r.px) === Math.sign(target)).sort((a, b) => Math.abs(b.px) - Math.abs(a.px))[0]; return (!eR || !eR.won) && (!eR || Math.abs(eR.px) < Math.abs(target) - 0.3); })();
  for (const r of seconds) {
    if (r.state === 'blocked' && rand() > r.win) { r.won = false; continue; }
    r.won = true;
    const hs = headStart(r.e);
    let readOK = rand() < lgt(0.9 + hs * PREP.read - threatR * TUNE.respRun + lbChem + (ea(g, r.e, 'prec') - 65) * TUNE.lbRead + g.key * 0.8 - (motion ? 0.3 : 0) - (draw ? 0.5 : 0) - (oc.counter ? 0.6 : 0) - (trickHit === 'fooled' ? 2 : 0));
    const depthAt = (r.rotated ? 4 + TUNE.rotDepth : 3 - (outside ? TUNE.outsideFill : TUNE.insideFill)) + (outside && contain0 ? 1.5 : 0) + (readOK ? randInt(0, 2) : randInt(3, 6)) + (draw ? 1 : 0) + (dc.cov === 'T2' && r.e.slot === 'MLB' ? 1 : 0)
      + (lane === 'cutback' ? TUNE.cutFlow : oc.scheme === 'ZONE' && jammed ? -TUNE.jamFill : 0); // the linebackers flow with a zone run: the cutback goes behind them, and a back who misses it runs into where they are going
    levels.push({ e: r.e, at: Math.max(1, depthAt - hs * PREP.fill - (outside || lane === 'cutback' ? chaseMod(r.e) * TUNE.purWide : 0) + burstD * TUNE.burGet - TUNE.meet), far: true, bonus: readOK ? (oc.duo ? 0.45 : 0) : -0.4 }); // duo leaves the linebackers for the back
  }
  // deep help: safeties
  const deepS = def.filter(e => (e.slot === 'FS' || e.slot === 'SS') && !blk.some(b => b.e === e));
  for (const s of deepS) levels.push({ e: s, at: Math.max(3, randInt(7, 12) - TUNE.meet - chaseMod(s) * TUNE.purDeep - headStart(s) * PREP.fill * 1.5), far: true, bonus: TUNE.safetyRun });
  // near the goal line the second and third levels play compressed: nobody waits in the end zone for the back to arrive
  { const yl = 100 - g.ydl, lim = yl === 1 && rand() < TUNE.glOne ? 1 : Math.floor(yl * TUNE.glSqueeze); if (yl <= 10) for (const l of levels) if (l.far && l.at > lim) { l.at = lim; l.far = false; } }
  levels.sort((a, b) => a.at - b.at);
  if (trickHit === 'read') levels.unshift({ e: lineMen(def)[0], at: -randInt(TUNE.revRead[0], TUNE.revRead[1]) }); // read: the backside end is waiting for him
  else if (trickHit === 'read2') levels.unshift({ e: lineMen(def)[0], at: -randInt(TUNE.revRead[0] + 2, TUNE.revRead[1] + 3) }); // and on the second reverse he is deeper still
  const pursuit = def.filter(e => e.slot === 'CB' || e.slot === 'FS' || e.slot === 'SS' || e.slot === 'NCB');
  const r = runToContact(g, carrier, levels, { pursuit, vis: ea(g, carrier, 'vis'), fumbleMult: carrierSlot === 'QB' ? 1.2 : 1, afterBase: (carrierSlot === 'QB' ? 1.6 : TUNE.runAfter + (jetAction(oc) ? 2.4 : 0)) + (outside && g.hash ? (Math.sign(target) === -g.hash ? TUNE.hashRun : -TUNE.hashRun) : 0), // an outside run to the wide side has more grass before the sideline than one into the boundary
    tackleBonus: 0.14 + (g.down >= 3 && g.togo <= 2 ? 0.45 : 0) + (100 - g.ydl <= 3 ? 0.5 : 100 - g.ydl <= 8 ? 0.2 : 0) * TUNE.goalStand }); // no room behind the defense at the goal line
  r.yds = Math.max(TUNE.tflMax, r.yds); // a loss on a run stops at five yards
  return { r, lane }; };
  if (carrierSlot === 'RB' || carrierSlot === 'FB') { const am = avgEnt(g, carrier); if (am) { const cap = 100 - g.ydl; let t = 0; for (let i = 0; i < TUNE.xN; i++) t += Math.min(finish(am, false).r.yds, cap); res.xYds = t / TUNE.xN; } }
  const { r, lane } = finish(carrier, true);
  res.poa = target; res.lane = lane; res.box = def.filter(e => (!e.used || e === readRemoved) && e.depth <= 5.5 && Math.abs(e.x) <= 5).length; res.hats = off.filter(e => OL_SLOTS.includes(e.slot) || isInline(e) || e.slot === 'FB').length;
  res.yds = r.yds; res.tackler = r.tackler; res.assist = r.assist; res.fumble = res.fumble || r.fumble; res.breakaway = r.breakaway; res.tk = r.tk;
  res.tfl = res.yds < 0;
  res.blk = blk; res.ybc = r.contactAt !== undefined ? Math.max(TUNE.tflMax, Math.min(r.contactAt, r.yds)) : r.yds; res.missed = r.missed;
  res.desc = runDesc(oc, carrier, res, lane);
  res.involved = [carrier.p, r.tackler && r.tackler.p];
  return res;
}
function sneak(g, off, def, oc, res, qb) {
  const C_ = off.find(e => e.slot === 'C'), lg = off.find(e => e.slot === 'LG'), rg = off.find(e => e.slot === 'RG');
  const nt = lineMen(def).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
  const push = (ea(g, C_, 'str') + ea(g, lg, 'str') + ea(g, rg, 'str')) / 3 * 0.55 + ea(g, qb, 'str') * 0.2 + ea(g, qb, 'siz') * 0.15 + ea(g, qb, 'bur') * 0.1 + bod(qb).w * 2 * TUNE.size;
  const stop = nt ? ea(g, nt, 'str') * 0.6 + ea(g, nt, 'shed') * 0.4 + (bod(nt).w * 2 - bod(nt).h * 1) * TUNE.size : 60;
  const ok = rand() < lgt(1.75 + (push - stop) * 0.05 + (g.cx[g.poss].rb - 0) * 0.05);
  res.carrier = qb; res.yds = ok ? (rand() < 0.3 ? 2 : 1) : (rand() < 0.75 ? 0 : -1);
  res.tackler = nt; res.ybc = 0; res.missed = []; res.desc = `${pshort(qb.p)} QB sneak`;
  res.involved = [qb.p];
  return res;
}
function runDesc(oc, carrier, res, lane) {
  const dir = oc.side > 0 ? 'right' : 'left';
  const kind = oc.type === 'DRAW' ? 'draw' : oc.type === 'OPTION' ? 'option' : oc.type === 'GADGET' ? (TRICK[trickKey(oc)] || TRICK.REV).n : oc.type === 'JET' ? 'jet sweep' :
    oc.dir === 'OUT' ? (oc.scheme === 'ZONE' ? 'outside zone' : 'toss') : (oc.scheme === 'ZONE' ? 'inside zone' : 'power');
  return `${pshort(carrier.p)} ${kind} ${lane === 'cutback' ? 'cutback' : dir}`;
}

// =====================================================================
//  PASSES
// =====================================================================
// route: [slot, depth band, dir, depth yds [min,max], break time, role]
const ROUTES = {
  QUICK: [['X', 'S', 'IN', [5, 9], 1.2, 2], ['Z', 'S', 'OUT', [5, 8], 1.35, 2], ['SLOT', 'S', 'IN', [4, 7], 1.15, 1], ['SLOT2', 'S', 'OUT', [3, 6], 1.2, 2],
    ['Y', 'S', 'OUT', [3, 5], 1.3, 2], ['H', 'S', 'IN', [3, 5], 1.3, 3], ['Y2', 'S', 'OUT', [2, 4], 1.35, 3], ['RB', 'S', 'OUT', [-2, 1], 1.5, 3], ['FB', 'S', 'OUT', [-1, 1], 1.6, 3]],
  DROP: [
    [['X', 'I', 'IN', [10, 14], 2.0, 1], ['Z', 'S', 'OUT', [6, 9], 1.7, 2], ['SLOT', 'S', 'OUT', [4, 7], 1.6, 2], ['SLOT2', 'I', 'VERT', [12, 20], 2.2, 2], ['Y', 'I', 'IN', [8, 12], 1.9, 2], ['H', 'S', 'OUT', [3, 6], 1.7, 3], ['RB', 'S', 'IN', [-1, 2], 2.0, 3], ['FB', 'S', 'OUT', [0, 2], 2.0, 3]], // dig-out / curl-flat
    [['X', 'I', 'VERT', [14, 20], 2.4, 2], ['Z', 'I', 'IN', [10, 14], 2.0, 1], ['SLOT', 'S', 'IN', [5, 7], 1.6, 2], ['SLOT2', 'S', 'OUT', [5, 8], 1.7, 2], ['Y', 'I', 'OUT', [9, 12], 1.9, 2], ['H', 'S', 'IN', [3, 6], 1.8, 3], ['RB', 'S', 'OUT', [-1, 2], 2.0, 3], ['FB', 'S', 'OUT', [0, 2], 2.0, 3]], // levels
    [['X', 'D', 'VERT', [20, 30], 2.6, 2], ['Z', 'D', 'VERT', [20, 30], 2.6, 2], ['SLOT', 'I', 'VERT', [14, 22], 2.3, 1], ['SLOT2', 'I', 'VERT', [14, 22], 2.3, 1], ['Y', 'I', 'VERT', [12, 20], 2.3, 2], ['H', 'S', 'OUT', [3, 6], 1.8, 3], ['RB', 'S', 'IN', [-1, 2], 2.0, 3], ['FB', 'S', 'IN', [0, 2], 2.0, 3]], // four verts
    [['X', 'I', 'IN', [10, 14], 2.0, 2], ['Z', 'I', 'OUT', [12, 18], 2.3, 2], ['SLOT', 'S', 'IN', [4, 6], 1.5, 1], ['SLOT2', 'S', 'IN', [4, 6], 1.5, 1], ['Y', 'S', 'IN', [4, 6], 1.6, 1], ['H', 'S', 'OUT', [3, 5], 1.7, 3], ['RB', 'S', 'OUT', [-1, 2], 2.0, 3], ['FB', 'S', 'OUT', [0, 2], 2.0, 3]], // mesh
  ],
  DEEP: [['X', 'D', 'VERT', [22, 36], 2.7, 1], ['Z', 'D', 'IN', [20, 30], 2.6, 1], ['SLOT', 'I', 'IN', [12, 16], 2.2, 2], ['SLOT2', 'D', 'VERT', [20, 30], 2.6, 2], ['Y', 'I', 'VERT', [14, 20], 2.4, 2], ['H', 'S', 'OUT', [3, 6], 1.9, 3], ['RB', 'S', 'OUT', [-1, 2], 2.3, 3], ['FB', 'S', 'OUT', [0, 2], 2.3, 3]],
  PA: [['X', 'I', 'IN', [13, 20], 2.5, 1], ['Z', 'D', 'IN', [20, 30], 2.7, 1], ['SLOT', 'I', 'VERT', [12, 18], 2.4, 2], ['SLOT2', 'S', 'OUT', [4, 8], 1.9, 3], ['Y', 'I', 'IN', [10, 15], 2.3, 1], ['H', 'S', 'IN', [3, 6], 2.0, 3], ['RB', 'S', 'OUT', [-2, 1], 2.4, 3], ['FB', 'S', 'OUT', [0, 2], 2.3, 3]],
  BOOT: [['X', 'I', 'IN', [14, 20], 2.4, 2], ['Z', 'I', 'OUT', [12, 18], 2.2, 1], ['SLOT', 'S', 'OUT', [4, 8], 1.8, 2], ['SLOT2', 'I', 'IN', [12, 18], 2.3, 2], ['Y', 'S', 'OUT', [2, 5], 1.7, 1], ['H', 'S', 'OUT', [2, 5], 1.8, 2], ['RB', 'S', 'OUT', [-1, 1], 2.1, 3], ['FB', 'S', 'OUT', [0, 2], 2.1, 3]],
};
// ---------- pass concepts ----------
// A concept is a set of routes built to beat a kind of coverage. f is the kind of pass it is (quick game, dropback, deep shot);
// w is how common it is across the league; vs is how much more (or less) open its routes come against each coverage. A coach
// carries some of these and not others. The edges are centred on the league's mix of coverages, so a concept called blind is worth
// nothing extra: it pays only when it is called into the coverage it was drawn up for.
const RTE_TAIL = { DROP: [['H', 'S', 'OUT', [3, 6], 1.7, 3], ['RB', 'S', 'OUT', [-1, 2], 2.0, 3], ['FB', 'S', 'OUT', [0, 2], 2.0, 3]], QUICK: [['H', 'S', 'IN', [3, 5], 1.3, 3], ['Y2', 'S', 'OUT', [2, 4], 1.35, 3], ['RB', 'S', 'OUT', [-2, 1], 1.5, 3], ['FB', 'S', 'OUT', [-1, 1], 1.6, 3]] };
const CONCEPTS = {
  'Stick': { f: 'QUICK', w: 0.45, r: ROUTES.QUICK, vs: { C3: 0.12, C4: 0.1, C6: 0.06, C1: -0.1, C2M: -0.12, C0: -0.1, C2: 0.02, T2: 0.02 }, d: 'A quick out and a sit route on one linebacker. Finds the soft spot in zone.' },
  'Slant-flat': { f: 'QUICK', w: 0.35, r: [['X', 'S', 'IN', [4, 8], 1.15, 1], ['Z', 'S', 'IN', [4, 8], 1.2, 2], ['SLOT', 'S', 'OUT', [2, 5], 1.2, 2], ['SLOT2', 'S', 'OUT', [2, 5], 1.2, 2], ['Y', 'S', 'OUT', [2, 4], 1.3, 2], ...RTE_TAIL.QUICK], vs: { C1: 0.16, C0: 0.14, C2M: 0.08, C3: 0.04, C2: -0.18, T2: -0.16, C4: -0.02, C6: -0.08 }, d: 'Slants inside with a flat route under them. Beats man and off coverage; squatting corners sit on it.' },
  'Spacing': { f: 'QUICK', w: 0.2, r: [['X', 'S', 'IN', [4, 6], 1.25, 2], ['Z', 'S', 'IN', [4, 6], 1.25, 2], ['SLOT', 'S', 'IN', [4, 6], 1.2, 1], ['SLOT2', 'S', 'OUT', [3, 5], 1.2, 2], ['Y', 'S', 'IN', [4, 6], 1.25, 1], ...RTE_TAIL.QUICK], vs: { C3: 0.12, C2: 0.1, T2: 0.08, C4: 0.08, C6: 0.06, C1: -0.16, C2M: -0.18, C0: -0.16 }, d: 'Five men settle five yards apart. More routes than a zone has underneath defenders; man coverage just sits on them.' },
  'Curl-flat': { f: 'DROP', w: 0.26, r: ROUTES.DROP[0], vs: { C3: 0.14, C1: 0.02, C4: 0.04, C2: -0.16, T2: -0.14, C2M: -0.06, C6: -0.04, C0: 0 }, d: 'A curl with a flat route outside it: one defender cannot take both. Built for three-deep.' },
  'Levels': { f: 'DROP', w: 0.22, r: ROUTES.DROP[1], vs: { C4: 0.1, C3: 0.06, T2: 0.08, C2: 0.04, C6: 0.04, C1: -0.06, C2M: -0.1, C0: -0.08 }, d: 'In-breakers at two depths over the middle. Puts a linebacker in a bind in zone.' },
  'Four verticals': { f: 'DROP', w: 0.09, r: ROUTES.DROP[2], vs: { C3: 0.2, C1: 0.1, C0: 0.12, C2: 0.06, C4: -0.26, C6: -0.14, T2: -0.12, C2M: -0.1 }, d: 'Four men down the field against three deep defenders. Quarters is the answer to it.' },
  'Mesh': { f: 'DROP', w: 0.18, r: ROUTES.DROP[3], vs: { C1: 0.2, C2M: 0.2, C0: 0.18, C3: -0.1, C4: -0.1, C2: -0.06, T2: -0.08, C6: -0.08 }, d: 'Two shallow crossers rubbing past each other. Man coverage gets picked; zone passes them off.' },
  'Flood': { f: 'DROP', w: 0.14, r: [['X', 'I', 'IN', [8, 12], 2.0, 2], ['Z', 'D', 'VERT', [18, 26], 2.5, 2], ['SLOT', 'I', 'OUT', [10, 14], 2.1, 1], ['SLOT2', 'I', 'OUT', [10, 14], 2.1, 1], ['Y', 'S', 'OUT', [2, 5], 1.7, 2], ...RTE_TAIL.DROP], vs: { C3: 0.22, C1: 0.02, C6: 0.04, C4: -0.06, C2: -0.12, T2: -0.1, C2M: -0.06, C0: 0 }, d: 'Three receivers at three depths on one side. Overloads a three-deep zone.' },
  'Dagger': { f: 'DROP', w: 0.11, r: [['X', 'I', 'IN', [13, 17], 2.3, 1], ['Z', 'S', 'OUT', [5, 8], 1.7, 2], ['SLOT', 'I', 'VERT', [14, 22], 2.3, 2], ['SLOT2', 'I', 'VERT', [14, 22], 2.3, 2], ['Y', 'I', 'IN', [8, 12], 2.0, 2], ...RTE_TAIL.DROP], vs: { C2: 0.16, C4: 0.1, C6: 0.08, C2M: 0.04, C3: 0.02, T2: -0.12, C1: -0.06, C0: -0.04 }, d: 'A seam route clears the middle and a deep dig comes in behind it. Splits two deep safeties.' },
  'Smash': { f: 'DROP', w: 0.11, r: [['X', 'S', 'IN', [5, 6], 1.5, 2], ['Z', 'S', 'IN', [5, 6], 1.5, 2], ['SLOT', 'I', 'OUT', [12, 18], 2.2, 1], ['SLOT2', 'I', 'OUT', [12, 18], 2.2, 1], ['Y', 'I', 'OUT', [10, 14], 2.1, 2], ...RTE_TAIL.DROP], vs: { C2: 0.26, T2: 0.14, C6: 0.06, C2M: 0.02, C1: 0, C3: -0.14, C4: -0.2, C0: 0 }, d: 'A hitch underneath and a corner route over it: high-low on a squatting corner. The play for Cover 2.' },
  'Post-dig': { f: 'DEEP', w: 0.6, r: ROUTES.DEEP, vs: { C1: 0.1, C3: 0.06, C0: 0.12, C2: -0.04, C4: -0.14, C6: -0.08, T2: -0.06, C2M: -0.06 }, d: 'A deep post with a dig under it. Takes a shot at a single deep safety.' },
  'Sail shot': { f: 'DEEP', w: 0.4, r: [['X', 'D', 'VERT', [22, 34], 2.7, 1], ['Z', 'D', 'OUT', [18, 26], 2.6, 1], ['SLOT', 'I', 'OUT', [10, 14], 2.2, 2], ['SLOT2', 'D', 'VERT', [20, 30], 2.6, 2], ['Y', 'I', 'IN', [12, 16], 2.3, 2], ['H', 'S', 'OUT', [3, 6], 1.9, 3], ['RB', 'S', 'OUT', [-1, 2], 2.3, 3], ['FB', 'S', 'OUT', [0, 2], 2.3, 3]], vs: { C3: 0.12, C2: 0.1, C6: 0.04, C1: -0.02, C4: -0.1, T2: 0, C2M: -0.1, C0: 0 }, d: 'A go route and a deep out on the same side. Attacks the sideline behind a corner.' },
  // more of the league's staples. rz: how much more (or less) a play caller reaches for it inside the 20, where the field is short;
  // fld: how much between the 20s (a red-zone call is carried by most books and thrown mostly down there)
  'Snag': { f: 'QUICK', w: 0.25, rz: 1.6, r: [['X', 'S', 'IN', [4, 7], 1.2, 2], ['Z', 'I', 'OUT', [10, 14], 1.8, 1], ['SLOT', 'S', 'IN', [4, 6], 1.25, 1], ['SLOT2', 'S', 'OUT', [3, 5], 1.2, 2], ['Y', 'S', 'OUT', [1, 3], 1.3, 2], ...RTE_TAIL.QUICK], vs: { C3: 0.14, C2: 0.08, C4: 0.08, C6: 0.06, T2: 0.04, C1: -0.08, C2M: -0.12, C0: -0.06 }, d: 'A snag sitting inside, a corner route over it and a flat route under it: a triangle on one side. Puts the flat and curl defenders in a bind.' },
  'Hitch-seam': { f: 'QUICK', w: 0.22, rz: 0.5, r: [['X', 'S', 'VERT', [5, 6], 1.2, 2], ['Z', 'S', 'VERT', [5, 6], 1.2, 2], ['SLOT', 'I', 'VERT', [12, 18], 1.9, 1], ['SLOT2', 'I', 'VERT', [12, 18], 1.9, 1], ['Y', 'I', 'VERT', [12, 18], 2.0, 1], ...RTE_TAIL.QUICK], vs: { C3: 0.18, C0: 0.08, C2: 0.04, C1: -0.04, C2M: -0.06, C6: -0.08, T2: -0.12, C4: -0.16 }, d: 'Hitches outside, seams inside. The outside men sit down under corners bailing to their thirds while the inside men split the deep zones.' },
  'Fade': { f: 'QUICK', w: 0.22, rz: 3, fld: 0.3, r: [['X', 'D', 'VERT', [12, 24], 1.9, 1], ['Z', 'D', 'VERT', [12, 24], 1.9, 1], ['SLOT', 'S', 'OUT', [2, 5], 1.2, 2], ['SLOT2', 'S', 'IN', [4, 7], 1.2, 2], ['Y', 'S', 'IN', [4, 6], 1.3, 2], ...RTE_TAIL.QUICK], vs: { C1: 0.14, C0: 0.12, C2: 0.04, T2: 0.04, C3: -0.04, C2M: -0.06, C6: -0.06, C4: -0.12 }, d: 'A fade or back-shoulder throw to the man outside, a slant and a flat inside him. One-on-one on the boundary; the first call in the red zone against man.' },
  'Drive': { f: 'DROP', w: 0.2, rz: 0.8, r: [['X', 'I', 'IN', [10, 13], 2.0, 1], ['Z', 'D', 'VERT', [18, 28], 2.5, 2], ['SLOT', 'S', 'IN', [2, 5], 1.5, 1], ['SLOT2', 'S', 'OUT', [4, 7], 1.6, 2], ['Y', 'S', 'IN', [5, 7], 1.7, 2], ...RTE_TAIL.DROP], vs: { C1: 0.16, C0: 0.14, C2M: 0.12, C3: 0.06, C4: 0, C6: 0, C2: -0.04, T2: -0.08 }, d: 'A shallow cross under a dig. The shallow drags his man through traffic; against zone the dig settles in behind the linebacker it pulled up.' },
  'Y-cross': { f: 'DROP', w: 0.16, rz: 0.5, r: [['X', 'D', 'VERT', [18, 28], 2.5, 2], ['Z', 'I', 'OUT', [12, 15], 2.2, 2], ['SLOT', 'S', 'OUT', [3, 6], 1.7, 2], ['SLOT2', 'I', 'IN', [12, 16], 2.2, 2], ['Y', 'I', 'IN', [14, 18], 2.3, 1], ...RTE_TAIL.DROP], vs: { C3: 0.16, C1: 0.08, C4: 0.06, C0: 0.06, C6: 0.04, C2: 0.02, C2M: -0.04, T2: -0.1 }, d: 'The tight end runs a deep crosser under a post. Built for three-deep: he comes open behind the hook defenders and under the deep third.' },
  'Double move': { f: 'DEEP', w: 0.3, r: [['X', 'D', 'VERT', [24, 36], 2.9, 1], ['Z', 'S', 'IN', [4, 7], 1.4, 2], ['SLOT', 'I', 'IN', [10, 14], 2.1, 2], ['SLOT2', 'S', 'OUT', [4, 7], 1.7, 2], ['Y', 'I', 'VERT', [12, 18], 2.3, 2], ['H', 'S', 'OUT', [3, 6], 1.9, 3], ['RB', 'S', 'OUT', [-1, 2], 2.3, 3], ['FB', 'S', 'OUT', [0, 2], 2.3, 3]], vs: { C0: 0.14, C1: 0.12, C3: 0.08, T2: -0.04, C2: -0.06, C6: -0.06, C2M: -0.08, C4: -0.12 }, d: 'A slant or hitch fake, then up the field. Punishes a corner who jumps the short route; it needs time to come open.' },
  // play-action: the run fake is the point. These are thrown only off a fake (PA) or a bootleg (BOOT)
  'Yankee': { f: 'PA', w: 0.4, rz: 0.3, r: [['X', 'D', 'IN', [22, 32], 2.7, 1], ['Z', 'I', 'IN', [15, 22], 2.5, 1], ['SLOT', 'I', 'VERT', [12, 18], 2.3, 2], ['SLOT2', 'S', 'OUT', [4, 8], 1.9, 3], ['Y', 'S', 'OUT', [2, 5], 2.0, 3], ['H', 'S', 'IN', [3, 6], 2.0, 3], ['RB', 'S', 'OUT', [-2, 1], 2.4, 3], ['FB', 'S', 'OUT', [0, 2], 2.3, 3]], vs: { C3: 0.16, C4: 0.12, C1: 0.08, C0: 0.08, C6: 0.06, C2: 0, C2M: -0.08, T2: -0.1 }, d: 'A deep over route under a post, off a hard run fake. The middle safety has to choose; built for a single safety in the middle of the field.' },
  'Drift': { f: 'PA', w: 0.35, rz: 0.9, r: [['X', 'D', 'VERT', [18, 28], 2.5, 2], ['Z', 'I', 'OUT', [10, 14], 2.1, 2], ['SLOT', 'I', 'IN', [10, 14], 2.0, 1], ['SLOT2', 'I', 'IN', [10, 14], 2.1, 2], ['Y', 'I', 'IN', [9, 13], 2.0, 1], ['H', 'S', 'OUT', [2, 5], 2.0, 3], ['RB', 'S', 'OUT', [-1, 2], 2.2, 3], ['FB', 'S', 'OUT', [0, 2], 2.2, 3]], vs: { C3: 0.1, C4: 0.08, C2: 0.06, C6: 0.04, C0: 0, C1: -0.04, C2M: -0.06, T2: -0.06 }, d: 'An inside receiver drifts into the space the linebackers leave when they step up for the run. The easy completion of the play-action game.' },
  'Post-wheel': { f: 'PA', w: 0.25, rz: 0.6, r: [['X', 'I', 'IN', [12, 16], 2.3, 2], ['Z', 'D', 'IN', [18, 26], 2.5, 1], ['SLOT', 'D', 'VERT', [18, 30], 2.7, 1], ['SLOT2', 'S', 'OUT', [4, 7], 1.9, 3], ['Y', 'I', 'VERT', [12, 18], 2.4, 2], ['H', 'S', 'OUT', [2, 5], 2.0, 3], ['RB', 'S', 'OUT', [-1, 2], 2.3, 3], ['FB', 'S', 'OUT', [0, 2], 2.3, 3]], vs: { C3: 0.14, C1: 0.12, C0: 0.1, C6: 0.02, C2M: -0.04, T2: -0.06, C2: -0.08, C4: -0.1 }, d: 'A post with a wheel up the sideline under it, off a run fake. The flat defender bites on the run and the man on the wheel is behind him.' },
  'Boot flood': { f: 'BOOT', w: 0.6, rz: 1, r: ROUTES.BOOT, vs: { C3: 0.14, C4: 0.06, C0: 0.04, C6: 0.04, C1: -0.02, T2: -0.04, C2: -0.06, C2M: -0.06 }, d: 'The quarterback rolls out off the fake with three men on the same side: one deep, one across, one in the flat. Run or throw on the edge.' },
  'Leak': { f: 'BOOT', w: 0.4, rz: 1.3, r: [['X', 'I', 'IN', [14, 20], 2.4, 2], ['Z', 'D', 'VERT', [20, 30], 2.6, 2], ['SLOT', 'S', 'OUT', [4, 8], 1.8, 2], ['SLOT2', 'S', 'OUT', [3, 6], 1.8, 3], ['Y', 'I', 'IN', [8, 14], 2.3, 1], ['H', 'S', 'IN', [3, 8], 2.1, 1], ['RB', 'S', 'OUT', [-1, 1], 2.1, 3], ['FB', 'S', 'OUT', [0, 2], 2.1, 3]], vs: { C4: 0.1, C3: 0.06, C2: 0.06, C1: 0.04, C6: 0.04, T2: -0.04, C2M: -0.04, C0: -0.06 }, d: 'The tight end blocks for a count, then slips out behind a defense flowing to the bootleg. Deadliest near the goal line.' },
};
// how much of a concept breaks toward the sideline: in the two-minute drill a play caller reaches for these, and the men who catch them get out of bounds;
// and how deep its routes run on average, which a caller's taste for it follows (conceptBookOf)
for (const k in CONCEPTS) { const c = CONCEPTS[k], main = c.r.filter(r => r[5] < 3); c.side = main.length ? main.filter(r => r[2] === 'OUT').length / main.length : 0;
  c.dep = main.length ? main.reduce((s, r) => s + (r[3][0] + r[3][1]) / 2, 0) / main.length : 0; c.mids = main.map(r => (r[3][0] + r[3][1]) / 2); }
// how much of a concept gets past the line to gain: the share of its routes that break at or beyond it
function conceptReach(c, togo) { return c.mids && c.mids.length ? c.mids.filter(m => m >= togo).length / c.mids.length : 0.5; }
// centre every concept on what the league actually plays, so the average call into an unknown coverage is worth nothing
const COV_MIX = { C3: 0.31, C1: 0.2, C4: 0.17, C2: 0.14, C2M: 0.06, C6: 0.05, T2: 0.04, C0: 0.03 };
for (const k in CONCEPTS) { const c = CONCEPTS[k]; let m = 0; for (const v in COV_MIX) m += COV_MIX[v] * (c.vs[v] || 0); for (const v in COV_MIX) c.vs[v] = Math.round(((c.vs[v] || 0) - m) * 1000) / 1000; }
// which defenders own each area of the field in each zone coverage (by role)
function zoneOwners(cov, droppers) {
  const deep = [], under = [];
  const cbs = droppers.filter(e => e.slot === 'CB').sort((a, b) => a.x - b.x);
  let fs = droppers.find(e => e.slot === 'FS'), ss = droppers.find(e => e.slot === 'SS');
  if (!fs && ss) { fs = ss; ss = null; } // one safety on the field (the goal-line package): he is the deep middle
  const own = {}; const add = (area, e, w = 1) => { if (e) (own[area] = own[area] || []).push([e, w]); };
  const rest = droppers.filter(e => !['CB', 'FS', 'SS'].includes(e.slot));
  if (cov === 'C3') {
    add('DL', cbs[0]); add('DM', fs); add('DR', cbs[1]); add('DL', fs, 0.35); add('DR', fs, 0.35); // the deep middle safety gets over the top of a corner's deep third if he has the range
    add('IL', cbs[0], 0.5); add('IR', cbs[1], 0.5);
    add('SR', ss); add('IR', ss, 0.8);
    under.push(...rest);
  } else if (cov === 'C2' || cov === 'T2') {
    add('DL', fs); add('DR', ss); add('DM', fs, 0.45); add('DM', ss, 0.45);
    add('SL', cbs[0]); add('SR', cbs[1]); add('IL', fs, 0.45); add('IR', ss, 0.45);
    // Tampa 2: the middle linebacker runs the deep middle and closes the hole between the safeties, leaving the short middle to others
    const mike = cov === 'T2' ? rest.find(e => e.slot === 'MLB') || rest.find(e => e.slot === 'WLB') : null;
    if (mike) { add('DM', mike, 0.9); add('IM', mike, 0.8); }
    under.push(...rest.filter(e => e !== mike));
  } else if (cov === 'C6') {
    // quarter-quarter-half: quarters to the passing strength, a squat corner and a deep-half safety away from it
    const q = droppers.filter(e => e.slot === 'NCB' || e.slot === 'DIME').reduce((s, e) => s + Math.sign(e.x), 0) >= 0 ? 'R' : 'L', h = q === 'R' ? 'L' : 'R';
    const cq = q === 'R' ? cbs[1] : cbs[0], ch = q === 'R' ? cbs[0] : cbs[1];
    add('D' + q, cq); add('I' + q, cq, 0.6); add('DM', fs, 0.8); add('IM', fs, 0.5); add('D' + q, fs, 0.4);
    add('D' + h, ss); add('I' + h, ss, 0.45); add('DM', ss, 0.3); add('S' + h, ch);
    under.push(...rest);
  } else { // C4 quarters
    add('DL', cbs[0]); add('DR', cbs[1]); add('DM', fs, 0.8); add('DM', ss, 0.8); add('IL', cbs[0], 0.6); add('IR', cbs[1], 0.6);
    add('IM', fs, 0.5); add('IM', ss, 0.5);
    under.push(...rest);
  }
  for (const e of under) {
    const lat = e.x < -1.2 ? 'L' : e.x > 1.2 ? 'R' : 'M';
    add('S' + lat, e); add('I' + lat, e, 0.85);
    if (lat !== 'M') add('SM', e, 0.35);
    else { add('SL', e, 0.3); add('SR', e, 0.3); }
  }
  return own;
}
// man-to-man matching: receivers to defenders
function manMatch(off, droppers, receivers) {
  const free = droppers.slice(), m = new Map();
  const take = (rec, prefs) => {
    for (const p of prefs) {
      const c = free.filter(e => p(e)).sort((a, b) => Math.abs(a.x - rec.x) - Math.abs(b.x - rec.x))[0];
      if (c) { free.splice(free.indexOf(c), 1); m.set(rec, c); return; }
    }
  };
  const isCB = e => e.slot === 'CB', isN = e => e.slot === 'NCB' || e.slot === 'DIME', isS = e => e.slot === 'SS' || e.slot === 'FS', isLB = e => ['MLB', 'WLB', 'SAM'].includes(e.slot);
  const order = receivers.slice().sort((a, b) => Math.abs(b.x) - Math.abs(a.x));
  for (const r of order) {
    if (r.slot === 'X' || r.slot === 'Z') take(r, [isCB, isN, isS]);
    else if (r.slot === 'SLOT' || r.slot === 'SLOT2') take(r, [isN, isCB, e => e.slot === 'SS', isS, isLB]);
    else if (r.slot === 'Y' || r.slot === 'Y2' || r.slot === 'H') take(r, [e => e.slot === 'SS', isLB, isN, isS]);
    else take(r, [isLB, e => e.slot === 'SS', isS, isN]);
  }
  return { m, free };
}
const recW = e => TUNE.recWeight * (INLINE.has(e.slot) ? TUNE.teSkill : 1);
function areaOf(rt, x) {
  const lat = x < -2.2 ? 'L' : x > 2.2 ? 'R' : 'M';
  return rt.band + lat;
}

function resolvePass(g, off, def, oc, dc) {
  const o = g.poss, d = 1 - o, cx = g.cx[o], dcx = g.cx[d];
  const qb = off.find(e => e.slot === 'QB');
  const res = { kind: 'pass', qb, yds: 0 };
  if (oc.type === 'RBSCR' || oc.type === 'WRSCR') return screen(g, off, def, oc, dc, res, qb);
  if (oc.type === 'GADGET') return trickPass(g, off, def, oc, dc, res, qb);
  const pa = oc.tags.has('PA') || oc.type === 'GADGET', boot = oc.tags.has('BOOT'); // a flea flicker is the biggest run fake there is
  // Play-action is believed when the run game has earned it: how well it has run today, once it has run enough to count, and how much
  // of the offense the run has been. (A defender who is ready for the play is not fooled by it: see bites.)
  const runN = g.runY ? g.runY[g.poss][1] : 0, allN = g.ts && g.ts[g.poss] ? g.ts[g.poss].plays || 0 : 0;
  const paCred = (g.runCred[g.poss] - 4.2) * 0.25 * Math.min(1, runN / 10) + (allN >= 10 ? clamp(runN / allN - 0.41, -0.25, 0.25) * TUNE.paVolume : 0);
  const tpl = oc.rpoThrow ? 'QUICK' : oc.type === 'GADGET' ? 'DEEP' : boot ? 'BOOT' : pa ? 'PA' : oc.type;
  const cpt = oc.cpt && CONCEPTS[oc.cpt] && CONCEPTS[oc.cpt].f === tpl ? CONCEPTS[oc.cpt] : null;
  let routes = cpt ? cpt.r : ROUTES[tpl];
  if (Array.isArray(routes[0][0])) routes = weightedPick(routes, [0.36, 0.3, 0.1, 0.24]);
  const cEdge = cpt ? (cpt.vs[dc.cov] || 0) * TUNE.concept : 0; // the concept against the coverage it actually got
  res.cpt = cpt ? oc.cpt : null;
  // the same concept is run from different alignments: the wide receivers trade routes, so the deep one is not always the same man's
  if (!oc.rpoThrow && rand() < TUNE.routeMix) { const wide = (rand() < TUNE.slotMix ? ['X', 'Z', 'SLOT'] : ['X', 'Z']).filter(s => off.some(e => e.slot === s) && routes.some(r => r[0] === s));
    if (wide.length > 1) { const from = wide.map(s => routes.find(r => r[0] === s)), to = shuffle(wide.slice()), swap = new Map(wide.map((s, i) => [s, [to[i], ...from[i].slice(1)]])); routes = routes.map(r => swap.has(r[0]) ? null : r).filter(Boolean).concat([...swap.values()]); } }
  // heavier personnel: the extra TE (or a fullback, on short routes) runs the route of the receiver he replaced,
  // so 12/13/21/22 sets still attack every level — a play-action seam to the third tight end is a real play
  const onField = new Set(off.map(e => e.slot));
  const vacated = ['SLOT', 'Z', 'SLOT2'].filter(s => !onField.has(s)).map(s => routes.find(r => r[0] === s)).filter(Boolean);
  const heirs = new Set();
  for (const h of ['H', 'Y2', 'FB']) {
    if (!onField.has(h) || !vacated.length) continue;
    const i = h === 'FB' ? vacated.findIndex(r => r[1] === 'S') : 0;
    if (i < 0) continue;
    const v = vacated.splice(i, 1)[0];
    routes = routes.filter(r => r[0] !== h).concat([v[1] === 'D' || v[3][1] > 16 ? [h, 'I', v[2] === 'VERT' ? 'IN' : v[2], [9, 14], Math.min(v[4], 2.1), v[5]] : [h, ...v.slice(1)]]); heirs.add(h);
  }
  if (onField.has('Y2') && !routes.some(r => r[0] === 'Y2')) routes = routes.concat([['Y2', 'S', 'OUT', [2, 5], 1.6, 3]]);
  // who blocks, who runs routes
  const keep = [];
  const rb = off.find(e => e.slot === 'RB'), fb = off.find(e => e.slot === 'FB'), y = off.find(e => e.slot === 'Y' && !e.flex);
  const blitzKnown = oc.sawBlitz !== undefined ? oc.sawBlitz : (dc.pres === 'BLITZ' || dc.pres === 'FZ') && rand() < lgt((ea(g, qb, 'proc') - 60) * 0.06);
  if (oc.form !== 'EMP') {
    if (rb && (oc.type === 'DEEP' || oc.type === 'GADGET' || (oc.type === 'DROP' && (blitzKnown || rand() < 0.35)))) keep.push(rb);
    if (fb && rand() < 0.6) keep.push(fb);
    if (y && (oc.type === 'DEEP' ? rand() < TUNE.teKeepDeep : oc.type === 'DROP' ? rand() < TUNE.teKeepDrop : false)) keep.push(y); // the starting tight end runs a route on most dropbacks
  }
  if (oc.maxp) { if (rb && !keep.includes(rb)) keep.push(rb); if (y && !keep.includes(y)) keep.push(y); } // seven stay in: time for the shot, fewer places to go with it
  for (const e of off) if (e.slot === 'OL6') keep.push(e);
  const receivers = off.filter(e => !OL_SLOTS.includes(e.slot) && e.slot !== 'QB' && !keep.includes(e));

  // pass protection & the pressure clock
  const prot = passProtection(g, off, def, oc, dc, keep);
  // play-action / boot: rushers and second-level defenders may bite on the fake
  let tPress = prot.tPress;
  if (pa) for (const a of prot.rushers.slice(0, 2)) if (bites(g, a.e, -0.6)) a.t += 0.35;
  if (boot) {
    // The pocket moves away from interior pressure. The end on the side he rolls to is the backside of the run fake: if he stays home
    // instead of chasing the fake he is waiting for the quarterback; the end across the formation chases from behind and is late.
    for (const a of prot.rushers) a.t += Math.abs(a.e.x) < 2.4 ? 0.6 : Math.sign(a.e.x) === oc.side ? 0.2 : TUNE.bootChase;
    const back = prot.rushers.filter(a => Math.sign(a.e.x) === oc.side && Math.abs(a.e.x) >= 2.4)[0];
    if (back && !bites(g, back.e, 0.2)) back.t = Math.min(back.t, TUNE.bootHome + gauss(0, 0.15));
  }
  if (oc.maxp) for (const a of prot.rushers) a.t += 0.4; // seven men in protection
  prot.rushers.sort((a, b) => a.t - b.t);
  tPress = prot.rushers.length ? prot.rushers[0].t : 9;
  let rusher = prot.rushers[0];
  // coverage
  const droppers = prot.droppers;
  const man = dc.cov === 'C1' || dc.cov === 'C0' || dc.cov === 'C2M';
  // the design: one receiver is the primary on this call (weighted toward the better/featured players, but it rotates)
  const featured = receivers.filter(e => e.slot !== 'FB');
  const prim = featured.length ? weightedPick(featured, featured.map(e => (heirs.has(e.slot) ? 0.6 : { X: 1.0, Z: 0.9, SLOT: 0.85, SLOT2: 0.4, Y: 0.9, H: 0.3, Y2: 0.2, RB: 0.72 }[e.slot] || 0.3) * Math.pow(Math.max(40, slotRating(e.p, e.spot)) / 75, TUNE.primPow))) : null;
  const rlist = routes.filter(rt => receivers.some(e => e.slot === rt[0])).map(rt => {
    const e = receivers.find(x => x.slot === rt[0]);
    const depth = randInt(rt[3][0], rt[3][1]);
    const dir = rt[2];
    const endX = dir === 'OUT' ? e.x + Math.sign(e.x || 1) * 2.2 : dir === 'IN' ? (Math.abs(e.x) > 1.5 ? Math.sign(e.x) * 0.9 : -Math.sign(e.x || 1) * 1.2) : (Math.abs(e.x) > 3 ? e.x : e.x * 1.1);
    const role = e === prim ? 1 : rt[5] === 1 ? 2 : rt[5];
    return { e, band: rt[1], dir, depth, tb: rt[4], role, endX };
  });
  if (!rlist.length) rlist.push({ e: rb || qb, band: 'S', dir: 'OUT', depth: 1, tb: 1.5, role: 3, endX: 2 });
  const mm = man ? manMatch(off, droppers, rlist.map(r => r.e)) : null;
  const dbChem = chemEdge(droppers, ['CB', 'S']) * TUNE.chemDB;
  const zown = man ? null : zoneOwners(dc.cov, droppers);
  const threat = passThreat(g, o); // defenders with their eyes on the receivers, or creeping up on the run
  // PA / RPO: underneath defenders who bite leave windows behind them
  const bit = new Set();
  if (pa) for (const e of droppers) if (['MLB', 'WLB', 'SAM', 'SS'].includes(e.slot) && bites(g, e, TUNE.paBite + paCred)) bit.add(e);
  if (oc.rpoVacated) bit.add(oc.rpoVacated);
  const pressRate = man ? 0.35 + (dcx.dt.man - 0.35) * 0.6 : dc.cov === 'C2' || dc.cov === 'T2' ? 0.4 : dc.cov === 'C6' ? 0.25 : 0.12;
  // the coordinator shades coverage toward the opponent's best receiver (safety rolled over, bracket, robber)
  const pass = receivers.filter(e => e.slot !== 'RB' && e.slot !== 'FB').map(e => [e, slotRating(e.p, e.spot)]).sort((x, y) => y[1] - x[1]);
  const star = pass.length > 1 ? pass[0][0] : null;
  const shade = star ? TUNE.shade * (dc.cov === 'C0' ? 0 : ['C2', 'C4', 'C2M', 'T2', 'C6'].includes(dc.cov) ? 0.34 : 0.2) * clamp((pass[0][1] - 70) / 14, 0, 1.7) * clamp(0.5 + (pass[0][1] - pass[1][1]) / 12, 0.5, 1.2) : 0;
  for (const r of rlist) {
    const e = r.e, deep = r.band === 'D';
    let defE = null, help = e === star ? -shade : 0, hole = false, w, sx = 0, dx = 0, hb = null, ha = 0; // hb, ha: the man helping on this route, and how much // sx, dx: what this receiver, and this defender, added to the window over an ordinary man at the job
    const rte = ea(g, e, 'rte'), agi = ea(g, e, 'agi'), spd = ea(g, e, 'spd'), bur = ea(g, e, 'bur');
    if (man) {
      defE = mm.m.get(e) || null;
      if (!defE || defE.blitz) { hole = true; defE = nearestDef(mm.free, r.endX); }
      const mid = r.band === 'I'; // at 10 to 20 yards speed starts to tell, for the receiver and for the man running with him
      const offC = deep ? rte * (0.9 - TUNE.deepSpeed) + agi * 0.1 + spd * TUNE.deepSpeed : mid ? rte * 0.45 + agi * 0.15 + bur * 0.2 + spd * 0.2 : rte * 0.5 + agi * 0.2 + bur * 0.3;
      const defC = defE ? (deep ? ea(g, defE, 'man') * 0.45 + ea(g, defE, 'agi') * 0.1 + ea(g, defE, 'spd') * 0.45 : mid ? ea(g, defE, 'man') * 0.55 + ea(g, defE, 'agi') * 0.1 + ea(g, defE, 'bur') * 0.15 + ea(g, defE, 'spd') * 0.2 : ea(g, defE, 'man') * 0.6 + ea(g, defE, 'agi') * 0.15 + ea(g, defE, 'bur') * 0.25) : 30;
      const lbM = defE && ['MLB', 'WLB', 'SAM'].includes(defE.slot) ? 0.35 : 1, sfM = defE && (defE.slot === 'FS' || defE.slot === 'SS') ? TUNE.sfCover : 1, manOf = q => deep ? ea(g, q, 'man') * 0.45 + ea(g, q, 'agi') * 0.1 + ea(g, q, 'spd') * 0.45 : mid ? ea(g, q, 'man') * 0.55 + ea(g, q, 'agi') * 0.1 + ea(g, q, 'bur') * 0.15 + ea(g, q, 'spd') * 0.2 : ea(g, q, 'man') * 0.6 + ea(g, q, 'agi') * 0.15 + ea(g, q, 'bur') * 0.25;
      const lbAvg = lbM < 1 ? avgEnt(g, defE) : null, lbDev = lbAvg ? clamp(manOf(defE) - manOf(lbAvg), -14, 14) * (TUNE.lbOwn - lbM) : 0; // against a tight end or a back, a linebacker who can cover is a different thing from one who cannot
      const RB_ = bod(e), DF_ = defE ? bod(defE) : NO_BODY, zc = TUNE.size;
      w = TUNE.openBase + (soft(offC - 70 + ((deep ? RB_.h * 0.6 : -RB_.w * 0.2) + RB_.w * 0.5) * zc, TUNE.sepCap) * recW(e) - (soft(defC - 70 + ((deep ? DF_.len * 0.6 : -DF_.w * 0.2) + DF_.w * 0.5 + DF_.len * 0.5) * zc, 14) * lbM * sfM + lbDev) * TUNE.covWeight) * TUNE.openScale;
      { const ae = avgEnt(g, e), ad = defE ? avgEnt(g, defE) : null;
        if (ae) { const A = k => ea(g, ae, k), aC = deep ? A('rte') * (0.9 - TUNE.deepSpeed) + A('agi') * 0.1 + A('spd') * TUNE.deepSpeed : mid ? A('rte') * 0.45 + A('agi') * 0.15 + A('bur') * 0.2 + A('spd') * 0.2 : A('rte') * 0.5 + A('agi') * 0.2 + A('bur') * 0.3, B = bod(ae);
          sx = (soft(offC - 70 + ((deep ? RB_.h * 0.6 : -RB_.w * 0.2) + RB_.w * 0.5) * zc, TUNE.sepCap) - soft(aC - 70 + ((deep ? B.h * 0.6 : -B.w * 0.2) + B.w * 0.5) * zc, TUNE.sepCap)) * recW(e) * TUNE.openScale + (defE && r.band !== 'D' ? (ea(g, e, 'rel') - A('rel')) * 0.011 : 0); }
        if (ad) { const A = k => ea(g, ad, k), aD = deep ? A('man') * 0.45 + A('agi') * 0.1 + A('spd') * 0.45 : mid ? A('man') * 0.55 + A('agi') * 0.1 + A('bur') * 0.15 + A('spd') * 0.2 : A('man') * 0.6 + A('agi') * 0.15 + A('bur') * 0.25, B = bod(ad);
          dx = (soft(defC - 70 + ((deep ? DF_.len * 0.6 : -DF_.w * 0.2) + DF_.w * 0.5 + DF_.len * 0.5) * zc, 14) - soft(aD - 70 + ((deep ? B.len * 0.6 : -B.w * 0.2) + B.w * 0.5 + B.len * 0.5) * zc, 14)) * TUNE.covWeight * lbM * sfM * TUNE.openScale + lbDev * TUNE.covWeight * TUNE.openScale; } }
      if (hole) w += TUNE.holeBonus + 0.6;
      // deep help over the top
      const fs = mm.free.find(x => x.slot === 'FS' || x.slot === 'SS');
      if (dc.cov === 'C1' && fs && (deep || r.band === 'I') && Math.abs(r.endX) < 3) { ha = 0.45 * clamp(1 + rangeMod(fs) * TUNE.range, 0.45, 1.6); help -= ha; hb = fs; } // range is as much speed as it is eyes
      if (dc.cov === 'C2M' && deep) { const sf = mm.free.filter(x => x.slot === 'FS' || x.slot === 'SS').sort((a, b) => Math.abs(a.x - r.endX) - Math.abs(b.x - r.endX))[0]; ha = 0.55 * (sf ? clamp(1 + rangeMod(sf) * TUNE.range, 0.45, 1.6) : 1); help -= ha; if (sf) hb = sf; } // the half-field safety on his side
      if (e.moved && e.moved !== 'insert') w += TUNE.motionMan * (e.moved === 'jet' ? 1.3 : 1); // his man is chasing him across the formation, or playing through a stack
      if (defE && r.band !== 'D') w += (ea(g, e, 'rel') - ea(g, defE, 'prs')) * 0.011; // hand fighting through the stem, press or not
      // press at the line
      // The split end is on the line of scrimmage: the corner can get his hands on him. The flanker and the slot are a step off it and
      // mostly are not pressed; a man in a bunch, a stack or in motion cannot be.
      const onLine = e.slot === 'X', pressP = oc.bunch && !onLine || e.moved ? 0 : pressRate * (onLine ? TUNE.pressOn : e.slot === 'Z' ? TUNE.pressOff : TUNE.pressOff * 1.4);
      if (defE && (e.slot === 'X' || e.slot === 'Z' || e.slot === 'SLOT') && rand() < pressP) {
        const winRel = rand() < lgt(TUNE.pressWin + (ea(g, e, 'rel') - ea(g, defE, 'prs')) * 0.08 + (RB_.w * 0.22 - DF_.w * 0.16 - DF_.len * 0.14) * zc); // a big receiver runs through the jam; a long, heavy corner lands it
        w += winRel ? 0.3 : -0.8; r.pressed = !winRel; r.pressAtt = true; if (!winRel) r.tb += 0.25;
      }
    } else {
      const area = areaOf(r, r.endX); let owners = (zown[area] || []).filter(([x]) => !bit.has(x));
      // A zone corner carries the outside receiver through his stem, and the nickel the slot, whoever's patch the route ends in:
      // the linebacker underneath squeezes the window, he does not cover the man by himself.
      if (r.band !== 'D') { const isLB = x => ['MLB', 'WLB', 'SAM'].includes(x.slot), wideMan = Math.abs(e.x) >= 3.3 && !isInline(e), slotMan = !wideMan && (e.slot === 'SLOT' || e.slot === 'SLOT2' || e.flex);
        if ((wideMan || slotMan) && (!owners.length || isLB(owners.slice().sort((a, b) => b[1] - a[1])[0][0]))) {
          const carry = droppers.filter(x => (wideMan ? x.slot === 'CB' : x.slot === 'NCB' || x.slot === 'DIME') && Math.sign(x.x) === Math.sign(e.x) && !bit.has(x) && !owners.some(o2 => o2[0] === x))[0];
          if (carry) owners = [[carry, TUNE.zoneCarry], ...owners.map(([x, wt]) => [x, wt * 0.5])]; } }
      if (!owners.length) { hole = true; defE = nearestDef(droppers, r.endX); }
      else { owners.sort((a, b) => b[1] - a[1]); defE = owners[0][0]; if (owners.length > 1) { const h2 = owners[1][0]; ha = 0.3 * owners[1][1] * clamp(1 + (ea(g, h2, 'zone') * 0.6 + ea(g, h2, 'prec') * 0.25 + ea(g, h2, 'spd') * 0.15 - TUNE.helpRef) * TUNE.helpSkill * (h2.slot === 'FS' || h2.slot === 'SS' ? 0.9 : 1), 0.35, 1.8); help -= ha; hb = h2; } } // the second man in the area helps as well as he plays zone
      const mid = r.band === 'I';
      const offC = deep ? rte * (0.9 - TUNE.deepSpeed * 0.95) + agi * 0.1 + spd * TUNE.deepSpeed * 0.95 : mid ? rte * 0.5 + agi * 0.1 + bur * 0.2 + spd * 0.2 : rte * 0.55 + agi * 0.15 + bur * 0.3;
      const own = owners.length ? owners[0][1] : 0.6;
      const defC = defE ? (deep ? ea(g, defE, 'zone') * 0.4 + ea(g, defE, 'prec') * 0.2 + ea(g, defE, 'spd') * 0.4 : ea(g, defE, 'zone') * 0.45 + ea(g, defE, 'prec') * 0.25 + ea(g, defE, 'spd') * 0.15 + ea(g, defE, 'agi') * 0.15) : 30;
      const lbZ = defE && ['MLB', 'WLB', 'SAM'].includes(defE.slot) ? TUNE.lbCover : 1, zoneOf = q => deep ? ea(g, q, 'zone') * 0.4 + ea(g, q, 'prec') * 0.2 + ea(g, q, 'spd') * 0.4 : ea(g, q, 'zone') * 0.45 + ea(g, q, 'prec') * 0.25 + ea(g, q, 'spd') * 0.15 + ea(g, q, 'agi') * 0.15,
        lbAvg = lbZ < 1 ? avgEnt(g, defE) : null, lbDev = lbAvg ? clamp(zoneOf(defE) - zoneOf(lbAvg), -14, 14) * (TUNE.lbOwn - lbZ) : 0, ZD = defE ? bod(defE) : NO_BODY, ZR = bod(e), zc = TUNE.size;
      w = TUNE.openBase + (soft(offC - 70 + ((deep ? ZR.h * 0.6 : -ZR.w * 0.2) + ZR.w * 0.5) * zc, TUNE.sepCap) * recW(e) - (soft(defC - 70 + (ZD.len * 1.4 + ZD.w * 0.3) * zc, 14) * lbZ + lbDev) * TUNE.covWeight * own) * TUNE.openScale + zoneFeel(e, r.band) * recW(e) * TUNE.openScale + (1 - own) * 0.5 + (hole ? TUNE.holeBonus * (dc.pres === 'FZ' ? 0.35 : 1) : 0); // fire-zone droppers pattern-read: the voids are smaller than they look
      { const ae = avgEnt(g, e), ad = defE ? avgEnt(g, defE) : null;
        if (ae) { const A = k => ea(g, ae, k), aC = deep ? A('rte') * (0.9 - TUNE.deepSpeed * 0.95) + A('agi') * 0.1 + A('spd') * TUNE.deepSpeed * 0.95 : mid ? A('rte') * 0.5 + A('agi') * 0.1 + A('bur') * 0.2 + A('spd') * 0.2 : A('rte') * 0.55 + A('agi') * 0.15 + A('bur') * 0.3, B = bod(ae);
          sx = (soft(offC - 70 + ((deep ? ZR.h * 0.6 : -ZR.w * 0.2) + ZR.w * 0.5) * zc, TUNE.sepCap) - soft(aC - 70 + ((deep ? B.h * 0.6 : -B.w * 0.2) + B.w * 0.5) * zc, TUNE.sepCap) + zoneFeel(e, r.band) - zoneFeel(ae, r.band)) * recW(e) * TUNE.openScale; }
        if (ad) { const A = k => ea(g, ad, k), aD = deep ? A('zone') * 0.4 + A('prec') * 0.2 + A('spd') * 0.4 : A('zone') * 0.45 + A('prec') * 0.25 + A('spd') * 0.15 + A('agi') * 0.15, B = bod(ad);
          dx = (soft(defC - 70 + (ZD.len * 1.4 + ZD.w * 0.3) * zc, 14) - soft(aD - 70 + (B.len * 1.4 + B.w * 0.3) * zc, 14)) * TUNE.covWeight * own * lbZ * TUNE.openScale + lbDev * TUNE.covWeight * own * TUNE.openScale; } }
      if ((dc.cov === 'C2' || dc.cov === 'T2') && (e.slot === 'X' || e.slot === 'Z') && r.band === 'S' && defE && defE.slot === 'CB') w -= 0.35 + (ea(g, defE, 'prs') - ea(g, e, 'rel')) * 0.012; // squat corners jam the release
      else if (defE && r.band !== 'D' && defE.depth > 0 && defE.depth <= 2) w -= (ea(g, defE, 'prs') - ea(g, e, 'rel')) * 0.005; // underneath defenders reroute what comes through their zone
      if (dc.pres === 'FZ' && defE && defE.depth === 0) w -= 0.25; // the quarterback throws hot into a lineman he never expected to be there
    }
    if (defE && defE.depth >= ON_LINE && defE.depth < 2.2 && !defE.blitz) w += TUNE.mugLate; // he showed rush from a gap and has to get back out to cover
    if (e.slot === 'Z' && !e.moved) w += TUNE.zFree; // off the line he gets into his route clean
    if ((e.slot === 'SLOT' || e.slot === 'SLOT2') && r.band !== 'D') w += man ? TUNE.slotTwoWay : TUNE.slotTwoWay * 0.5; // a two-way release: the nickel cannot use the sideline
    if (cEdge && r.role !== 3) w += cEdge;
    w += chemPairEdge(e, qb) * TUNE.chemQB * (r.role === 3 ? 0.5 : 1) - dbChem * (man ? 0.4 : 1); // timing with this quarterback; a secondary that passes routes off
    if (bit.size && r.band !== 'S') w += TUNE.paOpen;
    // formation and concept packages
    if (oc.trips) w += e.slot === oc.iso ? TUNE.tripsIso : -TUNE.tripsCrowd;                 // the back-side receiver is alone; the trips side draws a crowd
    if (oc.bunch && e.slot !== 'X' && e.slot !== 'RB' && e.slot !== 'FB') w += man ? TUNE.bunchMan : TUNE.bunchZone; // traffic at the snap beats man coverage; a zone just passes the routes off, and has three men to do it
    if (oc.tight) w += r.dir === 'IN' ? TUNE.tightIn : r.band === 'D' ? -TUNE.tightDeep : -TUNE.tightOut;      // crossers get a free run; the sideline is a long throw
    if (oc.optrt && r.band !== 'D') w += 0.25 * clamp((ea(g, qb, 'proc') + rte + (man ? 0 : modOf(e, 'zfl') * TUNE.zoneFeel) - 130) / 40, -0.6, 1); // right when both read it right, wrong when they do not
    // the field shrinks near the goal line: no room behind the defense, tighter windows
    const toGoal = 100 - g.ydl;
    if (toGoal <= 20) w -= (toGoal <= 10 ? 0.65 : 0.3) * TUNE.redZone;
    w += (r.band === 'S' ? TUNE.shortOpen : r.band === 'D' ? TUNE.deepCov : TUNE.midCov) + (r.role === 3 ? (e.slot === 'RB' || e.slot === 'FB' ? 0.2 : 0.3) : 0) + (isInline(e) && INLINE.has(e.slot) ? TUNE.teOpen : 0); // defenses give up the underneath (checkdowns most of all), protect deep
    if (e.slot === 'Y' || e.slot === 'H') w += 0.13 + (r.band !== 'S' && defE ? clamp((spd - ea(g, defE, 'spd')) * 0.012, -0.2, 0.25) : 0); // tight ends work the seams and the soft middle; one who can outrun the man on him wins up the seam
    if (dc.soft) w += r.band === 'S' ? 0.35 : r.band === 'D' ? -0.35 : 0.12; // prevent: everything underneath is there
    // From a hash one side of the field is wider than the other. Zone defenders to the wide side have more grass each; into the boundary the sideline helps them.
    if (g.hash && !man && Math.abs(r.endX) > 2.2 && r.band !== 'D') w += (Math.sign(r.endX) === -g.hash ? 1 : -1) * TUNE.hashCov;
    const luck = gauss(0, 0.55);
    // every man sent after the quarterback is a man not in coverage, and in man with one safety deep he cannot be over the top of everybody
    w += (7 - droppers.length) * TUNE.thinCover + (dc.cov === 'C1' && r.band !== 'S' ? TUNE.oneHigh : 0);
    w += help + headStart(e) * PREP.route - headStart(defE) * PREP.cover - g.key * 0.35 - threat * TUNE.respOpen * (r.band === 'S' ? 0.6 : r.band === 'D' ? 1.3 : 1) + luck;
    if (g.down >= 3 && r.depth >= g.togo && g.togo <= 15) w -= 0.22; // money down: the defense sits on the sticks
    r.w = w; r.w0 = w; r.wPre = w - luck; r.def = defE; r.hb = hb !== defE ? hb : null; r.ha = ha; r.sx = sx * 1.4; r.dx = dx * 1.4; // in yards, as separation is // w0: how open he came on his own, before the quarterback's time in the pocket added to it
    if (e === star) r.shade = shade; // film credits beating the extra attention
  }
  // ---- the QB's read ----
  const proc = ea(g, qb, 'proc'), dec = ea(g, qb, 'dec'), pkt = ea(g, qb, 'pkt');
  // pre-snap coverage read: the QB's processing vs. the coordinator's disguise
  const covID = rand() < lgt(0.6 + soft(proc - 70, 18) * 0.04 + headStart(qb) * PREP.qbSee - (dc.disg ? 0.5 : 0) - (dc.cov === 'C6' ? 0.25 : 0) + (oc.mv && oc.mv.tell ? TUNE.motionTell : 0)); // somebody ran with the motion man, or nobody did
  // The pocket. Pressure off the edge can be stepped up from as long as the middle is holding; push up the middle takes that away.
  // So an edge rusher's win is worth the most when the tackles next to him are winning too.
  const isIn = a => a.e.depth < ON_LINE && Math.abs(a.e.x) < 2;
  const tIn = Math.min(9, ...prot.rushers.filter(isIn).map(a => a.t));
  if (rusher && !isIn(rusher) && !rusher.free && !boot && tIn > tPress + TUNE.pocketGap) {
    rusher.t += Math.min(clamp(TUNE.stepUp + (pkt - 65) * 0.006, 0, 0.5), tIn - tPress - TUNE.pocketGap + 0.1); rusher.steppedUp = true;
    prot.rushers.sort((a, b) => a.t - b.t); rusher = prot.rushers[0]; tPress = rusher.t;
  }
  const tOut = Math.min(9, ...prot.rushers.filter(a => !isIn(a)).map(a => a.t));
  const tbS = oc.type === 'QUICK' || oc.rpoThrow ? TUNE.quickScale : TUNE.tbScale; // the quick game has its own clock
  const drop = ((oc.type === 'QUICK' || oc.rpoThrow ? 1.05 : oc.type === 'DEEP' ? 2.25 : 1.75) + (pa ? 0.45 : 0) + (oc.form === 'UC' ? 0.15 : 0) + (oc.type === 'GADGET' ? 0.7 : 0)) * tbS;
  let order = rlist.slice().sort((a, b) => a.role - b.role || a.tb - b.tb);
  if (oc.rpoThrow && oc.rpoVacated) order.sort((a, b) => b.w - a.w);
  else if (covID) { // he has read the coverage: he knows where the matchup favours him, not how the snap will turn out
    const seen = new Map(order.map(r => [r, TUNE.preKnow * r.w + (1 - TUNE.preKnow) * (r.wPre + gauss(0, TUNE.preNoise))]));
    const best = order.slice(0, -1).sort((a, b) => seen.get(b) - seen.get(a))[0]; if (best) order = [best, ...order.filter(x => x !== best)]; }
  if (boot) order = order.filter(r => Math.sign(r.endX) === oc.side || r.dir === 'IN' || r.role === 1).concat(order.filter(r => !(Math.sign(r.endX) === oc.side || r.dir === 'IN' || r.role === 1)));
  const readStep = TUNE.readTime * (1 - headStart(qb) * PREP.qbStep) * clamp(1.55 - 0.72 - (proc - 72) * TUNE.procRead, 0.35, 1.6); // a sharp quarterback is through his reads far sooner than a slow one
  // Decision-making = how accurately he reads each window: poor deciders force throws into coverage and miss open men
  const readNoise = clamp(0.32 - (dec - 70) * TUNE.decRead, 0.08, 0.7);
  for (const r of rlist) r.pw = r.w + gauss(0, readNoise) + (r.e === star ? TUNE.starLook : 0); // he looks for his best receiver, covered or not
  const thr = 0.38;
  const trust = DEEP.base + clamp(((ea(g, qb, 'arm') + ea(g, qb, 'dacc')) / 2 - DEEP.ref) * DEEP.perPt, DEEP.lo, DEEP.hi); // how small a window he will throw the deep ball into
  // a shot play starts with the shot: on a deep call (and now and then off play-action) he looks downfield first, the more so the more he trusts his arm
  { const pShot = oc.type === 'DEEP' || oc.type === 'GADGET' ? clamp(DEEP.shot + trust * DEEP.shotArm, 0.15, 0.95) : oc.type === 'DROP' && pa ? clamp(DEEP.shot + trust * DEEP.shotArm, 0.15, 0.95) * 0.4 : 0;
    if (pShot && !oc.rpoThrow && rand() < pShot) { const shot = order.filter(r => r.band === 'D').sort((x, y) => y.pw - x.pw)[0]; if (shot && order[0] !== shot) order = [shot, ...order.filter(x => x !== shot)]; } }
  // Throwing with anticipation: the ball is out before the man breaks, and the defender is late to it. It is for routes that break (a go
  // route is a race, a hitch is over too soon), it needs a man who will be where he should be, and it needs the coverage read right.
  const antic = modOf(qb, 'ant'), anticOn = r => { const f = antic * (boot ? 0.4 : 1) * (r.dir === 'VERT' ? 0.25 : r.band === 'S' && r.tb < 1.2 ? 0.4 : 1), k = clamp(modOf(r.e, 'rte') * 0.02 + chemPairEdge(r.e, qb), -0.5, 0.5); return f * (antic > 0 ? 1 + k : 1 - k); };
  let t = drop, choice = null, pressured = false, escaped = false, hurry = false;
  const passDownSticks = g.down >= 3 ? g.togo : 0;
  for (let i = 0; i < order.length; i++) {
    const r = order[i];
    t = Math.max(t, r.tb * tbS - (escaped ? 0 : anticOn(r) * TUNE.antTime)) + (i ? readStep : 0);
    // a slow processor stares down his first read when it is not there, and the clock runs
    if (i === 1 && proc < 72 && rand() < (72 - proc) * TUNE.lockOn) t += readStep;
    if (t > tPress && !escaped) {
      pressured = true;
      // feel it and escape?
      const rushE = rusher.e;
      const inside = isIn(rusher); // pressure up the middle: he cannot step up, and it comes with a hand in his face
      const tightEnds = prot.rushers.filter(a => a.e.depth < ON_LINE && Math.abs(a.e.x) >= 2).every(a => Math.abs(a.e.x) < 2.5);
      const ends = prot.rushers.filter(a => a.e.depth < ON_LINE && Math.abs(a.e.x) >= 2).map(a => a.e), endAvg = k => ends.length ? ends.reduce((s, x) => s + ea(g, x, k), 0) / ends.length : 65;
      const esc = lgt(-0.15 - headStarts(ends) * PREP.contain - (inside ? 0 : (endAvg('prec') - 66) * TUNE.containRead + chemEdge(def, ['DL']) * TUNE.chemContain) + (tightEnds ? TUNE.tightEsc : 0) + (pkt * 0.55 + ea(g, qb, 'agi') * 0.2 + ea(g, qb, 'spd') * 0.1 + ea(g, qb, 'bur') * 0.15 - ((inside ? rushQ(g, rushE) : ea(g, rushE, 'rft')) * 0.5 + ea(g, rushE, 'bur') * 0.5)) * 0.045 - (rusher.free ? 0.7 : 0) - bod(qb).w * 0.04 * TUNE.size - (inside ? 0.45 + (rushQ(g, rushE) - 70) * 0.02 : 0));
      // fast ends close the distance once he is out
      if (rand() < esc) { escaped = true; tPress = t + 0.8 + rand() * 0.6 - clamp((endAvg('spd') - 76) * TUNE.chaseSpeed, -0.25, 0.3); if (inside) tPress = Math.max(t + 0.3, Math.min(tPress, tOut + TUNE.flush)); } // flushed out of the middle, he runs into the ends
      if (escaped) {
        // The scramble drill. The play is off script: receivers break off their routes and work to open grass, the deep ones going deeper,
        // and coverage that was sound for three seconds has to hold for five. How much he creates is his legs; man coverage, with its
        // backs turned to him, suffers most. He throws whatever he finds on the move.
        const buy = clamp(TUNE.scrBuy + ((ea(g, qb, 'spd') + ea(g, qb, 'agi')) / 2 - 65) * 0.012, 0.1, 0.9);
        for (const x of rlist) {
          const up = x.band !== 'S';
          // downfield it is feast or famine; underneath, the defenders who were sitting on the short stuff are now coming up at him
          // whether he goes where the quarterback expects him is the time the two have had together
          const pair = Math.max(-0.35, chemPairEdge(x.e, qb)); // two men who have just met are no worse off than two who barely know each other
          const b = (up ? buy * TUNE.scrOpen * (man ? 1.25 : 1) + (ea(g, x.e, 'agi') - 70) * 0.003 : -TUNE.scrShort) + pair * TUNE.scrChem * (up ? 1 : 0.5) + gauss(0, up ? 0.45 : 0.25);
          // and so is whether the quarterback sees him: a close pair is read more truly than in the pocket, a new one is a guess
          x.pw = x.w + (x.pw - x.w) * (1 - clamp(pair * 3, 0, 0.5)) + b + gauss(0, 1) * Math.max(0, -pair) * TUNE.scrSee; x.w += b;
          if (up && rand() < Math.min(1, buy * 1.3)) { x.depth += randInt(4, 12); x.broke = true; }
        }
        order = [...order.slice(0, i + 1), ...order.slice(i + 1).sort((p, q) => q.pw - p.pw)]; // he takes the first man he sees come open
      }
      else break;
    }
    const need = r.role === 3 || i === order.length - 1 ? (r.e.slot === 'RB' || r.e.slot === 'FB' ? -0.2 : -0.45) : thr + (r.band === 'D' ? 0.2 - trust : r.band === 'I' ? 0.1 - trust * DEEP.mid : 0) - (r.depth < passDownSticks ? -0.35 : 0);
    // a clean pocket buys time for downfield routes to come open: he can hold on an intermediate or deep route
    // for as long as the protection lets him. This is what a good line is for.
    const margin = escaped ? 0 : tPress - t;
    const hold = r.band !== 'S' && margin > 0.3 ? Math.min(margin - 0.3, TUNE.holdMax) : 0;
    if (r.pw + hold * TUNE.pocketOpen > need) { choice = r; if (hold) { r.w += hold * TUNE.pocketOpen; r.pw += hold * TUNE.pocketOpen; t += hold * 0.5; r.held = hold; } break; }
    // nobody open and it is down to the outlet: with time left he works back through the progression instead of dumping it
    if (i === order.length - 1 && !choice && margin > 0.6) {
      const extra = Math.min(margin - 0.3, 1.1) * TUNE.pocketOpen;
      const back = rlist.filter(x => x.band !== 'S').sort((a, b) => b.pw - a.pw)[0];
      if (back && back.pw + extra > thr) { choice = back; back.w += extra; back.pw += extra; t += Math.min(margin - 0.3, 0.8); back.held = 1; break; }
    }
  }
  const stats = { pressured: pressured || t > tPress - 0.2, rushers: prot.rushers };
  res.escaped = escaped;
  res.prot = prot; res.routes = rlist; res.ttt = Math.min(t, escaped ? t : tPress + 0.1);
  res.pressure = stats.pressured; res.rushers = prot.rushers.filter(a => a.t < t + 0.3);
  // ---- no throw yet: pressure decides between a sack, a hot/hurried throw, a throwaway or a scramble ----
  if (!choice) {
    const best = order.slice().sort((a, b) => b.pw - a.pw)[0];
    const finish = rushQ(g, rusher.e) * 0.5 + ea(g, rusher.e, 'bur') * 0.5;
    const evade = pkt * 0.5 + ea(g, qb, 'agi') * 0.2 + ea(g, qb, 'spd') * 0.15 + ea(g, qb, 'bur') * 0.15;
    const pSack = clamp(TUNE.sackBase + soft(finish - evade, 14) * 0.006 + (rusher.free ? 0.15 : 0) - (escaped ? 0.08 : 0) - (bod(qb).w - bod(rusher.e).w * 0.5) * 0.014 * TUNE.size - (rusher.e.depth === 0 && Math.abs(rusher.e.x) < 2 ? 0.06 : -0.008), 0.06, 0.5); // a big quarterback shrugs off an arm; a big rusher finishes
    const scrambleP = clamp(0.03 + (ea(g, qb, 'spd') - 55) * 0.018 + (ea(g, qb, 'agi') - 55) * 0.005, 0.03, 0.6) * (escaped ? 1.15 : pressured ? 0.7 : 0.35);
    const sackNow = pressured && rand() < pSack, loss = sackNow ? randInt(3, 10) : 0;
    if (sackNow && g.ydl - loss <= 0 && rand() < clamp(TUNE.ezOut + (pkt - 70) * TUNE.ezPkt, 0.15, 0.85)) { // two points behind him: he feels it and the ball goes into the stands
      Object.assign(res, { kind: 'inc', throwaway: true, target: null, desc: `${pshort(qb.p)} throws it away from his own end zone` }); return res; }
    if (sackNow) {
      // who finishes it: the first man home, unless the QB slipped him (cleanup) or others arrived together
      const home = prot.rushers.filter(a => a.t <= t + 0.6);
      const cand = escaped && home.length > 1 ? home.filter(a => a !== rusher) : home.filter(a => a.t <= rusher.t + 1.3); // the pocket collapses as a group: the first man home does not always get the sack
      // edges and blitzers close from space and finish; interior push more often flushes the QB into someone else
      let sk = cand.length > 1 ? weightedPick(cand, cand.map(a => (a.e.blitz ? 1.1 : a.e.depth === 0 && Math.abs(a.e.x) < 2 ? 0.5 : 1))).e : rusher.e;
      // the pressure is one man's, the sack is often another's: he runs from the first man into whoever is closest to winning
      if (sk === rusher.e && !rusher.free && rand() < TUNE.cleanup) { const near = prot.rushers.filter(a => a !== rusher); if (near.length) sk = weightedPick(near, near.map(a => Math.exp((rusher.t - a.t) * 0.7))).e; }
      // two men home together split it
      const skA = cand.find(a => a.e === sk), mates = cand.filter(a => a.e !== sk && skA && Math.abs(a.t - skA.t) <= 0.9);
      const sk2 = mates.length && rand() < TUNE.sackShare ? pick(mates).e : null;
      Object.assign(res, { kind: 'sack', yds: -loss, sacker: sk, sacker2: sk2, desc: `${pshort(qb.p)} sacked by ${pshort(sk.p)}${sk2 ? ' and ' + pshort(sk2.p) : ''}` });
      res.fumble = rand() < 0.11 * (1 + (ea(g, sk, 'strp') - 55) * 0.03) * (1 + (65 - ea(g, qb, 'bsec')) * 0.025);
      res.involved = [qb.p, sk.p];
      return res;
    }
    if (rand() < scrambleP) {
      const ql = def.filter(e => !e.blitz && ['MLB', 'WLB', 'SAM', 'NCB', 'SS'].includes(e.slot));
      // out of the pocket he is past the rush already: the linebacker and the safety are what is left (one who never escaped has to beat his man first)
      const lv = escaped ? [] : [{ e: rusher.e, at: randInt(0, 2), bonus: -2.4 }];
      { const q1 = nearestDef(ql, 0), q2 = def.find(e => e.slot === 'FS'), sooner = e => e ? chaseMod(e) * TUNE.purDeep : 0;
        lv.push({ e: q1, at: Math.max(2, randInt(6, 12) - sooner(q1)), bonus: -0.3 }, { e: q2, at: Math.max(5, randInt(10, 15) - sooner(q2)) }); }
      const r = runToContact(g, qb, lv, { pursuit: def.filter(e => e.slot === 'CB' || e.slot === 'FS'), start: escaped ? randInt(1, 4) : 0 });
      Object.assign(res, { kind: 'scramble', carrier: qb, yds: r.yds, tackler: r.tackler, fumble: r.fumble, missed: r.missed, tk: r.tk, ybc: r.contactAt !== undefined ? Math.min(r.contactAt, r.yds) : r.yds, slide: r.yds >= 4 && rand() < 0.6, desc: `${pshort(qb.p)} scrambles` });
      res.involved = [qb.p];
      return res;
    }
    const awayP = pressured ? clamp(0.14 + (pkt - 70) * 0.004 + (dec - 70) * 0.008 - (best ? best.pw : -1) * 0.25, 0.1, 0.8) : clamp(0.05 - (best ? best.pw : -1) * 0.1, 0.01, 0.4);
    if (best && rand() > awayP) { choice = best; hurry = pressured; }
    // under pressure, more often than not the ball is thrown at somebody: it is charged to him as a target even though he had no chance at it
    else if (best && pressured && rand() < 0.55) { Object.assign(res, { kind: 'inc', target: best.e, air: Math.min(best.depth, 100 - g.ydl), route: best, hurry: true, uncatch: true, xc: 0.1, desc: `${pshort(qb.p)} pass incomplete under pressure, intended for ${pshort(best.e.p)}` }); return res; }
    else { Object.assign(res, { kind: 'inc', throwaway: true, target: null, desc: `${pshort(qb.p)} throws it away` }); return res; }
  }
  if (stats.pressured && !hurry && t > tPress - 0.15) hurry = true;
  res.crowd = !escaped && !boot && tIn - t < TUNE.crowdGap; // a tackle in his lap as he lets it go: no room to step into the throw
  if (!escaped) { const a = anticOn(choice); choice.early = a > 0 && !covID ? 0 : a * TUNE.antOpen; choice.w += choice.early; res.guess = a > 0 && !covID; } // thrown early into a coverage he misread: nothing gained, and somebody may be sitting on it
  return throwBall(g, off, def, oc, dc, res, qb, choice, hurry, boot || escaped, covID);
}

function throwBall(g, off, def, oc, dc, res, qb, r, hurry, onRun, covID) {
  const e = r.e, defE = r.def;
  const air = r.depth;
  const arm = ea(g, qb, 'arm'), outside = Math.abs(r.endX) > 2.2 && air >= 6; // the out-breaker to the far hash is an arm throw
  const wideSide = g.hash && Math.abs(r.endX) > 2.2 ? (Math.sign(r.endX) === -g.hash ? 1 : -1) : 0; // +1 the ball goes to the wide side of the field, -1 into the boundary
  // how well the ball is thrown, as a function of who throws it (it is asked again of an ordinary quarterback, to say how hard the throw was)
  const middle = Math.abs(r.endX) < 2.2 && air < 20 && !onRun;
  const accOf = q => {
    const arm = ea(g, q, 'arm');
    let acc = air < 10 ? ea(g, q, 'sacc') * (outside ? 0.8 : 1) + arm * (outside ? 0.2 : 0) : air < 20 ? ea(g, q, 'sacc') * 0.4 + ea(g, q, 'dacc') * 0.4 + arm * 0.2 : ea(g, q, 'dacc') * 0.6 + arm * 0.4;
    if (wideSide > 0 && air >= 6) acc -= TUNE.hashThrow * clamp((88 - arm) / 12, 0, 2); // the out to the far side from the hash is the longest throw there is
    const QH = bod(q).h * TUNE.size;
    if (middle) acc += QH * 1.6; // he has to see it and throw it over the line
    if (onRun) acc = acc * 0.4 + ea(g, q, 'tor') * 0.6;
    if (res.crowd && !hurry) acc -= TUNE.crowdAcc * (air >= 10 ? 1 : 0.4);
    if (hurry) acc -= 13 - ea(g, q, 'pkt') * 0.08 - (arm - 70) * 0.12 + (res.rushers && res.rushers[0] && Math.abs(res.rushers[0].e.x) < 2 && !res.rushers[0].e.blitz ? 3 + (rushQ(g, res.rushers[0].e) - 70) * 0.15 : 0); // a big arm can still drive it off his back foot
    return [acc, arm, QH];
  };
  const AQ = accOf(qb), acc = AQ[0], QH = AQ[2];
  const yardsToGoal = 100 - g.ydl;
  const airY = Math.min(air, yardsToGoal);
  // what the passer and the receiver add over ordinary men: downfield, an elite pair's edge has diminishing returns (a great deep ball is still a contested catch)
  const edgeQ = soft(acc - 72, TUNE.accCap) * TUNE.accScale + (air >= 15 ? (arm - 70) * 0.01 : 0) + (r.w < 0.4 && air >= 5 ? (arm - 70) * 0.008 : 0) + (ea(g, e, 'hnd') - 70) * 0.022 + (air >= 5 ? (radius(g, e) - TUNE.radRef) * TUNE.radCatch : 0);
  const edgeE = air >= 5 && edgeQ > TUNE.edgeK ? TUNE.edgeK + (edgeQ - TUNE.edgeK) * TUNE.edgeSlope : edgeQ;
  const pcL = TUNE.catchBase + 0.2 + r.w * 0.95 + edgeE - (air >= 20 ? TUNE.deepCatch : air >= 10 ? TUNE.midCatch : air <= 2 ? -0.95 : -(TUNE.shortCatch - Math.max(0, air - 5) * TUNE.shortSlope)) + (r.role === 3 && air <= 5 ? 0.55 : 0) + (e.slot === 'RB' ? 0.55 : 0) - (yardsToGoal <= 5 ? 0.3 : yardsToGoal <= 12 ? 0.2 : 0);
  // A deep ball is on the money, within reach, or gone. The throw decides which; on the ones within reach it is the receiver who has to find it
  // over his shoulder and run under it. An ordinary man gets to half of them, which makes the whole exactly what the throw alone is worth.
  const deepF = clamp((air - 14) / 6, 0, 1), under = deepF ? trackOdds(e) : 0.5;
  const inReach = p => 4 * p * (1 - p) * TUNE.trackReach * deepF, getsTo = (p, u) => p + inReach(p) * (u - 0.5);
  // (his deep accuracy against an ordinary starter's counts here on its own: the limit on a pair's combined edge downfield would swallow it)
  const avgQB = deepF ? avgEnt(g, qb) : null, touch = avgQB ? clamp(ea(g, qb, 'dacc') - ea(g, avgQB, 'dacc'), -20, 20) * TUNE.deepTouch * deepF : 0;
  const pThrow = lgt(pcL + touch), pCatchable = getsTo(pThrow, under);
  res.target = e; res.air = airY; res.def = defE; res.hurry = hurry; res.route = r;
  // the safety over the top, or the second man in the zone, sometimes gets to the ball before the man in coverage: a ballhawk more often than an ordinary man
  const bh = x => ea(g, x, 'bsk') * 0.6 + ea(g, x, 'spd') * 0.25 + ea(g, x, 'jmp') * 0.15;
  const pm = defE && r.hb && ['FS', 'SS', 'CB', 'NCB', 'DIME'].includes(r.hb.slot) && rand() < clamp(r.ha * TUNE.helpBall * (1 + (bh(r.hb) - bh(defE)) * TUNE.helpHawk), 0, 0.6) ? r.hb : defE; // pm: the man who plays the ball
  res.pm = pm;
  // batted at the line: tall, long linemen with their hands up, and a short quarterback throwing through them
  if (!onRun && air < 20 && TUNE.size) {
    const front = (res.prot ? res.prot.rushers : []).filter(a => a.e.depth === 0 && !a.free);
    if (front.length) {
      const reach = front.reduce((s, a) => s + bod(a.e).len + (ea(g, a.e, 'jmp') - 55) * TUNE.batLeap, 0) / front.length;
      if (rand() < TUNE.batBase * clamp(1 + reach * 0.35, 0.4, 2) * clamp(1 - QH * 0.3, 0.4, 1.9) * (middle ? 1.4 : 0.8)) {
        const who = weightedPick(front, front.map(a => Math.max(0.2, 1 + bod(a.e).len * 0.5 + (ea(g, a.e, 'jmp') - 55) * TUNE.batLeap + (ea(g, a.e, 'bsk') - 40) * 0.01)));
        Object.assign(res, { kind: 'inc', batted: true, pbu: who.e, xc: pCatchable * 0.9, desc: `${pshort(qb.p)} pass batted down at the line by ${pshort(who.e.p)}` });
        return res;
      }
    }
  }
  let cWinP = 1;
  // in the air it is reach and leap; underneath, in traffic, it is strength and hands
  const up = jumpBall(air, yardsToGoal), low = 1 - up;
  const rcOf = e => ea(g, e, 'cth') * TUNE.cthW + ea(g, e, 'hnd') * 0.15 + radius(g, e, up) * TUNE.radius + TUNE.catchPt + bod(e).w * 1.5 * TUNE.size + low * ((ea(g, e, 'str') - 55) * TUNE.trafficStr + (ea(g, e, 'hnd') - 70) * TUNE.trafficHnd);
  const rcC = rcOf(e), dfC = pm ? (['MLB', 'WLB', 'SAM'].includes(pm.slot) ? 42 + (ea(g, pm, 'bsk') * 0.6 - 40) * 0.5 + radius(g, pm, up) * TUNE.radius * 0.5 : ea(g, pm, 'bsk') * 0.6 + radius(g, pm, up) * TUNE.radius + TUNE.catchPtD) + bod(pm).w * 1.2 * TUNE.size + low * (ea(g, pm, 'str') - 55) * TUNE.trafficD : 50;
  const pDrop = clamp(TUNE.dropBase * Math.exp(-(ea(g, e, 'hnd') - 70) * 0.05) * (r.w < 0.25 ? 1.35 : 1) * (air <= 3 ? 0.6 : 1), 0.008, 0.3); // hands: every catch, and most of all in traffic
  const tight = e.slot === 'RB' && air <= 4 ? -0.15 : 0.25; // a checkdown is not a contested catch unless the linebacker is sitting on it
  if (r.w < tight && defE) cWinP = lgt(0.25 + (rcC - dfC) * 0.05 + r.w * 0.8);
  res.xc = pCatchable * (1 - pDrop) * cWinP;
  const decF = clamp(1.04 + soft(68 - ea(g, qb, 'dec'), 20) * TUNE.decInt, 0.65, 1.5) * (res.guess ? 1.15 : 1);
  const posF = pm ? (['MLB', 'WLB', 'SAM'].includes(pm.slot) ? 0.35 : pm.depth === 0 ? 0.25 : 1.12) : 0.6;
  // a deep ball that hangs is anybody's: a safety with range and hands is the one who gets there
  const topS = air >= 15 && res.prot ? nearestDef(res.prot.droppers.filter(x => (x.slot === 'FS' || x.slot === 'SS') && x !== pm), r.endX) : null, hawk = topS ? clamp(1 + (modOf(topS, 'bsk') + rangeMod(topS)) * TUNE.rangeInt, 0.6, 1.5) : 1;
  const pInt = hawk * TUNE.intBase * clamp(1 - soft(72 - acc, 16) * 0.014, 0.75, 1.12) * Math.exp(-r.w * 0.7) * decF * (hurry ? 1.45 : 1) * (covID ? 1 : 1.5) * (airY >= 20 ? TUNE.deepPick : 1) * (airY >= 10 || outside ? clamp(1 + (70 - arm) * 0.004, 0.85, 1.2) : 1) * (pm ? 1 + soft(ea(g, pm, 'bsk') - 65, 20) * 0.025 : 1) * posF;
  // what the same throw is worth with an ordinary man at each end, and how likely it was to be picked
  { const lbD = pm && ['MLB', 'WLB', 'SAM'].includes(pm.slot), ctd = r.w < tight && defE;
    const pI1 = pm ? (0.075 + soft(ea(g, pm, 'bsk') - 65, 20) * 0.002 + up * (ea(g, pm, 'jmp') - 82) * TUNE.leapPick) * (lbD ? 0.4 : 1) : 0;
    res.xint = pCatchable * (1 - pDrop) * (ctd ? (1 - cWinP) * pI1 : 0) + (1 - pCatchable) * (defE ? Math.min(1, pInt / Math.max(0.05, 1 - lgt(TUNE.catchBase + r.w))) : 0);
    const aq = avgEnt(g, qb), ar = avgEnt(g, e);
    if (aq) { const A2 = accOf(aq); res.xcQ = getsTo(lgt(pcL + (soft(A2[0] - 72, TUNE.accCap) - soft(acc - 72, TUNE.accCap)) * TUNE.accScale + (air >= 15 ? (A2[1] - arm) * 0.01 : 0) + (r.w < 0.4 && air >= 5 ? (A2[1] - arm) * 0.008 : 0) - (r.early || 0) * 0.95), under) * (1 - pDrop) * cWinP; }
    if (ar) { const h2 = ea(g, ar, 'hnd'), pD2 = clamp(TUNE.dropBase * Math.exp(-(h2 - 70) * 0.05) * (r.w < 0.25 ? 1.35 : 1) * (air <= 3 ? 0.6 : 1), 0.008, 0.3);
      res.xcR = getsTo(lgt(pcL + touch + (h2 - ea(g, e, 'hnd')) * 0.022 + (air >= 5 ? (radius(g, ar) - radius(g, e)) * TUNE.radCatch : 0)), deepF ? trackOdds(ar) : 0.5) * (1 - pD2) * (ctd ? lgt(0.25 + (rcOf(ar) - dfC) * 0.05 + r.w * 0.8) : 1); } }
  const tag = `${pshort(qb.p)} pass ${air >= 20 ? 'deep' : air >= 10 ? 'intermediate' : 'short'} ${r.endX < -1.5 ? 'left' : r.endX > 1.5 ? 'right' : 'middle'} to ${pshort(e.p)}`;
  const roll = rand();
  if (roll < pCatchable) {
    // drops
    if (rand() < pDrop) { Object.assign(res, { kind: 'inc', drop: true, desc: tag + ' — dropped' }); return res; }
    // contested window
    if (r.w < tight && defE) {
      res.contested = r.w < TUNE.contestLabel;
      const win = lgt(0.25 + (rcC - dfC) * 0.05 + r.w * 0.8);
      if (rand() > win) {
        if (rand() < (0.075 + soft(ea(g, pm, 'bsk') - 65, 20) * 0.002 + up * (ea(g, pm, 'jmp') - 82) * TUNE.leapPick) * (['MLB', 'WLB', 'SAM'].includes(pm.slot) ? 0.4 : 1)) return interception(g, def, res, qb, pm, airY, tag);
        Object.assign(res, { kind: 'inc', pbu: rand() < (['MLB', 'WLB', 'SAM'].includes(pm.slot) ? 0.75 : 0.3) ? null : pm, desc: tag + ` — broken up by ${pshort(pm.p)}` }); return res;
      }
    }
    // catch → yards after catch
    if (airY >= yardsToGoal) { Object.assign(res, { kind: 'comp', yds: yardsToGoal, yac: 0, desc: tag }); res.involved = [e.p]; return res; }
    // where the ball arrives: in stride, or behind him. A deep one he had to go and get costs him a step; a good tracker loses less of one
    const adjusted = roll >= pThrow - inReach(pThrow) * 0.5;
    const place = clamp((acc - 72) * TUNE.placeYac, -0.35, 0.35) + deepF * (adjusted ? -TUNE.trackStride * 1.5 + (under - 0.5) * 0.4 : TUNE.trackStride);
    const cushion = Math.max(0, Math.max(0, r.w) * 2.0 + (r.band === 'S' ? 1.0 : 0.3) + place * 2.5);
    const rest = def.filter(x => x !== defE && !x.blitz && x.depth > 0);
    const levels = [];
    const inSlot = e.slot === 'SLOT' || e.slot === 'SLOT2';
    if (defE) levels.push({ e: defE, at: airY + Math.max(0, gauss(cushion + (e.slot === 'RB' ? TUNE.rbSpace : inSlot ? TUNE.slotSpace : INLINE.has(e.slot) ? TUNE.teSpace : -TUNE.wideTight) + wideSide * TUNE.hashSpace - (airY >= 0 && airY < 10 ? TUNE.shortTight : 0), 1.2)), bonus: (r.w > 1 ? -0.3 : 0.2) - (airY >= 20 ? TUNE.deepStride : 0) - place });
    const n2 = nearestDef(rest.filter(x => x.slot === 'FS' || x.slot === 'SS' || x.slot.indexOf('LB') >= 0 || x.slot === 'MLB' || x.slot === 'WLB'), r.endX);
    if (n2 && rand() < (airY >= 15 ? TUNE.helpDeep : TUNE.helpShort)) levels.push({ e: n2, at: airY + Math.max(1, randInt(3, 8) - chaseMod(n2) * TUNE.purDeep) }); // sometimes it is one-on-one in space
    const yo = { start: airY, missGain: TUNE.yacMiss, power: TUNE.yacPower, pursuit: rest.filter(x => x.slot === 'CB' || x.slot === 'FS' || x.slot === 'SS') };
    { const am = avgEnt(g, e); if (am) { let t = 0; for (let i = 0; i < TUNE.xN; i++) t += Math.min(Math.max(airY, runToContact(g, am, levels, yo).yds), yardsToGoal) - airY; res.xYac = t / TUNE.xN; } }
    const rr = runToContact(g, e, levels, yo);
    let yds = Math.max(airY, rr.yds);
    if (oc.twoMin && r.dir === 'OUT') { yds = Math.min(yds, airY + randInt(0, 3)); res.oob = rand() < 0.75; } // the two-minute drill: catch it and get out of bounds
    else res.oob = r.dir === 'OUT' && rand() < 0.38;
    Object.assign(res, { kind: 'comp', yds, yac: yds - airY, tackler: rr.tackler, assist: rr.assist, fumble: rr.fumble, missed: rr.missed, tk: rr.tk, desc: tag });
    res.involved = [e.p, rr.tackler && rr.tackler.p];
    return res;
  }
  // off target or covered: incomplete or picked
  if (defE && rand() < pInt / Math.max(0.05, 1 - lgt(TUNE.catchBase + r.w))) return interception(g, def, res, qb, pm, airY, tag);
  if (pm && r.w < 0.4 && rand() < (['MLB', 'WLB', 'SAM'].includes(pm.slot) ? 0.06 : pm.slot === 'FS' || pm.slot === 'SS' ? 0.1 : 0.155)) res.pbu = pm;
  Object.assign(res, { kind: 'inc', desc: tag + ' — incomplete' + (res.pbu ? `, defended by ${pshort(res.pbu.p)}` : '') });
  return res;
}
function interception(g, def, res, qb, defE, airY, tag) {
  // not every interception is the man in coverage: the safety over the top takes the overthrow, the man sitting underneath takes the ball thrown past him
  { const drops = ((res.prot && res.prot.droppers) || []).filter(x => x !== defE), deep = airY >= 15;
    const pool = deep ? drops.filter(x => x.slot === 'FS' || x.slot === 'SS') : drops.filter(x => ['MLB', 'WLB', 'SAM', 'NCB', 'DIME', 'SS'].includes(x.slot));
    const nh = pool.length ? nearestDef(pool, res.route ? res.route.endX : 0) : null; if (nh && rand() < clamp(TUNE.intHelp * (deep ? 0.6 : 1) * Math.exp((modOf(nh, 'bsk') + rangeMod(nh) * 0.5) * 0.05), 0.05, 0.9)) defE = nearestDef(pool, res.route ? res.route.endX : 0) || defE; }
  const spot = clamp(g.ydl + airY, 1, 109);
  const rest = def.filter(x => x !== defE);
  let ret = 0, td = false;
  if (spot >= 100) ret = rand() < 0.15 ? randInt(5, 30) : 0; // end zone: mostly kneel
  else {
    ret = Math.round(Math.max(0, expRand(10) * (1 + (ea(g, defE, 'elu') - 50) / 100)));
    if (rand() < 0.1) ret = spot + randInt(0, 5); // takes it all the way back
  }
  Object.assign(res, { kind: 'int', intBy: defE, intSpot: spot, ret, desc: `${tag} — INTERCEPTED by ${pshort(defE.p)}` });
  res.involved = [defE.p];
  return res;
}

// ---------- screens ----------
function screen(g, off, def, oc, dc, res, qb) {
  const o = g.poss, rbScreen = oc.type === 'RBSCR';
  const tgt = rbScreen ? off.find(e => e.slot === 'RB') || off.find(e => e.slot === 'FB') : off.find(e => ['SLOT', 'Z', 'X', 'SLOT2'].includes(e.slot));
  if (!tgt) return resolvePass(g, off, def, Object.assign({}, oc, { type: 'QUICK' }), dc);
  const { rushers, droppers } = chooseRushers(g, def, dc);
  // does someone smell it out?
  const readers = rbScreen ? droppers.filter(e => ['MLB', 'WLB', 'SAM'].includes(e.slot)).slice(0, 1).concat(rushers.slice(0, 1)) : droppers.filter(e => ['CB', 'NCB', 'DIME'].includes(e.slot) && Math.sign(e.x) === Math.sign(tgt.x || 1));
  const sniffed = readers.find(e => !bites(g, e, rbScreen ? 0.9 : 0.6));
  const res2 = Object.assign(res, { target: tgt, air: rbScreen ? -randInt(1, 3) : randInt(-2, 1), ttt: 0.9, xc: 1 - TUNE.scrInc });
  const tag = `${pshort(qb.p)} ${rbScreen ? 'screen' : 'bubble screen'} to ${pshort(tgt.p)}`;
  // the easiest throw there is, but it has to be caught on the run and thrown where he can keep running
  if (rand() < clamp(TUNE.scrInc * Math.exp(-((ea(g, qb, 'sacc') - 72) * 0.6 + (ea(g, tgt, 'hnd') - 68) * 0.4) * TUNE.scrSkill), 0.015, 0.2)) { Object.assign(res2, { kind: 'inc', drop: rand() < 0.4, desc: tag + ' — incomplete' }); return res2; }
  // pressing or squatting corners blow up the bubble; aggressive rushes feed the RB screen
  if (!rbScreen && (dc.cov === 'C2' || dc.cov === 'C1' || dc.cov === 'C0') && rand() < 0.3) { const c = nearestDef(droppers, tgt.x); if (c) { const rr = runToContact(g, tgt, [{ e: c, at: res2.air + randInt(0, 2), bonus: 0.4 }], { start: res2.air }); Object.assign(res2, { kind: 'comp', yds: rr.yds, yac: rr.yds - res2.air, tackler: rr.tackler, desc: tag }); res2.involved = [tgt.p]; return res2; } }
  if (sniffed && rand() < 0.45) {
    if (rand() < 0.35) { Object.assign(res2, { kind: 'inc', pbu: sniffed, desc: tag + ' — sniffed out, incomplete' }); return res2; }
    const rr = runToContact(g, tgt, [{ e: sniffed, at: res2.air + randInt(-1, 1), bonus: 0.6 }], { start: res2.air });
    Object.assign(res2, { kind: 'comp', yds: rr.yds, yac: rr.yds - res2.air, tackler: rr.tackler, desc: tag }); res2.involved = [tgt.p]; return res2;
  }
  // the convoy: blockers out in front vs. tacklers in space
  const blockers = rbScreen ? off.filter(e => ['LG', 'C', 'RG'].includes(e.slot)) : off.filter(e => ['X', 'Z', 'Y', 'SLOT2', 'H'].includes(e.slot) && Math.sign(e.x) === Math.sign(tgt.x || 1) && e !== tgt);
  let tacklers = (rbScreen ? droppers.filter(e => !['CB'].includes(e.slot)) : droppers).filter(e => e !== sniffed).sort((a, b) => Math.abs(a.x - (tgt.x || 0)) - Math.abs(b.x - (tgt.x || 0)));
  for (const b of blockers) {
    const t0 = tacklers[0];
    if (!t0) break;
    const win = lgt(0.4 + ((rbScreen ? spaceOf(g, b) * 0.45 + ea(g, b, 'rbk') * 0.05 + ea(g, b, 'agi') * 0.3 + ea(g, b, 'spd') * 0.2 : spaceOf(g, b) * 0.5 + ea(g, b, 'str') * 0.3 + ea(g, b, 'agi') * 0.2 - 3) + bod(b).w * 1.5 * TUNE.size - (ea(g, t0, 'shed') * 0.5 + ea(g, t0, 'spd') * 0.5) - bod(t0).w * 1.0 * TUNE.size) * 0.05);
    if (rand() < win) tacklers.shift();
  }
  const lead = Math.max(1, TUNE.screenLead + (rbScreen ? 3 : 0) + (ea(g, tgt, 'bur') - 72) * TUNE.burScreen); // a screen is a race to get upfield behind the blockers before the defense turns and runs
  const levels = tacklers.slice(0, 3).map((e, i) => ({ e, at: res2.air + Math.max(1, lead + randInt(0, 3) + i * randInt(3, 6) - chaseMod(e) * TUNE.purWide) }));
  if (sniffed) levels.unshift({ e: sniffed, at: res2.air + randInt(0, 3) });
  const rr = runToContact(g, tgt, levels, { start: res2.air, pursuit: droppers.filter(e => e.slot === 'FS' || e.slot === 'CB') });
  Object.assign(res2, { kind: 'comp', yds: Math.min(rr.yds, 100 - g.ydl), yac: rr.yds - res2.air, tackler: rr.tackler, assist: rr.assist, fumble: rr.fumble, desc: tag });
  res2.involved = [tgt.p, rr.tackler && rr.tackler.p];
  return res2;
}

// ---------- trick plays (DESIGN section 77) ----------
// A pass trick is a look (a run or a screen), the ball changing hands once or twice behind the line, and one throw at the man the look
// was meant to free. It works when the man on him, and the safety over him, believe the look; it fails on the ground (an exchange
// dropped), in the backfield (the rush gets home before a slow-developing play does), or in the air (a thrower who is not a quarterback).
const TRICK_TUNE = {
  xch: { hand: 0.004, pitch: 0.012, lat: 0.015 }, run: 0.006, // an exchange on the ground: a handoff, a toss, a lateral thrown across the field
  dev: { HBP: 3.0, RVP: 3.6, DBL: 2.7, FLEA: 3.0, SFL: 3.1, QTB: 3.2, HKL: 2.1 },           // seconds before the throw
  fake: { HBP: 0.25, RVP: 0.35, DBL: 0.2, FLEA: 0.3, SFL: 0.15, QTB: 0.35, HKL: -0.6 },      // how hard the look sells (the hook is honest: the lateral is the surprise)
  open: 0, bitCov: 1.05, bitDeep: 0.6, deepHome: 0.7, rushBite: 0.9, lateral: 0.035, down: 0.15, late: 0.3,
};
const TRICK_DEPTH = { Post: 22, Go: 30, Corner: 19, Seam: 20, Sluggo: 26, Fade: 24, Comeback: 15, 'Deep cross': 18, Wheel: 22, Flat: 3, Curl: 12, Hitch: 6, Sit: 7, Stick: 6, Option: 8 };
// a back or receiver throwing: most throw like what they are, a few threw in school and still can (hidden, the same man every time)
function trickArm(p) { if (!p || !p.a) return 30; if (p.a.arm !== undefined) return p.a.arm; return Math.round(clamp(36 + hashGauss(p.id, 911, 7) * 13, 12, 74)); }
function passerOf(e) {
  if (!e || e.slot === 'QB' || (e.p && e.p.pos === 'QB')) return e;
  const arm = trickArm(e.p), a = Object.assign({}, e.p.a, { arm, sacc: arm - 4, dacc: arm - 10, tor: arm - 2, pkt: 35, proc: 40, dec: 45 });
  return Object.assign({}, e, { p: Object.assign(Object.create(e.p), { a }) }); // his own man, with a passer's numbers (stats still go to him: same id)
}
// who does what: from the playbook when it says (slot names), otherwise the staff's choice from who is on the field
function trickParts(g, off, oc) {
  const tk = trickKey(oc), on = s => s && s !== 'none' ? off.find(e => e.slot === s) || null : null, sp = oc.trick, qb = on('QB');
  if (sp) return { thr: tk === 'FLEA' || tk === 'SFL' || tk === 'HKL' ? qb : on(sp.thr), tgt: tk === 'QTB' ? qb : on(sp.tgt), via: on(sp.via), trail: on(sp.trail), jet: on(sp.jet), route: sp.route, prot: sp.prot };
  const wr = off.filter(e => ['X', 'Z', 'SLOT', 'SLOT2'].includes(e.slot)), back = on('RB') || on('FB');
  const best = (list, f) => list.filter(Boolean).map(e => [e, f(e) + gauss(0, 3)]).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || null;
  const deep = e => ea(g, e, 'spd') * 0.4 + ea(g, e, 'rte') * 0.3 + ea(g, e, 'cth') * 0.3, armOf = e => trickArm(e.p); // the staff knows who can throw it
  const elig = ex => off.filter(e => ['X', 'Z', 'SLOT', 'SLOT2', 'Y', 'H', 'Y2'].includes(e.slot) && !ex.includes(e));
  const p = {};
  if (tk === 'HBP') { p.thr = back; p.tgt = best(elig([back]), deep); }
  else if (tk === 'RVP' || tk === 'DBL') { p.thr = best(wr, armOf); p.tgt = best(elig([p.thr]), deep); }
  else if (tk === 'FLEA' || tk === 'SFL') { p.via = back; p.thr = qb; p.tgt = best(elig([]), deep); }
  else if (tk === 'QTB') { p.thr = back; p.tgt = qb; }
  else if (tk === 'HKL') { p.thr = qb; p.tgt = best(elig([]), e => ea(g, e, 'hnd') + ea(g, e, 'rte') * 0.5); const sd = p.tgt ? Math.sign(p.tgt.x || 1) : 1;
    p.trail = best(off.filter(e => e !== p.tgt && ['RB', 'SLOT', 'SLOT2', 'Z', 'X', 'H', 'Y'].includes(e.slot) && (e.slot === 'RB' || Math.sign(e.x || 1) === sd)), e => ea(g, e, 'spd')); }
  p.route = !p.tgt ? null : tk === 'HKL' ? pick(['Curl', 'Hitch', 'Comeback', 'Sit']) : tk === 'QTB' ? pick(['Wheel', 'Flat', 'Seam']) : ['Y', 'H', 'Y2'].includes(p.tgt.slot) ? pick(['Seam', 'Corner', 'Post']) : pick(['Post', 'Go', 'Corner', 'Sluggo']);
  return p;
}
function trickPass(g, off, def, oc, dc, res, qb) {
  const tk = trickKey(oc), name = (TRICK[tk] || {}).n || 'trick play', P0 = trickParts(g, off, oc);
  const thrE = P0.thr || qb, tgtE = P0.tgt;
  if (!tgtE || !thrE || thrE === tgtE) return resolvePass(g, off, def, Object.assign({}, oc, { type: 'DEEP', gadget: null, trick: null }), dc); // nobody to run it with: it is a shot play
  const passer = passerOf(thrE);
  res.qb = passer; res.trick = tk;
  // who stays in: on the run looks the back and the tight end block (unless they are in the trick); max protect keeps one more
  const used = new Set([thrE, tgtE, P0.via, P0.trail, P0.jet].filter(Boolean)), look = tk === 'DBL' || tk === 'SFL' || tk === 'HKL' ? 'pass' : 'run';
  let keep = off.filter(e => !used.has(e) && (e.slot === 'OL6' || e.slot === 'FB' || (e.slot === 'Y' && !e.flex) || (e.slot === 'RB' && look === 'run')));
  if (P0.prot === 'p:max' || P0.prot === 'p:six') { const more = off.filter(e => !used.has(e) && !keep.includes(e) && ['H', 'Y2', 'RB', 'Y'].includes(e.slot)).slice(0, P0.prot === 'p:max' ? 2 : 1); keep = keep.concat(more); }
  const prot = passProtection(g, off, def, oc, dc, keep), fake = TRICK_TUNE.fake[tk];
  // rushers who chase the look give him time; the trick itself takes time
  if (tk !== 'HKL') for (const a of prot.rushers.slice(0, 3)) if (bites(g, a.e, fake, look)) a.t += TRICK_TUNE.rushBite;
  prot.rushers.sort((a, b) => a.t - b.t);
  const tPress = prot.rushers.length ? prot.rushers[0].t : 9, rusher = prot.rushers[0];
  res.prot = prot; res.rushers = prot.rushers.filter(a => a.t < TRICK_TUNE.dev[tk] + 0.3);
  // every exchange can go on the ground
  const xch = { HBP: [['pitch', thrE]], RVP: [['hand', P0.jet || off.find(e => e.slot === 'RB') || thrE], ['hand', thrE]], DBL: [['lat', thrE]], FLEA: [['hand', P0.via || thrE], ['pitch', qb]],
    SFL: [['lat', P0.via || thrE], ['lat', qb]], QTB: [['pitch', thrE]], HKL: [] }[tk] || [];
  for (const [k, who] of xch) if (who && rand() < TRICK_TUNE.xch[k] * clamp(1 + (65 - ea(g, who, 'hnd')) * 0.03, 0.5, 2.2)) {
    const near = nearestDef(def, who.x || 0);
    Object.assign(res, { kind: 'run', carrier: who, yds: -randInt(2, 9), fumble: true, tackler: near, desc: `${pshort(who.p)} drops the ${k === 'hand' ? 'handoff' : k === 'pitch' ? 'toss' : 'lateral'} on a ${name}` });
    res.involved = [who.p, near && near.p]; return res;
  }
  // the coverage: the man on the target and the safety over him, and whether they believe the look
  const droppers = prot.droppers, man = dc.cov === 'C1' || dc.cov === 'C0' || dc.cov === 'C2M';
  const route = P0.route || 'Post', depth = TRICK_DEPTH[route] || 18, band = depth >= 18 ? 'D' : depth >= 9 ? 'I' : 'S', sx = Math.sign(tgtE.x || 1);
  const endX = clamp((tgtE.x || 0) + (['Corner', 'Wheel', 'Fade', 'Flat', 'Comeback'].includes(route) ? sx * 2 : ['Post', 'Deep cross'].includes(route) ? -sx * 2 : 0), -4.5, 4.5);
  const covE = nearestDef(droppers.filter(e => e.slot !== 'FS' && e.slot !== 'SS' || band === 'S'), tgtE.x || 0) || nearestDef(droppers, endX);
  const deepS = nearestDef(droppers.filter(e => e.slot === 'FS' || e.slot === 'SS'), endX);
  const runN = g.runY ? g.runY[g.poss][1] : 0, paCred = look === 'run' ? (g.runCred[g.poss] - 4.2) * 0.25 * Math.min(1, runN / 10) : 0;
  const bitCov = !!covE && tk !== 'HKL' && bites(g, covE, fake + (man ? -0.5 : 0) + paCred);
  const bitDeep = !!deepS && band === 'D' && tk !== 'HKL' && bites(g, deepS, fake - 0.15 + paCred);
  const sep = (ea(g, tgtE, 'rte') - 70) * 0.012 + (ea(g, tgtE, 'spd') - (covE ? ea(g, covE, 'spd') : 70)) * 0.02;
  let w = TRICK_TUNE.open + sep + (bitCov ? TRICK_TUNE.bitCov : -0.15) + (band === 'D' ? (bitDeep ? TRICK_TUNE.bitDeep : -TRICK_TUNE.deepHome) : 0) + gauss(0, 0.45) - g.key * 0.35;
  if (tk === 'HKL') w = 0.15 + (ea(g, tgtE, 'rte') - 70) * 0.02 + (band === 'S' ? 0.25 : 0) + (man ? -0.2 : 0) + gauss(0, 0.45); // an honest hook: open as often as a curl is
  if (tk === 'QTB') w += 0.3; // nobody is covering the quarterback
  // the rush: a slow-developing play against men who did not chase the look
  const tDev = TRICK_TUNE.dev[tk] + (oc.form === 'UC' ? 0.15 : 0);
  let hurry = false;
  if (rusher && tPress < tDev) {
    const evade = ea(g, passer, 'agi') * 0.5 + ea(g, passer, 'spd') * 0.5 - (rushQ(g, rusher.e) * 0.5 + ea(g, rusher.e, 'bur') * 0.5);
    if (rand() < clamp(TRICK_TUNE.down + (tDev - tPress) * TRICK_TUNE.late - evade * 0.01 + (rusher.free ? 0.2 : 0), 0.05, 0.75)) {
      const loss = randInt(3, 11), sk = rusher.e;
      if (thrE === qb) Object.assign(res, { kind: 'sack', yds: -loss, sacker: sk, desc: `${pshort(qb.p)} sacked by ${pshort(sk.p)} on a ${name}`, fumble: rand() < 0.1 });
      else Object.assign(res, { kind: 'run', carrier: thrE, yds: -loss, tackler: sk, desc: `${pshort(thrE.p)} run down behind the line on a ${name}`, fumble: rand() < 0.06 });
      res.involved = [thrE.p, sk.p]; return res;
    }
    hurry = true;
  }
  // the throw: one man, and the coverage on him is whoever did not bite
  const r = { e: tgtE, def: bitCov ? (band === 'D' && !bitDeep ? deepS : null) : covE, band, dir: ['Corner', 'Wheel', 'Fade', 'Flat', 'Comeback'].includes(route) ? 'OUT' : 'IN',
    depth, tb: tDev, role: 1, endX, w, w0: w, wPre: w, pw: w, hb: null, ha: 0, sx: 0, dx: 0 };
  res.ttt = tDev; res.routes = [r];
  const onRun = tk === 'HBP' || tk === 'RVP' || tk === 'QTB';
  const out = throwBall(g, off, def, oc, dc, res, passer, r, hurry, onRun, true);
  // hook and lateral: the catch, and at once the pitch to the man running past him
  if (tk === 'HKL' && out.kind === 'comp' && !out.fumble && P0.trail && out.yds < 100 - g.ydl) {
    const tr = P0.trail, at = out.air;
    if (rand() < TRICK_TUNE.lateral * clamp(1 + (65 - ea(g, tr, 'hnd')) * 0.03, 0.5, 2)) { Object.assign(out, { yds: at, yac: 0, fumble: true, tackler: covE, desc: out.desc + ' — the lateral is on the ground' }); return out; }
    const levels = [];
    if (covE && !bites(g, covE, -0.2)) levels.push({ e: covE, at: at + randInt(0, 2), bonus: 0.3 }); // he saw the trailer coming (most do: the tackler is right there)
    if (deepS) levels.push({ e: deepS, at: at + randInt(6, 14) });
    const rr = runToContact(g, tr, levels, { start: at, pursuit: def.filter(e => e.slot === 'CB' || e.slot === 'FS' || e.slot === 'SS') });
    const yds = Math.min(Math.max(at, rr.yds), 100 - g.ydl);
    Object.assign(out, { yds, yac: yds - at, tackler: rr.tackler, assist: rr.assist, fumble: rr.fumble, missed: rr.missed, tk: rr.tk, lateral: tr, desc: out.desc + `, lateral to ${pshort(tr.p)}` });
    out.involved = [tgtE.p, tr.p, rr.tackler && rr.tackler.p];
  }
  return out;
}

// ---------- hail mary ----------
function hailMary(g, off, def) {
  const qb = off.find(e => e.slot === 'QB');
  const range = 48 + (ea(g, qb, 'arm') - 70) * 0.6;
  const toGoal = 100 - g.ydl;
  const res = { kind: 'pass', qb, hail: true };
  const recs = off.filter(e => ['X', 'Z', 'SLOT', 'Y', 'SLOT2'].includes(e.slot));
  const tgt = recs.sort((a, b) => (ea(g, b, 'cth') + radius(g, b) * 4) - (ea(g, a, 'cth') + radius(g, a) * 4))[0];
  const dbs = def.filter(e => ['CB', 'FS', 'SS', 'NCB', 'DIME'].includes(e.slot));
  const db = dbs.sort((a, b) => (ea(g, b, 'bsk') + radius(g, b) * 4) - (ea(g, a, 'bsk') + radius(g, a) * 4))[0];
  res.target = tgt; res.air = toGoal;
  if (toGoal > range + 5 || !tgt) { Object.assign(res, { kind: 'inc', desc: `${pshort(qb.p)} heaves it — falls short` }); return res; }
  const jump = (ea(g, tgt, 'cth') * 0.6 + radius(g, tgt) * TUNE.radius + TUNE.catchPt) - (ea(g, db, 'bsk') * 0.6 + radius(g, db) * TUNE.radius + TUNE.catchPtD); // a jump ball is decided in the air
  const r = rand();
  if (r < lgt(-2.6 + jump * 0.04)) { Object.assign(res, { kind: 'comp', yds: toGoal, yac: 0, desc: `${pshort(qb.p)} HAIL MARY to ${pshort(tgt.p)}` }); return res; }
  if (r < lgt(-2.6 + jump * 0.04) + 0.17) return interception(g, def, res, qb, db, toGoal, `${pshort(qb.p)} Hail Mary`);
  Object.assign(res, { kind: 'inc', pbu: db, desc: `${pshort(qb.p)} Hail Mary — knocked down` });
  return res;
}
