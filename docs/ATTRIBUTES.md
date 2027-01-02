# Attributes: what each one does and what it is worth

What each rating is used for, then what each one is worth, measured on the current engine (DESIGN section 81). Older measurements further down are kept as history.

Every attribute is compressed toward the league average on each snap and keeps about two thirds of its gap (`TUNE.spread`). A quarterback's passing skills keep about half (`TUNE.spreadQB`, `TUNE.spreadQBlow`): he touches every throw, so the same gap would be worth far more at his job.

## Whole position groups

Every starter in the group two steps better on everything than the same men across the field.

| Position | Men | Points for the group | Points a man |
|---|---|---|---|
| Quarterback | 1 | 10.9 | 10.9 |
| Running back | 1 | 5.0 | 5.0 |
| Receivers | 3 | 11.2 | 3.7 |
| Edge rushers | 2 | 7.0 | 3.5 |
| Cornerbacks | 3 | 9.7 | 3.2 |
| Linebackers | 2 | 6.2 | 3.1 |
| Safeties | 2 | 5.7 | 2.9 |
| Tackles | 2 | 5.2 | 2.6 |
| Guards and center | 3 | 6.5 | 2.2 |
| Tight ends | 2 | 3.9 | 1.9 |
| Interior defensive line | 2 | 3.7 | 1.9 |
| Kicker | 1 | 0.6 | 0.6 |
| Fullback | 1 | 0.3 | 0.3 |

4,200 games, about ±0.4 a group.

## Quarterback

| Attribute | Used for |
|---|---|
| Processing | Speed through the progression; reading the coverage before the snap; spotting the blitz; option and RPO reads |
| Anticipation Throws | Throwing before the break: the ball is out sooner and the window plays bigger, on routes that break. Capped by the receiver’s routes and chemistry; a misread turns it into interceptions |
| Decision-Making | Judging each window right, interceptions, throwing it away |
| Arm Strength | Intermediate and deep throws, tight windows, throwing under pressure, range |
| Short Accuracy | Catchable balls under 10 yards and part of the 10–20 yard throws |
| Deep Accuracy | Where a deep ball lands: on the money, within reach, or gone |
| Pocket Presence | Feeling and slipping the rush; less hurried |
| Throw on the Run | Boots, and throws after an escape |
| Speed, Agility, Elusiveness, Burst, Contact Balance, Ball Security | Escaping, scrambling, keepers, holding on when hit |

## Running back

| Attribute | Used for |
|---|---|
| Vision | Finding the lane, the cutback and the gap; setting up the next tackler |
| Elusiveness | Making tacklers miss, mostly in space |
| Contact Balance | Breaking tackles, yards after contact |
| Burst | Through the hole before the block is shed |
| Strength | Yards after contact |
| Speed, Agility | Breakaways; making a cut |
| Ball Security | Fumbles |
| Route Running, Zone Feel, Hands, Ball Tracking | Getting open and catching it |
| Pass Block, Kick Slide, Blocking Awareness | Blitz pickup |

## Receivers

| Attribute | Used for |
|---|---|
| Route Running | The largest part of getting open |
| Release | Beating the jam |
| Zone Feel | Finding the soft spot against zone |
| Hands | Drops and catch radius |
| Contested Catch, Leaping | Winning the ball in a tight window |
| Ball Tracking | Getting under a deep ball that is within reach |
| Speed, Burst, Agility | Separation: deep, short and out of breaks |
| Elusiveness, Contact Balance, Strength | After the catch |
| Run Block | Perimeter blocks |
| Ball Security | Fumbles |

## Tight end

| Attribute | Used for |
|---|---|
| Route Running, Release, Zone Feel, Hands, Contested Catch, Ball Tracking | As for receivers |
| Run Block | Edge blocks |
| Block in Space | Kicking out, climbing, leading screens |
| Pass Block, Kick Slide, Blocking Awareness | Staying in to protect |
| Speed, Burst, Agility, Strength | Separation; moving men in the run game |

## Offensive line

| Attribute | Used for |
|---|---|
| Run Block | Winning the block at the point of attack; the second man on a double team |
| Pass Block | Hands: against a rusher’s hands, and half of the answer to power |
| Kick Slide | Feet: against speed around the edge |
| Block in Space | Climbing to linebackers, pulling, wrapping on counter, leading screens. Joined by agility, speed, strength and Run Block |
| Blocking Awareness | Stunts and blitzes |
| Strength | Anchoring against power; moving men |
| Agility | Against speed and hands; blocks on the move |
| Speed, Burst | Getting out on pulls and screens |

## Interior defensive line

