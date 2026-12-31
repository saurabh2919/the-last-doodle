import { FLOOR, HUD_HEIGHT } from "../arena.js";

export class AimedShot {
  constructor(scene) {
    this.scene = scene;
    this.style = scene.boss.attacks.aimed;
    this.radius = this.style.radius;
    this.shots = (this.style.offsets ?? [0]).map(offset => {
      const sprite = scene.add.image(0, 0, this.style.texture);
      sprite.setOrigin(1 - this.radius / sprite.displayWidth, 0.5);
      return { sprite, offset, release: 0 };
    });
    this.guide = scene.add.graphics().setDepth(-1.5);
    this.contact = {};
    this.reset();
  }

  reset() {
    this.active = false;
    for (const shot of this.shots) shot.sprite.setVisible(false);
    this.guide.clear();
  }

  start(now, playerX) {
    const { boss, body } = this.scene;
    const phase = boss.attacks.phase(boss.health.hp);
    this.active = true;
    this.speed = phase.aimedSpeed;
    this.release = now + phase.aimedWarning;
    const { x, y } = boss.shotOrigin(playerX < boss.sprite.x ? -1 : 1);
    const dx = playerX - x, dy = body.center.y - y;
    const angle = Math.atan2(dy, dx);
    this.vx = Math.cos(angle);
    this.vy = Math.sin(angle);
    const g = this.guide.setVisible(true);
    const length = Math.hypot(dx, dy);
    // Offset along the perpendicular so all paths keep the same locked heading.
    this.shots.forEach((shot, i) => {
      const sx = x - shot.offset * this.vy, sy = y + shot.offset * this.vx;
      shot.release = this.release + i * (phase.aimedSpacing ?? this.style.spacingMs ?? 0);
      shot.sprite.setPosition(sx, sy).setRotation(angle).setVisible(true).setAlpha(1);
      g.lineStyle(2, this.style.color, shot.offset ? 0.52 : 0.85);
      for (let d = 10; d < length - 16; d += 16) {
        g.lineBetween(sx + d * this.vx, sy + d * this.vy,
          sx + (d + 8) * this.vx, sy + (d + 8) * this.vy);
      }
    });
    g.lineStyle(2, this.style.color, 0.85).strokeCircle(playerX, body.center.y, 16);
  }

  advance(now, dt) {
    const { x, y } = this.scene.body.center;
    let nearest = Infinity, live = false;
    if (now >= this.release && this.guide.visible) this.guide.setVisible(false);
    for (const { sprite, release } of this.shots) {
      if (!sprite.visible) continue;
      if (now < release) {
        sprite.setAlpha(0.75 + 0.25 * Math.cos((release - now) / 55));
        live = true;
        continue;
      }
      sprite.setAlpha(1);
      this.move(sprite, this.speed * Math.min(dt, now - release, 50) / 1000);
      if (!sprite.visible) continue;
      live = true;
      // Only the nearest shaft can produce a contact on this frame.
      const behind = (sprite.x - x) * this.vx + (sprite.y - y) * this.vy;
      const offset = Math.max(0, Math.min(behind, sprite.displayWidth - 2 * this.radius));
      const px = sprite.x - offset * this.vx, py = sprite.y - offset * this.vy;
      const distance = (px - x) ** 2 + (py - y) ** 2;
      if (distance < nearest) {
        nearest = distance;
        this.contact.x = px;
        this.contact.y = py;
      }
    }
    if (!live) this.reset();
    return nearest < Infinity ? this.contact : null;
  }

  move(shot, travel) {
    while (travel > 0) {
      const step = Math.min(this.radius, travel);
      shot.x += this.vx * step;
      shot.y += this.vy * step;
      travel -= step;
      if (this.scene.drawing.blocks(shot, this.radius)) {
        shot.setVisible(false);
        return;
      }
      if (shot.y >= FLOOR - this.radius || shot.y < HUD_HEIGHT || shot.x < 0 || shot.x > 960) {
        this.scene.dust.explode(10, shot.x, Math.min(FLOOR, shot.y + this.radius));
        shot.setVisible(false);
        return;
      }
    }
  }
}
