// Aim through the floor so a distant shot skips up into Scribble's path.
const FLOOR = 472;
const TOP = 96;
const RETURN_SPEED = 780;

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
    const dx = target.x - ball.x;
    const dy = FLOOR - this.radius + 52 - ball.y;
    const length = Math.hypot(dx, dy);
    shot.vx = dx / length;
    shot.vy = dy / length;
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
      ball.y < TOP + this.radius;
  }
}
