# TypeScript migration

The migration from feature/typescript is complete and merged into main. This checklist records the migration and its verification at the time of the merge.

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

The opening tutorial is playable. Resume with Captain Blackink. See GAME_BRIEF.md for the current roadmap.
