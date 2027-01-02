# The Last Doodle — game design brief

**Working title** · Ink & Eraser is another candidate.  
**Status** · Playable opening tutorial, movement course, parry drill and first playable classroom duel. The four art studies in studies.html include scripted boss combat.

## Resume after context compaction

**Current milestone** · The classroom duel is playable from entrance through replay. The Professor’s six attacks, combinations and HP-based warnings are playable. The entrance, countdown, defeat, victory and replay are in place.

**Resume here** · The title screen is playable. The architecture pass separated level definitions, movement, boss scheduling and page UI. The playable code now uses strict TypeScript throughout. See TYPESCRIPT_MIGRATION.md for the checklist. Practice now uses the same aged page and HUD layout as the classroom. The opening tutorial is playable. Next, design Captain Blackink’s blue ballpoint page and prototype his silhouette and first attack. Defer level selection and saved progress until at least two bosses are playable. Play Game offers Tutorial first or Play directly. Tutorial is also on the main menu. Completing it offers Restart or Main menu. Practice opens the star course. The two buttons below the HUD highlight the active mode in yellow and let players switch modes. Settings saves FPS and practice control guide visibility locally.

> Read README.md for setup and GAME_BRIEF.md for design history. The playable checkpoint includes the four-star course and a 15-parry drill with three hearts, automatic respawn, ink, shields and temporary platforms. The creator will try drawing with a mouse later. Preserve the practice difficulty, line length and parry timing until that feedback arrives. Professor Geometry hovers and tracks Scribble. Land five returns to win. Boss HP sets the weights for six moves. The shared picker also tracks recent attacks and limits the wait for a counter. At 3 HP or below, watch for needles followed by a ruler and for stars paired with rain or a ruler. At 1 HP the star can launch while the hazard is active. Dodge the blue X volley. Parry stars or either pink polygon corner. Dodge or shield the parallel volley. Hold Space to jump the ruler or stand on a drawn platform. Triangle rain accelerates. Find the unmarked gap and dash toward it, or draw a roof.

The creator knows JavaScript and is learning game development. Explain changes using the relevant files and functions. Keep examples small enough to experiment with. The creator liked the parry timing and animations. Preserve those settings while testing new mechanics.

## Local development

- Use Node.js (tested with 22.23.5). Run `npm ci` on a fresh checkout, then `npm run dev` to open the title screen through Vite. Run `npm run build` and `npm run preview` to test the production build.
- Vite 7.3.8 and Phaser 3.90.0 with Arcade Physics and Canvas rendering at 960 × 600 for both training and the classroom. src/main.ts handles controls and physics. src/levels.ts defines layouts and routes. src/art.ts prepares the notebook and cached animation frames.
- Open `/play.html` for the movement course or `/play.html?drill=parry` for parry practice. Move with A/D or left/right arrows, hold Space for a higher jump, dash with Shift and restart with R. Collect four stars on the course. Tap E to parry in the drill, then left-drag to draw. The separate Canvas preview at `/studies.html` is driven by `studies.js` and hidden from player menus. Edit `src/` for playable mechanics. Vite generates `dist/`.
- The training page ran at 59.3 FPS over six seconds in headless Chrome with GPU acceleration disabled on the development MacBook Air. Test again with drawing and boss attacks.

## Agreed direction

A 2D TypeScript action platformer set inside an artist’s sketchbook. You play as Scribble, a discarded pencil drawing, trying to save the book from the Great Eraser. It moves from page to page, corrupting the artist’s creations and wiping out their worlds.

**Anything the artist can draw can become an enemy.** Stationery explains the threat and the player’s powers. Each page opens up a different setting, cast and drawing medium.

## Character art direction

Scribble is the only playable hero. The artist crossed out a drawing and walked away. The tangle of pencil marks came alive. Now the discarded drawing is trying to save the entire book.

