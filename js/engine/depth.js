'use strict';
// =====================================================================
//  ENGINE · personnel, packages, depth charts, fatigue & rotation
//  docs/PLAYBOOK_SPEC.md §2, §5a/b · docs/DESIGN.md §3
// =====================================================================

// Engine calibration constants (Phase 4 tunes these against the target sheet)
const TUNE = {
  spread: 0.65,         // how much talent gaps matter: attributes are compressed toward the league mean on every snap
  spreadQBlow: 0.5,   // ...and the worst starters are still professionals
  spreadQB: 0.48,     // the quarterback touches every throw, so the same gap in talent would be worth far more at his job: 5,000 yards is for the very best years
  rust: 2,           // attribute points a man gives up in his first game if he did not play in August (half of it in his second)
  hfa: 0.3,            // home-field bonus, attribute points on every snap
  teamForm: 0.4,       // sd of team game-day form
  fatFree: 3.0,        // fatigue tolerated before it costs anything
  // trenches
  passProMedian: 4.98,  // seconds for an average rusher to beat an average blocker 1v1
  rushScale: 0.031, edgeRush: 2.35, inRush: 1.35, edgeSet: 1.7, // how strongly the gap between a rusher and his blocker moves the clock, and how much more so out wide, where a tackle is alone with him
  rushBase: 1.2,          // rating points every rush starts with: sets the league's sack rate
  rushMix: 4,           // how evenly a rusher mixes his three ways to win (rating points; small = always his best one)
  rushLean: 6,          // what a blocker who knows what is coming takes off a one-trick rusher
  insideEdge: 4,      // how much less room there is to run around a man over the center than the old single speed rush had
  blitzTime: 0.045,      // what a point of Blitz Timing adds to a blitzer coming free (logit)
  stuntFoot: 0.025, slantFoot: 0.02, // and what the looper's footwork adds to a twist, a slanting rusher's to crossing his man's face
  blitzGap: 0.006,      // Blitz Timing on a run: how much more often he hits the gap as it opens
  insideRush: 1.1,     // interior rushers take longer to get home than edges (crowded path, more double teams)    // how strongly the rush/block gap moves win time
  preKnow: 0,          // 1: the pre-snap read knows which receiver will come open, luck included; 0: it knows the matchup only
  preNoise: 0.3,       // how fuzzy that matchup read is
  quickScale: 0.6,       // the same for the quick game
  deepPick: 0.8,       // how much likelier a ball 20+ yards downfield is to be picked than the same window shorter (the league picks about 6% of them)
  respShell: 0.22, respOpen: 0.31, respRun: 0.7, respPrior: 70, // a defense plays the man who is beating it: against a passing game that is hurting people it sits in two-deep shells with its eyes on the receivers and gives up some of the run; against one nobody fears it crowds the box
  accCap: 13,
  gm4th: 0.012,        // game management: how much likelier per point the head coach makes the sound fourth-down call (10% at 30, 40% at 55, 70% at 80)
  rpoSeen: 10,         // how fast a defense goes RPO-sound as it sees them: the chance a snap is played straight, per unit of the offense's RPO share this game
  tbScale: 0.72,          // how long routes take to break and the quarterback takes to set up (1 = as designed)
  holdMax: 0.3,        // the longest he will stand in a clean pocket waiting for a downfield route
  procRead: 0.02,    // how much faster a sharp quarterback gets from one read to the next (per point of processing)
  lockOn: 0.02,       // chance per point below average that he stares down a covered first read and loses a beat
  placeYac: 0.028,     // ball placement: an accurate throw hits the receiver in stride, an off-target one makes him stop for it
  slipCap: 0.3,          // the most a carrier's elusiveness, burst, agility and vision can add up to on one tackle attempt (logit)
  lbRest: 0.18,           // how often the second linebacker sits out a series for the next man (the Mike far less: real starters rarely come off)
  assistRate: 0.21,    // how often a second man is credited on a tackle that had no assist yet
  spill: 0.6,         // how often a run stopped by a lineman past the line is really finished by the second level
  dimeLong: 0.65, dimeMid: 0.35, // six defensive backs on third and long and on third and medium, times the staff's dime lean
  base11: 0.08, base12: 0.45,  // base personnel against three receivers and against two tight ends for a coach of average base share (0.33); each moves with his own share
  cleanup: 0.74, hotSack: 0.9, hotHelp: 16,       // how often the man who beats his block only flushes the quarterback, and somebody else on the rush gets him down
  sackBase: 0.3,     // chance a pressured quarterback goes down, before the matchup
  raceCap: 5,         // a speed edge in the open field, in rating points, before it runs into diminishing returns
  runCap: 11,         // a run defender's edge over his blocker, before diminishing returns (keeps one line from making every back look elite)
  sepCap: 11,         // a receiver's route edge over an ordinary man, before diminishing returns (coverage keeps its 14)
  teKeepDeep: 0.35, teKeepDrop: 0.1, // how often the starting tight end stays in to block on a deep call, and on a dropback
  evCap: 73, evSlope: 0.4, // a ball carrier's elusiveness past this counts for less (keeps the best backs from 7 yards a carry)
  rushCap: 12,        // a pass rusher's edge over his blocker, in rating points, before diminishing returns (keeps one mismatch from a 30-sack year)
  blockCap: 18,       // a run blocker's edge over the man in front of him, before diminishing returns: looser than the defender's, so an elite line keeps moving good fronts
  pbCap: 26,          // a pass blocker's edge over his rusher: looser still, so an elite tackle keeps beating good rushers
  edgeK: 0.1, edgeSlope: 0.2, // downfield: a passer and receiver's combined edge (logit) past which it counts for less
  sackShare: 0.4,      // how often two rushers who arrive together split the sack
  slideAt: 12,         // how badly a tackle has to be overmatched before the protection slides a guard out to help him
  doubleBonus: 17,     // pass-block points added by a second blocker
  chipBonus: 7,
  pickupMiss: 0.13,    // blitz/sim pickup failure for an average protection
  stuntMiss: 0.22,
  runWin: -0.35,        // logit: front defender beats his run block (average vs average)
  runScale: 0.12,
  comboBonus: 16, comboSkill: 0.2, // a double team, and what a point of the second man's own blocking adds to it
  antTime: 0.009, antOpen: 0.0085, // Anticipation Throws, per point over an ordinary starter: seconds sooner the ball is out, and how much more open the man is when it gets there
  purRace: 1, purDeep: 0.12, purWide: 0.12, purBack: 0.17, backside: -2.1, // Pursuit (with speed): the race behind a breakaway, yards sooner a safety and a flowing linebacker arrive, and the end left unblocked behind the play running it down
  scrInc: 0.06, scrSkill: 0.035, // screens: how many hit the ground, and what the throw and the hands do about it
  decRead: 0.01, decInt: 0.016, // Decision-Making: how truly he judges a window, and how much it moves interceptions
  checkRate: 1,         // how freely quarterbacks change the play at the line (0 switches it off)
  answerRate: 1,        // how freely the defense answers a check
  answerKey: 0.2,       // how far a defense that answered leans toward what it guessed
  insideFill: 3.3, outsideFill: 1.85, // yards sooner than the old three a linebacker meets a run between the tackles, and one to the edge
  force: 0.8,             // how often the corner gets off the receiver's block to turn an outside run back in
  rotLast: 0.4,           // how often the blocking leaves the rotated safety, not a linebacker, as the unblocked man
  rotDepth: 1,          // yards deeper the safety rotated into the box meets a run than the old four
  thinCover: 0.07,         // how much more open every receiver is for each rusher beyond four (and less open for each man dropped beyond seven)
  oneHigh: 0.12,           // how much more open anything past the sticks is against man coverage with one deep safety
  holeNear: 1.1,        // the same for a run between the tackles
  edgeNear: 0.9,        // on an outside run, how close to the hole a first-level man has to be to make the play without penetrating
  stepUp: 0.25,         // seconds an average quarterback buys by stepping up from edge pressure when the middle is holding
  pocketGap: 0.5,       // the middle is holding if no interior rusher is within this of the edge man
  flush: 0.4,           // flushed out of the middle, how soon after the nearest edge man would have arrived he is on him
  crowdGap: 0.5, crowdAcc: 1.5, // an interior rusher this close at the throw costs this much accuracy downfield
  meetCarry: 1.5,      // of those, the yards he carries the tackler (the league's backs gain 4.3 a carry)
  meet: 2,              // yards sooner a second-level tackler makes first contact, carried by the runner after it (moves yards from before contact to after)
  scrBuy: 0.45,         // how much an average quarterback creates once he has slipped the rush (his speed and agility move it)
  scrShort: 0.3,        // how much less open the short outlets are once defenders come up at a scrambling quarterback
  scrOpen: 0.5,         // how much that opens receivers who break off their routes
  scrChem: 1.4, scrSee: 0.9, // the scramble drill runs on the pair's chemistry: whether he goes where the quarterback expects, and whether the quarterback sees him
  zoneFeel: 1, zoneCap: 9,  // Zone Feel against zone coverage, next to a point of route running, and its own limit in rating points (it does not share route running's)
  trackReach: 0.4, trackSkill: 0.0825, trackSpeed: 0.02, trackStride: 0.12, // a deep ball: how many are neither perfect nor hopeless, what a point of Ball Tracking and of speed does with those, and what adjusting to the ball costs after the catch
  deepTouch: 0.018,     // what a point of deep accuracy, over an ordinary starter's, adds to how catchable a deep ball is (logit)
  mugHold: 0.7,         // how often a lineman with a linebacker standing in front of him is too late to double someone else
  slantWash: 6,         // run-block points against a man who slanted away from the play
  noContain: 0.55,      // how much less often the corner turns an outside run back when the beaten edge man was lined up inside the play
  tightEsc: 0.3,        // how much easier the quarterback gets out when no rusher is lined up wide of the tackles
  lineBody: 1,          // how much each spot on the line asks for its own kind of player: mass and strength inside, burst and bend outside (0 switches it off)
  tripsIso: 0.2, tripsCrowd: 0.15,   // three wide to one side: the man alone on the back side is this much more open, everyone else this much less
  bunchMan: 0.18, bunchZone: -0.06,  // a bunch against man coverage, and against zone
  tightIn: 0.05, tightDeep: 0.22, tightOut: 0.14, // tight splits: crossers gain, deep balls and out-breakers lose
  concept: 1,           // how much a pass concept gains or loses against each coverage (0 switches concepts off)
  sticks: 1.5,           // on third and fourth down: how strongly a caller leans to concepts whose routes reach the line to gain
  conceptPlan: 9,       // how hard a good play caller leans toward concepts that beat what this defense has been playing
  clockSide: 2,         // in the two-minute drill, how hard he leans toward concepts that break to the sideline
  slotMix: 0.2,         // how often the slot is in the mix when receivers trade routes (the outside two trade the rest of the time)
  slotTwoWay: 0.22, slotSpace: 1.6, teSpace: 1.2, zFree: 0.18, // the slot's two-way release, and the extra room he has after a catch made on the move
  zoneCarry: 0.6,       // how much of an outside receiver's route a zone corner owns when it ends in a linebacker's area
  pressOn: 2.2, pressOff: 0.3, pressWin: 0.45, // press: how much more often a man on the line is pressed, how much less a man off it, and the receiver's head start
  wideTight: 1.4,       // an outside receiver catches it with the sideline beside him: less room to run than a man inside
  yacMiss: 7.5,         // yards a receiver gains when the first man misses him in the open field
  motionMan: 0.15, motionTell: 0.6, motionBump: 0.65, motionCheck: 0.7, // motion: the step it gives the moving man against man coverage, how much it tells the quarterback, how often a zone bumps over in time, and how much it costs the offense's own check at the line
  hashCov: 0.05, hashSpace: 0.3, hashRun: 0.05, hashThrow: 1.5, // the hash: how much easier a zone is to throw on to the wide side, the room after a catch there, the room on an outside run there, and the arm the far throw takes
  helpRef: 64, helpSkill: 0.03, // zone help: the rating at which the second defender in an area helps the standard amount, and how much each point changes it
  helpBall: 0.6, helpHawk: 0.06, // how often the helping defensive back gets to the ball first, per unit of help he gave; and how much his ball skills, speed and leap (over the covering man's) add to that, per point
  fgBase: 0.975, fgCurve: 0.00042, // field goals: the routine make rate, and how fast it falls with each yard past 25 (an ordinary kicker: 92% at 37, 77% at 47, 55% at 57)
  fgRangeP: 0.6,     // a coach's range: the longest kick his man makes about three times in five
  containRead: 0.02, chaseSpeed: 0.02, // the ends: play recognition keeps contain (fewer escapes outside), speed runs an escaped quarterback down sooner
  chemRef: 81,          // the chemistry of an ordinary settled unit: above it helps, below it hurts
  chemOL: 2.6, chemDL: 3.2, chemLB: 2.2, chemContain: 2.5, chemDB: 0.3, chemQB: 0.4, chemD: 0.0025, chemKB: 0.3, // how much each unit's chemistry is worth where it acts
  callKey: 0.0025,       // the read of the play: what a point of Play Calling between the two callers is worth
  paVolume: 1.2, // play-action: how much the run's share of the offense adds to the fake
  lateLegs: 0.4,        // rating points in the fourth quarter between a well and an ordinarily conditioned team (40 points of the rating)
  dotWeight: 0.5,       // how much of the gap between the signal-caller's eyes and his whole make-up (system, leadership) counts
  filmRun: 0.6,        // how much a season of the opponent's run and pass habits counts against what the defense sees today
  kickOp: 0.05,         // field goal percentage from a good or bad operation
  yacPower: 1,          // how much balance, strength and size break a tackle after the catch
  contestLabel: -0.15,  // how tight the window has to be before a target is charted as contested
  mugLate: 0.15,        // how much more open a route is when the man covering it started walked up in a gap
  levRun: 5,            // run-block points for a blocker who starts a full step between his man and the play (and against one who has to cross his face)
  wrapTime: 0,          // how often the tackle pulling on counter gets to the linebacker in time (logit, ordinary feet)
  kickOut: 4,           // what a puller or lead back gives up kicking out a man set in the hole
  twoGapPen: 0.7,       // a man head-up on his blocker holds two gaps: he gets into the backfield this much as often
  slantPen: 1.35,       // a man slanting toward the play, or shooting a gap from depth, gets into the backfield this much more often
  reachRush: 4.5,         // pass-rush points per step a blocker has to travel beyond his first one to reach his man
  widePath: 0.12,       // seconds added per step a rusher lines up outside the tight end's spot
  deepPath: 0.02,       // seconds added per yard a blocked rusher starts off the ball
  offBall: 4,           // run-block points against a man who meets his blocker coming from off the line
  headUp: 3,            // pass-rush points an interior man gives up playing head-up on a blocker
  shadeRush: 3, tightRush: 2, // and shaded inside the guard, and lined up tight on the tackle
  slantHit: 0.3,        // chance a slant crosses an average blocker's face cleanly
  slantWin: 9, slantLose: 4, // pass-rush points when it does, and when he runs himself into the block
  // coverage / passing
  xN: 3, radius: 1.5, cthW: 0.62, leapPick: 0.0015, catchPt: -9.4, reachShort: 0.6, leapW: 1.8, trafficStr: 0.25, trafficHnd: 0.15, trafficD: 0.25, catchPtD: 0, radCatch: 0.012, radRef: 2, batLeap: 0.02, openBase: -0.635,
  accScale: 0.042,      // how much ball placement decides whether a throw is catchable
  wrBlock: 12,         // receivers give up this many points to the corner they are blocking (they are not linemen)
  size: 1,             // master dial for every height and weight effect (0 switches them off)
  sizeFat: 0.02,       // extra fatigue per standard deviation of weight
  batBase: 0.017,      // chance a throw is batted at the line
  helpShort: 0.8, helpDeep: 0.12, // how often a second defender is close enough to clean up a missed tackle after the catch
  afterBal: 0.01, afterStr: 0.005, // yards after contact, per point of balance over tackling and of strength over strength
  lbRead: 0.016,       // Instincts: how much a point of it moves a linebacker's read of a run
  carrierW: 0.15,      // how much the runner's own skill moves a tackle attempt
  teSkill: 0.52,        // tight ends live on throws the defense gives up: their own skill moves the window less than a receiver's
  recWeight: 0.64,     // how much the receiver's own skill moves the window
  lbOwn: 0.32, sfCover: 0.52,          // ...but how he compares with an ordinary linebacker counts for nearly all it would for a defensive back
  range: 0.015, rangeInt: 0.02, // a safety's range: the help he gives over the top, and what he does to a deep ball that is up for grabs
  lbCover: 0.45,       // linebackers own zones that are open by design: their coverage skill moves the window less than a defensive back's
  openScale: 0.034,
  covWeight: 1.14,      // a defender's coverage skill counts this much more than the receiver's route skill
  holeBonus: 0.9,
  readTime: 0.34,
  catchBase: 1.87,
  shade: 0.4, // how hard defenses roll coverage toward the best receiver
  dropBase: 0.041,
  intBase: 0.0098,
  // tackling
  tackleBase: 2.3,
  tackleScale: 0.018,
  eluMiss: 0.007, eluMid: 70, burMiss: 0.009, visMiss: 0.012, visLane: 0.14, visLaneBase: 0.3, cutFlow: 3, jamFill: 2.5, visZone: 0.018, visGap: 0.006,
  burHole: 0.004, burGet: 0.035, burScreen: 0.1, // burst: the hole stays open for a quick back, he is on the linebackers sooner, and a screen is upfield before the defense turns // how much a carrier's elusiveness (and burst at the line) makes a tackler miss
  runAfter: 0.6,        // yards a back typically adds after first contact
  tflDeep: 0.45,        // how often a man who gets into the backfield clean meets the back deeper, up to five yards
  tflMax: -5,           // the most a run can lose
  tflShallow: 1,        // how deep (0 to this) a man who got into the backfield usually meets the back
  revRead: [1, 4],      // where a reverse the defense read is met behind the line
  bootHome: 2.3,        // when the end on the rollout side who stayed home gets to the quarterback
  bootChase: 0.6,       // how much later the end across the formation is, chasing the bootleg from behind
  carryLoad: 3.8,      // how much more a carry tires a back than an ordinary snap
  pocketOpen: 1.2,
  shortOpen: 0.3,     // defenses give up the underneath
  deepStride: 1.3,       // a deep ball caught in stride: how much harder the trailing defender's tackle is
  routeMix: 0.75,       // how often the wide receivers trade routes on a call, so the deep route is not always the same man's
  deepSpeed: 0.27,     // how much of getting open deep is pure speed (the rest is route craft)
  intHelp: 0.45,        // share of interceptions made by a help defender (the safety over the top, the man sitting underneath)
  primPow: 3.3,        // how strongly the call is designed for the better receivers
  starLook: 0.3,      // how much the quarterback favours his best receiver, covered or not
  redZone: 0.7,         // how much tighter the windows get inside the 20
  screenW: 0.8,         // screens per unit of a scheme's screen rate (each of back and receiver screens)
  backRun: 0.17, backQuick: 1.7, // backed up inside his own 5 (40% of it inside the 10): how much more he runs, and how much more of the passing is quick
  ezOut: 0.68, ezPkt: 0.012,     // a quarterback about to be sacked in his own end zone gets rid of it instead: how often, and per point of Pocket Presence
  ezRun: 0.25,                   // a runner hit in his own end zone who does not get back out of it
  rzRun: 0.1, glRun: 0.16, // how much more a play caller runs in the red zone, and inside the 5
  goalStand: 1.0,      // how much harder a run is to finish with no field behind the defense
  glSqueeze: 0.85,     // inside the ten, how deep the linebackers and safeties meet a run, as a share of the yards to the goal line
  glOne: 0.35,         // at the one: how often they fill a step deep, in the end zone, rather than at the line
  safetyRun: -1.6,     // a safety coming down on a back who has cleared the second level: negative makes the tackle harder
  deepCatch: 2.1,     // how much harder a ball thrown 20+ yards is to put on a receiver
  shortCatch: 0.45,      // how much easier a ball thrown 3 to 9 yards is to complete
  shortSlope: 0.2,       // ...less so the longer it is past 5 yards (the league completes 74% at 1-5 yards, 63% at 6-10)
  shortTight: 1.25,      // yards closer the defender is when a short ball is caught: completed more easily, tackled sooner
  teOpen: 0.05,       // tight ends work the seams and the middle against linebackers and safeties: how much more open that leaves them
  rbSpace: 4.8,       // extra yards of room a back has when he catches it: nobody is covering him tight
  midCatch: 0.95,     // how much harder a ball thrown 10 to 19 yards is to complete than a short one
  deepCov: -0.3,      // deep routes start covered: they need time (or a beaten defender) to come open
  midCov: -0.38,     // separation a receiver gains per second the QB can hold the ball in a clean pocket
  paBite: -0.8,        // logit: how readily second-level defenders bite on play-action
  paOpen: 0.22,        // separation gained downfield when they do
  screenLead: 4,       // yards the screen's convoy buys before the first tackler arrives
  script: [0.02, 0.05, 0.08], // run or pass by the score, per touchdown of lead: second, third and fourth quarter
  passLean: 0.55,         // how far play-callers stray from the league-average run/pass mix (1 = full scheme identity)
};

