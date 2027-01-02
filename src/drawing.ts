import { createPlatform } from "./player/platform.ts";
import type Phaser from "phaser";
import type { Point } from "./shared/interfaces/geometry.ts";
import type { GameScene } from "./shared/interfaces/scene.ts";
import { HUD_HEIGHT, FLOOR } from "./shared/constants/arena.ts";

type Bounds = Pick<Phaser.Geom.Rectangle, "left" | "right" | "top" | "bottom">;
interface Segment extends Point { dx: number; dy: number }
interface Stroke extends Segment {
  art: Phaser.GameObjects.Graphics;
  expires: number;
  zone?: Phaser.GameObjects.Zone;
  collider?: Phaser.Physics.Arcade.Collider;
}

const LIFETIME = 3000,
  FADE = 650,
  PIXELS_PER_INK = 4;
const SNAP = Math.tan((10 * Math.PI) / 180);
const MIN_LENGTH = 8;

// Measure along the stroke in pixels. Cut out the interval inside each character.
function clearSpans(x: number, y: number, ux: number, uy: number, length: number, body: Bounds, from = 0) {
  let enter = from,
    exit = length;
  const whole = [[from, length]];
  for (const [origin, direction, min, max] of [
    [x, ux, body.left - 5, body.right + 5],
    [y, uy, body.top - 5, body.bottom + 5],
  ]) {
    if (!direction) {
      if (origin < min || origin > max) return whole;
      continue;
    }
    const a = (min - origin) / direction,
      b = (max - origin) / direction;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
  }
  return enter < exit
    ? [
        [from, enter],
        [exit, length],
      ]
    : whole;
}

function plan(start: Point, pointer: Point, scene: GameScene, drawing: Drawing) {
  const ink = scene.combat.ink;
  const { x, y } = start;
  const dx = pointer.x - x;
  let dy =
    Math.max(drawing.top, Math.min(drawing.bottom, pointer.y)) - y;
  if (Math.abs(dy) <= Math.abs(dx) * SNAP) dy = 0;
  const length = Math.hypot(dx, dy);
  const parts = [];
  let used = 0;
  if (length >= MIN_LENGTH) {
    const ux = dx / length,
      uy = dy / length;
    let spans = clearSpans(x, y, ux, uy, length, scene.body);
    const boss = scene.boss;
    if (boss) {
      spans = spans.flatMap(([a, b]) =>
        clearSpans(x, y, ux, uy, b, boss.bounds, a),
      );
    }
    for (const [a, b] of spans) {
      const size = Math.min(b - a, ink * PIXELS_PER_INK - used);
      if (size < MIN_LENGTH) continue;
      parts.push({
        x: x + ux * a,
        y: y + uy * a,
        dx: ux * size,
        dy: uy * size,
      });
      used += size;
    }
  }
  return {
    parts,
    cost: Math.ceil(used / PIXELS_PER_INK),
    horizontal: dy === 0,
  };
}

function stroke(g: Phaser.GameObjects.Graphics, { x, y, dx, dy }: Segment) {
  const length = Math.hypot(dx, dy);
  g.lineStyle(4, 0x212839).lineBetween(x, y, x + dx, y + dy);
  // The extra pencil marks are cosmetic. Collision always uses the straight centre.
  g.lineStyle(1.4, 0x212839, 0.65);
  for (const side of [-1, 1]) {
    g.beginPath().moveTo(x, y);
    for (let i = 6; i < length; i += 6) {
      const offset = side * (2.6 + Math.sin(i * 0.7 + side));
      g.lineTo(
        x + (i * dx - offset * dy) / length,
        y + (i * dy + offset * dx) / length,
      );
    }
    g.lineTo(x + dx, y + dy).strokePath();
  }
  if (dy === 0) {
    g.lineStyle(2, 0x188571);
    for (let i = 5; i < length; i += 10) {
      const left = Math.min(x, x + dx) + i;
      g.lineBetween(left, y + 3, left - 4, y + 8);
    }
  }
}