- Only Scribble has an animated graphite knot. Professor Geometry has white eyes with small dark pupils that track Scribble. Keep the other bosses’ simple shapes and dark eyes. Keep the gaze readable when the character is small.
- Use a faint second pencil contour and a limited palette. Change the accent colour and material by page while keeping the same pencil hand. Avoid vintage cartoon gloves and rubber-hose styling.
- The playable parry draws a ring around Scribble. A loose strand reaching toward the drawing cursor remains an animation idea. Keep the silhouette free of accessories.
- Give each boss a distinct outline. Geometry has a set square, mortarboard and ruler. Blackink has a tricorn and curling tentacles. Peekaboo has stitched ears. Six-Shades has a broad brim and star. The dragon has unfinished wings. The Great Eraser sheds crumbs.
- Compare new designs in the Bosses tab of studies.html. Use gaze() in studies.js and the shared oval() and sketch() in src/sketch.ts for bosses. Reserve knot() for the hero. The lineup shows design studies only.

## The player’s promise

**You can never attack directly.** Read the incoming threat, then choose how to survive.

- **Parry** at the moment of impact to defeat a charging enemy or send a projectile back at its source. Boss damage comes from successful counters.
- **Draw** temporary physical lines to block attacks that cannot be parried. Jump through horizontal lines from below and land on them from above. Angled and vertical lines serve only as shields.
- **Move and jump** to avoid danger and find an opening. Shift already triggers a dash.

Drawing spends ink based on line length. Parrying restores ink. Perfect parries already earn extra ink. The central tension is whether to spend ink for safety now or risk a parry to replenish it.

Give every attack a recognizable shape, motion or sound cue. The drill uses pink stars for parry and dark striped shots to block or dodge. Red currently signals a broken ring. The cue for future shield-only attacks is undecided. Test whether players can read the cues without colour. A blue ink pickup is optional.

## Proposed sketchbook journey

The title, practice and classroom share an aged notebook. Practice has jump guides, pencil sketches and a green floor. The classroom has geometry diagrams and a ruler floor. For future pages, keep the HUD, interaction cues and sketchbook framing familiar while varying the medium, scenery and floor. The following encounters and signature moments are concepts.

| Page and medium | Small enemies and hazards | Boss and signature moment |
| --- | --- | --- |
| Forgotten Classroom · ruled paper and graphite | Eraser crumbs, angry numbers, paper planes, falling rulers, compass needles | **Professor Geometry** throws shapes, rotates the arena, then traps the player inside shrinking polygons. |
| Pirate’s Sketch · blue ballpoint | Skeleton pirates, explosive crabs, flying swordfish, waves, anchors | **Captain Blackink** fires cannonballs you can return. His ship transforms into a sea monster. |
| Childhood Nightmare · crayon | Broken bears, wind-up soldiers, possessed balloons, toy trains | **Mr. Peekaboo** changes form because the child who drew him never knew what lived under the bed. |
| Wild West · sepia charcoal | Armed cacti, vultures, tumbleweeds, dynamite, trains | **Sheriff Six-Shades** shoots his shadow to create doubles. Find the real sheriff and return his bullets. |
| Unfinished Kingdom · visible construction lines | Living armour, baby dragons, flying swords, swinging axes | **The Half-Drawn Dragon** starts as a head. A giant pencil draws wings and then a body, adding attacks with each phase. |
| Erased Pages · fading fragments | Partly erased enemies and remnants of earlier encounters | **The Great Eraser** removes shields, terrain and eventually the whole arena. Draw your own battlefield to survive. |

Vary the rules through the medium. Graphite can be erased, charcoal crumbles under weight, crayon melts near heat and ballpoint lines could last the whole encounter. Watercolour that dissolves and chalk that breaks into dust are ideas for later pages.

## Implemented mechanics and regression checks

**Movement** — `src/art.ts` caches eight idle frames and 24 running frames. The hips move with the lean, and each planted foot sweeps backward. In `src/player/movement.ts` a run cycle covers 96 pixels of forward travel. Jump and dash use tucked poses.