// ---------- offense ----------
// slot -> [rating spot, fatigue group]
const OFF_SLOT = {
  QB: ['QB', 'QB'], RB: ['RB', 'RB'], FB: ['FB', 'TE'], X: ['WRX', 'WR'], Z: ['WRZ', 'WR'], SLOT: ['SLOT', 'WR'], SLOT2: ['SLOT', 'WR'],
  Y: ['TEY', 'TE'], H: ['TEH', 'TE'], Y2: ['TEY', 'TE'], OL6: ['RT', 'OL'],
  LT: ['LT', 'OL'], LG: ['LG', 'OL'], C: ['C', 'OL'], RG: ['RG', 'OL'], RT: ['RT', 'OL'],
};
const OL_SLOTS = ['LT', 'LG', 'C', 'RG', 'RT'];
const OL_X = { LT: -2, LG: -1, C: 0, RG: 1, RT: 2 };
const PERSONNEL = {
  '10': ['RB', 'X', 'Z', 'SLOT', 'SLOT2'],
  '11': ['RB', 'X', 'Z', 'SLOT', 'Y'],
  '12': ['RB', 'X', 'Z', 'Y', 'H'],
  '13': ['RB', 'X', 'Y', 'H', 'Y2'],
  '21': ['RB', 'FB', 'X', 'Z', 'Y'],
  '22': ['RB', 'FB', 'X', 'Y', 'H'],
  JUMBO: ['RB', 'FB', 'Y', 'H', 'OL6'],
};
// where each skill slot lines up (offense's view, + = right / strong side). Inline TEs are blockers.
const OFF_ALIGN = { X: -4, Z: 4, SLOT: 2.4, SLOT2: -2.4, Y: 2.9, H: -2.9, Y2: 3.6, OL6: 3, RB: 0, FB: 0 };
const INLINE = new Set(['Y', 'H', 'Y2', 'OL6']);
// a tight end is a blocker on the line only while he is attached to it: flexed out he is a receiver
function isInline(e) { return INLINE.has(e.slot) && !e.flex; }
// Formations are data, like fronts: where each skill player lines up in a grouping. + is the strong side; a slot a formation does
// not mention stays at its usual spot; _flex lists tight ends split off the line. What a formation does comes from where the men are
// standing (three wide to one side, a bunch, tight splits, a tight end off the line), not from its name.
const FORMS = {
  '10': { Doubles: {}, Trips: { SLOT2: 3.2 }, Bunch: { Z: 3.6, SLOT2: 3.1, SLOT: 2.6 }, Tight: { X: -3.1, Z: 3.5 } },
  // Nub: three receivers to one side, the tight end alone on the other
  '11': { Trey: {}, Doubles: { SLOT: -2.4 }, Trips: { Y: 2.3, SLOT: 3.2, _flex: ['Y'] }, Bunch: { SLOT: 3.3, Z: 3.8 }, Tight: { X: -3.1, Z: 3.5 }, Nub: { X: 4.6, Z: 3.6, SLOT: 2.5, Y: -2.9 } },
  // with two tight ends one can split out: Doubles puts the move tight end in the weak slot (2x2), Trey in the strong slot outside the Y (3x1)
  '12': { Ace: {}, Wing: { H: 3.6, Z: 4.6 }, Tight: { X: -3.6, Z: 3.4 }, Doubles: { H: -2.4, _flex: ['H'] }, Trey: { H: 3.6, Z: 4.6, _flex: ['H'] } },
  '13': { Heavy: {}, Tight: { X: -3.6 } }, JUMBO: { Jumbo: { OL6: 3, Y: 3.9 } }, // the sixth lineman next to the tackle, the tight end outside him
  // two backs: I (fullback straight ahead of the tailback), Offset (fullback a step to the strength), Split (one back each side of the quarterback)
  '21': { I: {}, Offset: {}, Split: {}, Tight: { X: -3.1, Z: 3.4 } }, '22': { Heavy: {}, Offset: {}, Split: {}, Tight: { X: -3.6 } },
};
// The backfield. Where the quarterback and the backs stand comes from how the snap is taken (under center, pistol, shotgun) and the
// formation: [x, yards behind the ball], before the strong side is applied. Under center the tailback is seven yards deep with the
// fullback in front of him; in the gun a lone back stands beside the quarterback on the weak side.
function backSpot(form, fm, k) {
  const gun = form === 'SG' || form === 'EMP', deep = form === 'PI' ? 4 : gun ? 5 : 1;
  if (k === 'QB') return [0, deep];
  if (fm === 'Split') return [k === 'RB' ? 1.15 : -1.15, gun ? 5 : 4.5];
  if (k === 'RB') return gun ? [-1.1, 5.2] : [0, 7];
  return fm === 'Offset' ? [1.1, 4.5] : gun ? [1.1, 5.2] : form === 'PI' ? [1.1, 4.5] : [0, 4.5]; // the fullback
}
// Empty: the back leaves the backfield and lines up as a receiver on the weak side, in the slot if it is free and outside everyone if not
function emptySpot(pers, fm) { const taken = (PERSONNEL[pers] || []).some(k => k !== 'RB' && k !== 'FB' && !isNaN(formX(pers, fm, k)) && formX(pers, fm, k) < -1.5 && formX(pers, fm, k) > -3.5); return taken ? -5 : -2.4; }
// how the snap is usually taken in a formation, for drawing it when no play has been called
function formSnap(pers, fm) { return fm === 'Split' ? 'SG' : ['12', '13', '21', '22', 'JUMBO'].includes(pers) ? 'UC' : 'SG'; }
const FORM_HOME = { '10': 'Doubles', '11': 'Trey', '12': 'Ace', '13': 'Heavy', '21': 'I', '22': 'Heavy', JUMBO: 'Jumbo' };
function formX(pers, fm, k) { const F = fm && FORMS[pers] ? FORMS[pers][fm] : null; return F && F[k] !== undefined ? F[k] : OFF_ALIGN[k]; }
// read the formation off the field: three detached to one side and one alone on the other, three men in a cluster, everyone in tight
function formRead(off, oc) {
  const rec = off.filter(e => ['X', 'Z', 'SLOT', 'SLOT2', 'Y', 'H', 'Y2'].includes(e.slot)), det = rec.filter(e => !isInline(e));
  const L = det.filter(e => e.x < 0), Rr = det.filter(e => e.x > 0);
  oc.bunch = oc.form !== 'EMP' && [-1, 1].some(s => { const a = rec.filter(e => e.x * s > 0).map(e => Math.abs(e.x)).sort((p, q) => p - q); return a.some((v, i) => i + 2 < a.length && a[i + 2] - v <= 1.15); });
  oc.trips = !oc.bunch && ((L.length >= 3 && Rr.length === 1) || (Rr.length >= 3 && L.length === 1));
  oc.iso = oc.trips ? (L.length === 1 ? L[0] : Rr[0]).slot : null; // the man alone on the back side
  oc.tight = !oc.bunch && !oc.trips && oc.form !== 'EMP' && det.length >= 2 && det.every(e => Math.abs(e.x) <= 3.6);
}
// the defense lines up to the offense: the front and the safeties set to the strength, the nickel goes to the slot
function alignDefense(off, def, oc) {
  if (oc.str === -1) for (const e of def) if (e.slot !== 'CB') e.x = -e.x;
  const slot = off.find(e => (e.slot === 'SLOT' || e.slot === 'SLOT2') && !isInline(e)) , n = def.find(e => e.slot === 'NCB' && e.depth > 0), dm = def.find(e => e.slot === 'DIME' && e.depth > 0);
  if (slot && n && Math.sign(n.x) !== Math.sign(slot.x)) { n.x = -n.x; if (dm && Math.sign(dm.x) === Math.sign(n.x)) dm.x = -dm.x; }
  if (slot && n) n.x = slot.x; // over the slot, wherever the formation put him
  { const slot2 = off.find(e => e !== slot && (e.slot === 'SLOT' || e.slot === 'SLOT2') && !isInline(e)); if (slot2 && dm) dm.x = slot2.x; } // the dime takes a second slot
  // a tight end split off the line takes his defender with him: the nearest linebacker or safety widens out over him, still close enough to play the run to that side
  for (const te of off.filter(e => e.flex)) { const who = def.filter(e => e.depth >= ON_LINE && e.depth <= 5.5 && ['SAM', 'WLB', 'MLB', 'SS'].includes(e.slot) && !e.out).sort((a, b) => Math.abs(a.x - te.x) - Math.abs(b.x - te.x))[0]; if (who) { who.x = te.x; who.out = true; if (rand() < 0.4) who.depth = 6; } } // sometimes all the way out of the box
  spaceOut(def);
}
// Two men never stand on the same spot. The one who was not sent there for a reason (over a split tight end, after a man in motion)
// slides a step inside.
function spaceOut(def) {
  for (let pass = 0; pass < 2; pass++) { const back = def.filter(e => e.depth >= ON_LINE);
    for (let i = 0; i < back.length; i++) for (let j = i + 1; j < back.length; j++) { const a = back[i], b = back[j];
      if (Math.abs(a.x - b.x) < 0.35 && Math.abs(a.depth - b.depth) < 0.6) { const m = (b.out || b.trail) && !(a.out || a.trail) ? a : b; m.x -= Math.sign(m.x || 1) * 0.6; } } }
}
// Motion. One man who is off the line of scrimmage goes to a real place before the snap, and the defense has to answer it. In man
// coverage his defender runs with him, which tells the quarterback it is man; in zone nobody does and the zones bump over.
//   across: a receiver crosses the formation and lines up on the other side (two-by-two becomes three-by-one, or the reverse)
//   short:  he tightens down next to another receiver, a stack: he cannot be jammed and his defender has to play through traffic
//   jet:    he is running flat across the formation at the snap, to take the ball or to make the linebackers think he might
//   insert: a wing or H-back comes across to block on the side the run is going
function sendMotion(off, def, oc, dc, g) {
  oc.mv = null; if (!oc.tags.has('MOTION')) return;
  const sg = e => Math.sign(e.x || 1), skill = off.filter(e => !OL_SLOTS.includes(e.slot) && !['QB', 'RB', 'FB', 'OL6'].includes(e.slot));
  const taken = (x, me) => skill.some(o => o !== me && Math.abs(o.x - x) < 0.7) || off.some(o => o.slot === 'OL6' && Math.abs(o.x - x) < 0.7), spot = (s, me, list) => list.map(v => v * s).find(x => !taken(x, me));
  let who = null, kind = null, to = null;
  if (jetAction(oc)) { who = ['SLOT', 'Z', 'SLOT2'].map(s => off.find(e => e.slot === s)).find(Boolean); kind = 'jet'; }
  else if (oc.isRun) {
    const side = oc.side || 1, h = off.find(e => e.slot === 'H' && sg(e) !== side), wr = ['SLOT', 'Z', 'SLOT2'].map(s => off.find(e => e.slot === s)).find(Boolean);
    if (h && rand() < 0.6) { who = h; kind = 'insert'; to = spot(side, h, [2.9, 3.4, 3.9]); }
    else if (wr && rand() < 0.3) { who = wr; kind = 'jet'; }
    else if (wr) { who = wr; kind = 'across'; to = spot(-sg(wr), wr, [3.2, 4.3, 2.5, 5.2]); } // a receiver changes sides: the strength changes, and in man a defender leaves with him
  } else {
    const c = off.filter(e => ['Z', 'SLOT', 'SLOT2'].includes(e.slot) || (e.slot === 'H' && e.flex)); if (!c.length) return;
    who = weightedPick(c, c.map(e => ({ SLOT: 1, Z: 0.8, SLOT2: 0.6, H: 0.5 }[e.slot])));
    const k = rand(), nb = skill.filter(e => e !== who && sg(e) === sg(who) && !isInline(e)).sort((a, b) => Math.abs(a.x - who.x) - Math.abs(b.x - who.x))[0];
    const tight = x => skill.some(o => o !== who && o !== nb && Math.abs(o.x - x) < 0.6);
    if (k < 0.35 && nb && !oc.bunch && !tight(nb.x - sg(nb) * 0.45)) { kind = 'short'; to = nb.x - sg(nb) * 0.45; } // just inside and behind him
    else { kind = k > 0.82 ? 'jet' : 'across'; to = spot(-sg(who), who, [3.2, 4.3, 2.5, 5.2]); }
  }
  if (!who) return; if (kind === 'jet' && to === null) to = sg(who) * 1.4; // caught in the backfield area at the snap, moving
  if (to === null || to === undefined) return;
  const from = who.x, man = ['C1', 'C0', 'C2M'].includes(dc.cov); who.x = to; who.moved = kind;
  oc.mv = { kind, slot: who.slot, from, to, tell: kind !== 'insert' && !(dc.disg && rand() < 0.6) }; // a disguised coverage answers motion the wrong way on purpose
  const back = def.filter(e => e.depth >= ON_LINE), near = f => back.filter(f).sort((a, b) => Math.abs(a.x - from) - Math.abs(b.x - from))[0];
  if (man) { // his man goes with him, all the way across if he has to
    const isLB = e => ['MLB', 'WLB', 'SAM'].includes(e.slot), f = who.slot === 'Z' ? near(e => e.slot === 'CB' && Math.sign(e.x) === Math.sign(from)) : who.slot === 'H' ? near(e => e.slot === 'SS') || near(isLB) : near(e => e.slot === 'NCB' || e.slot === 'DIME') || near(e => e.slot === 'SS') || near(isLB);
    if (f && !(isLB(f) && kind === 'jet')) { f.x = kind === 'jet' ? Math.sign(from) * 2 : to; f.trail = true; }
  } else if (kind === 'across') { // zone: the nickel bumps over to the side that now has the inside receivers, when the call gets made in time
    const inside = s => { const d = skill.filter(e => !isInline(e) && sg(e) === s); return Math.max(0, d.length - 1); }, n = def.find(e => e.slot === 'NCB' && e.depth > 0);
    if (n && inside(-Math.sign(n.x)) > inside(Math.sign(n.x)) && rand() < TUNE.motionBump * (g && g.chem ? clamp(1 + g.chem[1 - g.poss].D * TUNE.chemD * 4, 0.6, 1.35) : 1)) n.x = -n.x; } // a defense that has played together gets the bump made
  spaceOut(def); formRead(off, oc);
}