| Attribute | Used for |
|---|---|
| Strength | Rushing through his man; holding the point |
| Burst | The first step on every kind of rush; into the backfield |
| Block Shedding | Defeating run blocks |
| Hand Fighting | Rushing off a blocker’s hands; most of an inside rush |
| Rush Footwork | Around the edge, and looping on stunts |
| Tackling, Ball Stripping | Finishing |
| Agility | Finishing a rush; stunts |
| Instincts, Pursuit, Speed | Draws and fakes; chase |

## Edge rushers

| Attribute | Used for |
|---|---|
| Rush Footwork | Around the corner; looping; keeping a mobile quarterback in |
| Hand Fighting | Beating the tackle’s punch |
| Burst, Agility | Get-off and bend |
| Strength | Rushing through him; setting the edge |
| Block Shedding | Setting the edge: the end man’s block is decided by more than an inside one (`TUNE.edgeSet`) |
| Instincts | Boots, options and keepers |
| Pursuit, Speed | Backside chase |
| Tackling, Ball Stripping | Finishing; strip-sacks |

## Linebackers

| Attribute | Used for |
|---|---|
| Tackling | Finishing |
| Speed, Burst | Getting there: the run, the flat, the blitz |
| Pursuit | The angle: outside runs, screens, scrambles, second man in |
| Instincts | Fakes, and how soon he fills |
| Zone Coverage | Underneath zones |
| Man Coverage | Backs and tight ends |
| Blitz Timing | Coming free |
| Hand Fighting, Rush Footwork | Only once he is picked up |
| Block Shedding, Strength | Taking on blockers |
| Ball Skills, Press, Agility, Ball Stripping | Breakups, rerouting, mirroring, fumbles |

## Cornerbacks

| Attribute | Used for |
|---|---|
| Man Coverage | The window in man |
| Zone Coverage | The window in zone |
| Press | The jam |
| Ball Skills, Leaping | Breakups, interceptions, contested balls |
| Speed, Burst, Agility | Deep routes, breaks, mirroring |
| Instincts | Zone reads and fakes |
| Tackling, Pursuit, Block Shedding | After the catch and run force |
| Blitz Timing | Coming free from the slot |

## Safeties

| Attribute | Used for |
|---|---|
| Speed | Range, and the last man against a breakaway |
| Pursuit | When he arrives against the run, and the angle on a breakaway |
| Zone Coverage | With Speed and Pursuit, how much help he gives over the top |
| Man Coverage | Tight ends and slots |
| Ball Skills | Interceptions and breakups |
| Instincts | Fakes, and disguise |
| Tackling | Last line |
| Blitz Timing, Press, Block Shedding, Burst, Agility, Strength | Pressures from depth, rerouting, run fits |

## Kicker and punter

| Attribute | Used for | Points |
|---|---|---|
| K range | How far out he stays reliable (+8 points of field-goal rate) | 0.9 |
| K falloff | How quickly accuracy drops beyond his range | 0.9 |
| K consistency | Making the kicks inside his range (+5 points of field-goal rate) | small (0.4) |
| K trajectory | A small part of range | small |
| P distance | Gross yards (+3.1 a punt) | small |
| P hang time | Fair catches and return length | small |
| P placement | Pinning inside the 10 from plus territory | small |
| P spin | Saving touchbacks, forcing fair catches and muffs | small |

## Preparation

Every position has it. It is how many of the opponent's plays and looks a man learns on his own each week, on top of what his coaches give everybody (DESIGN section 82). On a snap he is ready for, he gets a head start; on one he is not, nothing happens to him.

Thirty points of it make a man ready for about 20% more of his snaps. What being ready is worth, a whole group ready on every snap against the same group ready on none:

| Position | Points | What he does with it |
|---|---|---|
| Linebackers | 2.9 | Reads the run sooner, fills sooner, bites less on fakes, in the throwing lane sooner |
| Cornerbacks | 2.5 | Less room on the route he has seen |
| Offensive line | 1.9 | Into his man first, and the stunt or the blitz is picked up |
| Edge rushers | 1.5 | Off the ball sooner, home on the boot |
| Receivers | 1.4 | Knows where the coverage is soft |
| Safeties | 1.4 | Less room deep, fills sooner |
| Quarterback | 1.5 | Sees the coverage before the snap and gets to his reads sooner |
| Running back | 0.7 | Picks up the blitz |
| Tight ends | 0.5 | Blocks and routes, a little of each |
| Interior defensive line | 0.3 | Off the ball sooner |

## What each rating is worth (current)

