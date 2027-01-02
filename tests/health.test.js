import test from "node:test";
import assert from "node:assert/strict";
import { Health } from "../src/health.ts";

test("retry waits for the fatal hit and erasure, then resets for a fresh duel", () => {
  const image = { setTexture() {}, setVisible() {} };
  const scene = {
    boss: {},
    add: { image: () => ({ ...image, setAngle: () => image }) },
    sprite: image,
    drawing: { reset() {} },
    body: { stop() { return this; }, setAllowGravity() {} },
  };
  const health = new Health(scene);
  health.reset();
  health.damage(1000);
  health.damage(2000);
  assert.equal(health.readyForRetry(3000), false);
  health.damage(3000);
  assert.equal(health.readyForRetry(3909), false);
  assert.equal(health.readyForRetry(3910), true);
  assert.equal(health.readyForRetry(30000), true);
  health.reset();
  assert.equal(health.readyForRetry(30001), false);
});
