'use strict';
// =====================================================================
//  SCOUTING LANGUAGE — graded strength/weakness phrases and organic player profiles
//  Everything here describes what scouts THINK they see (fogged by confidence), never true numbers.
//  TRAITS[attr] = { p: [mild, solid, elite], n: [mild, bad, awful] } — each a list of variants.
// =====================================================================
const TRAITS = {
  st: { p: [['Contributes on special teams', 'Can cover kicks', 'Useful in the kicking game'], ['Core special teamer', 'Plays on every kick-coverage unit', 'Runs down kicks with bad intentions', 'Four-phase special teams player'], ['Special teams ace', 'One of the best kick-coverage men in the league', 'Makes his living on special teams', 'First man down the field on every kick']],
    n: [['Limited special teams value', 'Not much help in the kicking game'], ['Does not help on special teams', 'Not a factor covering kicks', 'Has never been a special teams player'], ['A liability covering kicks', 'Offers nothing on special teams']] },
  spd: { p: [['Good long speed', 'Runs well for the position', 'Enough speed to threaten a defense'], ['Plus speed', 'Pulls away in the open field', 'Legit vertical speed'], ['Rare long speed', 'Track speed', 'One of the fastest players on the field', 'Blazing top gear']],
    n: [['A step slow', 'Average speed at best', 'Builds speed slowly', 'Not a burner'], ['Lacks top-end speed', 'Gets caught from behind', 'Plays at one speed', 'Speed is a real limitation'], ['Painfully slow', 'Runs like he is in sand', 'No long speed to speak of', 'Cannot threaten anyone vertically']] },
  bur: { p: [['Gets going quickly', 'Decent short-area burst', 'Good initial quickness'], ['Explosive first step', 'Sudden mover', 'Hits top speed in a hurry'], ['Shot out of a cannon', 'Rare get-off', 'Explodes off the snap', 'Elite short-area burst']],
    n: [['A tick late off the ball', 'Ordinary burst', 'Needs a runway', 'Not sudden'], ['Slow to accelerate', 'Gears down and takes time to get going', 'Lacks a second gear', 'Labors to get started'], ['Heavy-footed', 'No burst whatsoever', 'Stuck in the mud off the snap', 'Glacial get-off']] },
  agi: { p: [['Moves well laterally', 'Loose hips', 'Changes direction without much wasted motion'], ['Fluid change of direction', 'Quick feet', 'Sinks his hips and redirects'], ['Rare short-area quickness', 'Stops on a dime', 'Joystick lateral agility']],
    n: [['A little tight in the hips', 'Rounds off his cuts', 'Straight-line athlete'], ['Stiff hips', 'Struggles to redirect', 'Labored change of direction', 'Plays tall and tight'], ['Robotic mover', 'Cannot change direction', 'Turns like a cruise ship']] },
  str: { p: [['Functional strength', 'Holds his ground', 'Plays stronger than he looks'], ['Powerful at the point of attack', 'Heavy hands', 'Moves people'], ['Rare play strength', 'Bully', 'Overpowers grown men', 'Weight-room freak']],
    n: [['Could add strength', 'Average power', 'Needs a year in the weight room'], ['Gets pushed around', 'Lacks anchor strength', 'Loses the leverage battle', 'Overpowered too often'], ['Gets tossed aside', 'Badly underpowered', 'Folds on contact']] },
  jmp: { p: [['Gets off the ground well', 'Good leaper'], ['Explosive leaper', 'Plays above the rim', 'High-points the ball'], ['Rare vertical explosion', 'Jumps out of the building', 'Wins everything in the air']],
    n: [['Ordinary leaper', 'Plays below the rim'], ['Earthbound', 'Does not win in the air'], ['Cannot get off the ground']] },
  siz: { p: [['Good size', 'Well put together'], ['Prototype size', 'Looks the part', 'Ideal frame'], ['Rare size', 'Enormous frame', 'Built in a lab']],
    n: [['A touch undersized', 'Lean frame'], ['Undersized', 'Lacks ideal length', 'Small for the position'], ['Tiny for the position', 'Size is a major question']] },
  sacc: { p: [['Accurate underneath', 'Throws a catchable ball'], ['Very accurate short and intermediate', 'Puts it on the numbers', 'Hits receivers in stride'], ['Pinpoint ball placement', 'Surgical underneath', 'Throws receivers open']],
    n: [['Inconsistent ball placement', 'Misses a few layups'], ['Scattershot short accuracy', 'Makes receivers work for it', 'Sprays the ball'], ['Cannot hit the easy ones', 'Wildly inaccurate']] },
  dacc: { p: [['Can hit the deep shot', 'Decent touch downfield'], ['Drops it in the bucket deep', 'Throws a beautiful deep ball'], ['Elite deep-ball accuracy', 'Hits a moving target 50 yards away']],
    n: [['Deep ball is hit or miss', 'Underthrows some shots'], ['Erratic deep ball', 'Leaves big plays on the field'], ['Cannot connect downfield', 'Deep ball is a prayer']] },
  arm: { p: [['Good arm', 'Can make most throws'], ['Big arm', 'Drives the ball outside the numbers', 'Makes every throw'], ['Cannon arm', 'Rare arm talent', 'Throws it through a wall']],
    n: [['Average arm', 'Ball loses steam downfield'], ['Limited arm', 'Struggles to drive the ball', 'Floats it to the sideline'], ['Noodle arm', 'Cannot stretch the field at all']] },
  proc: { p: [['Gets through his reads', 'Understands the offense'], ['Quick processor', 'Sees it fast', 'Gets to his second and third reads'], ['Elite processor', 'Wins before the snap', 'Sees the field like a coach']],
    n: [['A beat slow through progressions', 'Locks onto his first read at times'], ['Slow through progressions', 'One-read quarterback', 'Holds the ball too long'], ['Lost against complex looks', 'Cannot read a defense']] },
  dec: { p: [['Takes care of the ball', 'Mostly sound decisions'], ['Smart with the football', 'Takes what the defense gives him'], ['Elite decision-maker', 'Almost never puts the ball in danger']],
    n: [['Will force one now and then', 'Trusts his arm a little too much'], ['Forces throws', 'Throws into coverage', 'Turnover-prone decisions'], ['Reckless with the football', 'A turnover waiting to happen']] },
  pkt: { p: [['Comfortable in the pocket', 'Keeps his eyes downfield'], ['Calm in the pocket', 'Feels pressure and slides', 'Poised under duress'], ['Elite pocket presence', 'Ice water under pressure']],
    n: [['Gets antsy in the pocket', 'Drifts into pressure at times'], ['Panics under pressure', 'Sees ghosts', 'Bails from clean pockets'], ['Melts under pressure', 'Completely rattled by the rush']] },
  tor: { p: [['Can throw on the move', 'Functional outside the pocket'], ['Dangerous on the move', 'Accurate off-platform'], ['Elite off-script playmaker', 'Makes throws from any arm angle']],
    n: [['Better from a set base', 'Loses accuracy on the move'], ['Struggles outside the pocket', 'Mechanics fall apart on the run'], ['Statue who cannot throw on the move']] },
  ant: { p: [['Throws on time', 'Lets it go before the break on rhythm routes'], ['Throws receivers open', 'Ball is out before the break', 'Leads men away from coverage'], ['Elite anticipation', 'Completes balls nobody else would throw']],
    n: [['Likes to see it open first', 'A beat late on timing routes'], ['Waits for the receiver to come open', 'Late over the middle'], ['Never throws a man open', 'Needs his receiver standing alone']] },
  vis: { p: [['Finds the crease', 'Follows his blocks'], ['Patient, sees the cutback', 'Presses the hole and makes the right cut', 'Natural feel for running lanes'], ['Elite vision', 'Sees holes before they open']],
    n: [['Leaves some yards on the field', 'Bounces runs too often'], ['Misses running lanes', 'Runs into his own blockers', 'Impatient behind the line'], ['Blind runner', 'No feel for blocking schemes']] },
  elu: { p: [['Can make the first man miss', 'Some wiggle'], ['Makes defenders miss', 'Slippery in space', 'Shifty in the open field'], ['Ankle-breaker', 'Elite elusiveness', 'A nightmare to tackle in space']],
    n: [['Not much wiggle', 'Straight-line runner'], ['Goes down easy in space', 'Will not make anyone miss', 'No creativity after the catch'], ['Zero elusiveness', 'First tackler always gets him']] },
  bal: { p: [['Falls forward', 'Runs through arm tackles'], ['Runs through contact', 'Tough to bring down', 'Great contact balance'], ['Elite contact balance', 'Bounces off tacklers', 'Carries defenders for extra yards']],
    n: [['Goes down on solid contact', 'Average balance'], ['Goes down on first contact', 'Gets knocked off his path', 'Loses his feet easily'], ['Folds at the first hit', 'No contact balance']] },
  bsec: { p: [['Secure with the ball', 'Takes care of the football'], ['Very reliable ball security', 'Rarely puts it on the ground'], ['Vice-grip ball security']],
    n: [['Carries it a little loose', 'Occasional ball-security lapse'], ['Fumble issues', 'Puts the ball on the ground'], ['Fumble machine', 'Cannot be trusted with the ball']] },
  rte: { p: [['Runs solid routes', 'Understands leverage'], ['Polished route runner', 'Crisp in and out of breaks', 'Sets up defenders'], ['Elite route technician', 'Creates separation at will', 'Master of the route tree']],
    n: [['Routes need refinement', 'Rounds his breaks'], ['Raw route runner', 'Limited route tree', 'Telegraphs his breaks'], ['Cannot separate', 'Does not know how to run routes']] },
  rel: { p: [['Gets off the line cleanly', 'Decent release package'], ['Wins off the line', 'Beats press with quickness and hands'], ['Elite release', 'Unjammable at the line']],
    n: [['Can get hung up at the line', 'Release needs work'], ['Struggles vs. press', 'Gets rerouted by physical corners'], ['Erased by press coverage', 'Cannot get off a jam']] },
  hnd: { p: [['Catches what he should', 'Dependable hands'], ['Reliable hands', 'Plucks the ball away from his body', 'Sure-handed'], ['Elite hands', 'Catches everything', 'Vacuum hands']],
    n: [['Will drop the occasional easy one', 'Body catcher'], ['Concentration drops', 'Fights the ball', 'Inconsistent hands'], ['Hands of stone', 'Drops are a serious problem']] },
  cth: { p: [['Competes at the catch point', 'Can win in traffic'], ['Wins 50-50 balls', 'Strong hands in traffic', 'Big catch radius'], ['Dominant at the catch point', 'Mosses defenders', 'Elite above the rim']],
    n: [['Average in traffic', 'Does not win many contested balls'], ['Loses contested catches', 'Gets outmuscled at the catch point'], ['Disappears in traffic', 'Needs to be wide open']] },
  zfl: { p: [['Finds the soft spot', 'Settles down between defenders'], ['Always open against zone', 'Reads coverage on the move', 'Sits down in the right window'], ['Zones cannot find him', 'Sees the field like a quarterback']],
    n: [['Drifts through zones', 'Slow to see the soft spot'], ['Runs himself into coverage', 'Does not feel zone defenders'], ['Lost against zone', 'No idea where the holes are']] },
  trk: { p: [['Tracks the deep ball well', 'Adjusts to the ball in the air'], ['Runs under the deep ball', 'Finds it over his shoulder', 'Makes off-target deep throws look good'], ['Center-fielder tracking the deep ball', 'If it is in the air, he gets there']],
    n: [['Has to slow down for the deep ball', 'Finds the ball late'], ['Misjudges the deep ball', 'Loses it over his shoulder'], ['Cannot find the ball downfield', 'Deep throws land where he is not']] },
  pbk: { p: [['Holds up in pass protection', 'Solid pass sets'], ['Sturdy pass protector', 'Lands his punch', 'Rarely beaten in protection'], ['Elite pass protector', 'Shuts down his side', 'Brick wall in pass pro']],
    n: [['Can be beaten by good rushers', 'Pass sets need work'], ['Leaky in pass protection', 'Gives up pressure', 'A target for pass rushers'], ['Liability in pass protection', 'Turnstile in pass pro']] },
  rbk: { p: [['Gets a hat on people', 'Willing run blocker'], ['Road grader', 'Moves defenders off the ball', 'Finishes blocks'], ['Dominant run blocker', 'Mauler', 'Buries defenders in the run game']],
    n: [['Gets stalemated in the run game', 'More positional than powerful'], ['Soft run blocker', 'Does not move anyone', 'Falls off blocks'], ['Liability as a run blocker', 'Gets driven backward']] },
  spc: { p: [['Moves well enough to get to a linebacker', 'Gets out in front of screens'], ['Climbs and finds his man', 'Pulls and hits what he aims at', 'Dangerous out in front of a screen'], ['Rare in the open field for his size', 'Erases linebackers', 'Never misses a man on the move']],
    n: [['Better in a phone booth', 'Late to the second level at times'], ['Loses his man in the open field', 'Lunges at linebackers', 'Late on his pulls'], ['Lost in space', 'Cannot block what moves']] },
  bawr: { p: [['Knows his assignments', 'Sound in protection calls'], ['Picks up stunts and blitzes', 'Smart, assignment-sure blocker'], ['Elite blocking instincts', 'Never fooled by a stunt or pressure']],
    n: [['Occasional mental error', 'Late to pass off stunts'], ['Misses assignments', 'Gets fooled by stunts and blitzes'], ['Assignment bust waiting to happen', 'Lost against any kind of pressure look']] },
  hfi: { p: [['Active hands as a rusher', 'Has a go-to hand move'], ['Wins with his hands', 'Swipes the punch away', 'Has a counter when the first move is stopped'], ['Elite hand fighter', 'Blockers never get their hands on him', 'Unblockable once he gets his hands going']],
    n: [['Limited hand moves', 'Effort rusher'], ['Lets blockers into his chest', 'Stalls once he is touched'], ['No answer once a blocker has him', 'Does not use his hands as a rusher']] },
  rft: { p: [['Sets blockers up', 'Good rush angles'], ['Bends the corner', 'Makes tackles open their hips', 'Loops cleanly on stunts'], ['Rare bend', 'Blockers cannot stay in front of him', 'Turns the corner without slowing down']],
    n: [['Rushes in a straight line', 'Rounds off the corner'], ['Runs past the quarterback', 'Takes himself out of the rush', 'Loses his lane'], ['No plan to his rush path', 'Runs himself out of every play']] },
  btm: { p: [['Times his blitzes well', 'Hides his blitz'], ['Comes free on blitzes', 'Times the snap', 'Hits the gap as it opens'], ['Nobody sees him coming', 'Elite blitzer']],
    n: [['Shows his blitz early', 'A beat late on blitzes'], ['Tips his blitzes', 'Runs into blockers when he blitzes'], ['Gives every blitz away', 'Of no use as a blitzer']] },
  ksl: { p: [['Gets to his spot in pass sets', 'Smooth kick slide'], ['Mirrors speed rushers', 'Takes the corner away', 'Easy feet in his pass set'], ['Elite feet', 'Nobody runs around him']],
    n: [['Slow out of his stance', 'Speed gives him trouble'], ['Beaten around the edge', 'Opens his hips too early'], ['Cannot handle any speed', 'Late to the corner every snap']] },
  shed: { p: [['Can disengage', 'Uses his hands well'], ['Sheds blocks', 'Stacks and sheds at the point of attack'], ['Elite at defeating blocks', 'Cannot be blocked one-on-one in the run game']],
    n: [['Slow to disengage', 'Gets hung up on blocks'], ['Stays blocked', 'Engulfed by bigger blockers'], ['Erased by any blocker', 'Gets washed out of plays']] },
  tkl: { p: [['Solid tackler', 'Wraps up'], ['Sure tackler', 'Rarely misses in the open field', 'Finishes plays'], ['Elite tackler', 'Nothing gets through him']],
    n: [['Will miss the occasional tackle', 'Tackles a little high'], ['Misses tackles', 'Ducks his head', 'Poor angles to the ball'], ['Tackling is a liability', 'Whiffs constantly']] },
  strp: { p: [['Goes after the ball'], ['Punches the ball out', 'Knack for forcing fumbles'], ['Elite ball-stripper']], n: [[], [], []] },
  pur: { p: [['Takes sound angles', 'Chases the play'], ['Runs plays down from behind', 'Great angles to the ball', 'Cuts off the sideline'], ['Nobody outruns his angle', 'Always arrives first']],
    n: [['Overruns the odd play', 'Angles can be a step off'], ['Takes poor angles', 'Gets outflanked', 'Watches when the play goes away from him'], ['Runs himself out of plays', 'Never in on the tackle away from him']] },
  prp: { p: [['Puts the work in during the week', 'Comes in ready'], ['Studies his opponents', 'Rarely sees something he has not prepared for', 'Knows the other side\'s favorites'], ['Lives in the film room', 'Knows their playbook as well as his own']],
    n: [['Could get more out of his film work', 'Caught off guard now and then'], ['Light on preparation', 'Surprised by things that are on film'], ['Shows up unprepared', 'Does not study']] },
  prec: { p: [['Reads his keys', 'Rarely out of position'], ['Diagnoses quickly', 'Sniffs out screens and draws', 'Plays a step ahead'], ['Elite instincts', 'Always around the ball', 'Reads the play before the snap']],
    n: [['A beat late to diagnose', 'Takes a false step now and then'], ['Bites on play-action', 'Slow to read and react', 'Fooled by misdirection'], ['Constantly out of position', 'No feel for the game']] },
  man: { p: [['Can match up in man', 'Stays in phase'], ['Sticky in man coverage', 'Mirrors routes', 'Travels with top receivers'], ['Shutdown man corner', 'Takes away his side of the field']],
    n: [['Gives up some separation in man', 'Better with help'], ['Exposed in man', 'Loses receivers at the break point'], ['Cannot cover man-to-man', 'Gets roasted in man']] },
  zone: { p: [['Sound in zone', 'Reads the quarterback'], ['Instinctive in zone', 'Jumps routes', 'Great eyes and spacing'], ['Elite zone defender', 'Erases his area of the field']],
    n: [['Spacing can drift in zone', 'Late to pass off routes'], ['Lost in zone', 'Loses track of receivers behind him'], ['A liability in zone', 'Blown coverages follow him around']] },
  prs: { p: [['Willing to challenge at the line', 'Gets hands on receivers'], ['Physical at the line', 'Disrupts timing with his jam'], ['Elite press corner', 'Suffocates releases']],
    n: [['Not much of a jam', 'Prefers to play off'], ['Soft at the line', 'Gives free releases'], ['Avoids contact at the line entirely']] },
  bsk: { p: [['Gets his hands on passes', 'Plays the ball well'], ['Ball hawk', 'Finishes interceptions', 'Finds the ball in the air'], ['Elite ball skills', 'Turns tipped balls into takeaways']],
    n: [['Drops interceptions', 'Late to locate the ball'], ['Rarely finds the ball', 'Panics with his back to the ball'], ['Hands of a defensive tackle', 'Never makes a play on the ball']] },
  kcon: { p: [['Steady'], ['Consistent kicker', 'Automatic inside his range'], ['Metronome accuracy']], n: [['Streaky'], ['Inconsistent'], ['Cannot be trusted']] },
  krng: { p: [['Good leg'], ['Big leg'], ['Howitzer leg']], n: [['Average range'], ['Limited range'], ['Popgun leg']] },
  kfal: { p: [['Accuracy holds up at distance'], ['Holds accuracy from distance'], ['Just as accurate from 50+']], n: [['Fades a bit from distance'], ['Fades from distance'], ['Falls off a cliff past 45']] },
  ktrj: { p: [['Clean trajectory'], ['Gets the ball up quickly'], ['Rarely gets one blocked']], n: [['Low trajectory'], ['Line-drive kicks'], ['Block risk']] },
  pdis: { p: [['Good leg'], ['Booming leg'], ['Flips the field']], n: [['Average distance'], ['Short punter'], ['Hurts field position']] },
  pplc: { p: [['Decent placement'], ['Pins it inside the 10'], ['Coffin-corner artist']], n: [['Spotty placement'], ['Erratic placement'], ['No directional control']] },
  phng: { p: [['Solid hang time'], ['Great hang time'], ['Elite hang time']], n: [['Average hang time'], ['Low hang time'], ['Outkicks his coverage']] },
  pspn: { p: [['Controls the bounce'], ['Kills it dead'], ['Master of the backspin']], n: [['Bounces are unpredictable'], ['Touchback-prone'], ['Touchback machine']] },
};
// noun for "X is the best part of his game"
const TRAIT_NOUN = { st: 'special teams work', spd: 'long speed', bur: 'burst', agi: 'lateral quickness', str: 'play strength', siz: 'size', jmp: 'leaping ability', sacc: 'short accuracy', dacc: 'deep ball', arm: 'arm strength', proc: 'processing',
  dec: 'decision-making', pkt: 'pocket presence', tor: 'ability to throw on the move', ant: 'anticipation', vis: 'vision', elu: 'elusiveness', bal: 'contact balance', bsec: 'ball security', rte: 'route running',
  rel: 'release', hnd: 'hands', cth: 'contested-catch ability', zfl: 'feel for zones', trk: 'deep-ball tracking', pbk: 'pass protection', rbk: 'run blocking', spc: 'blocking in space', bawr: 'assignment awareness', ksl: 'kick slide', hfi: 'hand fighting', rft: 'rush footwork', btm: 'blitz timing', shed: 'block shedding',
  tkl: 'tackling', strp: 'knack for forcing fumbles', prec: 'instincts', pur: 'pursuit', prp: 'preparation', man: 'man coverage', zone: 'zone coverage', prs: 'press technique', bsk: 'ball skills',
  kcon: 'consistency', krng: 'range', kfal: 'long-range accuracy', ktrj: 'trajectory', pdis: 'distance', pplc: 'placement', phng: 'hang time', pspn: 'touch' };