Both audits run on real simulated games with every lever set at random at once and the effects separated afterwards, which gives every row the whole sample. Each rating is moved 30 points between the two sides, each position group two steps on everything. Points are the change in margin; the noise on a row is about ±0.8, so "small" means under 1.6. The last column is what it visibly moved, better side first.


**Quarterback**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Short accuracy | 4.4 | yac 5.81/4.98, ypa 8.10/7.40, pass 20+ 9.5/8.1 |
| Anticipation throws | 3.7 | window zone 20.4/12.6, pressure 30.1/32.7, cmp 64.9/62.6 |
| Processing | 3.5 | pressure 26.4/36.5, escape 6.6/10.2, sack 6.6/9.6 |
| Deep accuracy | 1.8 | ypa 7.97/7.53, pass 20+ 9.5/8.1, yac 5.56/5.23 |
| Pocket presence | 1.6 | escape 9.2/7.6, sack 7.4/8.8, pressure 30.9/32.0 |
| Burst | small | ypa 7.85/7.64, yac 5.47/5.31 |
| Arm strength | small | ypa 7.92/7.57, pass 20+ 9.3/8.3, cmp deep 37.8/33.4 |
| Throw on the run | small | pressure 32.1/30.8, escape 8.6/8.1 |
| Decision-making | small | window zone 19.2/13.8, cmp 65.0/62.5, window man 26.2/19.3 |
| Ball security | small | sack fum 10.3/14.1, ypa 7.84/7.65 |
| Elusiveness | small | too small to see alone |
| Speed | small | yaco 2.91/2.83 |
| Contact balance | small | too small to see alone |
| Agility | small | escape 8.8/8.0 |

**Running back**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Vision | 1.6 | run yds 4.94/4.66, yaco 2.94/2.80, yac 5.24/5.54 |
| Blocking awareness | small | too small to see alone |
| Burst | small | run 10+ 13.3/12.2, ybc 2.00/1.87, run yds 4.88/4.72 |
| Strength | small | pressure 30.8/32.1, yaco 2.91/2.83, ypa 7.84/7.65 |
| Elusiveness | small | yaco 2.95/2.79, yac 5.52/5.26, run inside 5.2/5.0 |
| Speed | small | yaco 2.96/2.78, run outside 4.7/4.3, run yds 4.89/4.71 |
| Kick slide | small | too small to see alone |
| Ball security | small | run fumble 1.0/1.5, catch fum 0.9/1.1 |
| Contact balance | small | too small to see alone |
| Zone feel | small | too small to see alone |
| Agility | small | yaco 2.95/2.79, run yds 4.89/4.72, run 20+ 3.6/3.1 |
| Hands | small | drop 3.8/4.2 |
| Route running | small | yac 5.49/5.29, cmp short 71.9/70.5, cmp 64.3/63.1 |
| Pass block | small | too small to see alone |

**Receivers**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Route running | 3.0 | window zone 19.9/13.0, pressure 30.4/32.5, window man 26.1/19.1 |
| Hands | 2.5 | drop 3.3/4.7, cmp 64.9/62.6, cmp mid 56.1/52.0 |
| Speed | 2.2 | yac 5.58/5.21, ypa 7.93/7.57, pressure 31.9/30.9 |
| Contact balance | 2.0 | yac 5.58/5.21, ypa 7.86/7.63, pass 20+ 9.1/8.5 |
| Agility | 1.8 | ypa 7.91/7.58, yac 5.50/5.28, pass 20+ 9.1/8.4 |
| Contested catch | 1.7 | cmp covered 39.5/35.6, cmp 64.5/63.0, cmp short 71.8/70.6 |
| Release | small | window man 25.9/19.5, yac 5.31/5.48, cmp short 71.8/70.6 |
| Run block | small | too small to see alone |
| Leaping | small | ypa 7.92/7.57, cmp covered 38.9/36.2, cmp 64.4/63.1 |
| Ball tracking | small | cmp deep 39.6/32.0, ypa 7.89/7.61, sack 8.5/7.8 |
| Zone feel | small | window zone 19.1/13.8, cmp short 71.8/70.6 |
| Elusiveness | small | too small to see alone |
| Ball security | small | catch fum 0.8/1.1, escape 8.1/8.7, pressure 31.0/31.9 |
| Burst | small | yac 5.28/5.51, screen yds 4.91/4.30, yaco 2.82/2.92 |
| Strength | small | yac 5.52/5.26, yaco 2.81/2.93, run yds 4.73/4.88 |

