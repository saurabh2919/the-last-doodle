# The Last Doodle

A 2D sketchbook platformer built with TypeScript, Phaser 3 and Vite. Play as Scribble, a discarded pencil drawing that came to life. Scribble has no attack button. Time a parry to return a projectile, then spend the ink you earn on a shield or a temporary platform.

## Play locally

Use Node.js 22.23.5 (tested) and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Vite opens the title screen. Play Game starts the classroom duel. Practice offers the star course and parry drill. Settings saves the FPS counter and practice control guide preferences in this browser. Esc returns from either submenu. If the browser stays closed, open the local URL printed by Vite and append one of these paths.

| Path | What you can play |
| --- | --- |
| `/play.html` | Collect three stars using jumps and dashes. |
| `/play.html?drill=parry` | Reflect 10 pink stars with three hearts. Block or dodge striped shots. Losing all hearts restarts practice automatically. |
| `/play.html?arena=classroom` | Parry pink stars with E, dodge the blue volley and dodge or shield against striped triangles. Jump the ruler. Dodge or shield against the three needles. Parry the pink polygon corners. Five returned hits win. Choose Play again after victory, Retry after defeat or Practice Arena after either result. |
| `/studies.html` | Watch the animated character and boss studies. |

In the classroom, Scribble draws itself at screen center and drops to the floor. On landing, the Professor descends and his name and health bar fade in. Controls unlock on GO after the countdown. Press R to replay the entrance and start a fresh duel.

During development, open `/play.html?arena=classroom&preview=damage` and press H to send a test star from Scribble to the professor. This preview pauses incoming attacks and starts with full ink. Land five test hits to see the victory sequence. Press R to reset. This shortcut is disabled in the normal arena and production builds.

## Controls

| Input | Action |
| --- | --- |
| A / D or left / right arrows | Move |
| Space | Jump. Hold for more height. |
| Shift | Dash in the direction Scribble faces |
| E | Parry just before impact |
| Left-click and drag, then release | Draw a straight line in parry practice or the boss arena |
| F | Toggle fullscreen in the classroom where supported. Browsers may use Esc to exit fullscreen. Click the pause icon to pause without leaving fullscreen. |
| Esc | Pause or resume the star course, parry drill or duel |
| R | Restart the current mode |

### Fight Professor Geometry

The classroom fills the available window at an 8:5 ratio. Hearts, ink and the Professor’s five health segments sit above the action. The triangle row appears below his hover path. Choose Retry or press R to start over. Practice Arena opens the parry drill.

Both training modes share the practice page. Press Esc or click Pause to freeze play. Press Esc or choose Resume to continue. Switching modes starts a fresh run. Use Main menu from the training header, pause menu or duel result to return to the title.

Any of the six attacks can open the fight. Only the Professor’s HP affects the base weights. Scribble’s hearts have no effect. At 2 or 1 HP, a non-pink move can appear twice in a row. As he loses health, expect faster attacks, shorter pauses, more ruler sweeps and fewer chances to parry. The maximum number of hazards between pink targets is 4, 5, 5, 6 and 6 from full health to 1 HP.

- **5–4 HP** · Learn each attack separately.
- **3–2 HP** · Watch the Professor’s hand while jumping a ruler or escaping rain. A pink flash can warn of a star arriving after the hazard clears. Get ready to jump if the edge arrows appear immediately after the needles.
- **1 HP** · The star can launch while the triangles or ruler are still moving. For paired rain, run and dash into the gap. The star aims there even if you shelter under a drawn roof. For a paired ruler, jump first and watch for the star on your way down.

Watch the professor raise his ruler. Pink marks around one hand tell you where the star will launch. He aims at your horizontal position when he fires, except during paired rain, when he aims at the center of the gap. A distant shot can bounce off the floor before reaching you. If you dodge, the bounced star clears once it has passed you. Press E just before it touches Scribble, even if it comes from behind. You earn ink immediately. The professor loses a health segment when the returned star reaches him.

**Blue X means dodge.** A blue X marks the firing hand. Three balls launch 100 ms apart, increasing to four when the Professor reaches 2 HP. They spread side by side and bounce once. Run or dash clear of the whole group after the first launch. Shields cannot stop them, and a parry breaks on contact. The volley costs at most one heart. Pink stars still launch individually.

Striped triangles mark the rain lanes. Follow the dotted paths to see where they will land. Look for the two lanes without triangles. Hold A or D to run toward the opening, tap Shift while moving and release the direction as you enter the gap. You can also draw a roof before impact. Triangles accelerate as they fall and break a parry. As the professor loses health, the stars speed up, the rain warning gets shorter and the triangles fall faster.

Three yellow arrows flash at the edge where the ruler enters. Watch the striped ruler enter from the far side. **Hold Space as it approaches** to clear its full length. You can also jump onto a horizontal line drawn about one Scribble height above the floor. The ruler passes through shields and breaks a parry. It moves faster as the professor loses health.

**Three striped compass needles** lock onto parallel paths. As the Professor loses hearts, the warning shortens from 850 to 620, 400, 350 and finally 280 ms. The gap between shots falls from 100 to 25 ms, and the needles fly faster. Start moving when you see the dotted lines and tap Shift to clear the whole group. With ink, draw a line across all three paths and release it before impact. A parry breaks on contact.

**Shrinking Polygon.** As the pentagon appears, hold A or D and tap Shift to dash under a raised corner. Near a wall, head toward the middle of the page. The corners drop and close both exits. A late dash costs a heart. If you stay inside, tap E as a pink corner approaches. The thin line between the corners is harmless. At one heart the shape tilts as it shrinks.

Shields cannot stop the polygon. Parrying a pink target breaks the shape and sends a star back to the Professor, earning ink as usual. Any five successful returns win.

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

Open the root page on the preview server. Select Practice and choose Star course. To check the build manually, collect the three stars, switch to practice, parry a star, block a stripe and stand on a platform until it expires. Press R to confirm the ink, score and lines reset. In the classroom, return stars from both sides and check that each hit pushes the professor away from the contact point. Check that the three arrows appear only at the entry edge, a held jump clears the sweep and a failed parry costs one heart. The Node tests cover attack behavior with simulated game objects. Browser checks cover real input, rendering and physics.

## Where to edit

| File | Responsibility |
| --- | --- |
| [Shared interfaces](src/shared/interfaces/) | Contracts for scenes, bosses, attacks, levels and settings |
| [Shared enums](src/shared/enums/) | Named parry outcomes |
| [Parry constants](src/shared/constants/parry.ts) | Drill goal, active window and radius |
| [src/player/platform.ts](src/player/platform.ts) | One-way collisions for drawn lines and course ledges |
| [src/main.ts](src/main.ts) | Scene setup, physics, game loop and restarts |
| [src/levels.ts](src/levels.ts) | Level selection from URLs, layouts, menu destinations and instructions |
| [src/player/movement.ts](src/player/movement.ts) | Running, jumping, dashing and pose selection |
| [src/ui/play-page.ts](src/ui/play-page.ts) | Training links, display preferences and duel results |
| [src/ui/play.css](src/ui/play.css) | Training, arena and dialog styles |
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
