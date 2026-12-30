# The Last Doodle — game design brief

**Working title** · Ink & Eraser is another candidate.  
**Status** · Playable movement course and parry drill. The four art studies in index.html include scripted boss combat.

## Resume after context compaction

> Read README.md for setup and GAME_BRIEF.md for design history. The playable checkpoint includes the three-star course and a 10-parry drill with three hearts, automatic respawn, ink, shields and temporary platforms. The creator will try drawing with a mouse later. Preserve the current difficulty, line length and timing until that feedback arrives. Professor Geometry is still a design study. Discuss positioning before implementing the duel.

The creator knows JavaScript and is learning game development. Explain changes using the relevant files and functions. Keep examples small enough to experiment with. The creator liked the parry timing and animations. Preserve those settings while testing new mechanics.

## Local development

- Use Node.js (tested with 22.23.5). Run `npm ci` on a fresh checkout, then `npm run dev` to open play.html through Vite. Run `npm run build` and `npm run preview` to test the production build.
- Vite 7.3.8 and Phaser 3.90.0 with Arcade Physics and a 960 × 540 Canvas renderer. src/main.js handles controls and physics. src/art.js prepares the notebook, ledges and cached animation frames.
- Open `/play.html` for the movement course or `/play.html?drill=parry` for parry practice. Move with A/D or left/right arrows, hold Space for a higher jump, dash with Shift and restart with R. Collect three stars on the course. Tap E to parry in the drill, then left-drag to draw. The Art studies link opens `index.html`, a separate Canvas preview driven by `studies.js`. Edit `src/` for playable mechanics. Vite generates `dist/`.
- The training page ran at 59.3 FPS over six seconds in headless Chrome with GPU acceleration disabled on the development MacBook Air. Test again with drawing and boss attacks.

## Agreed direction

A 2D JavaScript action platformer set inside an artist’s sketchbook. You play as Scribble, a discarded pencil drawing, trying to save the book from the Great Eraser. It moves from page to page, corrupting the artist’s creations and wiping out their worlds.

**Anything the artist can draw can become an enemy.** Stationery explains the threat and the player’s powers. Each page opens up a different setting, cast and drawing medium.

## Character art direction

Scribble is the only playable hero. The artist crossed out a drawing and walked away. The tangle of pencil marks came alive. Now the discarded drawing is trying to save the entire book.

- Only Scribble has an animated graphite knot and paper-white eyes. Give bosses simple, flat shapes with dark eyes. Keep the gaze readable when the character is small.
- Use a faint second pencil contour and a limited palette. Change the accent colour and material by page while keeping the same pencil hand. Avoid vintage cartoon gloves and rubber-hose styling.
- The playable parry draws a ring around Scribble. A loose strand reaching toward the drawing cursor remains an animation idea. Keep the silhouette free of accessories.
- Give each boss a distinct outline. Geometry has a set square, mortarboard and ruler. Blackink has a tricorn and curling tentacles. Peekaboo has stitched ears. Six-Shades has a broad brim and star. The dragon has unfinished wings. The Great Eraser sheds crumbs.
- Compare new designs in the Bosses tab of index.html. Use gaze(), oval() and sketch() for bosses in studies.js. Reserve knot() for the hero. The lineup shows design studies only.

## The player’s promise

**You can never attack directly.** Read the incoming threat, then choose how to survive.

- **Parry** at the moment of impact to defeat a charging enemy or send a projectile back at its source. Boss damage comes from successful counters.
- **Draw** temporary physical lines to block attacks that cannot be parried. Jump through horizontal lines from below and land on them from above. Angled and vertical lines serve only as shields.
- **Move and jump** to avoid danger and find an opening. Shift already triggers a dash.

Drawing spends ink based on line length. Parrying restores ink. Perfect parries already earn extra ink. The central tension is whether to spend ink for safety now or risk a parry to replenish it.

Give every attack a recognizable shape, motion or sound cue. The drill uses pink stars for parry and dark striped shots to block or dodge. Red currently signals a broken ring. The cue for future shield-only attacks is undecided. Test whether players can read the cues without colour. A blue ink pickup is optional.

## Proposed sketchbook journey

These are concepts to draw from as the game grows. The first prototype needs only one page.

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

**Movement** — `src/art.js` caches eight idle frames and 24 running frames. The hips move with the lean, and each planted foot sweeps backward. In `src/main.js` a run cycle covers 96 pixels of forward travel. Jump and dash use tucked poses.

**Facing during hits** — Residual knockback used to trigger a backward running animation when the stun ended. Sprite orientation now follows `this.facing`. Running advances only when `dx * this.facing > 0.1` on the ground outside stun and dash. Keep facing independent of velocity. Without movement input, a hit from the right should leave Scribble facing right through recovery, and a hit from the left should leave him facing left, regardless of his initial direction.

**Checks** — The production build passed. A headless Chrome check sampled 55 frames for each of the four initial-facing and attack-side combinations. No wrong-facing frames or false runs were observed. Earlier checks covered the three-star course, reflections, striped impacts, knockback, airborne slams and restart during freeze. These were temporary checks. There is no committed automated test suite.

### Parry practice

Open `play.html?drill=parry` to reflect 10 stars. Adjust `PRACTICE_GOAL` in `src/parry.js` to change the target. Tap E for a 55 px circle lasting 200 ms. Contact within the first 80 ms is perfect. Recovery takes 600 ms after expiry, 150 ms on success and zero for perfect timing. `src/parry.js` handles timings, incoming shots and ink rewards. It calls `src/hit.js` for knockback. Normal parries give 34 ink, perfect parries give 50, capped at 100. These rewards are provisional.