**Tight ends**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Run block | 2.1 | run outside 4.8/4.2, run yds 4.90/4.70, ybc 1.99/1.87 |
| Contested catch | 2.0 | too small to see alone |
| Agility | 2.0 | ypa 7.86/7.63, yac 5.48/5.30 |
| Strength | small | pressure 31.0/31.9 |
| Release | small | pressure 30.7/32.1, ypa 7.87/7.62, escape 8.0/8.7 |
| Speed | small | run fumble 1.1/1.3 |
| Hands | small | drop 3.7/4.3, cmp 64.4/63.1, cmp short 71.8/70.6 |
| Ball tracking | small | yaco 2.93/2.81, run inside 5.2/5.0, cmp move 50.0/54.4 |
| Contact balance | small | yac 5.48/5.31 |
| Route running | small | ypa 7.84/7.65, yac 5.47/5.31 |
| Kick slide | small | too small to see alone |
| Zone feel | small | yaco 2.91/2.83 |
| Leaping | small | cmp mid 55.2/53.0 |
| Block in space | small | pressure 30.4/32.5 |
| Elusiveness | small | too small to see alone |
| Pass block | small | too small to see alone |
| Burst | small | yaco 2.83/2.91, window man 24.1/21.3 |
| Blocking awareness | small | too small to see alone |

**Offensive line**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Run block | 4.7 | run yds 5.07/4.49, run inside 5.5/4.8, ybc 2.08/1.76 |
| Kick slide | 3.5 | pressure 27.8/35.1, escape 7.3/9.4, sack 7.4/8.9 |
| Strength | 2.7 | pressure 29.7/33.2, run yds 4.92/4.68, run inside 5.3/5.0 |
| Pass block | 2.1 | pressure 28.2/34.7, escape 7.3/9.5, sack 7.4/8.8 |
| Blocking awareness | 2.0 | pressure 30.0/32.9, sack 7.6/8.6, run loss 9.5/10.6 |
| Speed | small | run yds 4.92/4.68, yaco 2.94/2.80, run inside 5.2/5.0 |
| Block in space | small | run yds 4.99/4.61, run 10+ 13.7/11.9, yaco 2.96/2.78 |
| Agility | small | pressure 29.7/33.2, escape 7.8/8.9, run yds 4.89/4.72 |
| Burst | small | too small to see alone |

**Interior defensive line**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Burst | 3.6 | run loss 8.2/11.9, ybc 2.02/1.84, pressure 30.6/32.3 |
| Block shedding | 3.4 | run loss 8.8/11.4, run yds 5.04/4.54, run inside 5.4/4.8 |
| Rush footwork | 2.6 | pressure 30.0/32.9, sack 7.7/8.5 |
| Strength | 2.5 | run yds 4.98/4.62, run loss 9.1/11.0, run inside 5.3/4.9 |
| Hand fighting | small | too small to see alone |
| Leaping | small | yaco 2.83/2.91, run yds 4.74/4.87 |
| Agility | small | pressure 31.0/31.9 |
| Pursuit | small | too small to see alone |
| Play recognition | small | too small to see alone |
| Ball stripping | small | too small to see alone |
| Speed | small | yac 5.31/5.48 |
| Tackling | small | yaco 2.80/2.94, run inside 5.0/5.2, run yds 4.73/4.87 |

**Edge rushers**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Burst | 3.5 | pressure 29.6/33.3, sack 7.5/8.8, run outside 4.7/4.3 |
| Rush footwork | 2.4 | pressure 29.0/33.9, sack 7.4/8.9 |
| Play recognition | small | escape 8.8/8.0, pressure 30.9/32.0 |
| Hand fighting | small | pressure 30.1/32.7, sack 7.7/8.6, escape 8.0/8.8 |
| Strength | small | pressure 30.5/32.4, run outside 4.7/4.3, escape 8.1/8.7 |
| Pursuit | small | too small to see alone |
| Speed | small | yaco 2.91/2.83 |
| Tackling | small | yaco 2.82/2.93, run yds 4.74/4.87 |
| Block shedding | small | run outside 4.7/4.2, yaco 2.93/2.81, run yds 4.89/4.71 |
| Ball stripping | small | too small to see alone |
| Leaping | small | too small to see alone |
| Agility | small | pressure 30.3/32.6, sack 7.8/8.4, escape 8.1/8.7 |

