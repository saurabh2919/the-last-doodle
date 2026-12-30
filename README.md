# The Last Doodle

A 2D sketchbook platformer built with JavaScript, Phaser 3 and Vite. Play as Scribble, a discarded pencil drawing that came to life. Scribble has no attack button. Time a parry to return a projectile, then spend the ink you earn on a shield or a temporary platform.

## Play locally

Use Node.js 22.23.5 (tested) and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Vite opens the star course. Use the links in the header to switch modes. If the browser stays closed, open the local URL printed by Vite and append one of these paths.

| Path | What you can play |
| --- | --- |
| `/play.html` | Collect three stars using jumps and dashes. |
| `/play.html?drill=parry` | Reflect 10 pink stars with three hearts. Block or dodge striped shots. Losing all hearts restarts practice automatically. |
| `/index.html` | Watch the animated character and boss studies. The first playable boss fight is still in design. |

## Controls

| Input | Action |
| --- | --- |
| A / D or left / right arrows | Move |
| Space | Jump. Hold for more height. |
| Shift | Dash in the direction Scribble faces |
| E | Parry just before impact |
| Left-click and drag, then release | Draw a straight line in parry practice |
| R | Restart the current mode |

### Try your first shield

Parry the first pink star to earn ink. Watch where the striped shot comes from. For a side attack, start a short vertical line at Scribble’s head height between him and the shot. Drag down toward the floor and **release before the shot reaches the line**. A trackpad click and drag works too. Starting on the floor or holding the preview open leaves Scribble exposed.

For an overhead shot, draw a roof. Green hatching marks a platform you can jump through and land on. All lines fade away after three seconds. If the platform disappears under Scribble, he falls.

## Build and check

```sh
npm run build
npm run preview
```

Open `/play.html` on the preview server. The root page shows the art studies. To check the build manually, collect the three stars, switch to practice, parry a star, block a stripe and stand on a platform until it expires. Press R to confirm the ink, score and lines reset. There is no automated test suite in the project yet.

## Where to edit

| File | Responsibility |
| --- | --- |
| [src/main.js](src/main.js) | Scene setup, movement, physics and restarts |
| [src/art.js](src/art.js) | Notebook, graphite strokes and cached animation frames |
| [src/parry.js](src/parry.js) | Practice goal, projectile patterns, timing and ink rewards |
| [src/drawing.js](src/drawing.js) | Stroke preview, ink costs, shields and temporary platforms |
| [src/hit.js](src/hit.js) | Knockback, hit freeze and temporary protection |
| [src/health.js](src/health.js) | Hearts, death and automatic respawn |
| [studies.js](studies.js) | Separate Canvas art studies |

The [game brief](GAME_BRIEF.md) records design decisions, tuning values, playtest results and the proposed Professor Geometry encounter. The [concepts folder](concepts/) preserves early character explorations.

Keep `package-lock.json` with the source so `npm ci` can reproduce the dependency versions. Git ignores installed dependencies in `node_modules/` and generated output in `dist/`.
