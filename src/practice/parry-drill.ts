import type { GameScene } from "../shared/interfaces/scene.ts";
import type { Point } from "../shared/interfaces/geometry.ts";
import { FLOOR, HEIGHT, WIDTH } from "../shared/constants/arena.ts";
import { PRACTICE_GOAL } from "../shared/constants/parry.ts";

const origins = [
  [WIDTH - 42, FLOOR - 36], [42, FLOOR - 36], [480, 210], [875, 230], [85, 230],
];

export function planVolley(target: Point, score: number, wave: number) {
  const count = score < 5 ? 2 : 3;
  const speed = score < 5 ? 370 : score < 10 ? 415 : 460;
  const gap = score < 5 ? 700 : score < 10 ? 600 : 520;
  const plan = [];
  let arrival = 0;
  for (let i = 0; i < origins.length && plan.length < count; i++) {
    const [x, y] = origins[(wave * 2 + i) % origins.length];
    const dx = target.x - x, dy = target.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance < 260) continue;
    // Space impacts at the locked target even when one flight is much shorter.
    const flight = distance * 1000 / speed;
    arrival = Math.max(flight, arrival + gap);
    const striped: boolean = plan.length === count - 1 && (count === 3 || wave % 2 === 1);
    plan.push({ x, y, vx: dx / distance, vy: dy / distance, speed, striped, delay: arrival - flight });
  }
  return plan;
}

export class ParryDrill {
  readonly scene;
  readonly shots;
  wave = 0;
  next = 0;

  constructor(scene: GameScene) {
    this.scene = scene;
    this.shots = Array.from({ length: 3 }, () => ({
      ball: scene.add.image(0, 0, "pinkStar").setVisible(false),
      vx: 0, vy: 0, speed: 0, striped: false, returning: false, release: Infinity,
    }));
  }

  clear(next: number) {
    this.next = next;
    for (const shot of this.shots) {
      shot.ball.setVisible(false);
      shot.release = Infinity;
    }
  }

  reset(now: number) {
    this.wave = 0;
    this.clear(now + 950);
  }

  advance(now: number, dt: number, radius: number) {
    const { combat, drawing, body } = this.scene;
    if (combat.score < PRACTICE_GOAL && now >= this.next) {
      this.next = Infinity;
      planVolley(body.center, combat.score, this.wave++).forEach((plan, i) => {
        const shot = this.shots[i];
        shot.ball.setTexture(plan.striped ? "striped" : "pinkStar").setPosition(plan.x, plan.y);
        shot.vx = plan.vx;
        shot.vy = plan.vy;
        shot.speed = plan.speed;
        shot.striped = plan.striped;
        shot.returning = false;
        shot.release = now + plan.delay;
      });
    }
    let nearest;
    let closest = Infinity;
    let busy = false;
    for (const shot of this.shots) {
      const { ball, vx, vy, striped, returning } = shot;
      if (shot.release !== Infinity) {
        if (now < shot.release) {
          busy = true;
          continue;
        }
        shot.release = Infinity;
        ball.setVisible(true);
      }
      if (!ball.visible) continue;
      const distance = (returning ? 780 : shot.speed) * Math.min(dt, 50) / 1000;
      ball.x += vx * distance;
      ball.y += vy * distance;
      if (ball.x < -20 || ball.x > WIDTH + 20 || ball.y < -20 || ball.y > HEIGHT + 20) {
        ball.setVisible(false);
        if (striped) combat.feedback.setText("Dodged!");
        continue;
      }
      if (striped && drawing?.blocks(ball, radius)) {
        ball.setVisible(false);
        combat.feedback.setText("Blocked!");
        continue;
      }
      busy = true;
      combat.trail.lineStyle(4, returning ? 0x188571 : striped ? 0x212839 : 0xed5891, 0.7)
        .lineBetween(ball.x, ball.y, ball.x - 48 * vx, ball.y - 48 * vy);
      if (returning) continue;
      const range = Math.hypot(body.center.x - ball.x, body.center.y - ball.y);
      if (range < closest) {
        closest = range;
        nearest = shot;
      }
    }
    if (!busy && this.next === Infinity) this.next = now + 320;
    return nearest;
  }
}
