import test from "node:test";
import assert from "node:assert/strict";
import { Combat } from "../src/combat/combat.js";
import { Parry } from "../src/parry.js";

test("the parry ring fades during the final 45 ms and disappears on expiry", () => {
  const combat = Object.create(Combat.prototype);
  combat.parry = new Parry();
  combat.parry.reset();
  const opacity = [];
  combat.ring = {
    lineStyle(width, color, alpha) {
      if (width === 4) opacity.push(alpha);
      return this;
    },
    strokeCircle() {},
    strokeEllipse() {},
  };
  for (const time of [0, 155, 185, 200]) {
    combat.parry.prepare(time, time === 0);
    combat.drawRing(time, 480, 437);
  }
  assert.deepEqual(opacity, [1, 1, 1 / 3]);
});