// which traits a scout weighs at each position group (wider than the value weights: roles live in the secondary skills)
const PROFILE_ATTRS = {
  QB: ['sacc', 'dacc', 'arm', 'proc', 'ant', 'dec', 'pkt', 'tor', 'spd', 'elu', 'prp'],
  RB: ['vis', 'elu', 'bal', 'bsec', 'spd', 'bur', 'str', 'hnd', 'rte', 'zfl', 'trk', 'pbk', 'st'],
  FB: ['rbk', 'spc', 'pbk', 'ksl', 'bawr', 'str', 'hnd', 'zfl', 'trk', 'bal', 'vis', 'st'],
  WR: ['rte', 'zfl', 'rel', 'hnd', 'cth', 'trk', 'spd', 'bur', 'agi', 'jmp', 'elu', 'siz', 'rbk', 'st'],
  TE: ['rte', 'zfl', 'hnd', 'cth', 'trk', 'spd', 'jmp', 'rbk', 'spc', 'pbk', 'ksl', 'bawr', 'str', 'elu', 'siz', 'st'],
  OL: ['pbk', 'ksl', 'rbk', 'spc', 'bawr', 'agi', 'str', 'siz', 'prp'],
  IDL: ['hfi', 'rft', 'shed', 'tkl', 'prec', 'bur', 'str', 'siz'],
  EDGE: ['hfi', 'rft', 'shed', 'tkl', 'pur', 'prec', 'bur', 'spd', 'agi', 'str', 'st'],
  LB: ['tkl', 'shed', 'prec', 'pur', 'zone', 'man', 'btm', 'spd', 'str', 'prp', 'st'],
  CB: ['man', 'zone', 'prs', 'bsk', 'prec', 'tkl', 'pur', 'btm', 'spd', 'agi', 'jmp', 'siz', 'prp', 'st'],
  S: ['zone', 'man', 'bsk', 'prec', 'pur', 'tkl', 'shed', 'btm', 'spd', 'jmp', 'str', 'prp', 'st'],
  K: ['kcon', 'krng', 'kfal', 'ktrj'], P: ['pdis', 'pplc', 'phng', 'pspn'],
};
const PROFILE_GROUP = { QB: 'QB', RB: 'RB', FB: 'FB', WRX: 'WR', WRZ: 'WR', SLOT: 'WR', TEY: 'TE', TEH: 'TE', LT: 'OL', LG: 'OL', C: 'OL', RG: 'OL', RT: 'OL',
  NT: 'IDL', DT: 'IDL', DE: 'IDL', EDGE: 'EDGE', MLB: 'LB', WLB: 'LB', CB: 'CB', NCB: 'CB', FS: 'S', SS: 'S', K: 'K', P: 'P' };
