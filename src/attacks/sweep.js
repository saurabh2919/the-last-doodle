import { FLOOR } from "../arena.js";

export class GroundSweep {
  constructor(scene) {
    this.scene = scene;
    this.style = scene.boss.attacks.sweep;
    this.sprite = scene.add.image(0, FLOOR, this.style.texture).setOrigin(0.5, 1);
    this.arrows = scene.add.graphics().setDepth(-1.5);
    this.contact = {};
    this.reset();
  }

  reset() {
    this.active = false;
    this.sprite.setVisible(false);
    this.arrows.clear();
  }

  start(now, x) {
    this.active = true;
    this.hit = false;
    this.direction = x < 480 ? -1 : 1;
    const { boss } = this.scene;
    const phase = boss.attacks.phase(boss.health.hp);
    this.speed = phase.sweepSpeed;
    this.warning = phase.sweepWarning;
    this.release = now + this.warning;
    this.sprite.x = this.direction > 0 ? -this.sprite.displayWidth / 2 : 960 + this.sprite.displayWidth / 2;
    this.sprite.setVisible(true);
    const g = this.arrows.setVisible(true).setAlpha(1);
    this.style.drawWarning(g, this.direction);
  }

  advance(now, dt) {
    const { boss, body } = this.scene;
    if (now < this.release) {
      const progress = 1 - (this.release - now) / this.warning;
      boss.windUp(progress, this.style.hand, this.style.color);
      this.arrows.setAlpha(0.7 + 0.3 * Math.cos(progress * Math.PI * 6));
      return null;
    }
    if (this.arrows.visible) {
      this.arrows.setVisible(false);
      boss.windUp(0);
    }
    const bar = this.sprite;
    const halfWidth = bar.displayWidth / 2;
    bar.x += this.direction * this.speed * Math.min(dt, now - this.release, 50) / 1000;
    if (this.direction * (bar.x - 480) > 480 + halfWidth) this.reset();
    if (!this.active || this.hit) return null;

    // Test the circle against the closest point on the bar, including its corners.
    const { x, y } = body.center;
    this.contact.x = Math.max(bar.x - halfWidth, Math.min(x, bar.x + halfWidth));
    this.contact.y = Math.max(FLOOR - bar.displayHeight, Math.min(y, FLOOR));
    return this.contact;
  }
}