**Linebackers**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Block shedding | 3.0 | run yds 4.87/4.73 |
| Speed | 3.0 | run 10+ 13.3/12.2, ypa 7.88/7.62, yac 5.50/5.29 |
| Man coverage | small | ypa 7.64/7.85 |
| Play recognition | small | run yds 4.91/4.70, ybc 1.99/1.87, run inside 5.2/5.0 |
| Zone coverage | small | yaco 2.95/2.79, run inside 5.2/5.0, run yds 4.89/4.71 |
| Strength | small | cmp covered 38.4/36.8 |
| Blitz timing | small | too small to see alone |
| Tackling | small | yaco 2.94/2.80, run yds 4.87/4.74 |
| Press | small | window man 24.5/20.9 |
| Pursuit | small | ybc 2.00/1.86, scram yds 7.95/7.06, run 10+ 13.2/12.3 |
| Rush footwork | small | run yds 4.87/4.73, yaco 2.91/2.83 |
| Burst | small | yaco 2.93/2.81, run yds 4.89/4.72, run outside 4.6/4.4 |
| Hand fighting | small | too small to see alone |
| Ball skills | small | too small to see alone |
| Agility | small | too small to see alone |
| Ball stripping | small | catch fum 0.9/1.1 |

**Cornerbacks**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Ball skills | 2.5 | cmp covered 39.2/35.9, cmp 64.7/62.8, cmp short 72.2/70.2 |
| Zone coverage | 2.4 | window zone 19.6/13.3, cmp 64.4/63.1, cmp short 71.9/70.5 |
| Man coverage | 2.1 | window man 28.5/16.4, cmp pressed 67.4/61.3, ypa 7.83/7.65 |
| Tackling | 2.1 | yac 5.53/5.26, ypa 7.87/7.62, pass 20+ 9.1/8.5 |
| Speed | 1.9 | window zone 17.8/15.2, ypa 7.85/7.64, throwaway 2.3/2.6 |
| Press | 1.6 | window man 26.5/18.8, cmp pressed 66.7/62.0 |
| Pursuit | small | yac 5.51/5.28, yaco 2.92/2.82, drop 3.8/4.2 |
| Block shedding | small | yaco 2.91/2.83 |
| Leaping | small | yac 5.29/5.49 |
| Play recognition | small | window zone 18.2/14.7, cmp short 71.8/70.6, screen yds 4.83/4.38 |
| Agility | small | window zone 17.5/15.4, pressure 31.0/31.9 |
| Strength | small | run loss 9.7/10.4 |
| Burst | small | window man 25.3/20.1 |
| Blitz timing | small | too small to see alone |

**Safeties**

| Rating | Points | What it moved (better side / worse side) |
|---|---|---|
| Pursuit | 2.1 | run 10+ 14.1/11.5, ybc 2.02/1.84, run yds 4.93/4.68 |
| Ball skills | 1.8 | pressure 30.9/31.9, int 2.1/2.5 |
| Speed | 1.6 | yaco 2.94/2.80, run yds 4.90/4.71, run 10+ 13.2/12.4 |
| Agility | small | too small to see alone |
| Zone coverage | small | window zone 17.7/15.3, yaco 2.83/2.91 |
| Tackling | small | yaco 2.94/2.80 |
| Burst | small | run outside 4.6/4.4, yaco 2.91/2.84 |
| Man coverage | small | window man 24.3/21.1 |
| Block shedding | small | yaco 2.91/2.83 |
| Leaping | small | escape 8.1/8.6 |
| Blitz timing | small | yaco 2.81/2.93 |
| Play recognition | small | too small to see alone |
| Strength | small | too small to see alone |

## Size

Height, weight and reach are judged against the norm for a player's own position, so "big" means big for a corner or big for a guard. Bigger is generally better. The cost of weight is mostly carried by his athletic ratings (a prospect a standard deviation heavier than his position's norm is generated about 2 points slower, 1.5 less agile and 3 stronger), with only small direct penalties in the engine.

| Position | Weight | Height and reach |
|---|---|---|
| QB | Harder to sack; sneaks. Slightly slower to escape | Throws over the middle; fewer batted passes |
| RB | Runs through tackles at the line, yards after contact | A shorter back has the lower centre of gravity at the line |
| WR / TE | Beating press, contested catches, yards through contact, perimeter blocks | Contested catches; deep balls |
| OL | Anchor against power; drive blocks. Slightly worse against speed and on the move | Reach keeps speed rushers off |
| DL / Edge | Holds the point against the run; power rush. Tires a little sooner | Speed rush; batting passes; playing off zone blocks |
| LB | Takes on linemen; tackling | Closes underneath throwing lanes |
| CB / S | Press, contested catches, tackling | Press; contested catches; deep balls |

Measured (a player 1.5 standard deviations above the norm against one 1.5 below, 2,000 games, body only with ratings held equal), in points per game: weight is worth QB 0.3, RB 1.5, WR 0.8, TE 0.6, OL 1.6, interior DL 1.1, edge 1.4, LB 0.9, CB 1.3, S 0.8. Height is worth QB 0.5, TE 0.8, S 0.8, and about 0.3–0.4 for OL, edge and CB; it is neutral for RB, WR, interior DL and LB. About 1.5% of throws are batted at the line (0.46 per team per game), almost all by defensive linemen.

