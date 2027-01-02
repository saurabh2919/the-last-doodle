# Working on The Last Doodle

## Before making any changes

1. Read [README.md](README.md) for setup and controls, [GAME_BRIEF.md](GAME_BRIEF.md) for design decisions and the current milestone, and [ARCHITECTURE.md](ARCHITECTURE.md) for module responsibilities and the game loop.
2. Check the “Resume after context compaction” section and any additional documentation relevant to the task. Distinguish implemented features from proposals.
3. Inspect the relevant source and existing diff before editing. Preserve unrelated work.

User instructions and deliberate design changes take priority over these project conventions.

## Keep track of the main milestone

Before a long tuning or polish pass, record the current milestone, where work paused and the next concrete step under “Resume after context compaction” in GAME_BRIEF.md. Keep that checkpoint current as work progresses. When the detour ends, remind the creator where to resume. Keep optional playtests separate from the development order.

## Keep changes easy to learn from

- The creator knows JavaScript and is learning game development. Explain a change through its entry point, the state it changes and how to try it. Mention the relevant file and function.
- Use the existing TypeScript ES modules, Phaser 3 Arcade Physics, Canvas and Vite. Prefer small named functions and classes with clear responsibilities. Match nearby formatting, use descriptive names and comment on the reason for tricky math or timing.
- Keep the change scoped. Preserve unrelated edits. Avoid adding packages, engines, global state or a custom framework for features Phaser already supports. Edit source files and leave generated files in dist/ alone. Keep the lockfile in sync with dependency changes.
- Keep working changes local unless the user requests a commit, push or deployment.

- Use strict, erasable TypeScript for playable code under src/. Put reusable contracts in shared/interfaces, enum-style values in shared/enums and shared values in shared/constants. Keep feature-specific settings with their feature. Include file extensions and use import type for type-only dependencies. Run `npm run typecheck` while editing. The production build includes this check.

## Design for the whole game

- Check how each change will work with another boss, arena or mode. Keep shared menus, tutorials and accessibility text independent of individual encounters. Put boss names, mechanics and tuning in the relevant encounter data or module.
- Look for existing systems to reuse before adding code. When encounters share behavior, keep one implementation and configure the differences. Avoid speculative abstractions and preserve gameplay quality when optimizing.

## Choose the owner of a change

- The Phaser scene in src/main.ts wires systems together, reads controls and coordinates resets. Keep movement and pose selection in src/player/movement.ts, level details in src/levels.ts and page controls in src/ui/play-page.ts. Keep detailed attack logic out of the scene.
- Keep reusable movement and contact calculations in src/attacks/. They may use the boss interface, never a specific boss import or an assumption about its maximum HP.
- Register boss constructors in src/bosses/registry.ts. Keep encounter art, attack order, hints and phase tuning in src/bosses/. The boss owns its pose, launch point, damage response and contact shape. A new look for an existing attack belongs here.
- Use src/parry.ts for parry timing and contact rules, src/combat/combat.ts for practice shots and hit outcomes, and src/combat/attack-scheduler.ts for boss turns. Use src/hit.ts for reactions and protection, src/health.ts for player hearts and death, and src/drawing.ts for ink spending and stroke collisions. Avoid applying damage or rewards twice.
- Share reusable art through src/art.ts or src/sketch.ts. Keep scripted experiments in studies.js separate from playable code. The build generates study-art.js from src/sketch.ts for offline use. Only Scribble has the moving graphite knot.

## Keep gameplay consistent

- Scribble defeats enemies by parrying. Preserve the circular parry, pink returnable shots and clearly marked unreturnable hazards. Provide a readable warning and a reachable response with zero ink. Test both edges and the lowest boss HP.
- Preserve the distinction between a released shield and its preview. Check platform expiry while occupied. A sweep passes through lines, so the player must jump or stand above it.
- Keep balance changes separate from refactoring. Preserve the current practice difficulty, parry windows and drawing budget until the creator asks for tuning. Trackpad versus mouse testing is pending.
- Keep facing separate from knockback velocity. Match collision to visible hazards. Check fast projectiles along their path where a single frame could skip a thin shield or target.

## Work with the game loop

- Use scene time for deadlines. Phaser supplies now and dt in milliseconds. Convert to seconds for speeds in px/s and acceleration in px/s². Let Arcade Physics integrate bodies. Manually advance only objects the game moves itself.
- Cache textures during creation. Reuse sprites, graphics and particle emitters for recurring effects. Avoid per-frame texture creation, pixel reads, DOM work and unbounded allocations. Profile before complicating the code for performance.
- Keep live timers, directions and hit flags on instances. Treat shared settings as read-only. Sample phase settings when an attack begins. Avoid making a random decision every frame.
- Define how a feature starts, advances, ends and resets. Clear warnings, hidden collisions, stale input and timers on retry. Dispose of listeners and colliders when their owner ends. Check restart during a warning and hit freeze.

## Verify and hand off

1. Run `node --test` and `npm run build` for gameplay changes. Add a focused regression test for testable logic. Use Node's built-in test runner and deterministic inputs.
2. Open the affected modes with `npm run dev`. For shared changes check the course, practice and classroom. Try both successful and failed actions, death, restart, victory and the browser console as relevant. Check visual timing in a browser even when unit tests pass.
3. Keep preview shortcuts behind the development guard. Check the production preview when changing build behavior or development features.
4. Update README.md for controls, setup and file locations, GAME_BRIEF.md for decisions, balance and plans, and ARCHITECTURE.md for module boundaries or new interfaces. Distinguish current behavior from proposals.
5. Review `git status --short` and `git diff --check`. Report what changed, what passed, what remains untested and any assumptions. Do not claim a playtest from a build alone.