// role nouns by the trait that defines him (several ways to say each)
const ROLES = {
  QB: { sacc: ['rhythm passer', 'ball-control distributor', 'timing thrower'], dacc: ['vertical passer', 'downfield thrower', 'shot-play quarterback'], arm: ['big-armed thrower', 'arm-talent quarterback', 'power thrower'],
    proc: ['cerebral pocket passer', 'point-guard quarterback', 'pre-snap technician'], dec: ['game manager', 'caretaker quarterback', 'low-risk distributor'], pkt: ['poised pocket passer', 'tough pocket quarterback'],
    ant: ['timing-and-anticipation passer', 'quarterback who throws men open'], tor: ['off-script creator', 'movement passer', 'bootleg quarterback'], spd: ['dual-threat quarterback', 'running quarterback', 'designed-run threat'], elu: ['scrambler', 'escape artist'] },
  RB: { vis: ['patient zone runner', 'one-cut runner', 'instinctive between-the-tackles runner'], elu: ['shifty space back', 'make-you-miss scatback', 'jitterbug runner'], bal: ['tackle-breaking grinder', 'yards-after-contact runner', 'downhill banger'],
    bsec: ['reliable ball-security back', 'trustworthy clock-killer'], spd: ['home-run threat', 'big-play speed back', 'breakaway runner'], bur: ['explosive change-of-pace back', 'quick-twitch slasher'],
    str: ['short-yardage plodder', 'goal-line hammer', 'power back', 'downhill thumper'], hnd: ['receiving back', 'third-down back', 'pass-catching back'], rte: ['route-running back', 'mismatch receiving back', 'satellite back'],
    zfl: ['checkdown back who finds the soft spot'], pbk: ['third-down protector', 'trusted pass-pro back', 'blitz-pickup specialist'] },
  FB: { rbk: ['lead-blocking fullback', 'old-school hammer', 'iso-lead thumper'], pbk: ['protection-first fullback'], spc: ['lead blocker who finds linebackers'], bawr: ['smart, assignment-sure fullback'], str: ['short-yardage battering ram'], hnd: ['pass-catching fullback', 'H-back type'], bal: ['fullback who can carry it'], vis: ['fullback with tailback instincts'] },
  WR: { rte: ['route technician', 'separator', 'chain-moving route runner'], rel: ['press-beating receiver', 'release artist'], hnd: ['sure-handed possession receiver', 'reliable chain mover'], cth: ['contested-catch specialist', 'jump-ball receiver', 'red-zone target'], zfl: ['zone beater', 'soft-spot receiver'], trk: ['deep-ball tracker', 'over-the-shoulder receiver'],
    spd: ['field stretcher', 'vertical threat', 'take-the-top-off burner'], bur: ['quick-twitch separator', 'sudden underneath receiver'], agi: ['shifty slot type', 'option-route specialist'], elu: ['run-after-catch weapon', 'catch-and-run playmaker', 'gadget player'],
    siz: ['big-bodied boundary receiver', 'size mismatch'], jmp: ['above-the-rim receiver', 'high-pointing receiver'], rbk: ['blocking receiver', 'run-game enforcer'] },
  TE: { rte: ['move tight end', 'route-running tight end', 'big slot type'], hnd: ['reliable safety-valve tight end', 'chain-moving tight end'], cth: ['red-zone tight end', 'seam-stretching target'], zfl: ['zone-beating tight end', 'soft-spot tight end'], trk: ['tight end who tracks the deep ball'], spd: ['seam-stretching tight end', 'vertical tight end'],
    rbk: ['in-line blocking tight end', 'sixth lineman type', 'run-game tight end'], pbk: ['protection tight end', 'max-protect specialist'], spc: ['move blocker', 'tight end who blocks in space'], bawr: ['smart blocking tight end'], str: ['point-of-attack mauler'], elu: ['run-after-catch tight end'], siz: ['oversized in-line tight end'] },
  OL: { pbk: ['pass-protecting technician', 'blind-side protector type', 'finesse pass blocker'], ksl: ['light-footed pass protector', 'speed-rush stopper'], rbk: ['run-game mauler', 'road grader', 'drive blocker'], spc: ['second-level blocker', 'screen-game lineman', 'blocker who finds people in space'], bawr: ['cerebral lineman', 'assignment-sure anchor of the line', 'smart, steady veteran type'],
    agi: ['athletic zone blocker', 'pulling and reach-block lineman', 'light-footed mover'], str: ['power anchor', 'phone-booth brawler'], siz: ['massive space-eater', 'long, wide-bodied blocker'] },
  IDL: { hfi: ['interior pass rusher', 'hand-fighting interior rusher', 'pocket-collapsing tackle'], rft: ['penetrating three-technique', 'stunting interior rusher'], shed: ['two-gapping run stuffer', 'block-eating anchor', 'stack-and-shed lineman'], tkl: ['sure-tackling run defender'], prec: ['instinctive, assignment-sound lineman'],
    bur: ['quick-twitch gap shooter', 'one-gap penetrator'], str: ['power-based nose', 'bull-rushing brawler'], siz: ['space-eating nose tackle', 'wide-bodied plugger'] },
  EDGE: { hfi: ['polished edge rusher', 'technician off the edge', 'hand-fighting edge rusher'], rft: ['corner-turning edge rusher', 'bend-the-edge rusher'], shed: ['edge-setting run defender', 'strong-side edge setter'], tkl: ['reliable edge tackler'], prec: ['smart, disciplined edge'], pur: ['high-motor backside chaser', 'effort edge who runs plays down'],
    bur: ['speed rusher', 'bend-and-burst edge', 'first-step specialist'], spd: ['chase-down pursuit player', 'stand-up rush linebacker'], agi: ['bendy speed-to-power rusher'], str: ['power rusher', 'bull-rush edge'] },
  LB: { tkl: ['tackling machine', 'downhill thumper', 'box linebacker'], shed: ['take-on linebacker', 'block-destroying run stopper'], prec: ['instinctive green-dot linebacker', 'quarterback of the defense'], pur: ['run-and-chase linebacker', 'linebacker who cuts off the sideline'], zone: ['coverage linebacker', 'zone-dropping linebacker'],
    man: ['matchup linebacker', 'tight-end eraser'], btm: ['blitzing linebacker', 'pressure-package weapon'], spd: ['sideline-to-sideline run-and-chase linebacker', 'modern space linebacker'], str: ['old-school thumper'] },
  CB: { man: ['man-coverage corner', 'travel corner', 'sticky cover man'], zone: ['zone corner', 'off-coverage playmaker', 'instinctive zone defender'], prs: ['press corner', 'physical boundary corner'], bsk: ['ballhawking corner', 'takeaway artist'],
    prec: ['smart, instinctive corner'], tkl: ['run-support corner', 'physical tackling corner'], pur: ['corner who runs plays down'], spd: ['recovery-speed corner', 'deep-speed cover man'], agi: ['quick-footed slot corner', 'mirror-and-match nickel'], siz: ['long, rangy boundary corner', 'big-bodied press corner'], jmp: ['high-pointing corner'] },
  S: { zone: ['center-field safety', 'rangy deep-middle safety', 'single-high free safety'], man: ['matchup safety', 'big nickel type'], bsk: ['ballhawking safety', 'turnover machine'], jmp: ['high-pointing safety'], prec: ['instinctive last line of defense', 'smart, communicative safety'],
    pur: ['eraser of a safety', 'angle-perfect last line of defense'], tkl: ['box safety', 'downhill enforcer', 'run-support safety'], shed: ['hybrid linebacker-safety'], spd: ['rangy sideline-to-sideline safety'], str: ['thumping strong safety'] },
  K: { kcon: ['consistent kicker'], krng: ['big-legged kicker'], kfal: ['long-range specialist'], ktrj: ['clean-striking kicker'] },
  P: { pdis: ['big-legged punter'], pplc: ['directional punter'], phng: ['hang-time punter'], pspn: ['pooch-punt specialist'] },
};
// The job changes the words: a 3-4 end is not a nose, an outside corner is not a nickel, a guard does not protect the blind side.
// ROLES_SPOT[spot][attr] replaces the group's list for players at that spot.
const ROLES_SPOT = {
  WRX: { agi: ['quick-footed route runner', 'sudden separator'] }, WRZ: { agi: ['quick-footed route runner', 'sudden separator'] },
  SLOT: { siz: ['big slot receiver', 'size mismatch inside'], cth: ['contested-catch slot', 'tough over-the-middle target'], spd: ['vertical slot threat', 'seam-stretching slot receiver'] },
  TEY: { rte: ['route-running tight end', 'reliable in-line target'] },
  TEH: { rbk: ['blocking H-back', 'move blocker', 'run-game tight end'], siz: ['oversized move tight end'], str: ['lead-blocking H-back'] },
  LT: { pbk: ['pass-protecting technician', 'blind-side protector', 'finesse pass blocker'], agi: ['athletic zone tackle', 'light-footed edge protector'] },
  RT: { pbk: ['pass-protecting technician', 'strong-side pass protector', 'finesse pass blocker'], agi: ['athletic zone tackle', 'light-footed edge protector'] },
  LG: { pbk: ['pass-protecting technician', 'interior pocket anchor'], agi: ['athletic zone blocker', 'pulling guard', 'light-footed mover'] },
  RG: { pbk: ['pass-protecting technician', 'interior pocket anchor'], agi: ['athletic zone blocker', 'pulling guard', 'light-footed mover'] },
  C: { pbk: ['pass-protecting technician', 'interior pocket anchor'], agi: ['athletic zone center', 'reach-blocking center'], bawr: ['cerebral center', 'line-calling anchor of the line', 'smart, steady veteran type'] },
  NT: { shed: ['two-gapping nose', 'block-eating anchor', 'stack-and-shed nose tackle'], str: ['power-based nose', 'bull-rushing nose tackle'], siz: ['space-eating nose tackle', 'wide-bodied plugger'] },
  DT: { str: ['power-rushing tackle', 'bull-rushing brawler'], siz: ['wide-bodied interior plugger', 'big-bodied defensive tackle'] },
  DE: { hfi: ['interior pass rusher', 'pocket-pushing five-technique', 'inside-rushing end'], rft: ['edge-rushing end', 'stunting end'], shed: ['two-gapping end', 'stack-and-shed lineman', 'edge-setting base end'], str: ['power end', 'heavy-handed base end'], siz: ['long, heavy base end', 'big-bodied five-technique'] },
  WLB: { prec: ['instinctive linebacker', 'smart run-and-chase linebacker'] },
  CB: { agi: ['quick-footed cover corner', 'mirror-and-match corner'] },
  NCB: { man: ['sticky slot cover man', 'man-coverage nickel'], zone: ['zone nickel', 'instinctive slot defender'], prs: ['physical slot corner'], tkl: ['run-support nickel'], btm: ['blitzing slot corner', 'blitzing nickel'], spd: ['recovery-speed slot corner'], siz: ['big nickel corner'] },
  FS: { man: ['matchup safety', 'man-coverage safety'], tkl: ['sure-tackling free safety', 'reliable last-line tackler'], shed: ['downhill free safety'], str: ['physical free safety'] },
  SS: { zone: ['zone-savvy strong safety', 'rangy split-field safety'] },
};
// last line of defense for the wording: a phrase that names a job or a build is only used on a player who has it
const ROLE_GUARD = [
  [/plodder/i, p => p.a && p.a.spd <= 74 && p.a.bur <= 78], // a plodder is slow by definition
  [/\bnose\b/i, p => p.spot === 'NT'], [/three-technique/i, p => p.spot === 'DT'], [/defensive tackle/i, p => p.spot === 'DT' || p.spot === 'NT'], [/five-technique|base end/i, p => p.spot === 'DE'],
  [/nickel corner|slot corner|\bnickel$|slot cover|slot defender|zone nickel|man-coverage nickel|run-support nickel/i, p => p.spot === 'NCB'], [/boundary corner/i, p => p.spot === 'CB'],
  [/big nickel type/i, p => p.spot === 'SS' || p.spot === 'FS'], [/free safety|center-field|single-high/i, p => p.spot === 'FS'], [/strong safety/i, p => p.spot === 'SS'],
  [/\bslot\b/i, p => ['SLOT', 'NCB', 'TEH', 'TEY'].includes(p.spot)], [/boundary receiver/i, p => p.spot === 'WRX' || p.spot === 'WRZ'],
  [/blind-side/i, p => p.spot === 'LT'], [/\bguard\b/i, p => p.spot === 'LG' || p.spot === 'RG'], [/\bcenter\b/i, p => p.spot === 'C' || p.spot === 'FS'], [/\btackle\b/i, p => ['LT', 'RT', 'DT', 'NT'].includes(p.spot)],
  [/in-line|sixth lineman/i, p => p.spot === 'TEY'], [/H-back|move tight end|move blocker/i, p => p.spot === 'TEH' || p.spot === 'FB'], [/green-dot|quarterback of the defense/i, p => p.spot === 'MLB'],
  // builds: the tape measure and the scale have to agree
  [/big-bodied|wide-bodied|space-eat|massive|oversized|heavy base|big slot|big nickel corner|size mismatch/i, p => bodyZ(p).w >= 0.25],
  [/\blong\b|rangy boundary/i, p => bodyZ(p).h >= 0.25],
];
function bodyZ(p) { const b = SPOTS[p.spot] && SPOTS[p.spot].body; return b && p.m ? { h: (p.m.ht - b[0]) / b[1], w: (p.m.wt - b[2]) / b[3] } : { h: 0, w: 0 }; }
function roleFits(p, phrase) { for (const [re, ok] of ROLE_GUARD) if (re.test(phrase) && !ok(p)) return false; return true; }
const ROLE_IMPLIES = [[/anticipation|throws men open/i, ['ant']], [/second-level|screen-game|in space|finds linebackers|move blocker/i, ['spc']], [/chaser|runs plays down|run-and-chase|cuts off the sideline|eraser of a|angle-perfect/i, ['pur']], [/press/i, ['prs']], [/zone.beat|soft.spot/i, ['zfl']], [/deep-ball track|over-the-shoulder|tracks the deep/i, ['trk']], [/slot|shifty|quick-footed|mirror|sudden|light-footed|athletic|pulling|reach/i, ['agi']], [/burner|speed|vertical|stretcher|home-run|rangy|sideline|breakaway|big-play|seam-stretch|chase-down|run-and-chase|space linebacker|dual-threat|running quarterback|designed-run/i, ['spd']],
  [/power|bull|mauler|thumper|hammer|brawler|anchor|grader|plodder|battering|plugger|space-eat|enforcer|physical|heavy/i, ['str']], [/tackl|thumper|enforcer|box |run-support|downhill|last-line/i, ['tkl']],
  [/sure-handed|reliable|possession|pass-catching|receiving back|safety-valve|chain-mov|third-down back|satellite|mismatch/i, ['hnd']], [/contested|jump-ball|red-zone|traffic|over-the-middle/i, ['cth']], [/route|separator|technician|option-route|move tight end|big slot/i, ['rte']],
  [/ballhawk|turnover|takeaway|playmaker/i, ['bsk']], [/instinct|smart|cerebral|green-dot|quarterback of the defense|assignment|communicat|steady|line-calling|point-guard|pre-snap/i, ['prec', 'bawr', 'proc']],
  [/man-coverage|cover man|cover corner|matchup|eraser|travel|sticky|coverage linebacker|nickel|slot corner|slot cover/i, ['man']], [/zone|center-field|deep-middle|single-high|split-field|off-coverage/i, ['zone']],
  [/blitz(?!-pickup)|pressure/i, ['btm']], [/speed-rush stopper|light-footed pass/i, ['ksl']], [/pass rusher|edge rusher|rusher|pocket-|hand-fight|inside-rushing/i, ['hfi']], [/penetrat|gap shooter|stunting|corner-turning|bend|edge-rushing/i, ['rft']], [/first-step|speed rusher|quick-twitch|bend|explosive|slasher|change-of-pace|sudden|quick-footed|quick first step|burst/i, ['bur']],
  [/run stuffer|two-gap|block-eating|stack-and-shed|edge-set|take-on|run stopper|block-destroy|hybrid/i, ['shed']], [/pass-protect|protector|pass-pro|blitz-pickup|protection|pocket anchor|max-protect/i, ['pbk']], [/run-game|road grader|drive blocker|lead-block|blocking|in-line|sixth lineman|sealed|point-of-attack|zone blocker|iso-lead/i, ['rbk']],
  [/scrambler|escape|off-script|creator/i, ['elu']], [/pocket|poised/i, ['pkt']], [/game manager|caretaker|low-risk/i, ['dec']], [/big-armed|arm-talent|power thrower/i, ['arm']], [/vertical passer|downfield|shot-play/i, ['dacc']], [/rhythm|timing|ball-control|distributor/i, ['sacc']],
  [/movement passer|bootleg|off-script/i, ['tor']], [/tackle-breaking|yards-after-contact|contact|grinder|banger/i, ['bal']], [/ball-security|trustworthy|clock-killer/i, ['bsec']], [/patient|one-cut|between-the-tackles|tailback instincts/i, ['vis']],
  [/above-the-rim|high-pointing|wins in the air/i, ['jmp']],
  [/shifty|make-you-miss|jitterbug|scatback|run-after-catch|catch-and-run|gadget|space back/i, ['elu']], [/release|press-beating/i, ['rel']], [/special team|coverage-unit|kick/i, ['st', 'tkl', 'bur']], [/instincts|sees the field|assignments/i, ['prec', 'bawr', 'proc']], [/can run|real speed/i, ['spd', 'bur']], [/quick feet|changes direction/i, ['agi']], [/real power|plays strong/i, ['str']], [/big|long|wide-bodied|massive|oversized|size/i, ['siz']]];
