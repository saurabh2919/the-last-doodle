# The Last Doodle

A 2D sketchbook platformer built with TypeScript, Phaser 3 and Vite. Play as Scribble, a discarded pencil drawing that came to life. Scribble has no attack button. Time a parry to return a projectile, then spend the ink you earn on a shield or a temporary platform.

## Play locally

Use Node.js 22.23.5 (tested) and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Vite opens the title screen. Play Game opens a choice between Tutorial first and Play directly. Tutorial also has its own main menu button. Practice opens the star course directly. Use the Star course and Parry practice buttons in the upper-right of the arena to switch modes. The yellow button marks the current mode. Settings saves the FPS counter and practice control guide preferences in this browser. Esc returns from Settings. Esc or the × closes the Play Game dialog. If the browser stays closed, open the local URL printed by Vite and append one of these paths.

| Path | What you can play |
| --- | --- |
| `/play.html?drill=tutorial` | Learn to move, jump, dash, parry, dodge, block a shot and stand on a drawn platform. Press R to start over. |
| `/play.html` | Walk to the first star, jump onto the ledge, land on a drawn step, then dash from a drawn step to the last star. |
| `/play.html?drill=parry` | Reflect 15 pink stars with three hearts. Two-ball volleys grow to three after five parries. Block or dodge striped shots. Losing all hearts restarts practice automatically. |
| `/play.html?arena=classroom` | Parry pink stars with E, dodge the blue volley and dodge or shield against striped triangles. Jump the ruler. Dodge or shield against the three needles. Parry the pink polygon corners. Five returned hits win. Choose Play again after victory, Retry after defeat or Practice Arena after either result. |
| `/studies.html` | Watch the animated character and boss studies. |

In the classroom, Scribble draws itself at screen center and drops to the floor. On landing, the Professor descends and his name and health bar fade in. Controls unlock on GO after the countdown. Press R to replay the entrance and start a fresh duel.

During development, open `/play.html?arena=classroom&preview=damage` and press H to send a test star from Scribble to the professor. This preview pauses incoming attacks and starts with full ink. Land five test hits to see the victory sequence. Press R to reset. This shortcut is disabled in the normal arena and production builds.

The tutorial repeats missed shots without taking hearts. For the shield lesson, drag down the dotted guide and release. The stripe waits until you draw. For the last lesson, draw across the dots, then hold Space to jump through the line and land on it. If the line disappears, try again with fresh ink. Completion offers Restart or Main menu. Choose Main menu at the top of a lesson to leave. The tutorial pause menu offers Restart and Resume. To start a fight from tutorial or practice, return to the title and choose Play Game → Play directly.

## Controls

| Input | Action |
| --- | --- |
| A / D or left / right arrows | Move |
| Space | Jump. Hold for more height. |
| Shift | Dash in the direction Scribble faces |
| E | Parry just before impact |
| Left-click and drag, then release | Draw a straight line during drawing lessons, either practice mode or the duel |
| F | Toggle fullscreen in the classroom where supported. Browsers may use Esc to exit fullscreen. Click the pause icon to pause without leaving fullscreen. |
| Esc | Pause or resume the tutorial, star course, parry drill or duel |
| R | Restart the current mode |

### Fight Professor Geometry

The classroom fills the available window at an 8:5 ratio. Hearts, ink and the Professor’s five health segments sit above the action. The triangle row appears below his hover path. Choose Retry or press R to start over. Practice Arena opens the star course.

Both training modes share the practice page. Press Esc or click Pause to freeze play. Press Esc or choose Resume to continue. Switching modes starts a fresh run. To return to the title, use Main menu in the training footer or the house icon in the upper-right corner of the pause or duel result dialog.

Any of the six attacks can open the fight. Only the Professor’s HP affects the base weights. Scribble’s hearts have no effect. At 2 or 1 HP, a non-pink move can appear twice in a row. As he loses health, expect faster attacks, shorter pauses, more ruler sweeps and fewer chances to parry. The maximum number of turns without a pink target is 4, 5, 5, 6 and 6 from full health to 1 HP.

- **5–3 HP** · Learn each attack separately.
- **2 HP** · Watch for edge arrows during rain, needles or blue balls. Reach the gap or dodge the volley, then jump the ruler. A pink flash during rain, needles or a ruler warns of a star after the hazard clears.
- **1 HP** · The star can launch while the lead attack is still moving. During rain, dash into the gap where the star is aimed. After dodging needles or jumping the ruler, get ready to parry.

