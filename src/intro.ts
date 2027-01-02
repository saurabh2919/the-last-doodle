import type { GameScene } from "./shared/interfaces/scene.ts";
import { WIDTH, HEIGHT, HUD_HEIGHT } from "./shared/constants/arena.ts";
import { paint, REDRAW_FRAMES } from "./art.ts";

const DRAW = 140, DROP = DRAW + 720;
// From here on, all times are relative to actual floor contact.
const COUNT = 800;
const BEAT = 520, GO = COUNT + 3 * BEAT, FINISH = GO + 360;

// Pencil lettering in local coordinates, cached once per beat.
const lettering = [
  "M-23 -32 Q40 -52 -9 -3 C38 -14 20 47 -25 30",
  "M-25 -18 C-17 -56 45 -42 -24 34 Q-3 29 23 33",
  "M-18 -18 L6 -37 L-3 34 M-21 35 L16 33",
  "M-32 -22 C-40 -62 -102 3 -74 30 Q-49 46 -33 4 L-55 8 M12 -35 C-17 -40 -31 38 1 34 C31 32 44 -36 12 -35 M71 -38 L59 11 M55 30 L54 34",
];

function drawBeat(c: CanvasRenderingContext2D, path: string, go: boolean) {
  c.translate(110, 61);
  const ink = new Path2D(path);
  c.lineWidth = 14;
  c.strokeStyle = "#fff9e7";
  c.stroke(ink);
  c.lineWidth = 8;
  c.strokeStyle = go ? "#14715f" : "#212839";
  c.stroke(ink);
  c.translate(3, -2);
  c.lineWidth = 1.5;
  c.stroke(ink);
  const w = go ? 85 : 35;
  c.stroke(new Path2D(`M${-w} 50 Q-10 42 ${w} 45 M${-w + 9} 53 L${w - 6} 46`));
}

export class DuelIntro {
  active = false;
  drawing = false;
  start: number | null = null;
  landedAt: number | null = null;

  readonly scene;
  readonly label;

  constructor(scene: GameScene) {
    this.scene = scene;
    lettering.forEach((path, i) => paint(scene, "beat" + i, 220, 124,
      c => drawBeat(c, path, i === 3)));
    this.label = scene.add.image(WIDTH / 2, (HEIGHT + HUD_HEIGHT) / 2, "beat0");
  }

  reset() {
    this.start = null;
    this.active = true;
    this.drawing = true;
    this.landedAt = null;
    this.label.setVisible(false);
    this.scene.sprite.setVisible(false).setScale(1).setFlipX(false);
    this.scene.boss!.enter(0, this.scene.body.center);
  }

  update(now: number, ground: boolean) {
    if (!this.active && !this.label.visible) return;
    const { sprite, body, boss, combat } = this.scene;
    if (this.drawing) {
      this.start ??= now;
      const elapsed = now - this.start;
      if (elapsed < DRAW) return;
      sprite.setVisible(true).setPosition(body.center.x, body.bottom);
      if (elapsed < DROP) {
        const frame = Math.floor((elapsed - DRAW) / (DROP - DRAW) * REDRAW_FRAMES);
        sprite.setTexture("redraw" + frame);
        return;
      }
      this.drawing = false;
      body.setAllowGravity(true);
      return;
    }
    if (this.landedAt === null) {
      if (!ground) return;
      this.landedAt = now;
    }
    const age = now - this.landedAt;
    if (this.active) boss!.enter(Math.min(1, age / COUNT), body.center);
    if (age >= FINISH) this.label.setVisible(false);
    else if (age >= COUNT) {
      const beat = Math.floor((age - COUNT) / BEAT);
      const elapsed = age - COUNT - beat * BEAT;
      this.label.setVisible(true).setTexture("beat" + beat)
        .setAngle(beat % 2 ? 4 : -5)
        .setScale(1 + 0.22 * Math.max(0, 1 - elapsed / 130) ** 2)
        .setAlpha(Math.min(1, (FINISH - age) / 100));
    }
    if (this.active && age >= GO) {
      this.active = false;
      combat.scheduler!.start(now);
    }
  }
}