// The emergency quarterback: when every quarterback is hurt, somebody who is not one has to take the snaps. A club names him;
// if it has not (or he is unavailable), the staff picks the best arm among the backs, receivers, tight ends and defensive backs.
function emergencyScore(p) { return p.a ? (p.a.sacc || 30) * 0.4 + (p.a.arm || 30) * 0.25 + (p.a.dec || 30) * 0.2 + (p.a.proc || 30) * 0.15 : 0; }
// a practice squad quarterback can be the emergency man: yours if you named him (or left it to the staff), the best one for a computer
// club. Once every quarterback on the 53 is hurt he is brought up for the rest of the game and goes back to the squad after it (an
// emergency call-up, not one of his three elevations).
function emergencySquadQB(tid) {
  if (typeof psOf !== 'function') return null;
  const t = T(tid), ps = psOf(tid).filter(p => p.pos === 'QB' && p.a && !p.injury); if (!ps.length) return null;
  if (!isAI(tid) && t.eqb !== undefined) return ps.find(p => p.id === t.eqb) || null; // you named someone: him, or nobody from the squad
  return ps.sort((a, b) => b.ovr - a.ovr)[0];
}
function emergencyPasser(tid, avail) {
  const t = T(tid), ok = p => p.pos !== 'QB' && !['OL', 'DL', 'K', 'P'].includes(p.pos) && !p.injury;
  const pool = (avail || rosterOf(tid)).filter(ok);
  const named = t && t.eqb !== undefined && !isAI(tid) ? pool.find(p => p.id === t.eqb) : null;
  return named || pool.sort((a, b) => emergencyScore(b) - emergencyScore(a))[0] || null;
}