function roleImplied(phrase) { const out = new Set(); for (const [re, ks] of ROLE_IMPLIES) if (re.test(phrase)) ks.forEach(k => out.add(k)); return out; }
// a starter is not described by his special teams work, and a backup who brings none has a real hole
function stCounts(p) { return !['Elite', 'All-Pro', 'Starter'].includes(tierOf(p)); }
const ST_ROLES = ['special teams ace', 'core special teamer', 'kick-coverage regular', 'four-phase special teamer'];
function rolesFor(p) {
  const out = {}, base = Object.assign({}, ROLES[PROFILE_GROUP[p.spot]], ROLES_SPOT[p.spot]);
  for (const k in base) { const l = base[k].filter(x => roleFits(p, x)); if (l.length) out[k] = l; }
  if (stCounts(p) && p.a && p.a.st !== undefined && typeof ST_OK !== 'undefined' && ST_OK.has(p.spot)) out.st = ST_ROLES;
  return out;
}
// "…with ___" add-ons for a second calling card
const MODS = { st: ['who is a core special teamer', 'who covers kicks', 'who earns his keep on special teams'], spd: ['with real speed', 'who can run'], bur: ['with a quick first step', 'with good burst'], agi: ['with quick feet', 'who changes direction well'], str: ['with real power', 'who plays strong'], siz: ['with good size'], jmp: ['who plays above the rim', 'who wins in the air'],
  sacc: ['who is accurate underneath'], dacc: ['who can hit the deep ball'], arm: ['with a live arm'], proc: ['who sees the field well'], dec: ['who protects the football'], pkt: ['who stays calm in the pocket'], tor: ['who can throw on the move'], ant: ['who throws with anticipation', 'who throws men open'],
  vis: ['with good vision', 'who finds the crease'], elu: ['with some wiggle', 'who can make a man miss'], bal: ['who runs through contact', 'with good contact balance'], bsec: ['who holds onto the ball'], rte: ['who runs good routes', 'with route polish'],
  rel: ['who beats press'], hnd: ['with reliable hands', 'who catches the ball well'], cth: ['who wins in traffic'], zfl: ['who finds the soft spot in a zone'], trk: ['who runs under the deep ball'], pbk: ['who holds up in pass protection', 'you can trust in pass pro'], rbk: ['who helps in the run game', 'who blocks'], spc: ['who can block on the move'],
  bawr: ['who knows his assignments'], ksl: ['with light feet in pass protection'], hfi: ['who wins with his hands as a rusher', 'who can get after the quarterback'], rft: ['who can bend the edge', 'who sets blockers up'], btm: ['who can blitz', 'who times his blitzes'], shed: ['who gets off blocks'], tkl: ['who tackles well', 'who finishes plays'], prec: ['with good instincts'], pur: ['who takes good angles', 'who runs plays down'], prp: ['who prepares well'],
  man: ['who can cover man-to-man'], zone: ['with good zone instincts'], prs: ['who can press'], bsk: ['with ball skills', 'who gets his hands on the ball'], kcon: ['who is steady'], krng: ['with a strong leg'], kfal: ['who holds up from distance'], ktrj: ['with a clean stroke'],
  pdis: ['with a big leg'], pplc: ['with good placement'], phng: ['with good hang time'], pspn: ['with touch'] };
