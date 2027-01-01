import { ACTIVE_MS, RADIUS } from "./shared/constants/parry.ts";
import { ParryResult } from "./shared/enums/parry-result.ts";

const PERFECT = 80, MISS_LOCK = 600, HIT_LOCK = 150;
const BODY = 29;

export class Parry {
  started: number | null = null;
  readyAt = 0;

  reset() {
    this.started = null;
    this.readyAt = 0;
  }

  prepare(now: number, pressed: boolean) {
    if (this.started !== null && now - this.started >= ACTIVE_MS) {
      this.readyAt = this.started + ACTIVE_MS + MISS_LOCK;
      this.started = null;
    }
    if (pressed && now >= this.readyAt && this.started === null)
      this.started = now;

    return this.started === null ? BODY : RADIUS;
  }

  resolve(now: number, distance: number, unparryable: boolean, radius: number): ParryResult | undefined {
    // Test the outer ring before the body, independent of facing.
    if (this.started !== null && distance <= RADIUS + radius) {
      const perfect = now - this.started < PERFECT;
      this.started = null;
      if (unparryable) {
        this.readyAt = now + MISS_LOCK;
        return ParryResult.Broken;
      }
      this.readyAt = now + (perfect ? 0 : HIT_LOCK);
      return perfect ? ParryResult.Perfect : ParryResult.Parry;
    }
    if (distance <= BODY + radius) return ParryResult.Hit;
  }
}