The second shot of every four is striped. Dodge it or block it with a line. Attempting to parry it breaks the ring in red, knocks Scribble back and gives no ink or score. Normal parries flash green and perfect ones flash gold. The foot dust emitter sprays graphite from the contact point on the circle (15 particles for green, 30 for gold, 20 for red).

Hit reactions live in src/hit.js. Side hits turn Scribble toward the source and push him away. Steep overhead hits squash and bounce him on the floor or drive him downward in the air. Contact starts a 50 ms physics freeze, 150 ms wince, 180 ms control lock and 750 ms protection. An airborne slam keeps control locked until landing if it takes longer. The alpha pulse signals protection. In practice, each hit or broken parry costs one heart after the protection check. Successful counters cost nothing.

### Assisted drawing

In parry practice, earn ink by parrying, then hold the left mouse button and drag in the arena. Movement continues during the preview. Release to spend 1% ink per 4 pixels, rounded up. The stroke stops at the available budget. Drawing skips Scribble’s body without charging for the gap and excludes the header and floor. Existing strokes can cross. Add exclusions for bosses and obstacles when those objects enter the playable arena.

src/drawing.js snaps strokes within 10 degrees of level to horizontal. Green hatching marks a one-way platform. All angles block striped shots, while pink stars pass through. After three seconds the art and collider disappear together, with a fade over the final 650 ms. Gravity brings Scribble down to the next surface. Death and restart clear all lines.

A temporary Chrome test verified mouse input, ink spending, clipping across Scribble, jumping through a platform, landing, falling to the floor on expiry, passing through an angled shield, blocking a striped shot and restarting.

### Shield playtest notes

**Release activates the shield.** A held preview has no collision. Start inside the arena at y = 96–464 in game coordinates. Starting on the floor at y = 472 fails. Starting higher and dragging down to the floor works because the endpoint is clamped to y = 464. Each drawable segment must be at least 8 px long.

Idle Scribble measures about 73 visible pixels tall across eight frames. His collision body is 70 px tall. These distances use the 960 × 540 game canvas and scale with the display.

| Ink available | Maximum uninterrupted stroke in open space | Approximate idle heights |
| --- | ---: | ---: |
| Normal parry from empty (34%) | 136 px | 1.9 |
| Perfect parry from empty (50%) | 200 px | 2.7 |
| Full tank (100%), horizontal | 400 px | 5.5 |
| Full tank (100%), vertical | 368 px due to arena bounds | 5.0 |

Simulated pointer drags in Chrome blocked left, right and overhead shots, including short and diagonal shields. A held preview, late release, empty tank, misplaced shield and floor start each allowed damage. With Scribble stationary at centre, the 310 px/s shots reach his hit area in roughly 0.9–1.3 seconds. A shield farther from Scribble has to be released earlier.

The creator found trackpad blocking difficult. The browser checks establish collision behaviour only. Compare physical mouse and trackpad play before changing balance. Slow motion, a keyboard drawing shortcut, starting on the floor and blocking during the preview remain unimplemented options.

### Health and respawn

Only parry practice uses health. src/health.js sets MAX_HP to 3 and swaps filled hearts for faint outlines. On the last hit, movement and new shots stop. Scribble loses his eyes, unwinds, scatters into graphite dust and leaves a fading smudge. The same 16 cached frames from src/art.js run forward to redraw him at the start. After 1.37 seconds, resetRun() in src/main.js restores health, clears score, ink and projectiles and restarts the shot sequence. R or Restart skips the sequence.

Browser checks covered damage, protection against a second hit, broken parries, the death and redraw stages, automatic reset, the next shot and manual reset during the fatal hit freeze.

## Proposed next steps

1. Compare mouse and trackpad drawing when a mouse is available. Keep the practice drill accessible independently of the boss fight.
2. Combine the mechanics in the first playable Professor Geometry duel. Keep automatic respawn for practice. Plan a retry choice for actual boss fights. The following encounter is a proposal.

### Classroom duel

Positioning is undecided. Options include a stationary professor on the right, a floating professor or a walking professor. Floating was suggested to preserve the whole floor and avoid a walk cycle. The creator has yet to choose.

#### First playable test

1. Use one fixed browser screen, a floor, a pencil-drawn hero and Professor Geometry. Plain shapes are enough.
2. Try A/D to move, Space to jump, Shift to dash, E to parry and mouse drag to draw. Start in real time. If drawing overwhelms movement, compare it with brief slow motion while dragging.
3. Teach a bouncing ball with a star marking. A timed parry returns it and takes one boss hit point.
4. Telegraph a rain of striped triangles. They cannot be parried. Draw a roof to catch them or move into a safe gap. Keep a gap available even at zero ink.
5. Alternate the attacks, then combine them. Show health and ink, make lines expire visibly, and provide a quick restart. Try three returned balls to win.

Later ideas include a ruler sweep, compass needles, shrinking polygons and overlapping attacks as health drops. Keep these separate from the first test. For defeat, consider a retry prompt that plays the existing redraw animation after the player chooses to retry.

**Playtest target** — Can a new player tell which response to use, draw a useful shield while moving, and explain why they took a hit? Does landing a parry feel rewarding without an attack button? Tune those interactions before adding more bosses or polished art.

## Still open

- Final title.
- Boss-only duels versus traversal stages with enemies between bosses.
- Additional target devices, drawing controls, drawing speed, line lifetime, collision rules and ink balance.
