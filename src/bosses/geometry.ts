import type Phaser from "phaser";
import type { Point } from "../shared/interfaces/geometry.ts";
import type { ClassroomPhase } from "./classroom.ts";
import type { AttackScene } from "../shared/interfaces/attacks.ts";
import { FLOOR } from "../shared/constants/arena.ts";

// The polygon uses the same endpoints for the drawing and the hit test.
const INK = 0x212839, GOLD = 0xffca42, PINK = 0xed5891;
const point = () => ({ x: 0, y: 0 });

function stripe(g: Phaser.GameObjects.Graphics, a: Point, b: Point) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const ux = dx / length, uy = dy / length;
  g.lineStyle(13, INK).lineBetween(a.x, a.y, b.x, b.y);
  g.lineStyle(5, GOLD);
  for (let d = 7; d < length - 5; d += 13) {
    const x = a.x + ux * d, y = a.y + uy * d;
    g.lineBetween(x - 3 * ux - 5 * uy, y - 3 * uy + 5 * ux,
      x + 3 * ux + 5 * uy, y + 3 * uy - 5 * ux);
  }
}

function target(g: Phaser.GameObjects.Graphics, p: Point) {
  g.fillStyle(PINK).fillCircle(p.x, p.y, 17);
  g.lineStyle(3, INK).strokeCircle(p.x, p.y, 17);
  g.lineStyle(2, 0xfff9e7).strokeCircle(p.x, p.y, 10);
  g.fillStyle(0xfff9e7).fillCircle(p.x, p.y, 4);
}

// Prefer a reachable pink point, even where the striped segment joins it.
export function shapeContact(center: Point, points: Point[], targets: Point[], reach: number, edge: Point) {
  let nearest, distance = Infinity;
  for (const tip of targets) {
    const d = Math.hypot(center.x - tip.x, center.y - tip.y);
    if (d < distance) {
      nearest = tip;
      distance = d;
    }
  }
  if (distance <= reach + 17) return nearest ?? null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = ((center.x - a.x) * dx + (center.y - a.y) * dy) / (dx * dx + dy * dy);
    const f = Math.min(1, Math.max(0, t));
    const x = a.x + dx * f, y = a.y + dy * f;
    if (Math.hypot(center.x - x, center.y - y) <= reach + 6) {
      edge.x = x;
      edge.y = y;
      return edge;
    }
  }
  return null;
}

export class ShrinkingPolygon {
  phase!: ClassroomPhase;
  elapsed = 0;
  centerX = 0;
  release = 0;
  radius = 0;
  active = false;

  readonly scene;
  readonly kind;
  readonly g;
  readonly points;
  readonly targets;
  readonly edge;

  constructor(scene: AttackScene) {
    this.scene = scene;
    this.kind = "polygon";
    this.g = scene.add.graphics();
    this.points = Array.from({ length: 5 }, point);
    this.targets = [this.points[0], this.points[4]];
    this.edge = point();
    this.reset();
  }

  reset() {
    this.active = false;
    this.g.clear();
  }

  start(now: number, playerX: number) {
    const { boss } = this.scene;
    this.phase = boss.attacks.phase(boss.health.hp) as ClassroomPhase;
    this.active = true;
    this.elapsed = 0;
    this.centerX = Math.max(130, Math.min(830, playerX));
    // At a wall the outline shifts inward. Allow time to run the extra distance.
    this.release = now + this.phase.polygonWarning + Math.abs(this.centerX - playerX) / 310 * 1000;
    this.draw(0);
    this.g.setAlpha(0.35);
  }

  advance(now: number, dt: number, reach: number) {
    if (now < this.release) {
      this.g.setAlpha(0.4 + 0.15 * Math.cos((this.release - now) / 65));
      return null;
    }
    this.g.setAlpha(1);
    this.elapsed += Math.min(dt, 50, now - this.release);
    if (!this.draw(this.elapsed)) {
      this.reset();
      return null;
    }
    const hit = shapeContact(this.scene.body.center, this.points, this.targets, reach, this.edge);
    this.radius = hit === this.edge ? 6 : 17;
    if (hit || this.elapsed < 240) return hit;
    // Once outside, Scribble can no longer be caught by the shrinking walls.
    const x = this.scene.body.center.x;
    for (const p of this.points) {
      if (x < this.centerX ? x >= p.x - 46 : x <= p.x + 46) return null;
    }
    this.reset();
    return null;
  }

  breakApart() {
    for (const p of this.points) this.scene.dust.explode(6, p.x, p.y);
    this.reset();
  }

  draw(ms: number) {
    const t = ms / this.phase.shrinkTime;
    if (t >= 1) return false;
    // Leave a real gap above the floor for the opening dash, then bring
    // both hazardous endpoints down to body height as the walls converge.
    const drop = Math.min(1, ms / 240);
    const base = FLOOR - 122 + 87 * drop;
    const width = 108 - 78 * t;
    const height = 200 - 122 * t;
    const angle = this.phase.tilt * Math.sin(Math.PI * t) * drop;
    const c = Math.cos(angle), s = Math.sin(angle);
    const g = this.g.clear();
    for (let i = 0; i < 5; i++) {
      const x = Math.sign(i - 2) * width;
      const y = i === 2 ? -height : i === 1 || i === 3 ? -height * 0.65 : 0;
      const p = this.points[i];
      p.x = this.centerX + c * x - s * y;
      p.y = base + s * x + c * y;
      if (i) stripe(g, this.points[i - 1], p);
    }
    for (let i = 1; i < 4; i++) {
      const p = this.points[i];
      g.fillStyle(INK).fillCircle(p.x, p.y, 7);
      g.fillStyle(GOLD).fillCircle(p.x, p.y, 3);
    }
    // The thin construction line between the two targets is harmless.
    const [left, right] = this.targets;
    g.lineStyle(1.5, INK, 0.45).lineBetween(left.x, left.y, right.x, right.y);
    target(g, left);
    target(g, right);
    return true;
  }
}