// ---------- defense ----------
const DEF_SLOT = {
  EDGE: ['EDGE', 'DL'], DE: ['DE', 'DL'], DT: ['DT', 'DL'], NT: ['NT', 'DL'],
  MLB: ['MLB', 'LB'], WLB: ['WLB', 'LB'], SAM: ['WLB', 'LB'], BIGN: ['SS', 'DB'], // big nickel: a third safety plays the slot
  CB: ['CB', 'DB'], NCB: ['NCB', 'DB'], DIME: ['NCB', 'DB'], FS: ['FS', 'DB'], SS: ['SS', 'DB'],
};
// Fronts are data. A man on the line is [name, job, side, technique]; a man off the ball is [name, job, x, depth].
// Side: 'S' is the offense's strong side (its right), 'W' the weak side. Technique is where he lines up:
// 0 head-up on the center, 1 a shade of him; 2i, 2, 3 inside, head-up and outside the guard; 4i, 4, 5 the same on the tackle;
// 7, 6, 9 the same on the tight end's spot; W9 wide of everyone. Names are unique within a front.
const TECH_X = { '0': 0, '1': 0.45, '2i': 0.75, '2': 1, '3': 1.35, '4i': 1.65, '4': 2, '5': 2.3, '7': 2.6, '6': 2.9, '9': 3.3, 'W9': 3.8 };
function techX(side, tech) { return (side === 'W' ? -1 : 1) * TECH_X[tech]; }
function techOf(x) { let best = '0'; for (const k in TECH_X) if (Math.abs(TECH_X[k] - Math.abs(x)) < Math.abs(TECH_X[best] - Math.abs(x))) best = k; return best; }
function frontRows(rows) { return rows.map(r => typeof r[2] === 'string' ? [r[0], r[1], techX(r[2], String(r[3])), r[4] || 0] : [r[0], r[1], r[2], r[3] || 0]); }
const lineEnds = t => [['LE', 'EDGE', 'W', t], ['RE', 'EDGE', 'S', t]];
const LINES = {
  '4-3': [lineEnds('7')[0], ['NT', 'NT', 'W', '1'], ['DT', 'DT', 'S', '3'], lineEnds('7')[1]],
  'Wide-9': [lineEnds('W9')[0], ['NT', 'NT', 'W', '1'], ['DT', 'DT', 'S', '3'], lineEnds('W9')[1]],
  '3-4': [['LOLB', 'EDGE', 'W', '9'], ['LDE', 'DE', 'W', '5'], ['NT', 'NT', 'S', '0'], ['RDE', 'DE', 'S', '5'], ['ROLB', 'EDGE', 'S', '9']],
  'Tite': [['LOLB', 'EDGE', 'W', '9'], ['LDE', 'DE', 'W', '4i'], ['NT', 'NT', 'S', '0'], ['RDE', 'DE', 'S', '4i'], ['ROLB', 'EDGE', 'S', '9']],
  // (Bear and Under are looks now: the base men move, see LOOKS in coaches.js)
  'GL': [['LE', 'EDGE', 'W', '6'], ['LT', 'DT', 'W', '3'], ['NT', 'NT', 'S', '0'], ['RT', 'DT', 'S', '3'], ['RE', 'EDGE', 'S', '6']],
  // sub packages are a four-man line whatever the base front: two edges and two interior rushers playing tackle technique.
  // (A 3-4 team's ends slide inside here as tackles; the job is DT, not base end.) The edges are the pass rushers, out on a 9.
  'SUB': t => [lineEnds(t)[0], ['DT1', 'DT', 'W', '3'], ['DT2', 'DT', 'S', '3'], lineEnds(t)[1]],
};
// The eleven for a front and package, as [name, job, x, depth]. A front can also be handed in whole as { rows: [...] }:
// any number of men on the line in any technique, anyone else anywhere behind them.
function packageLayout(front, pkg, look) {
  if (front && front.rows) return frontRows(front.rows);
  return lookRows(packageLayout0(front, pkg), look);
}
// a coach's look moves linemen to his techniques; walking the linebackers up puts them over the guards' inside gaps, a step off the ball.
// A look can also move a man off the ball to a technique and a depth (['S9', 1.5]: the Sam walked up over the tight end).
function lookRows(rows, look) {
  if (!look) return rows;
  return rows.map(r => {
    const t = look.t && look.t[r[0]];
    if (Array.isArray(t)) return [r[0], r[1], techX(t[0][0], t[0].slice(1)), t[1]];
    if (t && r[3] === 0) return [r[0], r[1], techX(t[0], t.slice(1)), 0];
    if (look.mug && (r[0] === 'MLB' || r[0] === 'WLB') && r[3] >= 4) return [r[0], r[1], r[0] === 'MLB' ? 0.55 : -0.55, 1.5];
    return r;
  });
}
function packageLayout0(front, pkg) {
  const DB2 = [['CB1', 'CB', -4, 7], ['CB2', 'CB', 4, 7], ['FS', 'FS', -0.5, 13], ['SS', 'SS', 1.5, 9]];
  const odd = front === '3-4' || front === 'Tite';
  if (pkg === 'GL') return frontRows([...LINES.GL, ['WLB', 'WLB', -1.6, 3], ['MLB', 'MLB', 0, 3], ['SAM', 'SAM', 2.4, 3], ['CB1', 'CB', -4, 5], ['CB2', 'CB', 4, 5], ['SS', 'SS', 1, 6]]);
  if (front === 'Bear' || front === 'Under') front = '4-3'; // (a front name from before they were looks)
  if (pkg === 'BASE' && odd) return frontRows([...LINES[front], ['WLB', 'WLB', -0.9, 5], ['MLB', 'MLB', 0.9, 5], ...DB2]);
  if (pkg === 'BASE') return frontRows([...(LINES[front] || LINES['4-3']), ['WLB', 'WLB', -1.5, 5], ['MLB', 'MLB', 0, 5], ['SAM', 'SAM', 2.6, 4], ...DB2]);
  const dl = LINES.SUB(front === 'Wide-9' ? 'W9' : '9');
  if (pkg === 'NICKEL') return frontRows([...dl, ['WLB', 'WLB', -1.2, 5], ['MLB', 'MLB', 0.8, 5], ...DB2, ['NCB', 'NCB', 2.4, 6]]);
  return frontRows([...dl, ['WLB', 'WLB', 0, 5], ...DB2, ['NCB', 'NCB', 2.4, 6], ['DIME', 'DIME', -2.4, 6]]); // DIME
}

// fatigue: [per-snap load, threshold before rotation pressure]
const FAT = { QB: [0.25, 99], OL: [0.45, 14], RB: [0.9, 5.5], WR: [0.7, 4.3], TE: [0.7, 4.0], DL: [1.6, 1.6], LB: [0.6, 16], DB: [0.5, 18] }; // starters' snap shares as the league's: DL about two thirds, backs a little less
// how hard fatigue pushes a player to the sideline (DL rotate by design)
const FAT_SLOPE = { QB: 1, OL: 1, RB: 1.6, WR: 1.8, TE: 2.6, DL: 4.0, LB: 1, DB: 1 };
// defensive lines play in waves: the gap between a starter and his backup counts for less than fresh legs
// planned rest: chance a starter at this spot sits out a given drive (coaches spell receivers and tight ends by series)
const REST_P = { X: 0.12, Z: 0.12, SLOT: 0.12, Y: 0.1 }; // receivers about 80% of snaps, the starting tight end about three quarters
const ROT_GAP = { DL: 0.5, WR: 0.55, TE: 0.5 }; // receivers and tight ends get series off too

