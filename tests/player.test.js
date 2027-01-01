import test from "node:test";
import assert from "node:assert/strict";
import { Drawing } from "../src/drawing.ts";
import { HitReaction } from "../src/hit.ts";

test("a platform blocks until expiry and releases the collider exactly once", () => {
  const removed = [];
  const scene = {
    playTime: 500,
    add: {
      clear() {}, graphics() { return this; }, setAlpha() { return this; },
      setDepth() { return this; }, lineStyle() { return this; },
      lineBetween() {}, beginPath() { return this; }, moveTo() {}, lineTo() { return this; },
      strokePath() {}, destroy() { removed.push("art"); },
      zone() { return { body: { checkCollision: {} }, destroy() { removed.push("zone"); } }; },
    },
    input: { on() {} }, events: { once() {} }, game: { events: { on() {} } },
    dust: { explode() {} },
    physics: { add: {
      existing() {}, collider() { return { destroy() { removed.push("collider"); } }; },
    } },
  };
  const drawing = new Drawing(scene);
  drawing.add({ x: 440, y: 330, dx: -120, dy: 0 });
  drawing.update(3499);
  const drop = { x: 350, y: 320 };
  assert.equal(drawing.blocks(drop, 10), true);
  drawing.update(3500);
  assert.equal(drawing.blocks(drop, 10), false);
  drawing.reset();
  assert.deepEqual(removed, ["collider", "zone", "art"]);
});

test("side hits face the source while knockback travels away", () => {
  for (const facing of [-1, 1]) for (const vx of [-1, 1]) {
    const scene = {
      facing, physics: { pause() {}, resume() {} },
      sprite: { setAlpha() { return this; }, setRotation() {} },
      body: { setAllowGravity() {}, setVelocity(x) { this.vx = x; } },
    };
    const hit = new HitReaction(scene);
    hit.begin(1000, vx, 0);
    assert.equal(scene.facing, -vx);
    assert.equal(Math.sign(scene.body.vx), vx);
    hit.tick(1200, true);
    assert.equal(scene.facing, -vx);
  }
});