**Facing during hits** — Residual knockback used to trigger a backward running animation when the stun ended. Sprite orientation now follows `this.facing`. Running advances only when `dx * this.facing > 0.1` on the ground outside stun and dash. Keep facing independent of velocity. Without movement input, a hit from the right should leave Scribble facing right through recovery, and a hit from the left should leave him facing left, regardless of his initial direction.

**Checks** — The production build passed. A headless Chrome check sampled 55 frames for each of the four initial-facing and attack-side combinations. No wrong-facing frames or false runs were observed. Earlier checks covered the three-star course, reflections, striped impacts, knockback, airborne slams and restart during freeze. These browser checks were temporary. The repeatable attack tests in tests/attacks.test.js run with `node --test` and use simulated objects.

### First strokes

Tutorial and Tutorial first open `/play.html?drill=tutorial`. The seven steps teach walking to a star, jumping to a high star, dashing through a star, parrying a pink shot, jumping a stripe, blocking a stripe and landing on a temporary line. A failed action repeats the lesson without losing hearts. Dotted guides follow Scribble before a drag. The shield shot waits for a released line. Ink refills for drawing retries in the tutorial and star course. Esc pauses and R restarts from the first lesson, including while paused. The tutorial HUD links to the main menu. The pause dialog offers Restart and Resume. New fights start through Play Game on the title screen. Neither tutorial nor practice links directly to a fight.

### Star course

Walk to star one and jump onto the green ledge to collect star two. Drawing unlocks with a full ink tank. Follow the dotted guides and land on a drawn step at star three. Draw another step and dash from it through star four. A jump past the third star or walking across the fourth does not count. Failed attempts can be retried with fresh ink after the lines fade.

### Parry practice

In both training modes, Esc or Pause opens the practice menu. Resume keeps progress and the remaining lifetimes of released lines. An unfinished drag is cancelled without spending ink. Switching between Star course and Parry practice starts a new run.

Open `play.html?drill=parry` to reflect 15 stars. Adjust `PRACTICE_GOAL` in `src/shared/constants/parry.ts` to change the target. Tap E for a 55 px circle lasting 200 ms. Contact within the first 80 ms is perfect. Recovery takes 600 ms after expiry, 150 ms on success and zero for perfect timing. `src/parry.ts` handles timing and contact. `src/combat/attack-scheduler.ts` manages boss turns. `src/combat/combat.ts` handles incoming shots and ink rewards and calls `src/hit.ts` for knockback. Normal parries give 34 ink, perfect parries give 50, capped at 100. These rewards are provisional.

At 0–4 parries, pairs arrive 700 ms or more apart at 370 px/s. Every other pair ends with a stripe. At 5 and 10 returns, three-ball volleys end with a stripe and speeds rise to 415 and 460 px/s. Minimum arrival gaps at the locked target fall to 600 and 520 ms. Five origins cover both sides, overhead and the diagonals. A hit clears the volley. Dodge it or block it with a line. Attempting to parry it breaks the ring in red, knocks Scribble back and gives no ink or score. Normal parries flash green and perfect ones flash gold. The foot dust emitter sprays graphite from the contact point on the circle (15 particles for green, 30 for gold, 20 for red).

Hit reactions live in src/hit.ts. Side hits turn Scribble toward the source and push him away. Steep overhead hits squash and bounce him on the floor or drive him downward in the air. Contact starts a 50 ms physics freeze, 150 ms wince, 180 ms control lock and 750 ms protection. An airborne slam keeps control locked until landing if it takes longer. The alpha pulse signals protection. In practice, each hit or broken parry costs one heart after the protection check. Successful counters cost nothing.

### Assisted drawing

In parry practice, earn ink by parrying, then hold the left mouse button and drag in the arena. Movement continues during the preview. Release to spend 1% ink per 4 pixels, rounded up. The stroke stops at the available budget. Drawing skips Scribble’s body without charging for the gap and excludes the header and floor. Existing strokes can cross. In the classroom, the preview and released line also skip the professor’s current rectangular bounds. Existing lines stay in place as he moves.