const GROUP_GUARD = { OL: 40, QB: 60, LB: 18, RB: 20, TE: 24 }; // (a tight end's rating counts half in the choice, so his guard is doubled) // a real one first: a safety, receiver or back takes the job only when he is clearly better at it
// The deep ball. How often it is called and how readily it is thrown follow the quarterback's arm: a coordinator with a big,
// accurate deep thrower calls more shots, and that quarterback lets it go to a man who is only a step open.
const DEEP = { base: 0.12, perPt: 0.03, lo: -0.5, hi: 0.6, mid: 0.3, shot: 0.75, shotArm: 0.8, call: 0.02, callLo: 0.45, callHi: 1.5, ref: 70 };
function deepArm(p, g) { if (!p || !p.a) return DEEP.ref; return g ? (ea(g, { p }, 'arm') + ea(g, { p }, 'dacc')) / 2 : ((p.a.arm || 60) + (p.a.dacc || 60)) / 2; }
// ---------- team game state ----------
function slotRating(p, spot) {
  if (!p.a) return p.ovr || 40;
  const rk = p.rook || 0; // a rookie still learning the pro game
  if (p.fit && p.fit[spot] !== undefined) return p.fit[spot] - rk;
  return spotRating(p, spot) - comfortPen(p, spot) - rk;
}
// Build a side's per-game state: healthy roster and per-spot depth (players listed at every spot they could fill)
function initSide(g, s) {
  const tid = g.tids[s];
  const T_ = g.side[s] || (g.side[s] = { tid, onField: new Set() });
  if (!T_.active) T_.active = g.scrim ? scrimActives(tid, g) : g.pre ? preseasonActives(tid) : gameDayActives(tid); // 48 dress on game day; in preseason the starters sit
  T_.roster = rosterOf(tid).filter(p => !p.injury && T_.active.has(p.id));
  // the staff's lean toward the young (or the veterans) on close calls: where the season stands, the coach, the front office
  if (!T_.yb) { T_.yb = {}; const L = !g.pre && !g.scrim && typeof youthLeanOf === 'function' ? youthLeanOf(tid) : null; if (L && L.lean) for (const p of rosterOf(tid)) if (p.a) { const b = youthBoost(p, tid, L); if (b) T_.yb[p.id] = b; } }
  // the emergency quarterback: a third passer who did not dress may come in once the men ahead of him are hurt
  if (!g.pre && !T_.roster.some(p => p.pos === 'QB')) { const em = rosterOf(tid).filter(p => p.pos === 'QB' && !p.injury && !T_.active.has(p.id)).sort((a, b) => b.ovr - a.ovr)[0]; if (em) { T_.active.add(em.id); T_.roster.push(em); if (g.pbp) g.pbp.push({ q: g.q || 1, c: Math.max(0, Math.round(g.clock || 0)), t: tid, dd: '', x: `${T(tid).abbr} are down to the emergency quarterback: ${em.first} ${em.last} comes in` }); } }
  if (T_.roster.length < 22) { // emergency fillers so a decimated team can still line up
    let i = 0;
    while (T_.roster.length < 30) T_.roster.push({ id: -100 - s * 50 - (i++), first: 'Emergency', last: 'Sub' + i, spot: 'WRZ', pos: 'WR', lbl: '—', ovr: 40, tid, a: null, h: null });
  }
  T_.depth = {}; T_.lc = null; // the line's candidates by alignment are rebuilt too: a man hurt on the last play is not on that list any more
  for (const spot of SPOT_KEYS) {
    // only men from that side of the ball: when a club runs out of tight ends the next body is a lineman, not a defensive tackle
    const sd = SPOTS[spot].side;
    const guard = GROUP_GUARD[SPOTS[spot].g] || 0; // a tight end is not a tackle and only a quarterback is a quarterback, whatever the ratings say, while a real one is available
    T_.depth[spot] = T_.roster.filter(p => !p.a || (SPOTS[p.spot] && SPOTS[p.spot].side === sd)).map(p => ({ p, r: slotRating(p, spot) - (guard && p.a && p.pos !== SPOTS[spot].g ? guard : 0) + (T_.yb[p.id] || 0) })).filter(x => x.r > 25 - guard).sort((a, b) => b.r - a.r);
  }
  for (const p of T_.roster) if (!g.ps[p.id]) g.ps[p.id] = { fat: 0, snp: 0, last: null };
}
function fatPenalty(g, p, grp) {
  const st = g.ps[p.id];
  if (!st) return 0;
  const thr = FAT[grp][1];
  return st.fat > thr ? (st.fat - thr) * FAT_SLOPE[grp] : 0;
}
// Your chart, resolved for a whole look at once. The rules:
//  1. An override plays where you pinned him, if he is dressed and healthy; otherwise the spot falls back on the job's order.
//  2. Every other spot wants the highest man on its job's list who is available (fatigue and a planned series off count against him).
//  3. A job with two spots in the look starts the first two on its list.
//  4. When two jobs want the same man: if he is a listed starter at one and the next man up at the other (the men above him there
//     are out), he moves to where he is needed and the job he left goes to its own next man. Your list is the instruction.
//  5. If he is a starter at both (or next up at both), he plays where the drop to the man behind him is bigger.
//  6. A man who comes off for a rotation is replaced by the next one on that job's list who is not already on the field.
// A spot whose list has run out of available men is left for the staff to fill, and says so.
// team periods: a man brought into another string's period for a package plays only that package's downs, never its base downs
function pkgOnlyBlock(g, id, key) { const o = g.scrim && g.scrim.only; if (!o || !o.has(id)) return false; const pk = g.scrim.pkKeys; return !(key && pk && pk[key] && pk[key].has(id)); }
function resolveChart(g, s, T_, slots, table, opts, chart, listFor) {
  const avail = id => T_.roster.find(p => p.id === id), out = {}, taken = new Set();
  if (opts.ov) for (const [name] of slots) { const id = opts.ov(name), p = id !== undefined && id !== null ? avail(id) : null; if (p && !taken.has(p.id)) { out[name] = { p, why: 'ov' }; taken.add(p.id); } }
  const need = {}, all = slots.map(([name, slot, x, depth]) => { const key = opts.keyOf(name, slot, x, depth); need[key] = (need[key] || 0) + 1; return { name, slot, x, depth, key, list: listFor(key) || [], grp: table[slot][1], spot: table[slot][0] }; });
  const rate = (q, p) => opts.fit ? opts.fit(p, q.slot, q.x, q.depth, q.name) : q.grp === 'DL' && !(q.depth > 0) && q.x !== undefined ? lineSlotRating(p, Math.abs(q.x)) : slotRating(p, q.spot);
  // the lineup itself follows the lists and who is available; who is tired or due a series off is settled afterwards
  const ranked = (q, skip) => { const r = []; q.list.forEach((id, i) => { if (taken.has(id) || id === skip || pkgOnlyBlock(g, id, q.key)) return; const p = avail(id); if (p) r.push({ p, i }); }); return r; };
  let open = all.filter(q => !out[q.name]);
  for (let guard = 0; open.length && guard < 30; guard++) {
    const want = open.map(q => ({ q, t: ranked(q)[0] })).filter(w => w.t);
    if (!want.length) break;
    const byP = new Map(); for (const w of want) { if (!byP.has(w.t.p.id)) byP.set(w.t.p.id, []); byP.get(w.t.p.id).push(w); }
    for (const ws of byP.values()) {
      let win = ws[0];
      if (new Set(ws.map(w => w.q.key)).size > 1) {
        const up = w => w.t.i >= need[w.q.key], ups = ws.filter(up), pool = ups.length && ups.length < ws.length ? ups : ws; // rule 4
        const drop = w => { const n = ranked(w.q, w.t.p.id)[0]; return n ? rate(w.q, w.t.p) - rate(w.q, n.p) : 99; };      // rule 5
        win = pool.slice().sort((a, b) => drop(b) - drop(a))[0];
      }
      out[win.q.name] = { p: win.t.p, i: win.t.i, key: win.q.key, why: win.t.i >= need[win.q.key] ? 'up' : null }; taken.add(win.t.p.id); open = open.filter(q => q !== win.q);
    }
  }
  out._slots = all;
  out._taken = taken;
  return out;
}
// Fill a list of slots with the best available players (rating at the slot's spot, minus fatigue, plus continuity)
const FILL_PRI = { QB: 10, LT: 5, RT: 4.5, C: 4, LG: 3.5, RG: 3.5, EDGE: 4, DE: 3.5, NT: 3, DT: 3, CB: 4, FS: 3, SS: 3, NCB: 2.5, MLB: 3, WLB: 2.5 };
function fillSlots(g, s, slots, table, opts = {}) {
  const T_ = g.side[s], used = new Set(opts.exclude || []), out = [];
  const chart = opts.chart, inRoom = (p, spot) => !(chart && chart.staff) || !p || !p.a || staffGuard(p, spot) <= 2; // a staff rotates within the room; your chart rotates to whoever you listed
  const sameSide = spot => { const sd = SPOTS[spot] && SPOTS[spot].side, l = T_.roster.filter(p => !p.a || (SPOTS[p.spot] && SPOTS[p.spot].side === sd)); return l.length ? l : T_.roster; };
  const listFor = key => { if (!key) return null; for (const pk of opts.pkgKeys || []) { const l = chart.lists[pk + ':' + key]; if (l) return l; } return chart.lists[key] && chart.lists[key].length ? chart.lists[key] : null; };
  // everybody who starts somewhere in this grouping: the man who rotates in is the first one listed who is not already on the field
  const firsts = new Set();
  if (chart) for (const [name, slot, x0, d0] of slots) { const l = listFor(opts.keyOf(name, slot, x0, d0)); if (l) { const id = l.find(i => !firsts.has(i) && T_.roster.some(p => p.id === i)); if (id !== undefined) firsts.add(id); } }
  // exhibitions off your chart: each spot's man for the string on the field is spoken for first, so a player listed second at one spot
  // and third at another plays the first of those in the first half and the other after it
  const preOn = !!(g.pre && chart && !g.preview); if (preOn) opts.ov = null; // (exhibitions go by the strings: a formation sub is for games that count)
  const prePos = (slot, grp) => grp === 'DB' ? (['FS', 'SS', 'BIGN'].includes(slot) ? 'S' : 'CB') : slot === 'FB' ? 'RB' : grp, preFeat = preOn ? prePlanFor(g.tids[s]).feat : {}, resv = new Map();
  const jn = preOn ? (g.preJn || (g.preJn = {}))[s] || (g.preJn[s] = (() => { try { return defJobs(T(g.tids[s])).n; } catch (e) { return {}; } })()) : null, kc = {}, ki = {};
  if (preOn) for (const [name, slot, x0, d0] of slots) { const k = opts.keyOf(name, slot, x0, d0); kc[k] = (kc[k] || 0) + 1; }
  // a unit you run plays its relay: each job's men in the order and for the time you set
  const relayS = preOn && typeof relaySide === 'function' ? relaySide(g, s) : null;
  if (relayS) { const kj = {}; for (const [name, slot, x0, d0] of slots) { const k = opts.keyOf(name, slot, x0, d0), J = relayJob(g, s, k); if (!J) continue; const i = kj[k] = kj[k] === undefined ? 0 : kj[k] + 1, m = J.cur[i]; if (m && !resv.has(m.id) && T_.roster.some(p => p.id === m.id)) resv.set(m.id, name); } }
  // a man who starts at any job whose first unit is off the field right now sits: he does not play a deeper listing or fill in anywhere else
  const satStart = new Set();
  if (preOn && !relayS) { const side = SPOTS[table[slots[0][1]][0]] ? SPOTS[table[slots[0][1]][0]].side : null;
    for (const k in chart.lists) { if (k.includes(':') || CHART_UNIT(k) !== side) continue; const sp = CHART_SPOT[k], grp = sp && SPOTS[sp] ? SPOTS[sp].g : null; if (!grp) continue;
      const pos = grp === 'DB' ? (sp === 'FS' || sp === 'SS' ? 'S' : 'CB') : grp, per = side === 'def' ? jn[k] || (k === 'RUSHE' || k === 'RUSHI' ? 2 : 1) : 1;
      if (preString(g.tids[s], g, pos, k) > 0) (chart.lists[k] || []).slice(0, per).forEach(id => { if (!preFeat[id]) satStart.add(id); }); } }
  if (preOn && !relayS) for (const [name, slot, x0, d0] of slots) { const k = opts.keyOf(name, slot, x0, d0), l = listFor(k); if (!l) continue; const i = ki[k] = ki[k] === undefined ? 0 : ki[k] + 1, per = Math.max(kc[k], (CHART_UNIT(k) === 'def' && jn[k]) || 1);
    const str = preString(g.tids[s], g, prePos(slot, table[slot][1]), k), id = l[str * per + Math.min(i, per - 1)]; if (id !== undefined && !resv.has(id) && (str === 0 || (!firsts.has(id) && !satStart.has(id))) && T_.roster.some(p => p.id === id)) resv.set(id, name); }
  const ovIds = new Set(); if (chart && opts.ov) for (const [name] of slots) { const id = opts.ov(name); if (id !== undefined && id !== null) ovIds.add(id); }
  // your chart is worked out for the whole look first (exhibitions keep their own strings); anything it could not fill is left to the staff
  const plan = chart && !preOn ? resolveChart(g, s, T_, slots, table, opts, chart, listFor) : null;
  if (plan) for (const id of plan._taken) used.add(id);
  // the staff seats its best men where they matter most first (tackles before guards, outside corners before the nickel), so a
  // tackle is not taken at guard before the tackle spots are filled; the lineup goes back into formation order afterwards
  const order = slots.map((sl, i) => [sl, i]).sort((a, b) => (FILL_PRI[table[b[0][1]][0]] || 0) - (FILL_PRI[table[a[0][1]][0]] || 0) || a[1] - b[1]), at = new Map();
  for (const [[name, slot, x, depth], oi] of order) {
    const [spot, grp] = table[slot];
    let best = null, bs = -1e9;
    let cands = T_.depth[spot].length ? T_.depth[spot] : sameSide(spot).map(p => ({ p, r: 30 }));
    // a defender is judged where he actually lines up, not by the name of the job: on the line at his technique, a stand-up edge
    // for his drops as well, the Sam between the box and space, the strong safety by how often the shell is two-high
    const ax = grp === 'DL' && !(depth >= ON_LINE) && x !== undefined ? Math.abs(x) : null;
    const byFit = opts.fit && (ax !== null || slot === 'SAM' || slot === 'SS' || slot === 'BIGN' || (grp === 'LB' && depth < 2 && Math.abs(x || 0) >= 2.4));
    if (byFit) { const lc = T_.lc || (T_.lc = {}), k = slot + '|' + (x || 0).toFixed(2) + '|' + (depth || 0) + '|' + name;
      if (!lc[k]) { const seen = new Set(), all = [], from = grp === 'DB' ? ['CB', 'NCB', 'FS', 'SS'] : ax !== null && grp === 'DL' && name !== 'ROLB' && name !== 'RE' && name !== 'LE' && name !== 'LOLB' ? [...LINE_SPOTS] : [...LINE_SPOTS, 'MLB', 'WLB'];
        for (const s of from) for (const c of T_.depth[s] || []) if (!seen.has(c.p.id)) { seen.add(c.p.id); all.push({ p: c.p, r: opts.fit(c.p, slot, x, depth, name) + ((T_.yb && T_.yb[c.p.id]) || 0) }); } lc[k] = all.sort((a, b) => b.r - a.r); }
      if (lc[k].length) cands = lc[k]; }
    const seatedQB = slot === 'QB' && plan && plan[name] && plan[name].p.pos === 'QB'; // your chart has already put a healthy quarterback here
    if (slot === 'QB' && !g.pre && !seatedQB && !cands.some(c => c.p.pos === 'QB' && !used.has(c.p.id))) { let em = rosterOf(g.tids[s]).filter(p => p.pos === 'QB' && !p.injury && !onIR(p) && !T_.roster.includes(p)).sort((a, b) => b.ovr - a.ovr)[0];
      if (!em) { const sq = emergencySquadQB(g.tids[s]); if (sq) { sq.elev = { tid: g.tids[s], wk: state.week, emerg: true }; setTid(sq, g.tids[s]); em = sq; } } // no quarterback left on the 53: the squad's man comes up
      if (em) { T_.active.add(em.id); T_.roster.push(em); if (!g.ps[em.id]) g.ps[em.id] = { fat: 0, snp: 0, last: null }; const c = { p: em, r: slotRating(em, 'QB') }; T_.depth.QB = [c, ...T_.depth.QB]; cands = T_.depth.QB; if (g.pbp) g.pbp.push({ q: g.q || 1, c: Math.max(0, g.clock || 0), t: g.tids[s], dd: '', x: `${pshort(em)} comes in as the emergency quarterback`, s: g.score ? g.score.slice() : [0, 0] }); }
      else { const eq = emergencyPasser(g.tids[s], T_.roster.filter(p => !used.has(p.id) && !(g.out && g.out[p.id]))); // no quarterback left at all: the man the club named takes the snaps
        if (eq) { cands = [{ p: eq, r: slotRating(eq, 'QB') }, ...cands.filter(c => c.p !== eq)]; if (g.pbp && !T_.eqSaid) { T_.eqSaid = true; g.pbp.push({ q: g.q || 1, c: Math.max(0, g.clock || 0), t: g.tids[s], dd: '', x: `${pshort(eq)}, the emergency quarterback, is in at quarterback`, s: g.score ? g.score.slice() : [0, 0] }); } } } }
    // your depth chart: listed players come first (in order); fatigue can still force a sub, and #2 gets his rotation share
    const key = chart ? opts.keyOf(name, slot, x, depth) : null;
    // an override for this look: that man plays here whatever the role order says, as long as he is dressed and not already on the field
    const ovP = chart && opts.ov && ovIds.has(opts.ov(name)) ? T_.roster.find(p => p.id === opts.ov(name) && !used.has(p.id)) : null;
    // a package can have its own order at a spot (your nickel linebacker need not be your base one); otherwise the base order
    const list = listFor(key);
    let rotHit = false, rotId = null;
    // exhibitions: this job's own playing time decides the string on the field; a job with two men out there has two names per string
    const preStr = preOn && list && !relayS ? preString(g.tids[s], g, prePos(slot, grp), key) : null, prePer = preStr !== null ? Math.max(kc[key] || 1, (CHART_UNIT(key) === 'def' && jn[key]) || 1) : 1;
    if (list) {
      const listed = list.map(id => T_.roster.find(p => p.id === id)).filter(Boolean).filter(p => !cands.some(c => c.p === p)).map(p => ({ p, r: slotRating(p, spot) }));
      if (listed.length) cands = [...listed, ...cands];
      rotHit = g.preview || g.pre ? false : opts.rot ? opts.rot(key) : rand() < rotOf(chart, ROT_BAND[key] || !opts.rotKeyOf ? key : opts.rotKeyOf(name)); // a preview shows the order as set, never a random rotation snap
      if (rotHit) rotId = list.find((id, i) => i >= 1 && !firsts.has(id) && !used.has(id) && T_.roster.some(p => p.id === id && inRoom(p, spot)));
    }
    const pl = plan ? plan[name] : null;
    if (pl) best = { p: pl.p, r: 0 };
    else for (const c of cands) {
      if (used.has(c.p.id)) continue;
      let sc = c.r * (ROT_GAP[grp] || 1) - fatPenalty(g, c.p, grp);
      if (relayS) { const J = list ? relayJob(g, s, key) : null, i = list ? list.indexOf(c.p.id) : -1, on = J && J.cur.findIndex(m => m.id === c.p.id);
        if (J && on >= 0) sc = 300 - on - fatPenalty(g, c.p, grp); // his turn
        else if (relayGone(g, s, c.p.id) || (J && J.sat.has(c.p.id))) sc = -500; // his time is over, or you sat him: not even to fill a hole
        else if (i >= 0) sc = 15 - i; // waiting for his turn: only if nobody else can line up
        if (resv.has(c.p.id) && resv.get(c.p.id) !== name) sc -= 400; }
      else if (list) { const i = list.indexOf(c.p.id);
        if (i >= 0 && preStr !== null) { const j = preFeat[c.p.id] ? Math.max(i, preStr * prePer) : i, sits = Math.floor(j / prePer) < preStr || (preStr > 0 && (firsts.has(c.p.id) || satStart.has(c.p.id)) && !preFeat[c.p.id]) || (satStart.has(c.p.id) && Math.floor(j / prePer) !== 0); sc = (sits ? 15 - j : 300 - (j - preStr * prePer) * 20) - fatPenalty(g, c.p, grp); } // exhibitions: the man listed for this string, then deeper; men above it only if nobody else can line up
        else if (i >= 0) sc = 300 - i * 14 * (ROT_GAP[grp] || 1) - fatPenalty(g, c.p, grp) + (c.p.id === rotId ? 30 + i * 14 * (ROT_GAP[grp] || 1) : 0);
        else if (preStr !== null && (preStr > 0 && firsts.has(c.p.id) || satStart.has(c.p.id))) sc -= 200;
        if (preStr !== null && resv.has(c.p.id) && resv.get(c.p.id) !== name) sc -= 400; } // a starter does not fill in somewhere else while he is supposed to be sitting
      if (T_.rest && T_.rest.has(c.p.id)) sc -= 40; // a planned series off
      if (pkgOnlyBlock(g, c.p.id, key)) sc -= 600; // here only for a package's downs
      if (slot !== 'QB' && c.p.pos === 'QB') sc -= 80; // a quarterback is not your third tight end
      if (g.pbNeed && slot !== 'QB' && c.p.a) { const k = pbOf(c.p), need = g.pbNeed[s]; if (k < need) sc -= (need - k) * 0.3; } // he does not know this call
      if (g.ps[c.p.id] && g.ps[c.p.id].last === name) sc += 1.5; // continuity: no needless shuffling
      if (opts.score && !list) sc += opts.score(c.p, slot);
      if (ovIds.has(c.p.id)) sc -= 600; // spoken for by an override somewhere in this look
      if (sc > bs) { bs = sc; best = c; }
    }
    if (ovP) best = { p: ovP, r: 0 };
    if (!best) { const pool = sameSide(spot).filter(p => !used.has(p.id) && p.pos !== 'K' && p.pos !== 'P' && (slot === 'QB' || p.pos !== 'QB')).sort((a, b) => (b.a ? slotRating(b, spot) : 20) - (a.a ? slotRating(a, spot) : 20)); best = { p: pool[0] || T_.roster.find(p => !used.has(p.id)) || T_.roster[0], r: 30 }; }
    used.add(best.p.id);
    const pen = best.p.a ? (ax !== null ? linePen(best.p, ax) : comfortPen(best.p, spot)) : 0; // how well he knows this spot; his own attributes do the rest
    const ent = { p: best.p, slot, name, spot, grp, x, depth: depth || 0, pen, s }; { const lw = opts.reps ? opts.reps(slot, x, depth, name) : ax !== null ? lineBlend(ax) : null; if (lw) ent.lw = lw; }
    if (plan) ent.why = pl ? pl.why : 'staff'; if (ax !== null) ent.ax = ax;
    out.push(ent); at.set(ent, oi);
  }
  out.sort((a, b) => at.get(a) - at.get(b));
  // Coming off for a breather: a rotation snap, a tired man, a planned series off. Whoever comes off is replaced by a man further down
  // that job's list who is not on the field (and is not himself sitting this snap out). It never moves anyone else, and with nobody
  // behind him he stays in. Done last, once every spot is settled, so a breather cannot take a man another spot is counting on.
  if (plan && !g.preview) { const onF = new Set(out.map(e => e.p.id));
    const eff = (q, p, i) => -i * 14 * (ROT_GAP[q.grp] || 1) - fatPenalty(g, p, q.grp) - (T_.rest && T_.rest.has(p.id) ? 40 : 0);
    for (const e of out) { const a = plan[e.name]; if (!a || a.why === 'ov') continue; const q = plan._slots.find(x => x.name === e.name);
      const later = q.list.map((id, i) => ({ id, i, p: T_.roster.find(p => p.id === id) })).filter(x => x.i > a.i && x.p && inRoom(x.p, q.spot) && !onF.has(x.id) && !plan._taken.has(x.id) && !pkgOnlyBlock(g, x.id, q.key)); if (!later.length) continue;
      const hit = g.pre ? false : opts.rot ? opts.rot(q.key) : rand() < rotOf(chart, ROT_BAND[q.key] || !opts.rotKeyOf ? q.key : opts.rotKeyOf(q.name));
      let sub = null, why = 'rot';
      if (hit) sub = later[0];
      else { let bs = eff(q, a.p, a.i); for (const x of later) { const sc = eff(q, x.p, x.i); if (sc > bs) { bs = sc; sub = x; } } why = 'tired'; }
      if (sub) { e.p = sub.p; e.why = why; e.pen = sub.p.a ? (e.ax !== undefined ? linePen(sub.p, e.ax) : comfortPen(sub.p, e.spot)) : 0; onF.add(sub.id); } } }
  return out;
}
// how much a playbook spreads the backfield work: 0 = one workhorse, 1 = a full committee
function rbLean(g, s) { const ot = g.cx && g.cx[s] && g.cx[s].ot; return clamp((0.8 - (ot && ot.rb1 !== undefined ? ot.rb1 : 0.65)) / 0.3, 0, 1); }
// Offensive eleven for a personnel grouping
function offUnit(g, s, pers, call) {
  const T_ = g.side[s];
  const skill = PERSONNEL[pers];
  const fm = call && call.fm ? call.fm : FORM_HOME[pers], snap = call && call.form ? call.form : formSnap(pers, fm), str = call && call.str === -1 ? -1 : 1, flex = FORMS[pers] && FORMS[pers][fm] && FORMS[pers][fm]._flex || [];
  const slots = [['QB', 'QB', 0, backSpot(snap, fm, 'QB')[1]], ...OL_SLOTS.map(o => [o, o, OL_X[o], 0])];
  const order = ['RB', 'X', 'Z', 'SLOT', 'Y', 'H', 'FB', 'Y2', 'SLOT2', 'OL6'].filter(k => skill.includes(k));
  for (const k of order) { const b = k === 'RB' || k === 'FB' ? backSpot(snap, fm, k) : null; slots.push([k, k, (b ? b[0] : formX(pers, fm, k)) * str, b ? b[1] : 1]); }
  const done = u => { for (const e of u) if (flex.includes(e.name)) e.flex = true; return u; }, oneTE = skill.includes('Y') && !skill.includes('H');
  // running back usage: committee share, a third-down back on passing downs
  const rbScore = (p, slot) => {
    if ((slot === 'Y' || slot === 'H' || slot === 'Y2') && p.spot === 'FB') return -13; // a fullback is not your tight end
    // one tight end on the field on a passing down: the man who catches it has a case over the man who blocks
    if (slot === 'Y' && oneTE && call && call.passDown && p.a && SPOTS[p.spot] && SPOTS[p.spot].g === 'TE') return ((ea0(p, 'rte') + ea0(p, 'hnd') + ea0(p, 'cth')) / 3 - (ea0(p, 'rbk') + ea0(p, 'pbk')) / 2) * 0.3;
    if (slot !== 'RB' || !p.a) return 0;
    // the right back for the down: hands and protection on passing downs, strength and balance on short yardage
    // How readily he is swapped out follows the playbook: a system built around one back keeps him in unless the other man is far better at it; a committee system swaps freely.
    const lean = rbLean(g, s);
    const sit = call && call.passDown ? ((ea0(p, 'hnd') + ea0(p, 'pbk') + ea0(p, 'rte')) / 3 - 60) * (0.45 + lean * 0.9) : g.togo <= 2 && (g.down >= 3 || g.ydl >= 98) ? ((ea0(p, 'str') + ea0(p, 'bal')) / 2 - 70) * (0.5 + lean * 2.0) : 0;
    if (p.spot !== 'RB') return (p.spot === 'FB' ? -14 : -16) + Math.min(0, sit); // a receiver in the backfield is a gadget, not a feature back: judged on the same down as the backs, never helped by it
    const sitR = Math.max(-12, sit); // a real back is marked down for the wrong down, but never below a man who is not a back at all
    if (!T_.rb2Turn) return sitR;
    // committee series: the No. 2 back gets his drive unless he's hopelessly outclassed
    const backs = T_.depth.RB.filter(x => x.p.spot === 'RB');
    const rb2 = backs[T_.rb3Turn && backs[2] && backs[1].r - backs[2].r <= 14 ? 2 : 1]; // the third back gets the odd series
    // even a star gets spelled, and the series that belongs to the next man stays his on passing downs too: a workhorse does not come back in for every third and long
    return sitR + (rb2 && p.id === rb2.p.id && backs[0].r - rb2.r <= 45 ? backs[0].r - rb2.r + 2 : 0);
  };
  const chart = userChart(g, s, 'off');
  if (!chart) return done(fillSlots(g, s, slots, OFF_SLOT, { score: rbScore }));
  const shortYd = g.togo <= 2 && (g.down >= 3 || g.ydl >= 98);
  const rbKey = call && call.passDown && hasList(chart, 'RB3D') ? 'RB3D' : shortYd && hasList(chart, 'RBSY') ? 'RBSY' : 'RB';
  const downJob = name => name === 'RB' ? (call && call.passDown ? 'RB3D' : shortYd ? 'RBSY' : null) : name === 'Y' && oneTE && call && call.passDown ? 'Y3D' : null;
  return done(fillSlots(g, s, slots, OFF_SLOT, {
    score: rbScore, chart, pkgKeys: [], ov: name => { const k = offSubKey(chart, pers, fm, name, downJob(name)); return k ? chart.ov[k] : undefined; }, keyOf: name => name === 'RB' ? rbKey : name === 'Y' && oneTE && call && call.passDown && hasList(chart, 'Y3D') ? 'Y3D' : name,
    rot: key => key === 'RB' ? !!T_.rb2Turn : rand() < rotOf(chart, key),
  }));
}
// ---------- user depth charts (t.dch): lists by chart key, #2 rotation share, auto per unit ----------
const DEF_CHART_KEY = { LE: 'EDGE1', LOLB: 'EDGE1', RE: 'EDGE2', ROLB: 'EDGE2', DT1: 'IDL1', LDE: 'IDL1', LT: 'IDL1', DT2: 'IDL2', RDE: 'IDL2', DT: 'IDL2', RT: 'IDL2',
  NT: 'NT', WLB: 'WLB', MLB: 'MLB', SAM: 'SAM', CB1: 'CB1', CB2: 'CB2', NCB: 'NCB', DIME: 'DIME', FS: 'FS', SS: 'SS' };