export class Drawing {
  readonly emptyHint;
  readonly scene;
  enabled = true;
  readonly top;
  readonly bottom;
  lines: Stroke[];
  start: (Point & { id: number }) | null = null;
  message = "";
  readonly preview;

  constructor(scene: GameScene, emptyHint = "Parry a pink star to earn ink.") {
    this.emptyHint = emptyHint;
    this.scene = scene;
    this.top = scene.boss ? HUD_HEIGHT + 8 : FLOOR - 376;
    this.bottom = FLOOR - 8;
    this.lines = [];
    this.preview = scene.add.graphics().setAlpha(0.48);
    scene.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (!this.enabled || scene.intro?.active || scene.boss?.health.hp === 0) return;
      if (
        p.button === 0 &&
        p.y >= this.top &&
        p.y <= this.bottom &&
        scene.health?.hp !== 0
      )
        this.start = { x: p.x, y: p.y, id: p.id };
    });
    scene.input.on("pointerup", (p: Phaser.Input.Pointer) => {
      if (this.start?.id !== p.id || p.button !== 0) return;
      if (this.enabled && scene.health?.hp !== 0) {
        const { parts, cost } = plan(this.start, p, scene, this);
        for (const part of parts) this.add(part);
        scene.combat.ink -= cost;
      }
      this.cancel();
    });
    scene.input.on("pointerupoutside", () => this.cancel());
    scene.input.on("gameout", () => this.cancel());
    scene.game.events.on("blur", this.cancel, this);
    scene.events.once("shutdown", () =>
      scene.game.events.off("blur", this.cancel, this),
    );
  }

  cancel() {
    this.start = null;
    this.message = "";
    this.preview.clear();
  }

  add(part: Segment) {
    const s = this.scene;
    const { x, y, dx, dy } = part;
    const art = s.add.graphics().setDepth(-1);
    stroke(art, part);
    const line: Stroke = { ...part, art, expires: s.playTime + LIFETIME };
    if (dy === 0) {
      const zone = createPlatform(s, x, y, dx);
      line.zone = zone;
      line.collider = s.physics.add.collider(
        s.player,
        zone,
        undefined,
        () =>
          s.body.velocity.y >= 0 && s.body.prev.y + s.body.height <= y + 0.5,
      );
    }
    this.lines.push(line);
  }

  update(now: number) {
    this.lines = this.lines.filter((line) => {
      if (now >= line.expires) {
        line.collider?.destroy();
        line.zone?.destroy();
        line.art.destroy();
        return false;
      }
      line.art.setAlpha(Math.min(1, (line.expires - now) / FADE));
      return true;
    });
    if (!this.start) return;
    const s = this.scene;
    const ink = s.combat.ink;
    const { parts, cost, horizontal } = plan(
      this.start,
      s.input.activePointer,
      s, this,
    );
    this.preview.clear();
    for (const part of parts) stroke(this.preview, part);
    this.message =
      ink * PIXELS_PER_INK < MIN_LENGTH
        ? this.emptyHint
        : !cost
          ? "Drag in open space to draw."
          : (horizontal ? "Platform + shield" : "Shield only") +
            "   /   " +
            cost +
            "% ink";
  }

  reset() {
    this.cancel();
    this.update(Infinity);
  }

  blocks(ball: Point, radius: number) {
    for (const { x, y, dx, dy } of this.lines) {
      const t = ((ball.x - x) * dx + (ball.y - y) * dy) / (dx * dx + dy * dy);
      const fraction = Math.max(0, Math.min(1, t));
      const px = x + dx * fraction,
        py = y + dy * fraction;
      if (Math.hypot(ball.x - px, ball.y - py) <= radius + 2) {
        this.scene.dust.explode(18, px, py);
        return true;
      }
    }
    return false;
  }
}
