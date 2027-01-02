// =====================================================================
//  THE DEPTH CHART
//  One position at a time. Pick it from the menu; on the left your order there, on the right every man on the team, best fit
//  first. Drag a name from the right onto the left to put him where you want him, drag within the left to reorder, drag him
//  off (or ×) to take him out; click a name for his card. Under the chart, a field shows who lines up where in any look your
//  coach uses; click a man on it to go to that position. With "Formation sub" on, a man you drag in plays the position in that
//  look only. Everything else about a depth chart sits behind "More": the practice order, the next man's share, the green dot, the
//  emergency quarterback, and handing the side back to the staff.
// =====================================================================
function dkGreenDot(t) {
  const pool = dotPool(t.id).sort((a, b) => dotScore(b) - dotScore(a)).slice(0, 12), cur = greenDot(t.id);
  return `<label class="rs-vl" title="The linebacker who gets the call from the sideline and makes the checks at the line. What he sees, how well he knows the system and whether the others listen all count."><span>Green dot</span><select data-change="dotSet">${t.dot === undefined ? '<option value="">Staff pick</option>' : ''}${pool.map(p => `<option value="${p.id}" ${t.dot !== undefined && cur && cur.id === p.id ? 'selected' : ''}>${esc(pshort(p))}${t.dot === undefined && cur && cur.id === p.id ? ' (staff)' : ''}</option>`).join('')}</select></label>`;
}
function dkEQB(t) {
  const sq = psOf(t.id).filter(p => p.pos === 'QB' && p.a).sort((a, b) => b.ovr - a.ovr), pool = [...sq, ...rosterOf(t.id).filter(p => p.pos !== 'QB' && !['OL', 'DL', 'K', 'P'].includes(p.pos) && p.a).sort((a, b) => emergencyScore(b) - emergencyScore(a)).slice(0, 12)];
  const cur = t.eqb !== undefined ? pool.find(p => p.id === t.eqb) : emergencySquadQB(t.id) || emergencyPasser(t.id);
  return `<label class="rs-vl" title="If every quarterback on the 53 is hurt during a game, he takes the snaps. A practice squad quarterback is brought up for the rest of that game (it does not use one of his elevations)."><span>Emergency QB</span><select data-change="eqbSet">${t.eqb === undefined ? '<option value="">Staff pick</option>' : ''}${pool.map(p => `<option value="${p.id}" ${t.eqb !== undefined && cur && cur.id === p.id ? 'selected' : ''}>${esc(pshort(p))} · ${p.tid === -3 ? 'QB, squad' : esc(p.lbl)}${t.eqb === undefined && cur && cur.id === p.id ? ' (staff)' : ''}</option>`).join('')}</select></label>`;
}
const depthPage = (() => {
  const UNITS = [['off', 'Offense'], ['def', 'Defense'], ['st', 'Special teams']];
  const SIDE = { off: 'the offense', def: 'the defense', st: 'special teams' };
  // jobs for one down or one grouping: a man can hold one of these and a regular job too
  const EXTRA = new Set(['RB3D', 'RBSY', 'Y3D', 'RUSHE', 'RUSHI', 'WLBP', 'NCBP', 'FB', 'SLOT2', 'Y2', 'OL6']);
  const BASE_ONLY = new Set(['WE', 'NOSE', 'T3', 'SE', 'WOLB', 'SOLB', 'SAM']), SUB_ONLY = new Set(['WEDGE', 'DT', 'SEDGE', 'NCB', 'DIME']);
  const AT_NAME = { MLB: 'Mike', WLB: 'Will', SAM: 'Sam', X: 'X', Z: 'Z', SLOT: 'slot', Y: 'tight end', H: 'move tight end', T3: '3-tech', WOLB: 'weak OLB', SOLB: 'strong OLB' };
  const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const prac = () => ui.scMode === 'prac';
  const unitOf = k => Object.keys(DC_GROUPS).find(u => DC_GROUPS[u].some(g => g[1].includes(k)));

  // ---------- what the page knows ----------
  // the positions your system uses, in their groups
  function groupsOf(unit) {
    const J = unit === 'def' ? defJobs(T(state.userTid)) : null;
    return DC_GROUPS[unit].map(([title, ks]) => [title, ks.filter(k => (!J || J.n[k] || EXTRA.has(k)) && (!prac() || REP_JOB[k]))]).filter(g => g[1].length);
  }
  const allJobs = () => UNITS.flatMap(([u]) => groupsOf(u).flatMap(g => g[1]));
  function ctx() {
    const jobs = allJobs(); if (!jobs.includes(ui.dcJob)) ui.dcJob = jobs[0];
    const job = ui.dcJob; ui.dchTab = unitOf(job);
    const u = state.userTid, t = T(u), cg = ensureChart(u); refreshChart(u);
    const p = prac(), c = p ? pracChart(u) : cg, tab = unitOf(job), J = tab === 'def' ? defJobs(t) : null;
    const need = k => p && REP_JOB[k] ? REP_JOB[k][3] : J ? (J.n[k] || (k === 'RUSHE' || k === 'RUSHI' ? 2 : 1)) : ST_UNIT[k] ? 10 : 1; // how many men play the job at once
    const listOf = k => (c.lists[k] || []).map(id => P(id)).filter(q => q && q.tid === u), list = listOf(job), at = {};
    for (const k of groupsOf(tab).flatMap(g => g[1])) if (!EXTRA.has(k) && !ST_UNIT[k]) listOf(k).slice(0, need(k)).forEach(q => (at[q.id] = at[q.id] || []).push(k));
    const max = p ? Math.max(list.length + 1, 3 * need(job)) : chartMax(job, u);
    const x = { u, t, c, tab, job, list, at, max, n: need(job), prac: p, auto: !p && !!c.auto[tab], ro: rosterOf(u).filter(q => q.a), probs: p ? [] : chartProblems(u), starters: chartStarters(u) };
    x.look = canSub(x) ? fieldLook(x) : null; if (x.look && ui.d2Sub) subView(x);
    return x;
  }
  // ---------- formation subs: with the switch on, the list is who plays this position in the look on the field ----------
  const canSub = x => x.tab !== 'st' && !x.prac && !state.settings.autoUser;
  function subView(x) {
    const { L, down } = x.look, vid = L.id, rows = dcLayout(x.t, x.tab, vid, down).filter(b => isHere(b, x.job)), who = dcLineup(x.u, x.tab, vid, down), keys = rows.map(b => subKeyAt(x.t, x.tab, vid, down, b));
    // who would be there by your order alone
    const ov = x.c.ov, reg = keys.some(Boolean) ? lineupWithout(x.u, x.tab, vid, down, keys.filter(Boolean)) : who;
    const spots = rows.map((b, i) => ({ name: b.name, p: who[b.name], key: keys[i], man: keys[i] ? P(ov[keys[i]]) : null, was: reg[b.name] })).filter(s => s.p && s.p.a);
    if (!spots.length) return;
    x.sub = { L, down, spots }; x.list = [...spots.map(s => s.p), ...x.list.filter(p => !spots.some(s => s.p === p))]; x.n = x.max = spots.length;
  }
  // who suits the job, best first: the staff's own ranking, so a man from another room sits below the men who really play it.
  // The other side of the ball comes after everyone on this side; whoever cannot play here at all comes last
  function suited(x) {
    const k = x.job, u = x.u, L = youthLeanOf(u), side = CHART_SPOT[k] ? SPOTS[CHART_SPOT[k]].side : null;
    const rank = p => chartBlocked(u, k, p.id) ? 2 : away(p, k, side) ? 1 : 0, val = p => ST_UNIT[k] || k === 'KR' || k === 'PRET' ? jobValue(p, k) : staffRead(p, u, k, L);
    return x.ro.map(p => [p, rank(p), val(p)]).sort((a, b) => a[1] - b[1] || b[2] - a[2]).map(e => e[0]);
  }
  const away = (p, k, side) => jobSide(k) !== 'st' && SPOTS[p.spot].side !== (side || SPOTS[CHART_SPOT[k]].side);
  // how good the staff thinks he would be at this job: a word and its color
  function level(p, k) {
    if (away(p, k) || chartBlocked(state.userTid, k, p.id)) return ['', ''];
    const t = jobTier(p, k); if (t) return [t, TIER_CLS[t]];
    if (ST_UNIT[k]) { const w = stWord(p, k); return !w ? ['', ''] : w[0].startsWith('Core') ? ['Core', 'pt-allpro'] : w[0].startsWith('Helps') ? ['Helps', 'pt-starter'] : w[0].startsWith('Can') ? ['Can fill in', 'pt-rot'] : ['Low value', 'pt-low']; }
    if ((k === 'K' || k === 'P') && p.pos === k) { const w = tierOf(p); return [w, TIER_CLS[w]]; }
    return ['', ''];
  }
  // the few things worth knowing before you put him here
  function notes(x, p, one) { // on a card, only the one that matters most
    const k = x.job, out = [];
    if (p.injury) out.push(['bad', `Out ${p.injury.weeks} wk`]);
    if (!x.prac && dcSat(p)) out.push(['bad', 'Sitting', p.id]);
    if (jobSide(k) !== 'st') { const c = comfortLabel(jobComfort(p, k)); if (c === 'Decent') out.push(['warn', 'Learning it']); else if (c === 'Raw') out.push(['warn', 'Raw here']); else if (c === 'Unfamiliar') out.push(['mute', 'Never played it']); }
    const el = EXTRA.has(k) || x.tab === 'st' ? null : (x.at[p.id] || []).find(a => a !== k && !(BASE_ONLY.has(a) && SUB_ONLY.has(k)) && !(SUB_ONLY.has(a) && BASE_ONLY.has(k)));
    if (el) out.push(['at', `Starts at ${AT_NAME[el] || jobLabel(el).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}`]);
    if (one) out.splice(1); if (one && out[0]) out[0][1] = out[0][1].replace('Starts at', 'Also');
    return out.map(([c, t, sat]) => `<i class="${c}">${esc(t)}${sat !== undefined ? ` <button class="d2-play" data-action="dcSit" data-pid="${sat}" title="He takes no snaps anywhere while he sits">Play him</button>` : ''}</i>`).join('');
  }

  // ---------- drawing it ----------
  const posOf = p => p.lbl === 'Outside WR' ? 'X/Z' : p.lbl;
  const MENU_NAME = { RBSY: 'Short-yardage back', Y2: 'Third tight end' }, GROUP_NAME = { 'Coverage and return units': 'Units' };
  const GRIP = '<span class="d2-grip" aria-hidden="true"></span>';
  const nameBtn = p => `<button class="d2-nm" data-action="player" data-pid="${p.id}" title="Open his card">${esc(pname(p))}</button>`;
  const bioHTML = p => `<span class="d2-bio" title="Age, height and weight"><u>Age </u>${p.age}<s></s>${esc(fmtHeight(p.m.ht))}<s></s>${p.m.wt}<u> lb</u></span>`;
  const SWAP = '<svg class="d2-swap" viewBox="0 0 16 12" aria-hidden="true"><path d="M1 3.5h12M10 .8l3 2.7-3 2.7M15 8.5H3M6 5.8L3 8.5l3 2.7"/></svg>';
  function chartRow(x, p, i) {
    const [w, c] = level(p, x.job), s = x.sub ? x.sub.spots[i] : null, sub = s && s.key && s.man === p && s.was !== p, out = s && s.key && s.man !== p && s.man;
    const note = sub ? s.was && s.was !== p && s.was.a ? `<i class="in">In for ${esc(s.was.last)}</i>` : '' : out ? `<i class="bad">${esc(s.man.last)} is out</i>` : notes(x, p, true);
    return `<div class="d2-row ${sub ? 'sub' : ''} ${x.sub && !s ? 'rest' : ''} ${pname(p).length > 15 ? 'long' : ''} ${pname(p).length > 18 ? 'xl' : ''} ${i < x.n ? 'start' : ''} ${p.injury ? 'hurt' : ''}" data-d2="chart" data-pid="${p.id}" data-i="${i}">
      <span class="d2-n"${sub ? ' title="Plays here in this look only"' : ''}>${sub ? SWAP : i + 1}</span><span class="d2-who"><span class="d2-l1">${nameBtn(p)}<span class="d2-sub"><b>${esc(posOf(p))}</b>${w ? `<em class="d2-lv ${c}">${w}</em>` : ''}${note}</span></span>
        <span class="d2-l2">${bioHTML(p)}${vitalsHTML(p, x.starters)}</span></span>
      <span class="d2-sk">${star10HTML(p, x.tab === 'st' ? uOvr(p) : jobValue(p, x.job))}<span class="sks">${topSkills(p, !!ST_UNIT[x.job]).map(skillChip).join('')}</span></span>
      ${x.sub && !(sub || out) ? '' : `<button class="d2-x" data-action="d2Off" data-i="${i}" title="${x.sub ? 'Back to your order' : 'Take him off the chart'}" aria-label="${x.sub ? 'End this sub' : `Take ${esc(pname(p))} off`}">×</button>`}</div>`;
  }
  function poolRow(x, p) {
    const i = x.list.indexOf(p), [w, c] = level(p, x.job), off = chartBlocked(x.u, x.job, p.id);
    return `<div class="d2-man ${i >= 0 ? 'in' : ''} ${off ? 'no' : ''}" data-d2="pool" data-pid="${p.id}">
      ${i >= 0 ? `<span class="d2-n ${i < x.n ? 'start' : ''}" title="${ord(i + 1)} on your chart">${i + 1}</span>` : GRIP}
      ${nameBtn(p)}<span class="d2-pos">${esc(posOf(p))}</span><span class="d2-sub">${notes(x, p)}</span><span class="d2-lv ${c}">${w}</span></div>`;
  }
  // ---------- the field: the eleven who would line up in one of your coach's looks, the position on screen filled in ----------
  // The looks are the ones he really uses, his favorites first. A job for one down is drawn on that down.
  const ON_DOWN = { RB3D: 'pass', Y3D: 'pass', RUSHE: 'pass', RUSHI: 'pass', WLBP: 'pass', NCBP: 'pass', RBSY: 'short' }, DOWN_NAME = { pass: 'Passing down', short: 'Short yardage' };
  const STANDS_AT = { RB3D: 'RB', RBSY: 'RB', Y3D: 'Y' }; // where he lines up when nobody holds the one-down job
  function fieldLooks(t, tab) {
    if (tab === 'def') return defLookList(t).map(L => ({ id: L.id, pkg: L.pkg, name: L.pkg === 'BASE' ? `${L.front} ${L.label}` : L.group === 'Nickel' ? `Nickel ${L.label}` : L.label }));
    return dcViews(t, 'off').flatMap(v => formShares(t, v.id).map(([fm]) => ({ id: v.id + '|' + fm, pers: v.id, fm, name: v.id === 'JUMBO' ? 'Jumbo' : `${v.id} ${fm}` })));
  }
  // who stands where in a look: [{ key, name, l, x, y, p }], y yards up the page from the ball. Depth is squeezed so the deep men and the backs fit
  function fieldMen(x, L, down) {
    const t = x.t, tab = x.tab, who = dcLineup(x.u, tab, L.id, down), rows = dcLayout(t, tab, L.id, down), keys = rows.map(b => subKeyAt(t, tab, L.id, down, b)), reg = keys.some(Boolean) ? lineupWithout(x.u, tab, L.id, down, keys.filter(Boolean)) : who;
    const extra = b => ({ key: b.key, passKey: b.passKey, name: b.name, p: who[b.name], sub: !!keys[rows.indexOf(b)] && who[b.name] !== reg[b.name] });
    const wide = v => Math.abs(v) <= 7 ? v : Math.sign(v) * (7 + (Math.abs(v) - 7) * 0.62);
    if (tab === 'off') { const A = pbAlign(L.pers, L.fm, formSnap(L.pers, L.fm));
      const men = rows.map(b => { const a = A[b.name], back = ['qb', 'bk'].includes(a.kind); return { ...extra(b), l: SKILL_LBL[b.name] || b.name.slice(-1), x: wide(a.x), y: a.y < -3 ? -3 + (a.y + 3) * 0.78 : a.y, at: back ? (a.x < 0 ? 'left' : 'right') : a.y === PB.ol ? 'up' : 'down' }; });
      // backs in a line behind the quarterback do not touch, and two receivers side by side keep their names apart
      men.filter(m => m.at === 'right').sort((a, b) => b.y - a.y).forEach((m, i, q) => { const o = q[i - 1]; if (!o || Math.abs(m.x - o.x) > 2.5) return; if (o.y - m.y > 0.5) m.y = Math.min(m.y, o.y - 2.05); else q.find(a => a.name === 'QB').at = 'down'; });
      for (const s of [-1, 1]) men.filter(m => m.at === 'down' && m.x * s > 0).sort((a, b) => (a.x - b.x) * s).forEach((m, i, q) => { if (i && Math.abs(m.x - q[i - 1].x) < 4.8) m.hi = !q[i - 1].hi; });
      return men; }
    const men = rows.map(b => { const w = /^(CB|NCB|DIME|BIGN)/.test(b.name) || ['CB', 'NCB', 'DIME', 'BIGN'].includes(b.type), saf = /^(FS|SS)/.test(b.name), d = saf ? Math.max(b.depth || 0, 7) : b.depth || 0;
      return { ...extra(b), l: PB_DL[b.name] || b.name[0], x: wide(w ? wideX(b.x || 0) : (b.x || 0) * PB.line), y: d === 0 ? 1.15 : d <= 6 ? Math.max(d, 5.1) : Math.min(9.6, 8.2 + Math.max(0, d - 8) * 0.36), at: d > 6 && !w ? ((b.x || 0) < 0 ? 'left' : 'right') : 'up', lb: !w && d > 0 && d <= 6 }; });
    const lb = men.filter(m => m.lb).sort((a, b) => a.x - b.x); if (lb.length > 1) { for (const [m, s, at] of [[lb[0], -1, 'left'], [lb[lb.length - 1], 1, 'right']]) if (!men.some(o => o !== m && (o.x - m.x) * s > 0 && (o.x - m.x) * s < 5.8 && Math.abs(o.y - m.y) < 1.5)) m.at = at; } // linebackers stand close: the outside two have their names beside them
    for (const m of lb) if (isHere(m, x.job)) m.at = 'up'; // the one on screen has the room above him
    return men;
  }
  const isHere = (m, job) => m.key === job || m.name === STANDS_AT[job] || m.passKey === job;
  // the look on the field: the one you picked if this position plays in it, or your coach's favorite that has it. Only those are offered
  function fieldLook(x) {
    const down = ON_DOWN[x.job], every = fieldLooks(x.t, x.tab), all = every.filter(l => !(down && l.pkg && l.pkg !== 'NICKEL' && l.pkg !== 'DIME') && dcLayout(x.t, x.tab, l.id, down).some(b => isHere(b, x.job))), cur = (ui.d2Look || {})[x.tab];
    const looks = all.length ? all : every; return { all: looks, down, L: looks.find(l => l.id === cur) || looks[0] };
  }
  // the turf, in yards from the ball at the 25: stripes and lines every five, a mark every yard on the hashes and the sidelines, the numbers
  const TURF = (() => {
    const HX = 3.85, SX = 19.6, NX = 16.1; let st = '', ln = '', hs = '', no = '';
    for (let y = -20; y < 20; y += 5) { if ((y / 5) % 2) st += `<rect x="-60" y="${y}" width="120" height="5"/>`; ln += `M${-SX} ${y}H${SX}`; }
    for (let y = -20; y < 20; y++) for (const s of [-1, 1]) hs += y % 5 ? `M${s * HX - 0.4} ${y}h.8M${s * (SX - 0.9)} ${y}h.8` : `M${s * HX} ${y - 0.4}v.8`;
    for (const [y, n] of [[-15, 40], [-5, 30], [5, 20], [15, 10]]) for (const s of [-1, 1]) no += `<g transform="translate(${s * NX} ${y}) rotate(${s * -90})"><text transform="translate(-.78 .72) scale(.8 1)">${n / 10}</text><text transform="translate(.78 .72) scale(.8 1)">0</text><path d="M${-s * 1.75} -.2l${-s * 0.62} .2l${s * 0.62} .2z"/></g>`;
    return `<g class="tf-st">${st}</g><path class="tf-l" d="${ln}"/><path class="tf-h" d="${hs}"/><g class="tf-n">${no}</g><rect class="tf-s" x="${-SX - 1.2}" y="-20" width="1.2" height="40"/><rect class="tf-s" x="${SX}" y="-20" width="1.2" height="40"/>`;
  })();
  // a man: a disc of the club's leather in a steel rim, as on the staff page; the position on screen has the bright rim
  const disc = (l, on) => `<circle class="d2-sh" cx=".1" cy=".2" r="1.22" fill="url(#d2sh)"/>${on ? '<circle r="1.5" fill="url(#d2glow)"/>' : ''}<circle class="d2-rim" r=".95" fill="url(#${on ? 'd2rimon' : 'd2rim'})"/><circle class="d2-disc" r="${on ? 0.8 : 0.83}" fill="url(#d2disc)"/><circle class="d2-stitch" r=".68"/><text y=".33">${l}</text>`;
  function fieldHTML(x) {
    if (x.tab === 'st' || x.prac) return ''; // the kicking units have no drawing, and the practice order is not a lineup
    const { all, down, L } = x.look || fieldLook(x), i = all.indexOf(L), hide = !!ui.d2NoField, jobs = new Set(allJobs());
    const subbed = l => dcLayout(x.t, x.tab, l.id, down).some(b => isHere(b, x.job) && subKeyAt(x.t, x.tab, l.id, down, b));
    const step = d => `<button data-action="d2Look" data-key="${esc(all[(i + d + all.length) % all.length].id)}" aria-label="${d < 0 ? 'Previous' : 'Next'} look">${d < 0 ? '‹' : '›'}</button>`;
    const bar = `<div class="d2-bar"><div class="d2-looks">${step(-1)}<select data-change="d2Look" aria-label="The look on the field">${all.map(l => `<option value="${esc(l.id)}" ${l === L ? 'selected' : ''}>${esc(l.name)}${subbed(l) ? ' ⇄' : ''}</option>`).join('')}</select>${step(1)}</div>${down ? `<span class="d2-down">${DOWN_NAME[down]}</span>` : ''}<button class="d2-fold" data-action="d2Field">${hide ? 'Show field' : 'Hide'}</button></div>`;
    if (hide) return `<div class="d2-field shut">${bar}</div>`;
    const men = fieldMen(x, L, down), n = v => Math.round(v * 100) / 100;
    // neighbours on the line take turns: every other name a row away
    const front = men.filter(m => m.at === 'up' && Math.abs(m.y) < 1.3).sort((a, b) => a.x - b.x), even = front.reduce((v, m, j) => v + (isHere(m, x.job) ? (j % 2 ? -1 : 1) : 0), 0) >= 0; // (the man on screen keeps the near row)
    front.forEach((m, j) => { m.hi = (j % 2 === 1) === even; });
    const man = m => { const p = m.p && m.p.a ? m.p : null, X = m.x, Y = -m.y, on = isHere(m, x.job), k = jobs.has(m.key) ? m.key : null, last = p ? (p.last.length > 11 ? p.last.slice(0, 10) + '.' : p.last) : 'Nobody';
      const [tx, ty, an] = m.at === 'left' ? [X - 1.35, Y + 0.33, 'end'] : m.at === 'right' ? [X + 1.35, Y + 0.33, 'start'] : m.at === 'down' ? [X, Y + 2.05 + (m.hi ? 0.98 : 0), 'middle'] : [X, Y - 1.3 - (m.hi ? 1.04 : 0), 'middle'];
      return `<g class="d2-m ${on ? 'on' : ''}"><g transform="translate(${n(X)} ${n(Y)})${on ? ' scale(1.12)' : ''}" ${k ? `class="hit" data-action="d2Job" data-key="${k}"` : ''}><title>${esc((p ? pname(p) + ', ' : '') + jobLabel(m.key))}${m.sub ? ', this look only' : ''}${k && !on ? ': open this position' : ''}</title>${disc(m.l || '', on)}${m.sub ? '<g class="sb" transform="translate(.74 -.72) scale(.92)"><circle r=".46"/><path d="M-.25-.12H.22M.08-.27L.24-.12L.08 .03M.25 .14H-.22M-.08-.01L-.24 .14L-.08 .29"/></g>' : ''}</g>`
        + `<text class="nm${last.length > 8 && (on || front.includes(m)) ? ' sm' : ''}${p ? '' : ' no'}" x="${n(tx)}" y="${n(ty)}" style="text-anchor:${an}" ${p ? `data-action="player" data-pid="${p.id}"` : ''}>${esc(last)}</text></g>`; };
    const top = x.tab === 'off' ? 3.1 : 10.9, H = x.tab === 'off' ? 11.2 : 12.8, them = x.tab === 'def' ? [-4, -2, 0, 2, 4, 6].map(v => `<circle class="gh" cx="${v}" cy="1.15" r=".6"/>`).join('') : '';
    men.sort((a, b) => isHere(a, x.job) - isHere(b, x.job)); // the position on screen is drawn last, over the others
    return `<div class="d2-field">${bar}<div class="d2-turf"><svg class="tf" viewBox="-17.5 ${-top} 35 ${H}" aria-hidden="true">${TURF}</svg><svg class="tm" viewBox="-17.5 ${-top} 35 ${H}" role="group" aria-label="${esc(L.name)}: who lines up where"><defs><radialGradient id="d2sh"><stop offset=".6" stop-opacity=".55"/><stop offset="1" stop-opacity="0"/></radialGradient><radialGradient id="d2glow"><stop offset=".6" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="d2rim" x2=".8" y2="1"><stop stop-color="#eef1f3"/><stop offset=".3" stop-color="#a3abb2"/><stop offset=".5" stop-color="#dfe3e6"/><stop offset=".78" stop-color="#6b737b"/><stop offset="1" stop-color="#b4bbc1"/></linearGradient><linearGradient id="d2rimon" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset=".75" stop-color="#eceff1"/><stop offset="1" stop-color="#cfd5da"/></linearGradient><radialGradient id="d2disc" cx=".36" cy=".28" r=".8"><stop style="stop-color:color-mix(in srgb, var(--tc) 68%, #fff)"/><stop offset=".46" style="stop-color:color-mix(in srgb, var(--tc) 88%, #5a554f)"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--tc) 64%, #000)"/></radialGradient></defs>${them}<g class="ball"><ellipse cy=".02" rx=".21" ry=".33"/><path d="M0-.13v.3M-.08-.05h.16M-.08.08h.16"/></g>${men.map(man).join('')}</svg></div></div>`;
  }
  function menuHTML(x) {
    const bad = new Set(x.probs.map(p => p.key));
    return `<div class="d2-shade" data-action="d2Menu"></div><div class="d2-menu mk-keep" role="menu">${UNITS.map(([u, l]) => `<section class="${u}"><h4>${l}</h4><div>${groupsOf(u).map(([title, ks]) => `<div class="d2-mg"><h5>${esc(GROUP_NAME[title] || title)}</h5>${ks.map(k =>
      `<button role="menuitem" class="${k === x.job ? 'cur' : ''}" data-action="d2Job" data-key="${k}">${esc(MENU_NAME[k] || jobLabel(k))}${bad.has(k) ? '<i>needs a man</i>' : ''}</button>`).join('')}</div>`).join('')}</div></section>`).join('')}</div>`;
  }
  const looksOf = (c, tab) => tab === 'st' ? [] : Object.keys(c.ov || {}).filter(k => ovSide(k) === tab); // the side's formation subs
  // everything else a depth chart can do
  function moreHTML(x) {
    const { job: k, tab, t, c } = x, rl = !x.prac && ROT_KEYS.has(k) ? rotOpts(k) : [], now = rl.length ? rotOf(c, k) : 0, cur = rl.length ? rl.reduce((a, o) => Math.abs(o[0] - now) < Math.abs(a[0] - now) ? o : a)[0] : 0;
    const looks = x.prac || x.auto ? 0 : looksOf(c, tab).length;
    return `<div class="d2-shade" data-action="d2More"></div><div class="d2-more mk-keep">
      <label class="rs-vl"><span>Order for</span><select data-change="d2Mode"><option value="game" ${x.prac ? '' : 'selected'}>Game day</option><option value="prac" ${x.prac ? 'selected' : ''}>Practice reps</option></select></label>
      ${rl.length > 1 ? `<label class="rs-vl" title="How much of the work goes to the next man on the list"><span>Next man plays</span><select data-change="dchRot" data-key="${k}">${rl.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      ${x.prac ? '' : tab === 'def' ? dkGreenDot(t) : tab === 'off' ? dkEQB(t) : ''}
      ${looks ? `<button data-action="d2Looks">Clear every formation sub on ${tab === 'off' ? 'offense' : 'defense'}</button>` : ''}
      ${x.prac && REP_JOBS.some(j => j[4] === tab && c.own[j[0]]) ? `<button data-action="pracReset" data-unit="${tab}">Follow the game day order again</button>` : ''}
      ${x.prac || x.auto ? '' : `<button data-action="d2Staff">Let the staff set ${SIDE[tab]}</button>`}</div>`;
  }
  function page() {
    if ($('#app').dataset.view !== 'depth') { shut(); ui.d2Sub = false; } // it opens with its menus closed, on your regular order
    const x = ctx(), { job, u, list, max, n } = x, jobs = allJobs(), i = jobs.indexOf(job);
    const men = suited(x), field = fieldHTML(x);
    const step = d => { const k = jobs[(i + d + jobs.length) % jobs.length]; return `<button class="d2-step" data-action="d2Job" data-key="${k}" title="${esc(jobLabel(k))}" aria-label="${d < 0 ? 'Previous' : 'Next'} position: ${esc(jobLabel(k))}">${d < 0 ? '‹' : '›'}</button>`; };
    const by = state.settings.autoUser ? 'Auto-manage is on: the staff sets this' : x.prac ? 'Practice reps' : x.auto ? `The staff sets ${SIDE[x.tab]}` : `You set ${SIDE[x.tab]}`;
    return `<div class="club d2 mk-keep" style="${clubVarsCSS(u)}">
      <header class="d2-top">${step(-1)}<button class="d2-pick" data-action="d2Menu" aria-haspopup="menu" aria-expanded="${!!ui.d2Menu}"><b>${esc(MENU_NAME[job] || jobLabel(job))}</b><i></i></button>${step(1)}<span class="spacer"></span>
        <button class="d2-morebtn" data-action="d2More" aria-expanded="${!!ui.d2More}" aria-label="More">More</button></header>
      ${ui.d2Menu ? menuHTML(x) : ''}${ui.d2More ? moreHTML(x) : ''}
      <div class="cl-body d2-body">
        <section class="d2-chart ${x.sub ? 'subbing' : ''} ${field ? ui.d2NoField ? 'folded' : 'fielded' : ''}" aria-label="Your depth chart"><div class="d2-h"><h3>${x.sub ? `${esc(x.sub.L.name)} only<span>Drag a man in to play here in this look</span>` : `Depth chart<span>${by}</span>`}</h3>${x.look ? `<button class="d2-tog" role="switch" aria-checked="${!!x.sub}" data-action="d2Sub" title="Pick who plays this position in one formation, without touching your regular order"><i></i>Formation sub</button>` : ''}</div>
          <div class="d2-rows ${max > 7 && list.length > 6 ? 'many' : ''}" data-max="${max}" ${x.sub ? `data-sub="${esc(x.sub.L.name)}"` : ''}>${list.map((p, j) => chartRow(x, p, j)).join('')}${list.length < max ? `<div class="d2-open"><span class="d2-n">${list.length + 1}</span><span>Drag a player here</span></div>` : ''}</div>${field}</section>
        <section class="d2-pool" aria-label="All players"><h3>All players<span>Best fit first</span></h3>
          <div class="d2-list scroll">${men.map(p => poolRow(x, p)).join('')}</div></section></div></div>`;
  }

  // ---------- what you can do ----------
  const shut = () => { ui.d2Menu = ui.d2More = false; };
  Object.assign(actions, {
    d2Menu: () => { const o = !ui.d2Menu; shut(); ui.d2Menu = o; render(); const c = $('.d2-menu .cur'); if (c) c.scrollIntoView({ block: 'nearest' }); },
    d2More: () => { const o = !ui.d2More; shut(); ui.d2More = o; render(); },
    d2Job: d => { shut(); ui.dcJob = d.key; render(); const l = $('.d2-list'); if (l) l.scrollTop = 0; },
    d2Look: d => { (ui.d2Look = ui.d2Look || {})[unitOf(ui.dcJob)] = d.key; render(); },
    d2Field: () => { ui.d2NoField = !ui.d2NoField; render(); },
    d2Sub: () => { ui.d2Sub = !ui.d2Sub; if (ui.d2Sub) ui.d2NoField = false; render(); },
    // a man into a spot in the look on the field, or back out of it
    d2SubIn: d => { const x = ctx(), s = x.sub && x.sub.spots[+d.i]; if (!s) return; setFormSub(x.u, x.tab, x.sub.L.id, x.sub.down, x.job, s.name, +d.pid, x.sub.spots.filter(q => q !== s).map(q => q.name)); save(); render(); },
    d2Off: d => { const x = ctx(); if (!x.sub) return actions.dcRemove({ key: ui.dcJob, i: d.i }); const s = x.sub.spots[+d.i]; if (s && s.key) { delete x.c.ov[s.key]; for (const q of x.sub.spots) if (q.key && q.man === q.was) delete x.c.ov[q.key]; save(); } render(); }, // (and whoever was only held in place for it)
    d2Looks: () => { const c = ensureChart(state.userTid); for (const k of looksOf(c, unitOf(ui.dcJob))) delete c.ov[k]; save(); render(); },
    d2Staff: async () => { const tab = unitOf(ui.dcJob); if (!await ask({ title: `Let the staff set ${SIDE[tab]}?`, body: 'Their order replaces yours at every position on that side.', yes: 'Let them set it', no: 'Keep mine' })) return; setChartAuto(state.userTid, tab, true); shut(); save(); render(); },
  });
  changes.d2Mode = v => { ui.scMode = v; };
  changes.d2Look = v => { (ui.d2Look = ui.d2Look || {})[unitOf(ui.dcJob)] = v; };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && view === 'depth' && (ui.d2Menu || ui.d2More)) { shut(); render(); } });

  // ---------- dragging: one way for a mouse and a finger ----------
  // A mouse picks a man up from anywhere on his row. A finger picks him up at once by the grip or the number, or anywhere on
  // the row after holding a moment, so a swipe still scrolls the list. The rows part to show where he will go.
  let D = null;
  const rowsEl = () => $('.d2-rows');
  function begin() {
    const box = rowsEl(), key = ui.dcJob, p = P(D.pid); if (!box || !p) { D = null; return; }
    D.on = true; D.key = key; D.box = box; D.rows = [...box.querySelectorAll('.d2-row')]; D.from = D.rows.findIndex(r => +r.dataset.pid === D.pid);
    const first = box.querySelector('.d2-row, .d2-open'), b = first ? first.getBoundingClientRect() : null, next = first && first.nextElementSibling;
    D.top = first ? first.offsetTop : 0; D.h = b ? b.height : 60; D.step = next ? next.offsetTop - first.offsetTop : D.h;
    D.max = +box.dataset.max; D.long = box.scrollHeight > box.clientHeight + 2; D.rest = D.rows.length - (D.from >= 0 ? 1 : 0); D.blocked = chartBlocked(state.userTid, key, D.pid);
    D.sub = box.dataset.sub; D.src.classList.add('lift'); if (D.from >= 0) D.rows[D.from].classList.add('lift');
    D.gap = document.createElement('div'); D.gap.className = 'd2-gap'; D.gap.style.height = D.h + 'px'; box.appendChild(D.gap);
    D.ghost = document.createElement('div'); D.ghost.className = 'd2-ghost'; D.ghost.style.cssText = $('.d2').getAttribute('style'); D.ghost.innerHTML = `<b>${esc(pname(p))}</b><span></span>`; document.body.appendChild(D.ghost);
    document.body.classList.add('d2-drag');
  }
  function move(px, py) {
    const pane = $('.d2-chart').getBoundingClientRect(), pool = $('.d2-pool').getBoundingClientRect(), hit = r => px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
    const bx = D.box.getBoundingClientRect(), fd = $('.d2-field'), over = hit(pane) && !(fd && py > fd.getBoundingClientRect().top);
    if (over && D.long) { if (py < bx.top + 26) D.box.scrollTop -= 8; else if (py > bx.bottom - 26) D.box.scrollTop += 8; }
    D.to = over && !D.blocked ? clamp(Math.floor((py - bx.top + D.box.scrollTop - D.top) / D.step), 0, Math.min(D.rest, D.max - 1)) : -1;
    D.off = !over && D.from >= 0 && D.src.dataset.d2 === 'chart' && hit(pool);
    if (D.sub) { // for one look he takes a man's spot; nobody else moves
      if (D.to >= 0) { const mid = r => r.offsetTop + r.offsetHeight / 2, y = py - bx.top + D.box.scrollTop, spots = D.rows.slice(0, D.max); D.to = spots.reduce((a, r, i) => Math.abs(mid(r) - y) < Math.abs(mid(spots[a]) - y) ? i : a, 0); if (D.to === D.from) D.to = -1; }
      D.off = D.off && D.src.classList.contains('sub'); const r = D.to >= 0 ? D.rows[D.to] : null;
      D.gap.classList.toggle('on', !!r); if (r) { D.gap.style.top = r.offsetTop + 'px'; D.gap.style.height = r.offsetHeight + 'px'; D.gap.innerHTML = `<small>In for</small>${esc(P(+r.dataset.pid).last)}`; }
      D.ghost.style.transform = `translate(${px}px, ${py}px)`; D.ghost.classList.toggle('no', over && !!D.blocked);
      D.ghost.lastChild.textContent = over && D.blocked ? 'Cannot play here' : r ? `${D.sub} only` : D.off ? 'Back to your order' : ''; return;
    }
    let j = 0; // each man's place once the dragged man has taken his
    D.rows.forEach((r, i) => { if (i === D.from) return; const at = D.to >= 0 && j >= D.to ? j + 1 : D.to >= 0 ? j : i; r.style.transform = at === i ? '' : `translateY(${(at - i) * D.step}px)`; r.classList.toggle('fall', at >= D.max); r.firstElementChild.textContent = at >= D.max ? '–' : at + 1; j++; });
    D.gap.classList.toggle('on', D.to >= 0); if (D.to >= 0) { D.gap.style.top = D.top + D.to * D.step + 'px'; D.gap.textContent = D.to + 1; }
    D.box.classList.toggle('parted', D.to >= 0);
    D.ghost.style.transform = `translate(${px}px, ${py}px)`; D.ghost.classList.toggle('no', over && !!D.blocked);
    D.ghost.lastChild.textContent = over && D.blocked ? 'Cannot play here' : D.to >= 0 ? ord(D.to + 1) : D.off ? 'Take him off' : '';
  }
  function end(drop) {
    const d = D; D = null; if (!d) return; clearTimeout(d.hold); if (!d.on) return;
    document.body.classList.remove('d2-drag'); d.ghost.remove(); mkDragEnd = Date.now(); // the click that ends a drag opens nothing
    if (d.sub && drop && (d.to >= 0 || d.off)) { if (d.to >= 0) actions.d2SubIn({ i: d.to, pid: d.pid }); else actions.d2Off({ i: d.from }); }
    else if (drop && d.to >= 0 && d.to !== d.from) actions.dcMove({ key: d.key, pid: d.pid, to: d.to });
    else if (drop && d.off) actions.dcRemove({ key: d.key, i: d.from });
    else { if (drop && d.blocked && d.ghost.classList.contains('no')) toast(d.blocked); render(); }
  }
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0 || D || view !== 'depth') return;
    const src = e.target.closest && e.target.closest('[data-d2]'); if (!src || e.target.closest('.d2-x')) return;
    D = { src, pid: +src.dataset.pid, x0: e.clientX, y0: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch', to: -1, on: false };
    D.grip = D.touch && !!e.target.closest('.d2-grip, .d2-n');
    if (D.touch && !D.grip) D.hold = setTimeout(() => { if (D && !D.on) { begin(); if (D) move(D.x0, D.y0); } }, 260);
  });
  document.addEventListener('pointermove', e => {
    if (!D || e.pointerId !== D.id) return; const far = Math.hypot(e.clientX - D.x0, e.clientY - D.y0);
    if (!D.on) { if (D.touch && !D.grip) { if (far > 8) { clearTimeout(D.hold); D = null; } return; } if (far < 5) return; begin(); if (!D) return; }
    move(e.clientX, e.clientY);
  });
  document.addEventListener('pointerup', e => { if (D && e.pointerId === D.id) end(true); });
  document.addEventListener('pointercancel', e => { if (D && e.pointerId === D.id) end(false); });
  document.addEventListener('touchmove', e => { if (D && (D.on || D.grip)) e.preventDefault(); }, { passive: false }); // the page holds still while a man is in hand
  document.addEventListener('contextmenu', e => { if (D && D.touch) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.d2')) e.preventDefault(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && D && D.on) end(false); });
  return page;
})();
function depthChartHTML() { return depthPage(); }