const CHART_SPOT = { QB: 'QB', RB: 'RB', RB3D: 'RB', RBSY: 'RB', Y3D: 'TEH', FB: 'FB', X: 'WRX', Z: 'WRZ', SLOT: 'SLOT', SLOT2: 'SLOT', Y: 'TEY', H: 'TEH', Y2: 'TEY', OL6: 'RT',
  LT: 'LT', LG: 'LG', C: 'C', RG: 'RG', RT: 'RT', EDGE1: 'EDGE', EDGE2: 'EDGE', IDL1: 'DT', IDL2: 'DT', NT: 'NT', RUSH: 'EDGE', MLB: 'MLB', WLB: 'WLB', SAM: 'WLB',
  CB1: 'CB', CB2: 'CB', NCB: 'NCB', DIME: 'NCB', FS: 'FS', SS: 'SS', NOSE: 'NT', SHADE: 'DT', T3: 'DT', END: 'DE', WIDE: 'EDGE', OLB: 'EDGE', WE: 'DE', SE: 'DE', WOLB: 'EDGE', SOLB: 'EDGE', DT: 'DT', WEDGE: 'EDGE', SEDGE: 'EDGE', CB: 'CB', WLBP: 'WLB', NCBP: 'NCB', K: 'K', P: 'P', KR: 'RB', PRET: 'RB', KO: 'SS', KRU: 'TEH', PU: 'SS', PRU: 'CB', RUSHE: 'EDGE', RUSHI: 'DT', BIGN: 'SS' };