Each combination counts as one turn and the next turn is solo. A shield can block needles or rain, but blue balls and the ruler pass through it.

Watch the professor raise his ruler. Pink marks around one hand tell you where the star will launch. He aims at your horizontal position when he fires, except during paired rain, when he aims at the center of the gap. A distant shot can bounce off the floor before reaching you. If you dodge, the bounced star clears once it has passed you. Press E just before it touches Scribble, even if it comes from behind. You earn ink immediately. The professor loses a health segment when the returned star reaches him.

**Blue X means dodge.** A blue X marks the firing hand. Three balls launch 100 ms apart, increasing to four when the Professor reaches 2 HP. They spread side by side and bounce once. Run or dash clear of the whole group after the first launch. Shields cannot stop them, and a parry breaks on contact. The volley costs at most one heart. Pink stars still launch individually.

Striped triangles mark the rain lanes. Follow the dotted paths to see where they will land. Look for the two lanes without triangles. Hold A or D to run toward the opening, tap Shift while moving and release the direction as you enter the gap. You can also draw a roof before impact. Triangles accelerate as they fall and break a parry. As the professor loses health, the stars speed up, the rain warning gets shorter and the triangles fall faster.

Three yellow arrows flash at the edge where the ruler enters. Watch the striped ruler enter from the far side. **Hold Space as it approaches** to clear its full length. You can also jump onto a horizontal line drawn about one Scribble height above the floor. The ruler passes through shields and breaks a parry. It moves faster as the professor loses health.

**Three striped compass needles** lock onto parallel paths. As the Professor loses hearts, the warning shortens from 850 to 620, 400, 350 and finally 280 ms. The gap between shots falls from 100 to 25 ms, and the needles fly faster. Start moving when you see the dotted lines and tap Shift to clear the whole group. With ink, draw a line across all three paths and release it before impact. A parry breaks on contact.

**Shrinking Polygon.** As the pentagon appears, hold A or D and tap Shift to dash under a raised corner. Near a wall, head toward the middle of the page. The corners drop and close both exits. A late dash costs a heart. If you stay inside, tap E as a pink corner approaches. The thin line between the corners is harmless. At one heart the shape tilts as it shrinks.

Shields cannot stop the polygon. Parrying a pink target breaks the shape and sends a star back to the Professor, earning ink as usual. Any five successful returns win.

### Climb the star course

Collect stars in order. After landing on the green ledge, drag along the dotted guides to draw steps. Hold Space to jump onto each one. Near the right end of the upper step, hold D and tap Shift to dash through the fourth star. If you fall, the ink refills when your lines expire.

### Try your first shield in parry practice

Parry the first pink star to earn ink. Watch where the striped shot comes from. For a side attack, start a short vertical line at Scribble’s head height between him and the shot. Drag down toward the floor and **release before the shot reaches the line**. A trackpad click and drag works too. Starting on the floor or holding the preview open leaves Scribble exposed.

For an overhead shot, draw a roof. Green hatching marks a platform you can jump through and land on. All lines fade away after three seconds. If the platform disappears under Scribble, he falls.

## TypeScript and testing

All playable code in `src/` uses strict TypeScript. Node 22.23.5 runs the JavaScript tests directly against these modules. The standalone motion studies still use JavaScript. For offline use, npm generates `study-art.js` from `src/sketch.ts` during installation, development startup and builds. Run `npm run prepare` to refresh the offline copy after editing the sketch.

Run `npm run typecheck` for a quick compiler check or `npm test` for the game tests. The production build checks types before Vite bundles the game. The development server transpiles TypeScript without checking types.

## Build and check

```sh
node --test
npm run build
npm run preview
```

Open the root page on the preview server. Select Practice to open the star course. To check the build manually, collect the four stars, switch to Parry practice, parry a star, block a stripe and stand on a platform until it expires. Press R to confirm the ink, score and lines reset. In the classroom, return stars from both sides and check that each hit pushes the professor away from the contact point. Check that the three arrows appear only at the entry edge, a held jump clears the sweep and a failed parry costs one heart. The Node tests cover attack behavior with simulated game objects. Browser checks cover real input, rendering and physics.

## Where to edit