src/drawing.ts snaps strokes within 10 degrees of level to horizontal. Green hatching marks a one-way platform. All angles block striped practice shots, rain and compass needles. Pink stars, blue X balls, ground sweeps and the shrinking polygon pass through lines. After three seconds the art and collider disappear together, with a fade over the final 650 ms. Gravity brings Scribble down to the next surface. Death and restart clear all lines.

A temporary Chrome test verified mouse input, ink spending, clipping across Scribble, jumping through a platform, landing, falling to the floor on expiry, passing through an angled shield, blocking a striped shot and restarting.

### Shield playtest notes

**Release activates the shield.** A held preview has no collision. Start at y = 196–564 in practice or 56–564 in the classroom. Starting on the floor fails. Dragging down from above clamps the endpoint 8 px above the floor. Each drawable segment must be at least 8 px long.

Idle Scribble measures about 73 visible pixels tall across eight frames. His collision body is 70 px tall. The table uses the 960 × 600 practice canvas. In the classroom a full tank reaches 400 px vertically or horizontally in open space. Distances scale with the display.

| Ink available | Maximum uninterrupted stroke in open space | Approximate idle heights |
| --- | ---: | ---: |
| Normal parry from empty (34%) | 136 px | 1.9 |
| Perfect parry from empty (50%) | 200 px | 2.7 |
| Full tank (100%), horizontal | 400 px | 5.5 |
| Full tank (100%), vertical | 368 px due to arena bounds | 5.0 |

Simulated pointer drags in Chrome blocked left, right and overhead shots, including short and diagonal shields. A held preview, late release, empty tank, misplaced shield and floor start each allowed damage. Those checks used the original 310 px/s drill. The tutorial retains that speed. A shield farther from Scribble has to be released earlier.

The creator found trackpad blocking difficult. The browser checks establish collision behaviour only. Compare physical mouse and trackpad play before changing balance. Slow motion, a keyboard drawing shortcut, starting on the floor and blocking during the preview remain unimplemented options.

### Health and respawn

Parry practice and the classroom share Scribble’s hearts. src/health.ts sets MAX_HP to 3 and swaps filled hearts for faint outlines. On the last hit, movement and new shots stop. Scribble loses his eyes, unwinds, scatters into graphite dust and leaves a fading smudge. The same 16 cached frames from src/art.ts run forward to redraw him at the start. In practice, after 1.37 seconds, resetRun() in src/main.ts restores health, clears score, ink and projectiles and restarts the shot sequence. R or Restart skips the sequence. After 910 ms the classroom shows a taped “Erased!” note with a line unique to each boss. Professor Geometry says “My doodles in math class lasted longer.” Choose Retry to replay the entrance or Practice Arena to open the star course. R also restarts during the death animation.

Browser checks covered damage, protection against a second hit, broken parries, the death and redraw stages, automatic reset, the next shot and manual reset during the fatal hit freeze.

## Shared attacks and roadmap

The classroom now uses [shared attacks](ARCHITECTURE.md) for bouncing shots, lane rain, ground sweeps, aimed shots and edge arrows. The professor supplies his firing hand, art, attack weights and HP tuning. A Chrome playthrough with controlled random draws covered the original five attacks and won with five returns without losing a heart. At 1 HP, separate checks verified that a released line can block all three needles and that Scribble can dodge the volley from either edge or the center. Separate checks covered the edge directions, a broken parry, platform clearance and retry during a warning.

Only Professor Geometry is playable as an opponent. The other bosses are art studies and design proposals. Keep the pink and striped cues recognizable across pages.

| Shared behavior | Professor Geometry today | Captain Blackink idea | Great Eraser idea |
| --- | --- | --- | --- |
| Returnable bounce | Star | Ink ball | Eraser crumb |
| Falling lanes | Triangles | Ink drops | Rubber fragments |
| Ground sweep | Ruler | Tentacle | Eraser block |
| Edge warning | Yellow arrows | Ballpoint arrows | Fading pencil arrows |