// ---- the jobs on a defensive chart: seats ----
// A seat is a man the coach keeps on the field in a package. Whatever look he calls, the same men line up, only at other
// techniques: who is on the field changes with the package, not the look. Every pair on the line is weak and strong (the front
// sets to the offense's strength). 4-3: nose, 3-technique, weak end, strong end · 3-4: nose, weak end, strong end, weak and
// strong outside linebackers · nickel and dime: two tackles, weak edge, strong edge · goal line: the base men and a tackle.
const SEAT_ROWS = {
  even: { LE: 'WE', NT: 'NOSE', DT: 'T3', RE: 'SE' },
  odd: { LOLB: 'WOLB', LDE: 'WE', NT: 'NOSE', RDE: 'SE', ROLB: 'SOLB' },
  sub: { LE: 'WEDGE', DT1: 'DT', DT2: 'DT', RE: 'SEDGE' },
  glEven: { LE: 'WE', LT: 'T3', NT: 'NOSE', RT: 'DT', RE: 'SE' },
  glOdd: { LE: 'WOLB', LT: 'WE', NT: 'NOSE', RT: 'SE', RE: 'SOLB' },
};
const LINE_SEATS = new Set(['NOSE', 'T3', 'WE', 'SE', 'WOLB', 'SOLB', 'DT', 'WEDGE', 'SEDGE']), SUB_SEATS = new Set(['DT', 'WEDGE', 'SEDGE']);
const STAND_SEATS = new Set(['WOLB', 'SOLB']); // the 3-4's stand-up edges
const RUSH_AX = { RUSHI: 1.35, RUSHE: 3.3 }; // the pass-down rushers: a 3-technique inside, a 9 outside
function isOddFront(front) { return front === '3-4' || front === 'Tite'; }
function seatKey(name, front, pkg) {
  const odd = isOddFront(front), m = pkg === 'NICKEL' || pkg === 'DIME' ? SEAT_ROWS.sub : pkg === 'GL' ? (odd ? SEAT_ROWS.glOdd : SEAT_ROWS.glEven) : odd ? SEAT_ROWS.odd : SEAT_ROWS.even;
  return m[name] || null;
}
function defRoleKey(name, slot, x, depth, front, pkg) {
  const grp = DEF_SLOT[slot] ? DEF_SLOT[slot][1] : null;
  if (grp === 'DL') return seatKey(name, front, pkg) || 'DT';
  return slot === 'CB' ? 'CB' : slot === 'BIGN' ? 'NCB' : slot;
}
// the same job on a passing down, where you may want a different man (nickel and dime only)
function defPassKey(name, slot) { const grp = DEF_SLOT[slot] ? DEF_SLOT[slot][1] : null; return grp === 'DL' ? (name === 'LE' || name === 'RE' ? 'RUSHE' : 'RUSHI') : slot === 'WLB' ? 'WLBP' : slot === 'NCB' ? 'NCBP' : null; }
function defLookKey(front, pkg, look, pass) { return pkg + '|' + ((look && look.n) || '') + '|' + (pass ? 'P' : 'R'); }
// ---- how a man fits where he lines up ----
// On the line he is read between its four points (lineSlotRating). A stand-up strong-side edge (the 3-4's strong outside
// linebacker, a Sam walked up on the tight end) drops into coverage on most passing snaps, about half of all his snaps, and that
// half reads as a Will (space). Off the ball a Mike is the box, a Will is space and a Sam half of each. Corners play outside or in
// the slot; the free safety plays deep, and the strong safety plays the box except on the coach's two-high snaps, when he is deep
// too. A big nickel (a safety in the slot) is half slot, half box.
const DROP_SHARE = 0.5;
function rowFit(p, slot, x, depth, seat, high) {
  if (!p.a) return p.ovr || 40;
  const grp = DEF_SLOT[slot] ? DEF_SLOT[slot][1] : null, ax = Math.abs(x || 0), d = depth || 0;
  if (grp === 'DL' && d < ON_LINE) { const r = lineSlotRating(p, ax); return seat === 'SOLB' ? (1 - DROP_SHARE) * r + DROP_SHARE * slotRating(p, 'WLB') : r; }
  if (grp === 'LB') {
    if (d < 2 && ax >= 2.4) return (1 - DROP_SHARE) * (lineRating(p, ax) - comfortPen(p, 'WLB') - (p.rook || 0)) + DROP_SHARE * slotRating(p, 'WLB'); // walked up on the edge: the line's job in a linebacker's stance
    return slot === 'SAM' ? (slotRating(p, 'MLB') + slotRating(p, 'WLB')) / 2 : slotRating(p, DEF_SLOT[slot][0]);
  }
  if (slot === 'BIGN') return (slotRating(p, 'NCB') + slotRating(p, 'SS')) / 2;
  if (slot === 'SS') { const h = high === undefined ? 0.45 : clamp(high, 0, 1); return (1 - h) * slotRating(p, 'SS') + h * slotRating(p, 'FS'); }
  return slotRating(p, DEF_SLOT[slot] ? DEF_SLOT[slot][0] : slot);
}
// which spots his snaps there teach (a stand-up edge's drops are linebacker work)
function rowReps(slot, x, depth, seat) {
  const grp = DEF_SLOT[slot] ? DEF_SLOT[slot][1] : null, ax = Math.abs(x || 0), d = depth || 0;
  if (grp === 'DL' && d < ON_LINE) { const lw = lineBlend(ax); return seat === 'SOLB' ? [...lw.map(([k, w]) => [k, w * (1 - DROP_SHARE)]), ['WLB', DROP_SHARE]] : lw; }
  if (grp === 'LB' && d < 2 && ax >= 2.4) return [...lineBlend(ax).map(([k, w]) => [k, w * (1 - DROP_SHARE)]), ['WLB', DROP_SHARE]];
  return null;
}
const baseKey = k => { const i = k.indexOf(':'); return i < 0 ? k : k.slice(i + 1); }; // 'NICKEL:MLB' -> 'MLB'
const CHART_UNIT = k0 => { const k = baseKey(k0); return ['K', 'P', 'KR', 'PRET', 'KO', 'KRU', 'PU', 'PRU'].includes(k) ? 'st' : ['EDGE1', 'EDGE2', 'IDL1', 'IDL2', 'NT', 'RUSH', 'RUSHE', 'RUSHI', 'MLB', 'WLB', 'SAM', 'CB1', 'CB2', 'NCB', 'DIME', 'FS', 'SS', 'BIGN', 'NOSE', 'SHADE', 'T3', 'END', 'WIDE', 'OLB', 'CB', 'WLBP', 'NCBP', 'WE', 'SE', 'WOLB', 'SOLB', 'DT', 'WEDGE', 'SEDGE'].includes(k) ? 'def' : 'off'; };
// the QB the staff (or your chart) has under center
function starterQB(g, s) {
  const p = chartFirst(g, s, 'QB') || (g.side[s].depth.QB[0] ? g.side[s].depth.QB[0].p : null);
  if (p) return p;
  const e = offUnit(g, s, '11', null).find(x => x.slot === 'QB'); // nobody can play QB: whoever is taking the snaps
  return e ? e.p : null;
}
// ---- formation subs: who plays a spot in one look only (chart.ov) ----
// The key is the look and the spot: '11|Bunch:X' for a formation, 'NICKEL|Wide|R:CB1' for a defensive look ('|P' for a passing-down
// job). Older saves also have '11:X', every formation of a grouping. A sub is for the job he was given: the one-down men (the
// third-down back, the pass rushers) still come in on their down, unless they are subbed in that look too. These find the key in force.
function offSubKey(chart, pers, fm, name, down) { // down: the one-down job that takes this spot on this snap, if any
  const o = chart && chart.ov, a = pers + '|' + fm + ':'; if (!o) return null;
  if (down && o[a + down] !== undefined) return a + down;
  if (!(down && hasList(chart, down)) && o[a + name] !== undefined) return a + name;
  return o[pers + ':' + name] !== undefined ? pers + ':' + name : null;
}
function defSubKey(chart, front, pkg, look, pass, name, slot) {
  const o = chart && chart.ov, k = defLookKey(front, pkg, look, pass) + ':' + name; if (!o) return null;
  if (o[k] !== undefined || !pass) return o[k] !== undefined ? k : null;
  const job = defPassKey(name, slot), r = defLookKey(front, pkg, look, false) + ':' + name;
  return !(job && hasList(chart, job)) && o[r] !== undefined ? r : null;
}
function hasList(chart, k) { return chart.lists[k] && chart.lists[k].length; }
function userChart(g, s, unit) { if (g.scrim && g.scrim.chart) return g.scrim.chart[unit === 'st' ? 'none' : 'lists'] ? g.scrim.chart : null; const t = T(g.tids[s]);
  if (!(state.settings.autoUser && t.id === state.userTid) && t.dch && !t.dch.auto[unit]) return t.dch; // your own units
  if (unit === 'st' || g.pre || typeof staffChart !== 'function') return null; // (a preview shows the staff's chart too: what Sunday will look like)
  return staffChart(t.id); } // everyone else, and the units you leave to your staff: the staff's chart
function chartFirst(g, s, key) {
  const chart = userChart(g, s, CHART_UNIT(key));
  if (!chart || !hasList(chart, key)) return null;
  for (const id of chart.lists[key]) { const p = g.side[s].roster.find(x => x.id === id); if (p) return p; }
  return null;
}
function ea0(p, k) { return p.a && p.a[k] !== undefined ? p.a[k] : 25; }
// what a package asks of a spot: sub packages want a linebacker who can cover, base and goal line want one who can stop the run
function pkgRoleBias(p, slot, pkg) {
  if (!p.a || !DEF_SLOT[slot] || DEF_SLOT[slot][1] !== 'LB') return 0;
  const cov = (ea0(p, 'zone') + ea0(p, 'man') + ea0(p, 'spd')) / 3, run = (ea0(p, 'tkl') + ea0(p, 'shed') + ea0(p, 'str')) / 3;
  return pkg === 'NICKEL' || pkg === 'DIME' ? (cov - run) * 0.3 : (run - cov) * 0.18;
}
// Defensive eleven for a package; sub-rush puts the best four pass rushers on the line
function defUnit(g, s, front, pkg, subRush, bign, look) {
  let layout = packageLayout(front, pkg, look);
  if (bign) layout = layout.map(l => l[0] === 'NCB' ? ['NCB', 'BIGN', l[2], l[3]] : l);
  const fix = u => { for (const e of u) if (e.slot === 'BIGN') e.slot = 'NCB'; return u; }; // he plays the nickel's job
  // coaches keep players in their own rooms: a safety is not a linebacker just because he grades out close
  const DB_POS = { CB: 1, S: 1 };
  const score = (p, slot) => { const grp = DEF_SLOT[slot][1]; return pkgRoleBias(p, slot, pkg) + (subRush && grp === 'DL' && p.a ? (rushOf(p) - 60) * 0.35 : 0) - (grp === 'LB' && p.pos !== 'LB' ? 7 : grp === 'DB' && !DB_POS[p.pos] ? 7 : 0); };
  // how each man fits where this look puts him (see rowFit)
  let high = 0.45; try { high = g.cx && g.cx[s] && g.cx[s].dt ? g.cx[s].dt.high : defTend(T(g.tids[s])).high; } catch (e) { high = 0.45; }
  const fit = (p, slot, x, depth, name) => rowFit(p, slot, x, depth, seatKey(name, front, pkg), high), reps = (slot, x, depth, name) => rowReps(slot, x, depth, seatKey(name, front, pkg));
  const chart = userChart(g, s, 'def');
  if (!chart) return fix(fillSlots(g, s, layout, DEF_SLOT, { score, fit, reps }));
  // your chart: every spot is a role you filled once. On passing downs in sub packages the pass-down version of a role takes over if you
  // named one. An override puts one man at one spot in one look.
  if (bign) { layout = packageLayout(front, pkg, look); } // on your chart a big nickel is whoever you put in the nickel role
  // a pass-down job with fewer men named than it has spots falls back on the regular job's order for the rest
  const lists = Object.create(chart.lists), ch = { lists, rot: chart.rot, ov: chart.ov, auto: chart.auto, staff: chart.staff };
  return fix(fillSlots(g, s, layout, DEF_SLOT, { score, fit, reps, chart: ch, pkgKeys: [], rotKeyOf: () => '-', ov: name => { const l = layout.find(r => r[0] === name), k = defSubKey(chart, front, pkg, look, subRush, name, l && l[1]); return k ? chart.ov[k] : undefined; },
    keyOf: (name, slot, x, depth) => { const role = defRoleKey(name, slot, x, depth, front, pkg);
      if (subRush) { const k = defPassKey(name, slot); if (k && hasList(chart, k)) { const kk = '~' + k + ':' + role; if (!lists[kk]) lists[kk] = [...chart.lists[k], ...(chart.lists[role] || []).filter(id => !chart.lists[k].includes(id))]; return kk; } }
      return role; } }));
}
function kickUnitPlayer(g, s, spot) {
  const d = g.side[s].depth[spot], pick = chartFirst(g, s, spot);
  return { p: pick || (d.length ? d[0].p : g.side[s].roster[0]), slot: spot, name: spot, spot, grp: 'QB', x: 0, depth: 0, pen: 0, s };
}
// Return man: best open-field runner who isn't a key starter
function returner(g, s, punt) {
  const T_ = g.side[s];
  const chosen = (punt && chartFirst(g, s, 'PRET')) || chartFirst(g, s, 'KR');
  if (chosen) return { p: chosen, slot: 'KR', name: 'KR', spot: 'RB', grp: 'RB', x: 0, depth: 0, pen: 0, s };
  let best = null, bs = -1e9;
  for (const p of T_.roster) {
    if (!p.a || !['RB', 'WRX', 'WRZ', 'SLOT', 'CB', 'NCB', 'FS', 'SS'].includes(p.spot)) continue;
    let sc = p.a.spd * 0.3 + p.a.bur * 0.2 + (p.a.elu || 30) * 0.25 + (p.a.vis || 30) * 0.15 + (p.a.bsec || 50) * 0.1;
    if (p.ovr >= 80) sc -= 6; // teams protect stars
    if (sc > bs) { bs = sc; best = p; }
  }
  return { p: best || T_.roster[0], slot: 'KR', name: 'KR', spot: 'RB', grp: 'RB', x: 0, depth: 0, pen: 0, s };
}
// Coverage-unit quality (backups who play special teams)
function coverUnitScore(g, s) {
  const T_ = g.side[s];
  const pool = T_.roster.filter(p => p.a && ['WLB', 'MLB', 'SS', 'FS', 'NCB', 'CB', 'RB', 'TEH'].includes(p.spot)).sort((a, b) => a.ovr - b.ovr).slice(0, 10);
  if (!pool.length) return 60;
  return avg(pool.map(p => (p.a.spd + (p.a.tkl || 40) + (p.a.bur || 50)) / 3));
}

