import type { GameScene } from "./shared/interfaces/scene.ts";
import { REDRAW_FRAMES } from "./art.ts";

const MAX_HP = 3;
const UNWIND = 170,
  SCATTER = 540,
  REDRAW = 910,
  FINISH = 1370;
export const SPAWN_X = 480,
  SPAWN_Y = 437;

export class Health {
  hp = 0;
  diedAt = 0;

  readonly scene;
  readonly hearts;
  readonly smudge;

  constructor(scene: GameScene) {
    this.scene = scene;
    this.hearts = Array.from({ length: MAX_HP }, (_, i) =>
      scene.add.image((scene.boss ? 34 : 350) + i * 36, scene.boss ? 24 : 42, "heart").setAngle(i * 6 - 6),
    );
    this.smudge = scene.add.image(0, 0, "smudge");
  }

  reset() {
    this.hp = MAX_HP;
    this.hearts.forEach((heart) => heart.setTexture("heart"));
    this.smudge.setVisible(false);
    this.scene.sprite.setVisible(true);
  }

  damage(now: number) {
    if (!this.hp) return;
    this.hp--;
    this.hearts[this.hp].setTexture("erased");
    if (this.hp === 0) {
      this.diedAt = now;
      this.scene.drawing?.reset();
      this.scene.body.stop().setAllowGravity(false);
    }
  }

  // Play the same cached pencil strokes backwards for death and forwards for respawn.
  animate(now: number) {
    const s = this.scene;
    const age = now - this.diedAt;
    s.combat.trail.clear();
    s.combat.feedback.setText(s.boss ? "" : age < REDRAW ? "Erased!" : "Try again!");
    s.hint.setText(s.boss ? ""
      : "Redrawing Scribble…   /   Press R to restart now.");
    if (age < UNWIND) {
      s.combat.ring.clear();
      s.combat.drawRing(now, s.body.center.x, s.body.center.y);
      s.hit.animate(now);
      return;
    }
    s.combat.ring.clear();
    s.sprite.setScale(1).setRotation(0).setAlpha(1);
    if (age < SCATTER) {
      const remaining = (SCATTER - age) / (SCATTER - UNWIND);
      s.sprite.setTexture(
        "redraw" + (Math.ceil(remaining * REDRAW_FRAMES) - 1),
      );
      return;
    }
    if (!this.smudge.visible) {
      s.dust.explode(42, s.body.center.x, s.body.center.y);
      this.smudge
        .setPosition(s.body.center.x, s.body.bottom - 3)
        .setVisible(true);
    }
    this.smudge.setAlpha(Math.max(s.boss ? 0.45 : 0, (FINISH - age) / (FINISH - SCATTER)));
    if (s.boss || age < REDRAW) {
      s.sprite.setVisible(false);
    } else if (age < FINISH) {
      const progress = (age - REDRAW) / (FINISH - REDRAW);
      s.sprite
        .setVisible(true)
        .setFlipX(false)
        .setPosition(SPAWN_X, SPAWN_Y + s.body.halfHeight)
        .setTexture("redraw" + Math.floor(progress * REDRAW_FRAMES));
    } else {
      s.resetRun();
      s.sprite
        .setTexture("idle0")
        .setPosition(s.body.center.x, s.body.bottom)
        .setFlipX(false);
      s.combat.update(now, 0, false);
    }
  }

  // At the point practice would start redrawing, the duel waits for a choice.
  readyForRetry(now: number) {
    return this.hp === 0 && now - this.diedAt >= REDRAW;
  }
}
