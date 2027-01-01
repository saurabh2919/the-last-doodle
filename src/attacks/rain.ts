import type { AttackScene, AttackPhase } from "../shared/interfaces/attacks.ts";
import { FLOOR, RAIN_Y } from "../shared/constants/arena.ts";

const LANE = 80;
const START_SPEED = 155;

// Aim beyond a single dash, then snap the opening to a pair of whole lanes.
function gapCenter(x: number, { gapDistance, aimInward }: AttackPhase) {
  const left = Math.round((x - gapDistance) / LANE) * LANE;
  const right = Math.round((x + gapDistance) / LANE) * LANE;
  if (left < LANE) return right;
  if (right > 960 - LANE) return left;
  const goLeft = aimInward ? x >= 480 : Math.random() < 0.5;
  return goLeft ? left : right;
}

export class LaneRain {
  speed = 0;
  release = 0;
  acceleration = 0;
  safeX = 0;
  active = false;

  readonly scene;
  readonly radius;
  readonly style;
  readonly guides;
  readonly drops;

  constructor(scene: AttackScene, radius: number) {
    this.scene = scene;
    this.radius = radius;
    this.style = scene.boss.attacks.rain;
    this.guides = scene.add.graphics().setDepth(-1.5);
    this.drops = Array.from({ length: 960 / LANE }, (_, i) =>
      scene.add.image((i + 0.5) * LANE, RAIN_Y, this.style.texture));
    this.reset();
  }

  reset() {
    this.active = false;
    this.guides.clear();
    for (const drop of this.drops) drop.setVisible(false);
  }

  start(now: number, playerX: number) {
    this.active = true;
    const { boss } = this.scene;
    const phase = boss.attacks.phase(boss.health.hp);
    this.release = now + phase.rainWarning;
    this.acceleration = phase.acceleration;
    this.speed = START_SPEED;
    this.safeX = gapCenter(playerX, phase);
    const gap = this.safeX / LANE - 1;
    const g = this.guides;
    this.drops.forEach((drop, i) => {
      drop.y = RAIN_Y;
      drop.setVisible(i !== gap && i !== gap + 1);
      if (!drop.visible) return;
      const x = drop.x;
      g.lineStyle(2, this.style.guide, 0.32);
      for (let y = RAIN_Y + 32; y < FLOOR; y += 22) g.lineBetween(x, y, x, y + 9);
      g.fillStyle(this.style.marker, 0.8).fillTriangle(x - 9, FLOOR - 20, x + 9, FLOOR - 20, x, FLOOR - 8);
    });
  }

  advance(now: number, dt: number) {
    if (now < this.release) {
      const pulse = 0.6 + 0.3 * Math.cos((this.release - now) / 70);
      for (const drop of this.drops) drop.setAlpha(pulse);
      return null;
    }
    const { drawing, body } = this.scene;
    // All drops share one falling speed. Integrate once per frame.
    const seconds = Math.min(dt, now - this.release, 50) / 1000;
    const travel = this.speed * seconds + 0.5 * this.acceleration * seconds ** 2;
    this.speed += this.acceleration * seconds;
    let nearest = null, distance = Infinity;
    for (const drop of this.drops) {
      if (!drop.visible) continue;
      drop.setAlpha(1);
      // Check along the path so fast drops cannot skip a thin roof.
      const end = Math.min(drop.y + travel, FLOOR - this.radius);
      while (drop.y < end) {
        drop.y = Math.min(end, drop.y + this.radius / 2);
        if (drawing?.blocks(drop, this.radius)) {
          drop.setVisible(false);
          break;
        }
      }
      if (!drop.visible) continue;
      if (drop.y + this.radius >= FLOOR) {
        this.scene.dust.explode(7, drop.x, FLOOR);
        drop.setVisible(false);
        continue;
      }
      const d = Math.hypot(drop.x - body.center.x, drop.y - body.center.y);
      if (d < distance) {
        nearest = drop;
        distance = d;
      }
    }
    if (!nearest) this.reset();
    return nearest;
  }
}