// "…who ___" caveats: [mild, bad, awful]
const CAVEATS = { st: [['who adds little on special teams'], ['who does not help on special teams'], ['who offers nothing on special teams']], spd: [['without real long speed', 'who is not a burner'], ['who lacks top-end speed', 'who gets caught from behind'], ['with no speed to speak of']], bur: [['who is not sudden'], ['who is slow to accelerate', 'without a second gear'], ['who is heavy-footed']],
  agi: [['who is a little stiff'], ['with stiff hips', 'who struggles to change direction'], ['who cannot redirect']], str: [['who could be stronger'], ['who gets pushed around', 'who lacks play strength'], ['who is badly underpowered']], siz: [['who is a bit undersized'], ['who is undersized'], ['who is tiny for the position']], jmp: [['who is an ordinary leaper'], ['who plays below the rim'], ['who cannot get off the ground']],
  sacc: [['whose ball placement wanders'], ['who sprays the ball underneath'], ['who misses the easy ones']], dacc: [['whose deep ball comes and goes'], ['with an erratic deep ball'], ['who cannot connect downfield']], arm: [['with an average arm'], ['with a limited arm'], ['with a noodle arm']],
  proc: [['who is a beat slow through his reads'], ['who is slow through progressions'], ['who cannot read a defense']], dec: [['who will force a throw'], ['who forces too many throws', 'who is turnover-prone'], ['who is reckless with the ball']], pkt: [['who gets antsy in the pocket'], ['who panics under pressure'], ['who melts against the rush']],
  ant: [['who likes to see it open first'], ['who waits too long to let it go'], ['who never throws a man open']], tor: [['who is better from a set base'], ['who struggles outside the pocket'], ['who cannot throw on the move']], vis: [['who leaves yards on the field'], ['who misses running lanes'], ['with no feel for running lanes']], elu: [['with little wiggle'], ['who will not make anyone miss'], ['who goes down to the first man every time']],
  bal: [['who goes down on solid contact'], ['who goes down on first contact'], ['who folds at the first hit']], bsec: [['who carries it loose at times'], ['with fumble issues'], ['who cannot be trusted with the ball']], rte: [['whose routes need polish'], ['who is a raw route runner'], ['who cannot separate']],
  rel: [['who can get hung up at the line'], ['who struggles against press'], ['who is erased by press coverage']], hnd: [['who drops the occasional easy one'], ['with inconsistent hands', 'who fights the ball'], ['with hands of stone']], cth: [['who is average in traffic'], ['who loses contested catches'], ['who needs to be wide open']], zfl: [['who is slow to find the soft spot'], ['who runs himself into zone coverage'], ['who is lost against zone']], trk: [['who finds the deep ball late'], ['who misjudges the deep ball'], ['who cannot find the ball downfield']],
  pbk: [['who can be beaten in pass protection'], ['who struggles in pass pro', 'who is leaky in protection'], ['who is a liability in pass protection']], rbk: [['who gets stalemated as a run blocker'], ['who does not move anyone in the run game'], ['who is a liability as a run blocker']],
  spc: [['who is better in tight quarters'], ['who misses in the open field'], ['who cannot block what moves']], bawr: [['who has the occasional mental error'], ['who misses assignments'], ['who busts assignments constantly']], ksl: [['who can be beaten by speed'], ['who gets beaten around the edge'], ['who cannot handle speed rushers']], hfi: [['with limited hand moves'], ['who stalls once he is blocked'], ['who offers nothing as a rusher once he is touched']], rft: [['who rushes in a straight line'], ['who runs himself past the quarterback'], ['with no plan to his rush']], btm: [['who shows his blitz early'], ['who tips his blitzes'], ['who is no use as a blitzer']], shed: [['who is slow to disengage'], ['who stays blocked'], ['who gets erased by blockers']],
  tkl: [['who will miss a tackle'], ['who misses too many tackles'], ['whose tackling is a liability']], pur: [['whose angles can be a step off'], ['who takes poor angles'], ['who runs himself out of plays']], prp: [['who could prepare better'], ['who gets caught off guard'], ['who does not study']], prec: [['who is a beat late to diagnose'], ['who bites on play-action', 'who is slow to read and react'], ['who is constantly out of position']], man: [['who needs help in man'], ['who is exposed in man coverage'], ['who cannot cover man-to-man']],
  zone: [['whose zone spacing drifts'], ['who gets lost in zone'], ['who is a liability in zone']], prs: [['who prefers to play off'], ['who is soft at the line'], ['who avoids contact at the line']], bsk: [['who drops interceptions'], ['who rarely finds the ball'], ['who never makes a play on the ball']],
  kcon: [['who is streaky'], ['who is inconsistent'], ['who cannot be trusted']], krng: [['with average range'], ['with limited range'], ['with a popgun leg']], kfal: [['who fades from distance'], ['who fades badly from distance'], ['who falls apart past 45']], ktrj: [['with a low trajectory'], ['who kicks line drives'], ['who is a block risk']],
  pdis: [['with average distance'], ['who is a short punter'], ['who hurts field position']], pplc: [['with spotty placement'], ['with erratic placement'], ['with no directional control']], phng: [['with average hang time'], ['with low hang time'], ['who outkicks his coverage']], pspn: [['with unpredictable bounces'], ['who is touchback-prone'], ['who is a touchback machine']] };
