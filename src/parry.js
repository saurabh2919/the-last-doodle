export const PRACTICE_GOAL = 10;

// Times are milliseconds. Cooldown starts when the attempt resolves.
export const RADIUS = 55;
export const ACTIVE_MS = 200;
const PERFECT = 80, MISS_LOCK = 600, HIT_LOCK = 150;
const BODY = 29;

export class Parry {
  reset() {
    this.started = null;
    this.readyAt = 0;
  }

  prepare(now, pressed) {
    if (this.started !== null && now - this.started >= ACTIVE_MS) {
      this.readyAt = this.started + ACTIVE_MS + MISS_LOCK;
      this.started = null;
    }
    if (pressed && now >= this.readyAt && this.started === null)
      this.started = now;

    return this.started === null ? BODY : RADIUS;
  }

  resolve(now, distance, unparryable, radius) {
    // Test the outer ring before the body, independent of facing.
    if (this.started !== null && distance <= RADIUS + radius) {
      const perfect = now - this.started < PERFECT;
      this.started = null;
      if (unparryable) {
        this.readyAt = now + MISS_LOCK;
        return "broken";
      }
      this.readyAt = now + (perfect ? 0 : HIT_LOCK);
      return perfect ? "perfect" : "parry";
    }
    if (distance <= BODY + radius) return "hit";
  }
}
