import type { GameScene } from "../shared/interfaces/scene.ts";
import type { Drawing } from "../drawing.ts";
import { FLOOR } from "../shared/constants/arena.ts";
import { onDrawnPlatform } from "../player/platform.ts";

const stars = [
  { x: 225, y: FLOOR - 35, hint: "Walk to the first star with A or D." },
  { x: 402, y: FLOOR - 145, hint: "Hold Space to jump onto the green ledge." },
  { x: 575, y: FLOOR - 255, hint: "Draw along the dots, release, then land on your line." },
  { x: 855, y: FLOOR - 365, hint: "Draw the upper step. From its edge, dash right with Shift." },
];

export class StarCourse {
  readonly scene;
  readonly drawing;
  readonly sprites;
  readonly guide;
  count = 0;
  private launchedFromLine = false;

  constructor(scene: GameScene, drawing: Drawing) {
    this.scene = scene;
    this.drawing = drawing;
    this.sprites = stars.map(({ x, y }) => scene.add.image(x, y, "star"));
    this.guide = scene.add.graphics().setDepth(-1.5);
  }

  reset() {
    this.count = 0;
    this.launchedFromLine = false;
    this.showStep();
  }

  private showStep() {
    this.drawing.enabled = this.count >= 2 && this.count < stars.length;
    if (!this.drawing.enabled) this.drawing.cancel();
    this.scene.combat.ink = this.drawing.enabled ? 100 : 0;
    this.guide.clear();
    this.sprites.forEach((sprite, i) => sprite.setVisible(i >= this.count).setAlpha(i === this.count ? 1 : 0.42));
    if (!this.drawing.enabled) return;
    this.guide.fillStyle(0x14715f, 0.72);
    // Keep both guides available after a fall or an expired lower step.
    for (let step = 2; step <= this.count; step++) {
      const left = step === 2 ? 470 : 590;
      for (let i = 0; i <= 17; i++)
        this.guide.fillCircle(left + 10 * i, stars[step].y + 35, i === 0 || i === 17 ? 5 : 2);
    }
  }

  update(now: number) {
    const { body, combat, counter, dust, grounded, hint, dashEnd } = this.scene;
    const { x, y } = body.center;
    const target = this.sprites[this.count];
    if (!target) return;
    const onLine = onDrawnPlatform(this.scene);
    if (grounded) this.launchedFromLine = onLine;
    const dashing = now < dashEnd;
    const eligible =
      (this.count === 0 && grounded && body.bottom === FLOOR) ||
      (this.count === 1 && grounded && !onLine) ||
      (this.count === 2 && onLine) ||
      (this.count === 3 && this.launchedFromLine && dashing);
    if (eligible && Math.abs(target.x - x) < 42 && Math.abs(target.y - y) < 51) {
      dust.explode(16, target.x, target.y);
      this.count++;
      this.showStep();
    }
    if (this.drawing.enabled && !this.drawing.lines.length && !this.drawing.start) combat.ink = 100;
    const ink = this.drawing.enabled ? `    INK ${combat.ink}%` : "";
    counter.setText(`${this.count} / ${stars.length} STARS${ink}`);
    hint.setText(this.drawing.message || (stars[this.count]?.hint ?? "Page complete!   Press R to try again."));
  }
}