`TUNE.size` scales every one of these effects; 0 switches them off.

## Receivers blocking on the edge

On an outside run the widest receiver or tight end on that side has to block the corner who forces the play. His run blocking, strength, agility and weight go against the corner's block shedding, tackling, strength and weight, with the receiver giving up a dozen points because he is not a lineman. A good block makes the corner less likely to be in on the tackle, later to arrive and easier to break. It is a small, situational skill: too small to move league-wide rushing numbers in testing, but it is live on every outside run.

## Penalties

Flags follow discipline. Each side's chance on a play scales with the discipline of the players involved (about two thirds), the position coach who runs their room (about one third) and the head coach's culture. The least disciplined player on the field is the likeliest to draw the flag, and penalties are kept as a player stat.

- Before the snap: false start, delay, illegal formation (more when the unit is still learning the playbook, and on the road); offside, neutral zone, encroachment, twelve men.
- During the play: offensive holding (more when the rusher has won), defensive pass interference at the spot (more for a beaten or slow defender), defensive holding and illegal contact, roughing the passer. The other side declines when the play already went its way.
- After the whistle: face mask, unnecessary roughness, horse collar, taunting. The play stands and fifteen yards are added.

Measured over sixteen seasons: about 5.9 accepted penalties and 45 yards per team per game, with teams ranging from roughly 60 to 135 a season. Low-discipline players are flagged about three times as often as high-discipline ones.

## Season realism audit

The engine is checked against about 120 season-level numbers from a normal recent NFL season: league rates, team extremes, leaderboards at several depths, and how many players clear the usual milestones. Sixteen simulated seasons, after tuning:

- League rates in range: points 23.2, plays 63.2, completion 64.3%, 7.2 yards per attempt, sack rate 6.7%, 4.4 yards per carry, third down 40%, field goals 86%, scrambles 5.5% of dropbacks, about 2 defensive touchdowns per team.
- Catch rates by position: receivers about 65%, tight ends 71%, backs 79%.
- Leaders in range: passing about 5,100, rushing about 1,640, receiving about 1,650, 120 catches, 170 tackles, 17 sacks, 6 interceptions, 19 passes defended.
- Still off: the best and worst starting quarterbacks are further apart in completion percentage than real ones (about 74% and 55% against 70% and 58%); gains of 20 yards or more are a little rare and first downs a little common; too many players reach 120 tackles because starting linebackers never rotate.

Quarterback remains the most leveraged position after this pass: a 30-point gap across his attributes is worth about 11 points a game, against 8.5 for a whole receiver group and 7 for a whole offensive line.

## Snap counts and playing-time bands

Snap counts are exact: every play puts eleven men on each side and each one is credited, so a player's snaps always reconcile with the personnel grouping and package that were called. Kneel-downs, spikes and kicking plays are not counted.

Measured share of the unit's snaps in games a player appeared in (staff-run teams / your own chart at its usual settings):

- Quarterback 98. Lead back 69, second back 33–38.
- Receivers 91 / 83 / 67 / 30. Tight ends 77 / 35 / 15. Linemen 93–100.
- Edge 81–84 / 72–77 / 43–50. Interior line 77–80 / 67–71 / 48–55 / 29–31.
- Linebackers 95 / 80–85 / 38. Corners 99 / 96 / 57–66. Safeties 99 / 92–96, with a third safety around 45 (big nickel and dime).
- Calls: 11 personnel about 60%, 12 about 18%, 10 about 9%; nickel about 57%, base about 29%, dime about 13%.

When you run a unit yourself, "Next man's snaps" at each spot moves inside a band (least / usual / most) and the engine never goes outside it, whatever an older save holds:

- Running back 20 / 35 / 50%. Edge 10 / 20 / 40%. Interior line 15 / 25 / 45%. Nose 15 / 25 / 50%.
- X and Z 0 / 3 / 15%. Slot 0 / 6 / 25%. Tight ends 0 / 8 / 30%.
- Middle linebacker 0–10%, weak side 0–20%, corners 0–8 or 10%, slot corner 0–20%, safeties 0–8 or 10%. Quarterback and offensive line do not rotate.

The man who rotates in is the first one listed at the spot who is not already starting somewhere else in that grouping, and the staff's default order keeps players in their own position rooms.

## Re-audit after the explosive-play retune (rating weights version 5)

