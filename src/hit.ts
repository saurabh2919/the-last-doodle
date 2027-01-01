import type { GameScene } from "./shared/interfaces/scene.ts";
// All reaction timers start together at contact, in milliseconds.
const FREEZE = 50,
  WINCE = 150,
  STUN = 180,
  PROTECTION = 750;

export class HitReaction {
  start = 0;
  landed = 0;
  push = 0;
  frozen = false;
  slam = false;
  fromAbove = false;

  readonly scene;

  constructor(scene: GameScene) {
    this.scene = scene;
    this.reset();
  }

  reset() {
    if (this.frozen) this.scene.physics.resume();
    this.frozen = this.slam = false;
    this.start = this.landed = -Infinity;
    this.scene.sprite.setAlpha(1).setRotation(0);
  }

  protected(now: number) {
    return now - this.start < PROTECTION;
  }
  stunned(now: number) {
    return now - this.start < STUN;
  }

  // vx and vy are the shot's unit direction. Positive y points down.
  begin(now: number, vx: number, vy: number) {
    if (this.protected(now) || this.scene.health?.hp === 0) return;
    const s = this.scene;
    this.start = now;
    this.landed = -Infinity;
    this.fromAbove = vy > 0.5;
    this.slam = this.fromAbove && !s.grounded;
    this.push = vx;
    if (Math.abs(vx) > 0.08) s.facing = -Math.sign(vx);
    s.dashEnd = s.jumpUntil = s.landEnd = 0;
    s.body.setAllowGravity(true);
    let kickY = -165;
    if (this.slam) kickY = 610 * vy;
    else if (this.fromAbove) {
      this.land(now);
      kickY = -125;
    } else if (vy < -0.1) kickY = -165 + 220 * vy;
    s.body.setVelocity(235 * vx, kickY);
    s.health?.damage(now);
    this.frozen = true;
    s.physics.pause();
  }

  land(now: number) {
    this.slam = false;
    this.landed = now;
    const { dust, body } = this.scene;
    dust.explode(18, body.center.x, body.bottom);
  }

  tick(now: number, grounded: boolean) {
    if (this.frozen && now - this.start >= FREEZE) {
      this.scene.physics.resume();
      this.frozen = false;
    }
    if (this.slam && grounded && !this.frozen) this.land(now);
  }

  // Transform the artwork only. The collision body keeps its normal size.
  animate(now: number) {
    const { sprite, facing } = this.scene;
    const age = now - this.start;
    const landing = now - this.landed;
    sprite.setAlpha(
      age >= STUN && age < PROTECTION
        ? 0.75 + 0.25 * Math.cos(((age - STUN) * Math.PI) / 70)
        : 1,
    );
    sprite.setRotation(0);
    if (age >= STUN && !this.slam && landing >= 140) return;

    const strength = Math.min(1, Math.max(0, (STUN - age) / (STUN - FREEZE)));
    let stretch = 1 - 0.12 * strength;
    if (this.slam) stretch = 1.28;
    if (landing < 140) stretch = 1 - 0.38 * (1 - landing / 140);
    if (age < WINCE) sprite.setTexture(this.fromAbove ? "hurtUp0" : "hurt0");
    else if (this.fromAbove) sprite.setTexture("lookUp0");
    sprite
      .setFlipX(facing < 0)
      .setRotation(this.push * strength * 0.33)
      .setScale(1 / stretch, stretch);
  }
}
