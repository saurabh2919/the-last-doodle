# How the game works

The project groups code by gameplay responsibility. If you know Angular or Nest, think of the scene as the place that creates and connects the parts of a feature. Phaser calls the scene repeatedly while the game runs. The objects it created remember what happened on earlier frames.

## Title screen

Vite builds index.html for the title and play.html for Phaser. [Title](src/title.ts) draws the notebook once with the shared paper helpers. animateCover moves the SVG pencil while the canvas reuses the redraw and idle poses from src/art.ts. The cover supplies its own strand at the pencil tip. Reduced motion shows a static finished drawing. Practice links directly to the star course. Settings opens a panel on the title page. [Settings](src/settings.ts) stores the two display choices in localStorage. setupPlayPage reads them once per run of the page. The standalone studies remain at studies.html.

After the drawing finishes, the pencil stays still while Scribble blinks. On navigation, play.html hides the shared layout until the first Phaser scene render. GamePage.create registers a one-time listener that reveals the selected mode with a 220 ms fade. Reduced motion skips the fade.

## TypeScript boundaries

All game and menu modules under `src/` use strict TypeScript. Keep the explicit .ts extension in imports and use import type for interfaces. Node strips type annotations for tests. Vite builds the browser code. The separate studies page uses the generated study-art.js copy of [sketch.ts](src/sketch.ts) so it still works over file:// after installation.

- [Shared interfaces](src/shared/interfaces/) describe the scene, attacks, positions, boss contract, levels and display settings. Each feature owns its private data types.
- [Shared constants](src/shared/constants/) hold arena dimensions and parry values used by multiple modules. The classroom owns its own phase data.
- [ParryResult](src/shared/enums/parry-result.ts) uses an `as const` object and a derived string union. That gives callers named values and keeps the syntax compatible with Node’s built-in type stripping.

The registry checks each boss against the [Boss interface](src/shared/interfaces/boss.ts). BossId is derived from the registry keys. The level module imports only that type, keeping boss code off the title page. The Professor supplies ClassroomHP and a list of move names so a missing phase or misspelled weight fails type checking. Shared pattern rules accept other bosses’ HP ranges and move names.

## Selecting a level

[levels.ts](src/levels.ts) contains the tutorial, course, drill and classroom data. Both pages call setupLevelLinks to fill in destinations for anchors with data-level. The title can read this data without importing Phaser. On play.html, selectLevel resolves the URL before Phaser starts. A known arena takes precedence over the drill. Unknown destinations default to the course unless a valid drill was requested.

GamePage creates the boss from [the boss registry](src/bosses/registry.ts). [play-page.ts](src/ui/play-page.ts) applies the page title, accessible instructions, links and saved display preferences. [play.css](src/ui/play.css) styles the game page. Both pages import [dialog.css](src/ui/dialog.css) for the shared notebook dialogs.

## Opening tutorial

Play Game opens a native dialog with classroom and tutorial links. The Tutorial menu item also links to `?drill=tutorial`. [Tutorial](src/tutorial/tutorial.ts) advances through seven objectives in the same Phaser scene. GamePage passes the outcome from Combat.update to Tutorial.update once per frame. The tutorial chooses when to call Combat.fireTrainingShot. The independent parry drill keeps its own launch schedule. Tutorial hits use the same knockback without a Health instance.

Drawing.enabled opens input for the last two lessons. Dotted guides have no collision. A shield counts only when Drawing.blocks stops a shot, and a platform counts only when Scribble lands on a live horizontal line. The completion delay uses playTime, then opens the Restart or Main menu dialog. The tutorial HUD returns to the title. Restart in the tutorial pause dialog resumes the scene and calls GamePage.resetRun. The Play directly link in the title dialog is the only menu link to the classroom.

## Practice modes

The practice selector below the HUD in play.html uses the destinations from setupLevelLinks. setupPlayPage marks the current mode with aria-current and removes its link target to prevent accidental restarts. Switching modes starts a fresh run.

[StarCourse](src/practice/star-course.ts) owns ordered star collection and checks onDrawnPlatform from src/player/platform.ts, also used by the last tutorial lesson. It remembers whether Scribble left a line before dashing. [ParryDrill](src/practice/parry-drill.ts) plans volleys against a fixed point and reuses three sprites. It advances every shot, checks shields and returns the closest incoming shot to Combat.update for shared parry, damage and ink handling. A hit, completion or reset cancels pending launches.

## Follow one frame