Same method (one club's men at a position +15 on the attribute, the opponent's -15), 1,200 games a row, 2,400 to 2,800 for anything doubtful. Noise is about 0.4 points on a 1,200-game row and 0.3 on the larger ones.

Whole groups, points a game: quarterback 8.3, cornerbacks 7.6, receivers 7.5, safeties 7.0, edge rushers 6.8, running back 6.4, offensive line 6.3, interior line 5.1, linebackers 4.8, tight end 4.4, punter 0.9, kicker 0.6.

Every attribute is read by the engine and none works backwards. Each one below moves its own statistic clearly in the right direction:
- Quarterback: arm strength (yards per attempt), deep accuracy (yards per attempt), short accuracy (completion rate), decision-making (interceptions), processing and pocket presence (sacks), throw on the run (completion rate, small).
- Running back: contact balance, elusiveness, speed, strength, agility and vision (yards per carry), route running (completion rate), hands (drops), ball security (fumbles).
- Receivers: route running and contested catch (completion rate), speed (yards per attempt and after the catch), hands (drops), release (completion rate), elusiveness and contact balance (yards after the catch).
- Tight end: route running, hands, agility; the blocking skills are too small to see in the score.
- Offensive line: run blocking (yards per carry), pass blocking and blocking awareness (sacks), strength, agility.
- Defensive line: block shedding and strength (yards per carry), pass rush and burst (sacks); edge agility.
- Linebackers: play recognition, tackling (yards after the catch), man and zone coverage (completion rate, small).
- Cornerbacks: man and zone coverage (completion rate), ball skills (interceptions), speed (yards after the catch).
- Safeties: zone coverage, ball skills (interceptions), tackling (yards after the catch).
- Kicker: consistency, range and falloff (field goal rate), trajectory (kick return spot). Punter: distance, hang time, spin.
- Special teams skill: kick return spot and fair catches, very clearly.

Found and fixed:
- **A running back's elusiveness did nothing** (0.00 yards per carry). It now makes tacklers miss directly, most of all in the open field: 0.30 yards per carry for the 30-point gap.
- **Agility and vision did almost nothing for a back.** Agility now helps in the open field (0.16) and vision at the second level, where reading blocks sets up the next defender (0.15).

Still too small to measure: a back's burst and pass blocking, an edge rusher's straight-line speed, a safety's man coverage, a tight end's contested catch and blocking, ball stripping at every position.

**Rating weights refitted (version 5).** Each attribute's weight is half the old weight and half what it is now measured to be worth, counting only what we can be confident of (the measured value less one standard error), so noise earns nothing. Every position is re-centred so its average rating does not move. A typical player moves under one rating point; the largest moves are about three (safeties, whose zone coverage now counts for more). Main shifts: a back's elusiveness and agility up and balance down; a quarterback's arm up; receivers' speed up and burst down; safeties' zone coverage up and speed down. Positional value (what a position is worth against another, which drives pay and draft value) was left alone: the test says defensive backs are worth more than it assumes, and that is a decision for the free agency work.


## Re-audit after the timing and quarterback retunes (rating weights version 6)

Same method, 2,400 games a row (noise about 0.3 points). See DESIGN section 40 for the group figures.

No attribute works backwards. The largest single attributes, points a game for the 30-point gap:
- Quarterback: short accuracy 3.0, processing 2.8, arm strength 1.2, agility 1.0, decision-making 0.8, pocket presence 0.8, deep accuracy 0.7.
- Running back: burst 1.2, contact balance 0.8, speed 0.8, strength 0.7. Elusiveness, vision and agility each move yards per carry clearly (0.21, 0.14, 0.12) without showing in the score.
- Receivers: route running 1.7, hands 1.6, speed 1.2, burst 1.0, agility 0.9.
- Tight end: agility 0.9, run blocking 0.8, hands 0.6.
- Offensive line: pass blocking 2.3, run blocking 2.3, agility 1.4, blocking awareness 1.2, strength 0.9.
- Interior line: block shedding 2.0, strength 0.9. Pass rush moves sacks but only 0.2 in the score.
- Edge: pass rush 1.7, burst 1.4, strength 1.3, block shedding 0.9.
- Linebackers: speed 1.2, play recognition 0.8, tackling 0.7.
- Cornerbacks: zone coverage 1.2, ball skills 1.2, speed 1.0, man coverage 1.0, burst 1.0.
- Safeties: speed 1.4, ball skills 1.0.

Too small to measure even at 2,400 games: a quarterback's throw on the run, a back's pass blocking, a receiver's release and strength, most of a tight end's skills taken one at a time, an edge rusher's speed and agility, linebacker and safety coverage skills, press, and ball stripping everywhere.