### Proposed next steps

1. Prepare Captain Blackink using the shared mechanics. Test his silhouette, warnings and collision sizes before adding more moves.
2. Once two bosses are playable, introduce level selection and saved progress.

### Ongoing playtests and optional refinements

1. Compare mouse and trackpad drawing when a mouse is available. Keep the practice drill accessible independently of the boss fight.
2. Playtest the random mix, especially low-HP waits between pink targets. A possible later volley would warn separately from each direction and stagger the arrivals to allow successive parries.
3. Check whether the shrinking polygon feels readable at each HP level. Give each boss one or two distinctive moves alongside reused patterns.
4. Keep opportunities to parry and prevent unavoidable combinations. Verify new combinations from both walls and the center with no ink. Revisit boss HP and phase mapping together if fights end too quickly.

### Classroom layout

The 960 × 600 canvas scales uniformly to fit the window. Esc pauses and resumes the entrance and duel. The pause button in the middle of the HUD also works in fullscreen. The pause menu also links to practice. F toggles fullscreen where supported. The top 48 pixels hold hearts, ink and boss health. Only FPS appears below the page. The cached ivory notebook has worn edges, faint stains, construction sketches and a ruler floor at y = 572. Scribble and the Professor retain their original scale. The rain warning row starts at y = 216, below the hovering Professor, with the same 356 px distance to the floor. The incoming ball speeds are listed in the phase table below. Warning durations depend on the Professor’s remaining HP.

Prioritize game feel and readability over a strict download limit.

## Current classroom duel

On entry and R, the empty classroom holds for 140 ms. Scribble draws itself at (480, 300) over 720 ms and drops under normal gravity. Floor contact triggers the usual squash and dust. The Professor descends and focuses on Scribble over 800 ms while his name and health bar fade in. The handwritten 3, 2 and 1 each last 520 ms. At GO (about 3.8 s), controls unlock and the opener is selected. GO fades away before the first warning. The course, drill and damage preview skip the intro.

The separate arena at `/play.html?arena=classroom` shares the movement, parry, hearts and drawing systems. The ruler floor and the practice floor share the same height at y = 572. The duel starts with zero ink. Earn ink through the same parries as in practice.

Professor Geometry floats to keep the floor clear. Future bosses can move differently and attack from any direction. Keep the circular parry and reuse shared projectile and collision code where it fits. The game and studies use the same professor art in src/sketch.ts. In src/bosses/professor.ts the body is cached at 40% scale. His eyes track Scribble and blink independently. He hovers at x = 506–714 and y = 136–150, with the bottom of the hovering sprite at most 194 px down the page. Touching the professor causes no damage.

Any attack can open the duel. The Professor uses his current HP and recent move history to choose each attack. Scribble’s hearts never affect selection. These are base weights out of 100.

| Boss HP | Star | Polygon | Rain | Needles | Blue X | Ruler |
| --- | --- | --- | --- | --- | --- | --- |
| 5 | 14 | 14 | 18 | 18 | 17 | 19 |
| 4 | 9 | 9 | 20 | 20 | 20 | 22 |
| 3 | 5 | 5 | 21 | 21 | 23 | 25 |
| 2 | 1 | 1.75 | 22 | 22 | 25.25 | 28 |
| 1 | 0.25 | 0.75 | 21 | 21 | 27 | 30 |

At 5–3 HP the same attack cannot repeat immediately. At 2 or 1 HP a non-pink move can appear twice in a row. The same pink move never repeats immediately. After 4, 5, 5, 6 or 6 consecutive hazards at 5 through 1 HP respectively, the next move must be a reserved star or a weighted choice of star or polygon. Restart clears the move history.