const LEVEL_WORD = { Elite: ['Blue-chip', 'Franchise-caliber', 'Elite'], 'All-Pro': ['High-end', 'Top-shelf', 'Pro Bowl-caliber'], Starter: ['Starting-caliber', 'Quality', 'Solid starting'], Rotation: ['Rotational', 'Useful rotational'], Backup: ['Capable backup', 'Backup-level'],
  Depth: ['Depth-level', 'Bottom-of-the-roster', 'Bargain-bin'], Project: ['Developmental', 'Raw developmental'], Fringe: ['Fringe', 'Camp-body'], Washed: ['Fading', 'Aging', 'End-of-the-line'] };

// stable pick: the same player always gets the same wording
// Athletic traits read differently by job: a fast receiver threatens a defense, a fast edge closes on the quarterback.
// TRAITS_BY[class][attr] overrides the general bank above. Classes: BALL (QB/RB/FB/WR/TE), OL, DL (interior + edge), LB, DB.
const TRAIT_CLASS = { QB: 'BALL', RB: 'BALL', FB: 'BALL', WR: 'BALL', TE: 'BALL', OL: 'OL', IDL: 'DL', EDGE: 'DL', LB: 'LB', CB: 'DB', S: 'DB' };
const TRAITS_BY = {
  BALL: {
    bur: { p: [['Gets up to speed quickly', 'Decent short-area burst', 'Good initial quickness'], ['Explosive first step', 'Sudden with the ball in his hands', 'Hits top speed in a hurry'], ['Shot out of a cannon', 'Zero to full speed in two steps', 'Elite short-area burst']],
      n: [['Ordinary burst', 'Needs a runway', 'Not sudden'], ['Slow to accelerate', 'Gears down and takes time to get going', 'Lacks a second gear', 'Labors to get started'], ['Heavy-footed', 'No burst whatsoever', 'Takes forever to get going']] },
    str: { p: [['Functional strength', 'Plays stronger than he looks', 'Holds up through contact'], ['Strong through contact', 'Plays with real power', 'Hard to knock off his spot'], ['Rare play strength', 'Bully with the ball', 'Overpowers defenders', 'Weight-room freak']],
      n: [['Could add strength', 'Average power', 'Needs a year in the weight room'], ['Gets knocked off his path', 'Lacks play strength', 'Loses physical matchups', 'Outmuscled too often'], ['Gets tossed aside', 'Badly underpowered', 'Folds on contact']] },
  },
  OL: {
    spd: { p: [['Moves well for a big man', 'Runs well for the position', 'Can get out in front on screens'], ['Plus athlete for a lineman', 'Gets to the second level in a hurry', 'Covers ground as a puller'], ['Rare movement skills for his size', 'Runs like a tight end', 'Freakish range for a lineman']],
      n: [['A step slow getting out in space', 'Average foot speed', 'Not a great athlete in space'], ['Lumbers in the open field', 'Late to the second level', 'Limited range as a puller', 'Foot speed is a real limitation'], ['Painfully slow', 'Runs like he is in sand', 'Cannot get out in front of anything']] },
    bur: { p: [['Gets out of his stance well', 'Good initial quickness', 'On time off the snap'], ['Quick out of his stance', 'Beats defenders to the spot', 'Fires off the ball'], ['Rare quickness off the snap', 'First man moving on every play', 'Explodes out of his stance']],
      n: [['A tick late off the ball', 'Ordinary quickness', 'Not sudden'], ['Slow out of his stance', 'Beaten off the snap too often', 'Late to his landmarks'], ['Heavy-footed', 'Stuck in the mud off the snap', 'Glacial out of his stance']] },
    agi: { p: [['Moves well laterally', 'Light on his feet', 'Slides and mirrors adequately'], ['Quick feet', 'Mirrors rushers smoothly', 'Recovers when he is beaten'], ['Rare feet for his size', 'Dancing bear', 'Mirrors anything in front of him']],
      n: [['A little tight in the hips', 'Feet can get stuck', 'Better in a phone booth'], ['Stiff hips', 'Struggles to redirect', 'Heavy feet in space', 'Plays tall and tight'], ['Robotic mover', 'Cannot recover once he is beaten', 'Turns like a cruise ship']] },
    str: { p: [['Functional strength', 'Holds his ground', 'Plays stronger than he looks'], ['Powerful at the point of attack', 'Heavy hands', 'Moves people', 'Strong anchor'], ['Rare play strength', 'Bully', 'Overpowers grown men', 'Immovable anchor']],
      n: [['Could add strength', 'Average power', 'Needs a year in the weight room'], ['Gets pushed around', 'Lacks anchor strength', 'Walked back by power', 'Overpowered too often'], ['Gets tossed aside', 'Badly underpowered', 'Folds against a bull rush']] },
  },
  DL: {
    spd: { p: [['Runs well for the position', 'Enough speed to chase plays down', 'Good closing speed'], ['Plus speed off the edge of the pile', 'Closes on the quarterback in a hurry', 'Runs plays down from the backside'], ['Rare speed for a lineman', 'Chases down backs from behind', 'Freakish closing speed', 'Runs like a linebacker']],
      n: [['A step slow in pursuit', 'Average speed at best', 'Not much range'], ['Lacks closing speed', 'Plays get away from him', 'No factor in pursuit', 'Speed is a real limitation'], ['Painfully slow', 'Runs like he is in sand', 'Never chases anything down']] },
    bur: { p: [['Gets off the ball well', 'Good initial quickness', 'On time with the snap'], ['Explosive first step', 'Sudden out of his stance', 'Beats blockers to the spot'], ['Shot out of a cannon', 'Rare get-off', 'Explodes off the snap', 'In the backfield before the handoff']],
      n: [['A tick late off the ball', 'Ordinary get-off', 'Not sudden'], ['Slow off the snap', 'Blockers are on him before he gets going', 'Lacks a first step'], ['Heavy-footed', 'Stuck in the mud off the snap', 'Glacial get-off']] },
    agi: { p: [['Moves well laterally', 'Loose hips', 'Can bend a little'], ['Bends the corner', 'Quick feet', 'Works across a blocker\'s face'], ['Rare bend and flexibility', 'Turns the corner like a much smaller man', 'Slippery in tight quarters']],
      n: [['A little tight in the hips', 'More straight-line than bendy', 'Limited bend'], ['Stiff hips', 'Cannot turn the corner', 'Labored change of direction', 'Plays tall and tight'], ['Robotic mover', 'No bend at all', 'Turns like a cruise ship']] },
    str: { p: [['Functional strength', 'Holds his ground', 'Plays stronger than he looks'], ['Powerful at the point of attack', 'Heavy hands', 'Walks blockers back', 'Stout against double teams'], ['Rare play strength', 'Bully', 'Overpowers grown men', 'Collapses the pocket by himself']],
      n: [['Could add strength', 'Average power', 'Needs a year in the weight room'], ['Gets pushed around', 'Moved off the ball too easily', 'Loses the leverage battle', 'Washed out by double teams'], ['Gets tossed aside', 'Badly underpowered', 'Driven off the ball']] },
  },
  LB: {
    spd: { p: [['Runs well for the position', 'Enough range to get to the sideline', 'Good pursuit speed'], ['Plus speed', 'Sideline-to-sideline range', 'Runs with backs and tight ends'], ['Rare range', 'Erases angles with his speed', 'Runs like a safety', 'One of the fastest players on the field']],
      n: [['A step slow to the sideline', 'Average range', 'Not a burner'], ['Limited range', 'Outrun to the edge', 'Cannot stay with backs in space', 'Speed is a real limitation'], ['Painfully slow', 'Runs like he is in sand', 'A liability in space']] },
    bur: { p: [['Triggers downhill well', 'Decent short-area burst', 'Good initial quickness'], ['Explosive closing burst', 'Arrives in a hurry', 'Shoots gaps'], ['Shot out of a cannon', 'Closes like a missile', 'Elite short-area burst']],
      n: [['A tick late to trigger', 'Ordinary burst', 'Not sudden'], ['Slow to close', 'Arrives a step late', 'Lacks a second gear'], ['Heavy-footed', 'No burst whatsoever', 'Always a step behind the play']] },
    str: { p: [['Functional strength', 'Holds his ground', 'Plays stronger than he looks'], ['Stacks blockers at the point', 'Heavy hands', 'A thumper downhill'], ['Rare play strength', 'Bully', 'Blows up lead blockers', 'Overpowers grown men']],
      n: [['Could add strength', 'Average power', 'Needs a year in the weight room'], ['Gets pushed around', 'Swallowed up by climbing linemen', 'Loses the leverage battle', 'Overpowered too often'], ['Gets tossed aside', 'Badly underpowered', 'Folds on contact']] },
  },
  DB: {
    spd: { p: [['Good long speed', 'Runs well for the position', 'Enough speed to carry receivers downfield'], ['Plus speed', 'Runs with anyone', 'Real recovery speed'], ['Rare long speed', 'Track speed', 'Cannot be run past', 'One of the fastest players on the field']],
      n: [['A step slow', 'Average speed at best', 'Needs a cushion', 'Not a burner'], ['Lacks top-end speed', 'Gets run past', 'No recovery speed', 'Speed is a real limitation'], ['Painfully slow', 'Runs like he is in sand', 'Any receiver can run by him']] },
    bur: { p: [['Breaks on the ball well', 'Decent short-area burst', 'Good initial quickness'], ['Explosive out of his break', 'Closes in a hurry', 'Drives on the ball'], ['Shot out of a cannon', 'Closes throwing windows in a blink', 'Elite short-area burst']],
      n: [['A tick late breaking on the ball', 'Ordinary burst', 'Not sudden'], ['Slow to close', 'Arrives after the catch', 'Lacks a second gear'], ['Heavy-footed', 'No burst whatsoever', 'Always arriving late']] },
    agi: { p: [['Moves well laterally', 'Loose hips', 'Turns and runs without much wasted motion'], ['Fluid hips', 'Quick feet', 'Flips and runs smoothly'], ['Rare short-area quickness', 'Mirrors anything', 'Effortless in his transitions']],
      n: [['A little tight in the hips', 'Some wasted steps in his transitions', 'Straight-line athlete'], ['Stiff hips', 'Struggles to turn and run', 'Labored change of direction', 'Plays tall and tight'], ['Robotic mover', 'Cannot change direction', 'Turns like a cruise ship']] },
    str: { p: [['Functional strength', 'Plays stronger than he looks', 'Holds up against bigger receivers'], ['Physical at the catch point', 'Strong hands', 'Gets off receiver blocks'], ['Rare play strength', 'Bully', 'Manhandles receivers']],
      n: [['Could add strength', 'Average power', 'Needs a year in the weight room'], ['Gets pushed around', 'Blocked out of plays by receivers', 'Outmuscled at the catch point', 'Overpowered too often'], ['Gets tossed aside', 'Badly underpowered', 'Folds on contact']] },
  },
};
function traitClass(p) { return TRAIT_CLASS[PROFILE_GROUP[p.spot]] || null; }
function traitBank(p, k) { const c = TRAITS_BY[traitClass(p)]; return (c && c[k]) || TRAITS[k]; }
const CAVEATS_BY = {
  OL: { spd: [['who is not much of an athlete in space'], ['who lumbers in the open field', 'with limited range'], ['with no foot speed to speak of']], bur: [['who is not sudden'], ['who is slow out of his stance'], ['who is heavy-footed']] },
  DL: { spd: [['with limited range', 'who is not a burner'], ['who lacks closing speed', 'who is no factor in pursuit'], ['with no speed to speak of']], bur: [['who is not sudden'], ['who is slow off the snap', 'without a first step'], ['who is heavy-footed']] },
  LB: { spd: [['with limited range', 'who is not a burner'], ['with limited range', 'who gets outrun to the edge'], ['with no speed to speak of']] },
  DB: { spd: [['without real long speed', 'who is not a burner'], ['who lacks top-end speed', 'who can be run past'], ['with no speed to speak of']] },
};
function caveatBank(p, k) { const c = CAVEATS_BY[traitClass(p)]; return (c && c[k]) || CAVEATS[k]; }
function pickStable(list, p, salt) { if (!list || !list.length) return null; const h = Math.abs(Math.floor(hashGauss(p.id, salt, 11) * 1000)) % list.length; return list[h]; }
// what the scouts think each trait is (fogged), as a deviation from a starter at his spot, plus how it compares with the rest of HIS game
function scoutRead(p) {
  const grp = PROFILE_GROUP[p.spot], keys = PROFILE_ATTRS[grp] || [], t = TEMPLATE_A[p.spot] || {}, w = SPOTS[p.spot].w || {};
  const fog = p.per ? 1 - p.per.conf : 0.3, grow = p.age <= 25 && p.per ? p.per.g * 0.7 : 0;
  const rows = keys.map(k => {
    const base = k === 'st' ? (typeof ST_BASE !== 'undefined' && ST_BASE[p.spot] !== undefined ? ST_BASE[p.spot] : 50) : t[k] !== undefined ? t[k] : 45; // skills a starter at this spot isn't asked for: judged against a modest bar
    const seen = (k === 'siz' ? p.a.siz : p.a[k] === undefined ? base : p.a[k]) + (k === 'siz' ? 0 : grow) + hashGauss(p.id, k.charCodeAt(0) * 31 + k.charCodeAt(1), 3) * 7 * fog;
    return { k, d: seen - base, core: w[k] !== undefined };
  });
  const mean = rows.reduce((s, r) => s + r.d, 0) / Math.max(1, rows.length);
  rows.forEach(r => r.rel = r.d - mean);
  return { grp, rows, mean };
}
// graded strengths & weaknesses + what he does best relative to his own game
function scoutTraits(p) {
  if (!p.a) return { str: [], weak: [], best: [] };
  const { rows } = scoutRead(p);
  const tierP = d => d >= 15 ? 2 : d >= 9 ? 1 : d >= 4 ? 0 : -1, tierN = d => d <= -17 ? 2 : d <= -11 ? 1 : d <= -5.5 ? 0 : -1;
  const phrase = (r, pos) => { const bank = traitBank(p, r.k); if (!bank) return null; const tier = pos ? tierP(r.d) : tierN(r.d); if (tier < 0) return null; return pickStable(bank[pos ? 'p' : 'n'][tier], p, r.k.charCodeAt(0) * 7 + r.k.charCodeAt(1)); };
  const str = rows.filter(r => r.d >= 4).sort((a, b) => b.d - a.d).map(r => phrase(r, true)).filter(Boolean).slice(0, 4);
  // weaknesses are graded half against a starter and half against the rest of his own game,
  // so a depth player's report shows what's REALLY wrong with him instead of "bad at everything"
  const { mean } = scoutRead(p);
  const adj = r => r.d - Math.min(0, mean) * 0.55;
  const weak = rows.filter(r => adj(r) <= -5.5 && (r.k !== 'st' || stCounts(p))).sort((a, b) => adj(a) - adj(b)).map(r => { const bank = traitBank(p, r.k); if (!bank) return null; const t = tierN(adj(r)); return t < 0 ? null : pickStable(bank.n[t], p, r.k.charCodeAt(0) * 7 + r.k.charCodeAt(1)); }).filter(Boolean).slice(0, 4);
  // relative strengths: even a bargain-bin player does something better than the rest of his game
  const best = rows.filter(r => r.rel >= 4 && TRAIT_NOUN[r.k] && (r.k !== 'st' || stCounts(p))).sort((a, b) => b.rel - a.rel).slice(0, 2)
    .map((r, i) => { const n = TRAIT_NOUN[r.k], pl = /s$/.test(n) && !/ness$|speed$/.test(n); return i === 0 ? `His ${n} ${pl ? 'are' : 'is'} the best part of his game` : `${n[0].toUpperCase() + n.slice(1)} ${pl ? 'stand' : 'stands'} out relative to the rest of his skill set`; });
  return { str, weak, best };
}
function traitTags(p) {
  const { str, weak } = scoutTraits(p);
  return [...str.slice(0, 2), ...weak.slice(0, str.length ? 1 : 2)];
}
// one organic line: level + role (his calling card) + a second asset + his biggest hole
function scoutProfile(p, short) {
  if (!p.a) return '';
  const { grp, rows } = scoutRead(p);
  const roles = rolesFor(p);
  // his calling card: core traits for the position get priority over side skills
  const bench = stCounts(p);
  const lw = r => r.k === 'st' ? (bench && r.d >= 9 && typeof stCover === 'function' && stCover(p) >= 68 ? r.rel * 0.85 : -99) : r.rel * (r.core ? 1 : 0.55); // only a real special teamer is introduced as one
  const ranked = rows.slice().sort((a, b) => lw(b) - lw(a));
  const lead = ranked.find(r => roles[r.k] && (r.k !== 'siz' || r.d >= 2)); // size is only a calling card if he really is big for the job
  if (!lead) return '';
  const role = pickStable(roles[lead.k], p, 101);
  const said = roleImplied(role); said.add(lead.k);
  const second = ranked.find(r => r !== lead && r.rel >= 3 && MODS[r.k] && r.d > -9 && !said.has(r.k) && (r.k !== 'st' || (bench && r.d >= 6)));
  const modEarly = second ? pickStable(MODS[second.k], p, 107) : null;
  if (second) { said.add(second.k); roleImplied(modEarly).forEach(k => said.add(k)); }
  const worst = rows.slice().sort((a, b) => a.rel - b.rel).find(r => r !== lead && r !== second && r.rel <= -4 && r.d <= -4 && CAVEATS[r.k] && !said.has(r.k) && (r.k !== 'st' || bench));
  const { mean } = scoutRead(p), wAdj = worst ? worst.d - Math.min(0, mean) * 0.55 : 0;
  const lvl = pickStable(LEVEL_WORD[tierOf(p)] || ['Depth-level'], p, 103);
  const mod = modEarly;
  const cav = worst ? pickStable(caveatBank(p, worst.k)[wAdj <= -17 ? 2 : wAdj <= -11 ? 1 : 0], p, 109) : null;
  let s = short ? role[0].toUpperCase() + role.slice(1) : `${lvl} ${role}`;
  if (mod) s += ` ${mod}`;
  if (cav) {
    if (mod && /^you/.test(mod)) s += ' but ' + (/^who /.test(cav) ? cav : cav.replace(/^with /, 'who has ').replace(/^without /, 'who lacks ')); // "…you can trust in pass pro but who misses assignments"
    else if (mod && /^who/.test(mod)) s += ' but ' + cav.replace(/^who /, '').replace(/^with /, 'has ').replace(/^without /, 'lacks ');
    else if (mod && /^with/.test(cav)) s += ' but ' + cav.replace(/^with /, '').replace(/^without /, 'without '); // "with A but B"
    else s += ' ' + cav;
  }
  return s;
}
