import test from "node:test";
import assert from "node:assert/strict";
import { ShrinkingPolygon, shapeContact } from "../src/bosses/geometry.ts";
import { classroom } from "../src/bosses/classroom.ts";
import { Parry } from "../src/parry.ts";

function scene(hp) {
  const graphics = {};
  for (const method of ["clear", "setAlpha", "lineStyle", "lineBetween", "fillStyle",
    "fillCircle", "strokeCircle", "beginPath", "arc", "strokePath"]) {
    graphics[method] = () => graphics;
  }
  return {
    boss: { attacks: classroom, health: { hp } },
    add: { graphics: () => graphics },
    body: { center: { x: 480, y: 537 } },
  };
}

test("pink contact wins where a raised parry ring also touches stripes", () => {
  const arm = [{ x: 0, y: 0 }, { x: 116, y: 0 }];
  const edge = {};
  const body = { x: 50, y: 0 };
  const ring = new Parry();
  ring.reset();
  const reach = ring.prepare(100, true);
  const tip = shapeContact(body, arm, [arm[1]], reach, edge);
  assert.equal(tip, arm[1]);
  assert.equal(ring.resolve(100, tip.x - body.x, false, 17), "perfect");
  assert.equal(shapeContact(body, arm, [arm[1]], ring.prepare(110, false), edge), edge);
  body.x = 20;
  assert.equal(shapeContact(body, arm, [arm[1]], ring.prepare(120, true), edge), edge);
  assert.equal(ring.resolve(120, 0, true, 6), "broken");
});

test("the polygon allows a grounded parry at every HP", () => {
  for (const hp of [5, 4, 3, 2, 1]) {
    const s = scene(hp);
    const wave = new ShrinkingPolygon(s);
    wave.start(0, 480);
    assert.equal(wave.advance(wave.release - 1, 16, 55), null);
    let contact = null;
    for (let t = wave.release; wave.active && !contact; t += 16)
      contact = wave.advance(t, 16, 55);
    assert.ok(wave.targets.includes(contact));
    assert.equal(shapeContact(s.body.center, wave.points, wave.targets, 29, wave.edge), null);
  }
});

test("a dash under the raised polygon clears either wall, then the same exit closes", () => {
  for (const hp of [5, 4, 3, 2, 1]) for (const x of [26, 480, 934]) {
    const s = scene(hp);
    const polygon = new ShrinkingPolygon(s);
    polygon.start(0, x);
    assert.ok(polygon.targets.every(p => p.y + 17 < 502));
    const direction = x > 480 ? -1 : 1;
    // Hold the direction after a 145 ms dash, starting 190 ms into the warning.
    for (let now = 0; now < polygon.release + 400 && polygon.active; now += 16) {
      const moving = Math.max(0, now - 190);
      const distance = Math.min(145, moving) * 0.81 + Math.max(0, moving - 145) * 0.31;
      s.body.center.x = x + direction * distance;
      assert.equal(polygon.advance(now, 16, 29), null);
    }
    assert.equal(polygon.active, false);
    polygon.start(0, x);
    polygon.draw(300);
    for (const tip of polygon.targets) {
      const crossing = { x: tip.x, y: 537 };
      assert.equal(shapeContact(crossing, polygon.points, polygon.targets, 29, polygon.edge), tip);
    }
  }
});