The duel has three stages. At 5–4 HP all attacks are independent. At 3–2 HP an independently selected rain or ruler that brings the hazard streak to at least three has a 45% chance to cue a star. Its warning (450 ms at 3 HP and 500 ms at 2 HP) can overlap the hazard. Launch occurs 620 ms after rain release or 1,240 ms after ruler release at the earliest, once the wave clears. At 1 HP the threshold is four and the chance is 80%. Launch occurs 260 ms after rain release or 780 ms after ruler release, while the hazard can still be moving. Paired rain targets the gap center. A ruler follow-up aims at Scribble. A hit before launch gives the star a fresh warning after recovery.

A clean needle dodge or block can immediately start a full ruler warning at 3–2 HP (35%) or 1 HP (60%). The streak cap takes precedence. A linked ruler cannot add a third move. Blue shots and polygons stay independent.

In 10,000 simulated fights with seed 73, every hazard avoided and every counter returned, the average number of attacks per HP was 2.74, 3.85, 4.41, 5.59 and 5.96 respectively, counting each part of a pair. The whole duel averaged 22.55 attacks. Actual play depends on misses, hits and movement.

Outside combinations, the delay before the next warning uses the Professor’s remaining HP after impact. Times are in milliseconds. Polygon warnings use the longer of the outcome delay and the polygon minimum.

| HP | Dodge | Return | Scribble hit | Polygon minimum |
| --- | --- | --- | --- | --- |
| 5 | 240 | 400 | 550 | 520 |
| 4 | 215 | 380 | 520 | 480 |
| 3 | 190 | 365 | 490 | 440 |
| 2 | 150 | 350 | 460 | 400 |
| 1 | 110 | 340 | 430 | 360 |

A blue X warns which hand will fire. At first release the volley locks onto Scribble’s horizontal position. The Professor fires three balls at 5–3 HP or four at 2–1 HP, 100 ms apart from the same hand. They spread over the first 120 px of travel into parallel lanes 52 px apart. Each can bounce once. A hit or broken parry clears the entire volley, costs one heart and grants no ink. Drawn lines cannot block these balls. Run or dash clear of the full spread. Pink stars remain single shots.

Pink and blue shots have a separate wind-up of 450 ms at 5–3 HP and 500 ms at 2–1 HP. Rain continues until the remaining drops are gone. After a floor bounce a missed star clears once it has travelled 120 px past Scribble along its outgoing direction. The drill keeps its own timing.

The Professor starts with five HP. Set maxHP in src/bosses/classroom.ts and supply matching entries in PHASES, RULES and WEIGHTS for every living HP value. The health bar in src/bosses/health.ts draws one segment per HP. The professor raises his ruler during the hand warning. Pink marks identify the firing hand, which stays fixed for that warning. The star aims through Scribble’s horizontal position at launch except when paired with rain. Close shots can reach Scribble before bouncing. A parry earns ink immediately. The return tracks the moving professor at 780 px/s. Damage occurs only on contact.

src/attacks/bounce.ts checks the return in steps of at most 6 px. Professor.contact() finds the nearest visible pixel under the star using the cached normal sprite. Graphite bursts outward from that point. Recoil follows the incoming velocity for 320 ms, with crossed eyes. Five hits stop the attack cycle. At zero hearts the duel waits for a choice. Practice still redraws automatically. After the last recoil the Professor breaks into ten triangular pieces that tumble and fade over 850 ms with a burst of graphite. Scribble lands while parrying and drawing are disabled. The shared result note reads “Victory!” and “Full marks, Scribble. Class dismissed!” Play again or R starts a fresh entrance. Practice Arena opens the star course.

During triangle rain, src/attacks/rain.ts marks ten of twelve 80 px lanes with striped triangles and dotted paths. Two unmarked lanes form the gap. When the warning starts, the game rounds the target gap center to the nearest lane boundary (up to 40 px either way). Its distance exceeds a single tapped dash. Run and dash toward the opening or draw a roof. At five HP it opens toward the middle. At lower HP either side can open if both fit. The gap stays fixed for the wave.

Triangles start at 155 px/s. src/bosses/classroom.ts sets difficulty from the professor’s health at the start of each attack.