| File | Responsibility |
| --- | --- |
| [Shared interfaces](src/shared/interfaces/) | Contracts for scenes, bosses, attacks, levels and settings |
| [Shared enums](src/shared/enums/) | Named parry outcomes |
| [Parry constants](src/shared/constants/parry.ts) | Drill goal, active window and radius |
| [src/player/platform.ts](src/player/platform.ts) | One-way collisions for drawn lines and course ledges |
| [src/main.ts](src/main.ts) | Scene setup, physics, game loop and restarts |
| [src/levels.ts](src/levels.ts) | Level selection from URLs, layouts, menu destinations and instructions |
| [src/practice/star-course.ts](src/practice/star-course.ts) | Four stars, drawing guides and platform requirements |
| [src/practice/parry-drill.ts](src/practice/parry-drill.ts) | Volley timing, origins, movement and shield collisions |
| [src/tutorial/tutorial.ts](src/tutorial/tutorial.ts) | Lesson prompts, objectives, shots and dotted guides |
| [src/player/movement.ts](src/player/movement.ts) | Running, jumping, dashing and pose selection |
| [src/ui/play-page.ts](src/ui/play-page.ts) | Training links, display preferences, tutorial completion and duel results |
| [src/ui/play.css](src/ui/play.css) | Training and arena styles |
| [src/ui/dialog.css](src/ui/dialog.css) | Shared notebook dialogs and corner controls |
| [src/game-dialog.ts](src/game-dialog.ts) | Keyboard and pointer handling for dialogs |
| [src/art.ts](src/art.ts) | Notebook, graphite strokes and cached animation frames |
| [src/parry.ts](src/parry.ts) | Parry timing and contact rules |
| [src/combat/combat.ts](src/combat/combat.ts) | Practice shots, combat outcomes, ring feedback and ink rewards |
| [src/combat/attack-scheduler.ts](src/combat/attack-scheduler.ts) | Boss turns, warnings, combinations and recovery |
| [src/drawing.ts](src/drawing.ts) | Stroke preview, ink costs, shields and temporary platforms |
| [src/hit.ts](src/hit.ts) | Knockback, hit freeze and temporary protection |
| [src/pause-menu.ts](src/pause-menu.ts) | Shared pause, resume and practice selection |
| [src/health.ts](src/health.ts) | Hearts, death timing and practice respawn |
| [src/bosses/registry.ts](src/bosses/registry.ts) | Boss IDs and constructors |
| [src/bosses/professor.ts](src/bosses/professor.ts) | Professor Geometry’s hover, gaze and recoil |
| [src/bosses/geometry.ts](src/bosses/geometry.ts) | Shrinking Polygon and pink target priority |
| [src/shared/constants/arena.ts](src/shared/constants/arena.ts) | Classroom dimensions, HUD boundary, floor and rain height |
| [src/paper.ts](src/paper.ts) | Cached paper tint, grain and worn edges |
| [src/attacks/patterns.ts](src/attacks/patterns.ts) | Shared boss attack selection, streak limits and two-move combinations |
| [src/bosses/classroom.ts](src/bosses/classroom.ts) | Classroom attack art, attack weights and tuning by boss health |
| [src/attacks/arrows.ts](src/attacks/arrows.ts) | Reusable directional warnings |
| [src/attacks/aimed.ts](src/attacks/aimed.ts) | Locked aim, straight flight and shield checks |
| [src/attacks/sweep.ts](src/attacks/sweep.ts) | Ruler warning, movement and contact point |
| [src/attacks/rain.ts](src/attacks/rain.ts) | Triangle warnings, safe lanes and falling projectiles |
| [src/attacks/bounce.ts](src/attacks/bounce.ts) | Single pink star, homing return and staggered blue volley |
| [src/bosses/health.ts](src/bosses/health.ts) | Shared boss health and segmented bar |
| [src/sketch.ts](src/sketch.ts) | Canvas helpers and professor artwork shared by the studies and game |
| [src/title.ts](src/title.ts) | Title artwork and menu navigation |
| [src/settings.ts](src/settings.ts) | Saved display preferences |
| [studies.js](studies.js) | Separate Canvas art studies |

Start with [How the game works](ARCHITECTURE.md) for a walkthrough of one frame and how to reuse attacks. [AGENT.md](AGENT.md) contains the project coding rules and verification checklist.

The [game brief](GAME_BRIEF.md) records design decisions, tuning values, playtest results and the Professor Geometry encounter. The [concepts folder](concepts/) preserves early character explorations.

Keep `package-lock.json` with the source so `npm ci` can reproduce the dependency versions. Git ignores installed dependencies in `node_modules/` and generated output in `dist/`.
