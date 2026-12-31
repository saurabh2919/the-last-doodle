// Aim through the floor so a distant shot skips up into Scribble's path.
import { FLOOR, HUD_HEIGHT } from "../arena.js";

const RETURN_SPEED = 780;

function aim(shot, x, y, targetX, radius) {
  const dx = targetX - x;
  const dy = FLOOR - radius + 52 - y;
  const length = Math.hypot(dx, dy);
  shot.vx = dx / length;
  shot.vy = dy / length;
}

export class BouncingShot {
  constructor(boss, radius) {
    this.boss = boss;
    this.style = boss.attacks.bounce;
    this.radius = radius;
  }

  launch(shot, target, side) {
    const { x, y } = this.boss.shotOrigin(side);
    const ball = shot.ball;
    ball.setTexture(this.style.texture).setPosition(x, y).setVisible(true);
    aim(shot, x, y, target.x, this.radius);
    shot.returning = false;
    shot.feedback.setText("");
    this.speed = this.boss.attacks.phase(this.boss.health.hp).bounceSpeed;
    this.bounced = false;
  }

  // Returns true when the projectile has left play.
  advance(shot, dt, player) {
    const ball = shot.ball;
    const seconds = Math.min(dt, 50) / 1000;
    if (shot.returning) {
      // Follow the moving boss. Small steps catch thin edges.
      const dx = this.boss.sprite.x - ball.x;
      const dy = this.boss.sprite.y - ball.y;
      const length = Math.hypot(dx, dy) || 1;
      shot.vx = dx / length;
      shot.vy = dy / length;
      let travel = RETURN_SPEED * seconds;
      while (true) {
        const point = this.boss.contact(ball, this.radius);
        if (point) {
          this.boss.takeHit(point, shot.vx, shot.vy);
          return true;
        }
        if (travel <= 0) return false;
        const step = Math.min(6, travel);
        ball.x += step * shot.vx;
        ball.y += step * shot.vy;
        travel -= step;
      }
    }

    ball.x += this.speed * seconds * shot.vx;
    ball.y += this.speed * seconds * shot.vy;
    const bottom = FLOOR - this.radius;
    if (!this.bounced && ball.y >= bottom) {
      ball.y = 2 * bottom - ball.y;
      shot.vy *= -1;
      this.bounced = true;
    }
    // Only retire a miss after the last bounce. Project along the outgoing
    // velocity so a distant shot still travelling toward Scribble stays live.
    if (this.bounced && player) {
      const past = (ball.x - player.x) * shot.vx + (ball.y - player.y) * shot.vy;
      if (past > 120) return true;
    }
    return ball.x < -this.radius || ball.x > 960 + this.radius ||
      ball.y < HUD_HEIGHT + this.radius;
  }
}

// A single aim decision, with an independent floor bounce for each lane.
export class BouncingVolley {
  constructor(scene, radius) {
    this.scene = scene;
    this.radius = radius;
    this.style = scene.boss.attacks.dodgeBall;
    const count = Math.max(this.style.offsets.length, this.style.lowOffsets.length);
    this.shots = Array.from({ length: count }, () => ({
      ball: scene.add.image(0, 0, this.style.texture),
      flight: new BouncingShot(scene.boss, radius),
    }));
    this.reset();
  }

  reset() {
    this.active = false;
    for (const shot of this.shots) shot.ball.setVisible(false);
  }

  start(now, playerX, side) {
    const { boss } = this.scene;
    const hp = boss.health.hp;
    const offsets = hp <= this.style.lowHp ? this.style.lowOffsets : this.style.offsets;
    this.side = side;
    this.origin = boss.shotOrigin(side);
    this.active = true;
    this.count = offsets.length;
    this.speed = boss.attacks.phase(hp).bounceSpeed;
    for (let i = 0; i < this.count; i++) {
      const shot = this.shots[i];
      aim(shot, this.origin.x, this.origin.y, playerX, this.radius);
      shot.flight.speed = this.speed;
      shot.flight.bounced = false;
      shot.offset = offsets[i];
      shot.release = now + i * this.style.spacingMs;
      shot.distance = 0;
      shot.pending = true;
    }
    this.release(this.shots[0]);
  }

  release(shot) {
    shot.pending = false;
    shot.hand = this.scene.boss.shotOrigin(this.side);
    shot.ball.setPosition(shot.hand.x, shot.hand.y).setVisible(true);
  }

  advance(now, dt) {
    const player = this.scene.body.center;
    let nearest = null, distance = Infinity, live = false;
    for (let i = 0; i < this.count; i++) {
      const shot = this.shots[i];
      if (shot.pending) {
        if (now < shot.release) {
          live = true;
          continue;
        }
        this.release(shot);
      }
      const ball = shot.ball;
      if (!ball.visible) continue;
      const step = Math.min(dt, now - shot.release, 50);
      // Spread smoothly from the moving hand into fixed parallel lanes.
      const previous = Math.min(1, shot.distance / 120);
      shot.distance += this.speed * step / 1000;
      const spread = Math.min(1, shot.distance / 120) - previous;
      ball.x += (this.origin.x - shot.hand.x + shot.offset) * spread;
      ball.y += (this.origin.y - shot.hand.y) * spread;
      if (shot.flight.advance(shot, step, player)) {
        ball.setVisible(false);
        continue;
      }
      live = true;
      const d = (ball.x - player.x) ** 2 + (ball.y - player.y) ** 2;
      if (d < distance) {
        nearest = ball;
        distance = d;
        this.vx = shot.vx;
        this.vy = shot.vy;
      }
    }
    if (!live) this.reset();
    return nearest;
  }
}