// diminishing returns on rating gaps: big edges matter, but not linearly forever
function soft(x, cap) { return cap * Math.tanh(x / cap); }
// the same with a different limit on each side: x > 0 is the attacker's edge, x < 0 the blocker's
function soft2(x, up, dn) { return x >= 0 ? soft(x, up) : soft(x, dn); }

// Effective attribute for an on-field player this snap
// ---- body: how big he is for his position ----
// w: weight, h: height, len: reach (height and arm length), each in standard deviations from the norm at his own spot.
// Everything below is a trade: mass anchors and drives but is slower to move; length keeps blockers off and closes
// throwing lanes but plays high. Centred on each position's norm, so the league averages do not move.
const NO_BODY = { w: 0, h: 0, len: 0 }, BODY_CACHE = new WeakMap(); // kept off the player so it never reaches a save
function bod(e) {
  const p = e && e.p;
  if (!p || !p.m || !p.spot || !SPOTS[p.spot]) return NO_BODY;
  const c = BODY_CACHE.get(p);
  if (c && c.s === p.spot && c.wt === p.m.wt && c.ht === p.m.ht) return c;
  const b = SPOTS[p.spot].body, w = clamp((p.m.wt - b[2]) / b[3], -2.5, 2.5), h = clamp((p.m.ht - b[0]) / b[1], -2.5, 2.5);
  const arm = clamp(((p.m.arm || b[4]) - (b[4] + (p.m.ht - b[0]) * 0.35)) / 0.6, -2.5, 2.5); // arms long or short for his height
  const v = { s: p.spot, wt: p.m.wt, ht: p.m.ht, w, h, len: clamp(h * 0.65 + arm * 0.35, -2.5, 2.5) };
  BODY_CACHE.set(p, v); return v;
}
// the ordinary man at a job: the play is run again with him to say what it was worth before the player made it better or worse
const AVG_GRP = { QB: [['QB'], 32], RB: [['RB'], 48], FB: [['FB'], 16], WRX: [['WRX', 'WRZ', 'SLOT'], 96], WRZ: [['WRX', 'WRZ', 'SLOT'], 96], SLOT: [['WRX', 'WRZ', 'SLOT'], 96], TEY: [['TEY', 'TEH'], 48], TEH: [['TEY', 'TEH'], 48],
  CB: [['CB', 'NCB'], 80], NCB: [['CB', 'NCB'], 80], FS: [['FS', 'SS'], 64], SS: [['FS', 'SS'], 64], MLB: [['MLB', 'WLB'], 64], WLB: [['MLB', 'WLB'], 64],
  LT: [['LT', 'RT'], 64], RT: [['LT', 'RT'], 64], LG: [['LG', 'C', 'RG'], 96], C: [['LG', 'C', 'RG'], 96], RG: [['LG', 'C', 'RG'], 96],
  NT: [['NT', 'DT'], 80], DT: [['NT', 'DT'], 80], DE: [['DE', 'EDGE'], 80], EDGE: [['DE', 'EDGE'], 80], K: [['K'], 32], P: [['P'], 32] };
function avgMan(g, spot) {
  const G = AVG_GRP[spot]; if (!G) return null;
  const c = g._avg || (g._avg = {}), key = G[0][0]; if (c[key] !== undefined) return c[key];
  const pool = Object.values(state.players).filter(p => p.a && p.m && p.tid >= 0 && G[0].includes(p.spot)).sort((a, b) => b.ovr - a.ovr).slice(0, G[1]);
  if (pool.length < 4) return c[key] = null;
  const a = {}, m = { ht: 0, wt: 0, arm: 0 }, n = pool.length;
  for (const p of pool) { for (const k in p.a) a[k] = (a[k] || 0) + p.a[k] / n; m.ht += p.m.ht / n; m.wt += p.m.wt / n; m.arm += (p.m.arm || 32) / n; }
  return c[key] = { id: -9, a, m, spot: key, pos: pool[0].pos, pb: 96 };
}
function avgEnt(g, e) { const p = e && e.p ? avgMan(g, e.p.spot) : null; return p ? Object.assign({}, e, { p, pen: 0, bust: false }) : null; }
// how far he is above or below an ordinary man at the job in a skill that only bends another one (Zone Feel, Ball Tracking): zero on average, by design
function rangeMod(e) { return modOf(e, 'zone') * 0.5 + modOf(e, 'spd') * 0.3 + modOf(e, 'pur') * 0.2; } // how much field a deep safety covers: his eyes, his legs, his angle
function chaseMod(e) { return modOf(e, 'pur') * 0.75 + modOf(e, 'spd') * 0.25; } // getting to the ball: the angle he takes and the legs to finish it
function spaceOf(g, e) { return SPOTS[e.spot] && SPOTS[e.spot].t.spc !== undefined ? ea(g, e, 'spc') : ea(g, e, 'rbk'); } // blocking on the move, for a man whose job has it
function modOf(e, k) { const p = e && e.p, S = e && SPOTS[e.spot]; return p && p.a && p.a[k] !== undefined && S && S.t[k] !== undefined ? (p.a[k] - tMean(S.t[k])) * TUNE.spread : 0; }
// how good a rusher he is, hands and feet together: what counts once he is on the quarterback
function rushQ(g, e) { return ea(g, e, 'hfi') * 0.5 + ea(g, e, 'rft') * 0.5; }
// a feel for zones: worth most underneath, where there are windows to sit down in, and less deep, where it is a race
function zoneFeel(e, band) { return soft(modOf(e, 'zfl'), TUNE.zoneCap) * TUNE.zoneFeel * (band === 'D' ? 0.3 : band === 'I' ? 0.5 : 0.55); }
// the chance he gets under a deep ball that is within reach (an ordinary man: half of them)
function trackOdds(e) { return 1 / (1 + Math.exp(-(modOf(e, 'trk') * TUNE.trackSkill + modOf(e, 'spd') * TUNE.trackSpeed))); }
// catch radius, in inches over a six-foot man with 32-inch arms and an ordinary leap: height, arms, and how high he gets
// up: how much of a jump ball this throw is (0 a slant in traffic, 1 a fade or a deep ball). Reach counts everywhere, less underneath.
function radius(g, e, up) {
  const p = e && e.p; if (!p || !p.m) return 0;
  if (up === undefined) up = 1;
  return ((p.m.ht - 72) + ((p.m.arm || 32) - 32)) * (TUNE.reachShort + (1 - TUNE.reachShort) * up) + (p.a && p.a.jmp !== undefined ? (ea(g, e, 'jmp') - 70) * 0.26 * up * TUNE.leapW : 0); // on a true jump ball the leap is worth more than the inches alone: he is the one who gets there first
}
// 0 under about six yards, half at thirteen, all of it at twenty and on anything thrown into the end zone
function jumpBall(air, toGoal) { return air >= toGoal - 1 && toGoal <= 25 && air >= 3 ? 1 : clamp((air - 6) / 14, 0, 1); }
function ea(g, e, k) {
  const p = e.p;
  if (!p.a) return 45 + (p._gs || 0);
  let v = p.a[k] !== undefined ? p.a[k] : 25;
  const pool = ATTRS[k] ? ATTRS[k][3] : null;
  v = 70 + (v - 70) * (pool === 'pass' ? (v < 70 ? TUNE.spreadQBlow : TUNE.spreadQB) : TUNE.spread);
  v += p._gs || 0;
  if (p.rust) v -= p.rust * TUNE.rust;
  const grp = ATTRS[k] ? ATTRS[k][2] : null;
  if (grp === 'T' || grp === 'M') v -= e.pen;
  if (grp === 'M') v -= (100 - pbOf(p)) * 0.05; // still thinking instead of playing
  if (e.bust) v -= 18; // blew the assignment
  const st = g.ps[p.id];
  if (st && st.fat > TUNE.fatFree) v -= (st.fat - TUNE.fatFree) * (grp === 'E' ? 0.8 : 0.35);
  return v;
}

// After each snap: on-field players tire, everyone else recovers
function tickFatigue(g, units) {
  const on = new Set();
  for (const e of units) {
    if (!e || !e.p || e.p.id < 0) continue;
    on.add(e.p.id);
    const st = g.ps[e.p.id];
    if (!st) continue;
    const load = FAT[e.grp] ? FAT[e.grp][0] : 0.5;
    const stam = e.p.h ? e.p.h.stam : 60;
    st.fat += load * (g.cx && e.s !== undefined && g.cx[e.s] ? clamp(1.25 - g.cx[e.s].cond / 200, 0.8, 1.2) : 1) * (1.35 - stam / 100) * (1 + (e.p.wear || 0) * 0.02) * (e.extraLoad || 1) * (1 + bod(e).w * TUNE.sizeFat); // a heavier man tires sooner
    st.snp++;
    if (g.pre) { const sq = st.sq || (st.sq = [0, 0, 0]); sq[g.q <= 1 ? 0 : g.q === 2 ? 1 : 2]++; }
    st.last = e.name;
    if (e.lw) { const sp = st.sp || (st.sp = {}); for (const [k, w] of e.lw) sp[k] = Math.round(((sp[k] || 0) + w) * 100) / 100; } // reps along the line count toward the points either side
    else if (e.spot) { const sp = st.sp || (st.sp = {}); sp[e.spot] = (sp[e.spot] || 0) + 1; }
  }
  for (const id in g.ps) if (!on.has(+id)) { const st = g.ps[id]; st.fat = Math.max(0, st.fat - 1.25); }
}

// Depth chart as the engine sees it right now (for roster screens): 11 personnel, nickel + base defense, specialists
function depthView(tid) {
  const g = { tids: [tid, tid], side: [null, null], ps: {}, famPen: [0, 0], preview: true };
  initSide(g, 0);
  const front = defTend(T(tid)).front;
  return {
    off: offUnit(g, 0, '11', null), nickel: defUnit(g, 0, front, 'NICKEL', false), base: defUnit(g, 0, front, 'BASE', false),
    k: kickUnitPlayer(g, 0, 'K'), p: kickUnitPlayer(g, 0, 'P'),
  };
}
// Newer modules are pulled in from here rather than listed in index.html, so a browser holding an older copy of that page still loads a complete game.
if (typeof document !== 'undefined' && typeof ST_KEYS === 'undefined') document.write('<script src="js/engine/teams.js?v=' + Date.now() + '"></script>');