1. **Create once.** In [src/main.ts](src/main.ts), GamePage.create prepares textures, uses the selected layout and creates the player, floor, boss when present, and gameplay systems. [createPlatform](src/player/platform.ts) sets up one-way contact for ledges and temporary platforms. The invisible Arcade body is the source of the player's position. A separate sprite draws Scribble.
2. **Read input and move.** GamePage.update reads direction and handles input locks. [movePlayer](src/player/movement.ts) applies movement, ground contact and pose changes. The sprite can lean and squash without changing the body. A held key drives movement. A fresh press starts actions like a parry.
3. **Advance combat.** The boss updates its pose. Drawing updates strokes. [Combat.update](src/combat/combat.ts) calls Parry.prepare to get the active reach, advances the current attack and calls Parry.resolve to apply the contact rules. A parry starts a return and earns ink. The boss loses health when the return actually reaches it.
4. **Show the result.** HitReaction handles knockback and protection. Health handles death. The scene updates the HUD. Phaser renders the objects at their current positions.
5. **Retry.** GamePage.resetRun resets existing objects. The drill restarts automatically after death. At the point the drill starts redrawing, Health.readyForRetry lets GamePage show the defeat dialog in play.html. On the fifth return, the classroom stops combat and clears strokes. Professor.update finishes recoil and animates cached triangular fragments until defeatComplete is true. showResult in play-page.ts uses the same note for both outcomes with the boss’s victoryLine or defeatTaunt. The dialog keeps keyboard focus on the choices. Play again, Retry and R all call resetRun, which closes the dialog and replays the entrance. Practice Arena links to the star course.

[Game dialogs](src/game-dialog.ts) share keyboard and pointer handling. The × closes the start dialog in index.html. In play.html, the house icon on the pause and duel result dialogs returns to the title. Tutorial completion uses Main menu as its primary action. Enter activates the focused action. Tab reveals keyboard focus and pointer movement returns to hover highlighting.

[Pause menu](src/pause-menu.ts) pauses training, the duel entrance and combat with Esc and cancels unfinished strokes. The DOM dialog can receive input while Phaser is paused. GamePage.playTime subtracts paused milliseconds from scene time so shot deadlines, platform expiry, cooldowns and respawn stay synchronized. Switching modes loads a new page.

For example, to change how far the ruler travels per second, edit sweepSpeed in [classroom.ts](src/bosses/classroom.ts). GroundSweep.start reads it once. GroundSweep.advance multiplies it by elapsed seconds. Changing the ruler's stripes only requires editing prepareClassroomAttacks.

## Duel entrance

[DuelIntro](src/intro.ts) runs before movement and combat in the normal arena. GamePage.resetRun centers the player and disables gravity during the redraw. DuelIntro restores gravity and GamePage runs the regular fall and landing animation with controls locked. Floor contact starts the boss entrance and countdown clock. Each boss supplies enter(progress, target) for its entrance pose, ending at its normal starting position. Scribble uses the cached redraw textures. The scene consumes action taps during the countdown and Drawing ignores pointer starts. GO unlocks play and starts the attack schedule once. The lettering fades during the opening grace period. The damage preview skips this sequence and keeps automatic attacks off.

## Shared attacks

| Module | Behavior it owns | Encounter supplies |
| --- | --- | --- |
| [BouncingShot](src/attacks/bounce.ts) | Aim, one floor bounce, homing return and stepped contact | Texture, launch point, speed, warning and flash color |
| [LaneRain](src/attacks/rain.ts) | Lane selection, acceleration, roof checks and floor dust | Drop texture, guide colors, gap distance, inward preference, delay and acceleration |
| [AimedShot](src/attacks/aimed.ts) | Parallel sight lines, staggered flight, shield checks and nearest shaft contact | Texture pointing right, radius, guide color, warning and speed |
| [GroundSweep](src/attacks/sweep.ts) | Entry edge, travel, closest point on a rectangle and one-hit flag | Texture, warning art, speed, delay, hand and flash color |
| [drawEdgeArrows](src/attacks/arrows.ts) | Three inward arrows at the entry edge | Direction, fill and outline |

[Professor](src/bosses/professor.ts) attaches the classroom settings as `boss.attacks`. Every attack instance keeps its own moving state. Combat.reset clears the previous attack through [AttackScheduler.reset](src/combat/attack-scheduler.ts). AttackScheduler.start creates a fresh picker with classroom.createAttackPicker and rolls the opener at GO. AttackScheduler.schedule picks with the remaining HP after each completed turn. AttackScheduler.advance uses the saved nextAttack name throughout the warning. Combat.update resolves damage and rewards. AttackScheduler.schedule reads the recovery delay for the outcome from the new HP phase, including the minimum pause before a polygon. The bounce deadline includes its wind-up. A phase can set `ballWarning` for both hand signals. Without this override each shot uses its style warning. The classroom polygon reads polygonWarning from the phase. Other waves begin their own warning at the deadline. A cleared attack can end early by resetting its active flag or returning true from BouncingShot.advance. There is one shared pink shot sprite and one lead wave. Rain or a volley can also run the pooled sweep alongside it. A paired star shares its turn with the leading wave. While both are active, a hazard within body or ring reach takes priority. A more distant hazard cannot hide a star. Taking a hit clears the pair and a parry clears the lead before the return. Only one result can schedule the next turn.

### Reusing the boss scheduler

Use `createAttackPicker: random => createPatternPicker(patterns, random)` from [patterns.ts](src/attacks/patterns.ts). Supply `weights(hp)`, `rules(hp)` and a `counters` list of parryable move names. Give every phase a positive counter weight and enough distinct moves to respect repeat limits. Each picker owns its history. Reset creates a new picker.

