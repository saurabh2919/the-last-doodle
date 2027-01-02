# TypeScript migration

Work on feature/typescript. Keep the existing timings, artwork and controls. Check types and run relevant Node tests before continuing to each next step. Start browser checks only after the migration builds.

- [x] Shared interfaces, named values, constants and canvas art
- [x] Attacks, boss behavior and health
- [x] Combat and attack scheduling
- [x] Movement, drawing, hit reactions, player health and entrance
- [x] Menus, title, scene and strict project build
- [x] Final browser checks for training, classroom, results and production navigation

## Verification

The five batches passed strict type checking and focused Node tests before browser testing. The complete suite passed 38 tests and the production build succeeded.

Headless Chrome checked movement, jump, pause, parry, ink, shield blocking, platform expiry while occupied, duel restart and all six low-HP attacks. For the attack checks, the development scene forced each move at one boss HP and alternated between walls with zero ink. The damage preview exercised victory, defeat and retry. Production checks covered settings, the title transition with delayed loading, reduced motion, the studies page and all three playable routes.

The standalone studies script, build tools and Node tests remain JavaScript. All playable source is TypeScript. Manual mouse versus trackpad testing remains an optional playtest.

Resume with level selection, tutorial and saved progress.