## Re-audit after the season-totals work, and fixes (rating weights version 7)

Same method, 2,400 games a row (noise about 0.3 points), run twice: once on the engine after the stat-line and injury work, and again after the fixes below.

No attribute works backwards. (The test flags corner and safety special-teams skill because better coverage units make fewer special-teams tackles; kick-return field position moves strongly the right way.)

Found and fixed:
- **An elite blocker stopped mattering.** The diminishing-returns limit on a mismatch between a pass rusher and his blocker (and between a run defender and his) worked both ways, so it capped the blocker's edge as well as the rusher's. A 97 pass blocker against an 85 cut no sacks at all. The limit is now one-sided: the attacker's edge keeps it (12 for the pass rush, 11 for the run), a run blocker's edge gets a looser one (18) and a pass blocker's looser still (26). A 97 against an 85 now cuts 0.16 sacks a game and is worth as much on the scoreboard as a 70 against a 58; in the run game the two gaps now move yards per carry equally.
- **A safety's ball skills barely counted.** Only the man covering the target could intercept or break up a throw, and safeties are that man on less than half as many throws as corners. Now the help defender (the free safety over the top in Cover 1, the half-field safety in two-man, the second man in a zone area, when he is a defensive back) sometimes gets to the ball first, more often the better his ball skills, speed and leap are than the covering man's. Interceptions and breakups on those throws are his. Safety ball skills: +0.08 interceptions a game for the 30-point gap (was +0.05), 0.6 points (was 0.0). Interceptions by position: corners 43-47%, safeties 38-40%, linebackers 13-16% (real 2021-23: 39-42, 36-42, 16-18). The base interception rate was lowered to keep the league total where it was.
- **Field goals were too easy from 40-49 and tried too often from 55+.** The make rate now falls smoothly with distance, as the league's does: consistency sets the routine kick, range moves the whole curve out, falloff sets how steeply it drops, trajectory is a little range. A coach's range is the longest kick his man makes about three times in five. Kicks by distance, sim against real 2023: under 40, 50% of attempts made 96% (52%, 96%); 40-49, 28% made 83% (26%, 80%); 50-54, 14% made 72% (15%, 74%); 55 and up, 9% made 65% (7%, 58%). Range falloff now shows clearly in field-goal rate.

The largest single attributes after the fixes, points a game for the 30-point gap:
- Quarterback: processing 2.7, short accuracy 2.0, decision-making 1.3, arm strength 1.1, speed 1.1, pocket presence 1.0.
- Running back: contact balance 1.3, strength 1.2, agility 1.0. Elusiveness and vision move yards per carry most clearly (0.30 and 0.24).
- Receivers: contested catch 1.8, route running 1.6, hands 1.6, contact balance 1.4, burst 1.2.
- Tight end: burst 0.8, contested catch 0.6; his other skills one at a time are still too small to see.
- Offensive line: pass blocking 2.4, run blocking 1.4, agility 1.0, strength 0.9.
- Interior line: pass rush 1.3, burst 1.0, strength 0.9, block shedding 0.7.
- Edge: burst 1.9, pass rush 1.8, agility 1.0, strength 0.9.
- Linebackers: tackling 1.4, play recognition 1.3, speed 1.1, block shedding 1.1.
- Cornerbacks: man coverage 1.6, ball skills 1.3, speed 1.2, zone coverage 1.1, press 1.1, play recognition 1.0.
- Safeties: speed 1.1, man coverage 0.7, ball skills 0.6.
- Kicker: range moves field-goal rate most (+8.9 points of make rate), then falloff (+3.9) and consistency (+3.4). Punter: spin, distance, hang time.

Too small to measure: a quarterback's contact balance; a back's pass blocking and leaping; most of a tight end's skills one at a time (release does nothing measurable); an interior lineman's play recognition, agility and stripping; linebacker man coverage (a linebacker in man moves the window a third as much as a defensive back, by design), press and ball skills; safety press and play recognition; punter placement.

**Rating weights refitted (version 7)** by the same rule as version 6: half the old weight, half what the attribute is now measured to be worth less one standard error (kickers by field-goal rate), every position re-centred so its average rating does not move. A typical player moves under one point, the largest about four (nose tackles). Main shifts: processing up and arm down for quarterbacks; contested catch and contact balance up and route running and speed down for receivers; pass blocking up and blocking awareness down for linemen; pass rush and burst up and block shedding down for the interior line; burst up for edge rushers; range up and consistency down for kickers. Positional value was left alone. Saves re-rate every player when they load.
