// =====================================================================
//  THE DEPTH CHART
//  One position at a time. Pick it from the menu; on the left your order there, on the right every man on the team, best fit
//  first. Drag a name from the right onto the left to put him where you want him, drag within the left to reorder, drag him
//  off (or ×) to take him out; click a name for his card. Everything else about a depth chart sits behind "More": the practice
//  order, the next man's share, the green dot, the emergency quarterback, and handing the side back to the staff.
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
    return { u, t, c, tab, job, list, at, max, n: need(job), prac: p, auto: !p && !!c.auto[tab], ro: rosterOf(u).filter(q => q.a), probs: p ? [] : chartProblems(u) };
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
    if (ST_UNIT[k]) { const w = stWord(p, k); return !w ? ['', ''] : w[0].startsWith('Core') ? ['Core', 'pt-allpro'] : w[0].startsWith('Helps') ? ['Helps', 'pt-starter'] : w[0].startsWith('Can') ? ['Can fill in', 'pt-rot'] : ['Little value', 'pt-low']; }
    if ((k === 'K' || k === 'P') && p.pos === k) { const w = tierOf(p); return [w, TIER_CLS[w]]; }
    return ['', ''];
  }
  // the few things worth knowing before you put him here
  function notes(x, p) {
    const k = x.job, out = [];
    if (p.injury) out.push(['bad', `Out ${p.injury.weeks} wk`]);
    if (!x.prac && dcSat(p)) out.push(['bad', 'Sitting', p.id]);
    if (jobSide(k) !== 'st') { const c = comfortLabel(jobComfort(p, k)); if (c === 'Decent') out.push(['warn', 'Learning it']); else if (c === 'Raw') out.push(['warn', 'Raw here']); else if (c === 'Unfamiliar') out.push(['mute', 'Never played it']); }
    const el = EXTRA.has(k) || x.tab === 'st' ? null : (x.at[p.id] || []).find(a => a !== k && !(BASE_ONLY.has(a) && SUB_ONLY.has(k)) && !(SUB_ONLY.has(a) && BASE_ONLY.has(k)));
    if (el) out.push(['at', `Starts at ${AT_NAME[el] || jobLabel(el).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}`]);
    return out.map(([c, t, sat]) => `<i class="${c}">${esc(t)}${sat !== undefined ? ` <button class="d2-play" data-action="dcSit" data-pid="${sat}" title="He takes no snaps anywhere while he sits">Play him</button>` : ''}</i>`).join('');
  }

  // ---------- drawing it ----------
  const posOf = p => p.lbl === 'Outside WR' ? 'X/Z' : p.lbl;
  const MENU_NAME = { RBSY: 'Short-yardage back', Y2: 'Third tight end' }, GROUP_NAME = { 'Coverage and return units': 'Units' };
  const GRIP = '<span class="d2-grip" aria-hidden="true"></span>';
  const nameBtn = p => `<button class="d2-nm" data-action="player" data-pid="${p.id}" title="Open his card">${esc(pname(p))}</button>`;
  function chartRow(x, p, i) {
    const [w, c] = level(p, x.job);
    return `<div class="d2-row ${i < x.n ? 'start' : ''} ${p.injury ? 'hurt' : ''}" data-d2="chart" data-pid="${p.id}" data-i="${i}">
      <span class="d2-n">${i + 1}</span><span class="d2-who">${nameBtn(p)}<span class="d2-sub"><b>${esc(posOf(p))}</b>${notes(x, p)}</span></span>
      <span class="d2-lv ${c}">${w}</span><button class="d2-x" data-action="d2Off" data-i="${i}" title="Take him off the chart" aria-label="Take ${esc(pname(p))} off">×</button></div>`;
  }
  function poolRow(x, p) {
    const i = x.list.indexOf(p), [w, c] = level(p, x.job), off = chartBlocked(x.u, x.job, p.id);
    return `<div class="d2-man ${i >= 0 ? 'in' : ''} ${off ? 'no' : ''}" data-d2="pool" data-pid="${p.id}">
      ${i >= 0 ? `<span class="d2-n ${i < x.n ? 'start' : ''}" title="${ord(i + 1)} on your chart">${i + 1}</span>` : GRIP}
      ${nameBtn(p)}<span class="d2-pos">${esc(posOf(p))}</span><span class="d2-sub">${notes(x, p)}</span><span class="d2-lv ${c}">${w}</span></div>`;
  }
  function menuHTML(x) {
    const bad = new Set(x.probs.map(p => p.key));
    return `<div class="d2-shade" data-action="d2Menu"></div><div class="d2-menu mk-keep" role="menu">${UNITS.map(([u, l]) => `<section class="${u}"><h4>${l}</h4><div>${groupsOf(u).map(([title, ks]) => `<div class="d2-mg"><h5>${esc(GROUP_NAME[title] || title)}</h5>${ks.map(k =>
      `<button role="menuitem" class="${k === x.job ? 'cur' : ''}" data-action="d2Job" data-key="${k}">${esc(MENU_NAME[k] || jobLabel(k))}${bad.has(k) ? '<i>needs a man</i>' : ''}</button>`).join('')}</div>`).join('')}</div></section>`).join('')}</div>`;
  }
  const looksOf = (c, tab) => tab === 'st' ? [] : Object.keys(c.ov || {}).filter(k => (tab === 'off') === !!PERSONNEL[k.split(':')[0]]); // men set for a single look
  // everything else a depth chart can do
  function moreHTML(x) {
    const { job: k, tab, t, c } = x, rl = !x.prac && ROT_KEYS.has(k) ? rotOpts(k) : [], now = rl.length ? rotOf(c, k) : 0, cur = rl.length ? rl.reduce((a, o) => Math.abs(o[0] - now) < Math.abs(a[0] - now) ? o : a)[0] : 0;
    const looks = x.prac || x.auto ? 0 : looksOf(c, tab).length;
    return `<div class="d2-shade" data-action="d2More"></div><div class="d2-more mk-keep">
      <label class="rs-vl"><span>Order for</span><select data-change="d2Mode"><option value="game" ${x.prac ? '' : 'selected'}>Game day</option><option value="prac" ${x.prac ? 'selected' : ''}>Practice reps</option></select></label>
      ${rl.length > 1 ? `<label class="rs-vl" title="How much of the work goes to the next man on the list"><span>Next man plays</span><select data-change="dchRot" data-key="${k}">${rl.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      ${x.prac ? '' : tab === 'def' ? dkGreenDot(t) : tab === 'off' ? dkEQB(t) : ''}
      ${looks ? `<button data-action="d2Looks" title="Men you placed in a single look on the old depth chart: they play there whatever this order says">Clear ${looks} set for one look only</button>` : ''}
      ${x.prac && REP_JOBS.some(j => j[4] === tab && c.own[j[0]]) ? `<button data-action="pracReset" data-unit="${tab}">Follow the game day order again</button>` : ''}
      ${x.prac || x.auto ? '' : `<button data-action="d2Staff">Let the staff set ${SIDE[tab]}</button>`}</div>`;
  }
  function page() {
    if ($('#app').dataset.view !== 'depth') shut(); // it opens with its menus closed
    const x = ctx(), { job, u, list, max, n } = x, jobs = allJobs(), i = jobs.indexOf(job);
    const men = suited(x);
    const step = d => { const k = jobs[(i + d + jobs.length) % jobs.length]; return `<button class="d2-step" data-action="d2Job" data-key="${k}" title="${esc(jobLabel(k))}" aria-label="${d < 0 ? 'Previous' : 'Next'} position: ${esc(jobLabel(k))}">${d < 0 ? '‹' : '›'}</button>`; };
    const by = state.settings.autoUser ? 'Auto-manage is on: the staff sets this' : x.prac ? 'Practice reps' : x.auto ? `The staff sets ${SIDE[x.tab]}` : `You set ${SIDE[x.tab]}`;
    return `<div class="club d2 mk-keep" style="${clubVarsCSS(u)}">
      <header class="d2-top">${step(-1)}<button class="d2-pick" data-action="d2Menu" aria-haspopup="menu" aria-expanded="${!!ui.d2Menu}"><b>${esc(MENU_NAME[job] || jobLabel(job))}</b><i></i></button>${step(1)}<span class="spacer"></span>
        <button class="d2-morebtn" data-action="d2More" aria-expanded="${!!ui.d2More}" aria-label="More">More</button></header>
      ${ui.d2Menu ? menuHTML(x) : ''}${ui.d2More ? moreHTML(x) : ''}
      <div class="cl-body d2-body">
        <section class="d2-chart" aria-label="Your depth chart"><h3>Depth chart<span>${by}</span></h3>
          <div class="d2-rows ${max > 7 && list.length > 6 ? 'many' : ''}" data-max="${max}">${list.map((p, j) => chartRow(x, p, j)).join('')}${list.length < max ? `<div class="d2-open"><span class="d2-n">${list.length + 1}</span><span>Drag a player here</span></div>` : ''}</div></section>
        <section class="d2-pool" aria-label="All players"><h3>All players<span>Best fit first</span></h3>
          <div class="d2-list scroll">${men.map(p => poolRow(x, p)).join('')}</div></section></div></div>`;
  }

  // ---------- what you can do ----------
  const shut = () => { ui.d2Menu = ui.d2More = false; };
  Object.assign(actions, {
    d2Menu: () => { const o = !ui.d2Menu; shut(); ui.d2Menu = o; render(); const c = $('.d2-menu .cur'); if (c) c.scrollIntoView({ block: 'nearest' }); },
    d2More: () => { const o = !ui.d2More; shut(); ui.d2More = o; render(); },
    d2Job: d => { shut(); ui.dcJob = d.key; render(); const l = $('.d2-list'); if (l) l.scrollTop = 0; },
    d2Off: d => { actions.dcRemove({ key: ui.dcJob, i: d.i }); },
    d2Looks: () => { const c = ensureChart(state.userTid); for (const k of looksOf(c, unitOf(ui.dcJob))) delete c.ov[k]; save(); render(); },
    d2Staff: async () => { const tab = unitOf(ui.dcJob); if (!await ask({ title: `Let the staff set ${SIDE[tab]}?`, body: 'Their order replaces yours at every position on that side.', yes: 'Let them set it', no: 'Keep mine' })) return; setChartAuto(state.userTid, tab, true); shut(); save(); render(); },
  });
  changes.d2Mode = v => { ui.scMode = v; };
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
    D.src.classList.add('lift'); if (D.from >= 0) D.rows[D.from].classList.add('lift');
    D.gap = document.createElement('div'); D.gap.className = 'd2-gap'; D.gap.style.height = D.h + 'px'; box.appendChild(D.gap);
    D.ghost = document.createElement('div'); D.ghost.className = 'd2-ghost'; D.ghost.style.cssText = $('.d2').getAttribute('style'); D.ghost.innerHTML = `<b>${esc(pname(p))}</b><span></span>`; document.body.appendChild(D.ghost);
    document.body.classList.add('d2-drag');
  }
  function move(px, py) {
    const pane = $('.d2-chart').getBoundingClientRect(), pool = $('.d2-pool').getBoundingClientRect(), hit = r => px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
    const bx = D.box.getBoundingClientRect(), over = hit(pane);
    if (over && D.long) { if (py < bx.top + 26) D.box.scrollTop -= 8; else if (py > bx.bottom - 26) D.box.scrollTop += 8; }
    D.to = over && !D.blocked ? clamp(Math.floor((py - bx.top + D.box.scrollTop - D.top) / D.step), 0, Math.min(D.rest, D.max - 1)) : -1;
    D.off = !over && D.from >= 0 && D.src.dataset.d2 === 'chart' && hit(pool);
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
    if (drop && d.to >= 0 && d.to !== d.from) actions.dcMove({ key: d.key, pid: d.pid, to: d.to });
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