- Set `maxHazards` for the maximum turns without a counter and `maxRepeat` for consecutive identical hazards (default one).
- Optional `pairedSweep` sets `chance` and `warningAfter` in milliseconds from the release of `rain`, `aimed` or `dodgeBall`. The picker checks the ruler before the star. Only the lead increments the hazard turn count. The ruler updates repeat history and a paired star resets the count. The scheduler keeps `sweepAt` until the ruler clears, even if a shield destroys the lead. Combat identifies the ruler by its contact point so each hazard keeps its own radius and knockback. A hit cancels both. After any pair the next pick runs solo.
- Optional `combo` supplies `minHazards`, `chance`, `launchAfter` in ms keyed by wave name, and `overlap`. The picker reserves a move named `bounce` for the follow-up. Include it in `counters` and use a lead wave with a numeric `release` time. Use the rain and sweep implementations as examples. Its style can supply `followUpTarget(wave)` to lock a target point. Otherwise the shot tracks Scribble until launch. Check that the lead leaves time for the full wind-up and test the shared contact rules before adding other wave types.
- `AttackScheduler.advance` stores the reserved shot on the instance and advances the lead even during overlap. `fireShot` handles standalone and paired wind-ups. A hit before launch reschedules the reserved shot with hurt recovery. Retry clears everything.

## Encounter-specific shapes

The classroom registers ShrinkingPolygon in `classroom.shapes`. [geometry.ts](src/bosses/geometry.ts) draws the pentagon and checks its edges and corners. Combat creates one instance per entry and the scheduler starts each by its name in the picker. A shape implements start, advance and reset like the shared waves. Its kind identifies shape contacts during parry resolution.

Each drawing and its collision checks use the same points. During the warning, advance returns no contact. During motion, shapeContact checks reachable pink targets before projecting the player onto the striped segments. The parry system passes in the current ring or body radius. A successful parry calls breakApart and launches the existing homing return at the selected point. This keeps damage, recoil and victory in one place.

## Give a new boss the same moves

1. Create a boss and an encounter settings module in src/bosses/. Use the classroom object as the reference. Register unique texture keys once before Combat is created. A different drawing under the same size and collision convention needs no change to the flight or collision code.
2. Supply `attacks.phase(hp)` for every living HP value. It returns bounceSpeed, rainWarning, gapDistance, acceleration, sweepSpeed, sweepWarning and optionally aimInward. A seven-heart boss can map ranges of HP to three difficulty rows. Zero HP stops scheduling.
3. Supply phase.recovery times for dodge, returned and hurt in milliseconds and the bounce, rain and sweep styles. To add an aimed shot, supply an aimed style with texture, radius and color and phase values aimedWarning and aimedSpeed. For a volley, set aimed.offsets to the perpendicular offsets in pixels and phase.aimedSpacing to the launch interval in milliseconds. It overrides the default aimed.spacingMs. Omitting offsets creates a single shot. Each sprite is reused. Supply a createAttackPicker function that returns a function of current HP using `"bounce"`, `"rain"`, `"sweep"` and optionally `"aimed"` or `"dodgeBall"`. Include a returnable move so the player can win. Set sweep.hitMessage to match the artwork.
4. Provide sprite, health.hp, bounds, reset(), update(dt, target), shotOrigin(side), windUp(progress, side, color), contact(ball, radius) and takeHit(point, vx, vy). Side is −1 for left or +1 for right. A zero wind-up clears the warning. Contact returns a world-space impact point or no value. Use the same origin for the warning and launch.
5. Add the arena to src/levels.ts and register its boss in src/bosses/registry.ts. Include its title, accessible instructions and arena art. Test with both player positions and each phase.

Set dodgeBall.lowHp to choose when the wider spread begins. The optional dodgeBall style selects BouncingVolley in src/attacks/bounce.ts. AttackScheduler.advance runs the hand warning, then starts the wave with a fixed side and target. Each pooled ball uses BouncingShot.advance for its own bounce. The nearest ball supplies the contact and knockback direction. The first hit clears the wave. The shared pink sprite remains available for single shots and returns. Only striped drill balls check drawn shields in Combat. Polygon returns always use the pink texture.

A bounce and a rain drop currently use an 18 px collision radius. Keep their artwork close to that size. The ruler sweep uses the displayed width and height of a bottom-centered sprite. Large transparent margins will cause early hits. [src/shared/constants/arena.ts](src/shared/constants/arena.ts) defines the 960 × 600 fight page, 48 px HUD and floor at y = 572. The triangle row tracks the floor to preserve fall time. The course and drill share those dimensions. In src/art.ts, page draws the paper and worn edges around either practice or classroom artwork. Practice ledges and drill launch points are measured from FLOOR to preserve jump and flight distances. CSS fits the canvas to the window while Phaser handles pointer coordinates. [src/paper.ts](src/paper.ts) draws the aged paper into the cached page texture using a private seed, independent of attack randomness.

For a working example of alternate textures and a seven-HP test boss, see [tests/attacks.test.js](tests/attacks.test.js). It uses small stand-ins for Phaser objects. Run `node --test` to check the mechanics and use the browser for rendering, input and game feel.