| HP | Incoming ball | Gap center target | Rain warning | Acceleration | Approximate fall time |
| --- | --- | --- | --- | --- | --- |
| 5 | 460 px/s | 300 px | 980 ms | 750 px/s² | 0.76 s |
| 4 | 490 px/s | 310 px | 830 ms | 1010 px/s² | 0.68 s |
| 3 | 540 px/s | 320 px | 710 ms | 1310 px/s² | 0.61 s |
| 2 | 585 px/s | 330 px | 660 ms | 1780 px/s² | 0.54 s |
| 1 | 640 px/s | 340 px | 590 ms | 2250 px/s² | 0.48 s |

Released lines block them. Each triangle that reaches the ruler releases seven graphite particles at its landing point. The nearest unblocked triangle uses the shared hit and broken-parry logic. The wave uses reusable sprites. Only one pink star is active at a time.

For a sweep, the professor raises his ruler with a yellow flash. In src/attacks/sweep.ts, three arrows appear only at the farther edge, pointing toward Scribble. The 176 × 48 px ruler crosses the floor after a warning. At 5 through 1 HP the warnings last 810, 740, 680, 650 and 570 ms and speeds are 760, 835, 925, 1025 and 1130 px/s respectively. The ruler passes through drawn lines. Jump over it or stand on a horizontal platform. Contact uses the nearest point on the rectangle against the existing body or parry circle. A sweep can break a parry and costs at most one heart. Knockback follows the sweep.

Three striped needles appear near the firing hand. The center path targets Scribble’s position. The outer paths are parallel, offset 36 px on each side. The center needle fires first. The volley locks its timing and speed at the start of the warning.

| HP | Warning | Gap between launches | Last launch from warning start | Flight speed |
| --- | --- | --- | --- | --- |
| 5 | 850 ms | 100 ms | 1050 ms | 665 px/s |
| 4 | 620 ms | 75 ms | 770 ms | 735 px/s |
| 3 | 400 ms | 50 ms | 500 ms | 820 px/s |
| 2 | 350 ms | 35 ms | 420 ms | 930 px/s |
| 1 | 280 ms | 25 ms | 330 ms | 1020 px/s |

A released line blocks each needle it crosses. Move or dash clear of all three paths. The first player hit or broken parry ends the volley for a maximum loss of one heart. The needles never bounce or track the player after locking.

### Professor Geometry’s signature attack

The striped parts hurt and break parries. A pink corner within the ring takes priority over adjoining stripes. A successful parry scatters graphite and sends a single star back from that corner. Ink is immediate and the boss loses one heart on contact. The polygon closes over 1660, 1540, 1395, 1280 or 1160 ms from 5 through 1 HP.

**Shrinking Polygon** starts with pink corners 108 px either side of center at y = 450. Hold a direction and tap Shift to pass underneath. The warning (330 ms at 5–3 HP and 360 ms at 2–1 HP) gains extra running time when the center shifts inward at a wall. During the first 240 ms of shrinking the corners descend to y = 537, blocking late dashes. The sides converge to 30 px either side of center. The thin connecting line stays harmless and both pink corners remain parryable. At one HP the outline tilts up to 0.15 radians. The attack clears early once the corners have dropped and Scribble is safely outside.

Development preview at `/play.html?arena=classroom&preview=damage` disables incoming shots and starts with full ink. Tap H to fire a test return from Scribble.

### Playtest goals

The fight now includes two-move sequences. Chrome checks covered both overlapping star combinations from the center and both walls with zero ink. After shortening early warnings, the 3 HP rain sequence passed from all three positions. A separate playthrough cleared the needle-to-ruler sequence and won without losing a heart.

**Playtest target** — Can a new player tell which response to use, draw a useful shield while moving, and explain why they took a hit? Does landing a parry feel rewarding without an attack button? Tune those interactions before adding more bosses or polished art.

## Still open

- Final title.
- Boss-only duels versus traversal stages with enemies between bosses.
- Additional target devices, drawing controls, drawing speed, line lifetime, collision rules and ink balance.
