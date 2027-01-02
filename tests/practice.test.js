import test from "node:test";
import assert from "node:assert/strict";
import { planVolley, ParryDrill } from "../src/practice/parry-drill.ts";
import { StarCourse } from "../src/practice/star-course.ts";
import { FLOOR } from "../src/shared/constants/arena.ts";

test("volleys speed up and leave separate parry windows at the center and both walls", () => {
  for (const x of [26, 480, 934]) {
    for (const [score, count, speed, gap] of [[0, 2, 370, 700], [5, 3, 415, 600], [10, 3, 460, 520]]) {
      for (let wave = 0; wave < 10; wave++) {
        const y = FLOOR - 35;
        const shots = planVolley({ x, y }, score, wave);
        assert.equal(shots.length, count);
        assert.equal(new Set(shots.map(a => a.x)).size, count);
        assert.equal(shots[0].striped, false);
        assert.equal(shots.at(-1).striped, count === 3 || wave % 2 === 1);
        let previous = -Infinity;
        for (const shot of shots) {
          assert.equal(shot.speed, speed);
          const flight = Math.hypot(shot.x - x, shot.y - y) * 1000 / speed;
          assert.ok(flight > 550);
          const arrival = shot.delay + flight;
          assert.ok(arrival - previous >= gap - 0.001);
          previous = arrival;
        }
      }
    }
  }
});

test("reset clears incoming and pending balls and starts with a fresh wave", () => {
  const image = () => ({
    setVisible(value) { this.visible = value; return this; },
    setTexture() { return this; },
    setPosition(x,y) { this.x = x; this.y = y; return this; },
  });
  const scene = {
    add: { image }, body: { center: { x: 480, y: 537 } },
    combat: { score: 6, trail: { lineStyle() { return this; }, lineBetween() {} } },
  };
  const drill = new ParryDrill(scene);
  drill.reset(0);
  drill.advance(950, 16, 18);
  assert.ok(drill.shots[0].ball.visible);
  assert.ok(Number.isFinite(drill.shots[1].release));
  drill.reset(1000);
  assert.equal(drill.wave, 0);
  assert.ok(drill.shots.every(s => !s.ball.visible && s.release === Infinity));
  assert.equal(drill.advance(1949, 16, 18), undefined);
});

test("course requires a landing on ink and a dash from ink for the final star", () => {
  const sprite = () => ({ setVisible() { return this; }, setAlpha() { return this; } });
  const body = { center: {}, bottom: FLOOR };
  const drawing = { lines: [], cancel() {} };
  const label = { setText() {} };
  const scene = {
    add: { image: (x,y) => ({ ...sprite(), x, y }), graphics: () => ({
      setDepth() { return this; }, clear() {}, fillStyle() {}, fillCircle() {},
    }) },
    body, drawing, grounded: true, combat: {}, counter: label, hint: label, dust: { explode() {} },
  };
  const course = new StarCourse(scene, drawing);
  function arrive(index, dashed = false) {
    const { x, y } = course.sprites[index];
    Object.assign(body, { center: { x,y }, bottom: y+35, left: x-26, right: x+26 });
    scene.dashEnd = dashed ? 1200 : 0;
    course.update(1100);
  }
  course.reset();
  arrive(1);
  assert.equal(course.count, 0);
  arrive(0);
  arrive(1);
  arrive(2);
  assert.equal(course.count, 2);
  drawing.lines.push({ x: 470, y: FLOOR-220, dx: 170, zone: {} });
  arrive(2);
  arrive(3, true);
  assert.equal(course.count, 3);
  drawing.lines.push({ x: 680, y: FLOOR-330, dx: 200, zone: {} });
  arrive(3);
  assert.equal(course.count, 3);
  scene.grounded = false;
  arrive(3, true);
  assert.equal(course.count, 4);
  course.reset();
  assert.equal(course.count, 0);
  assert.equal(drawing.enabled, false);
});

test("airborne targets still get three distinct lanes without point-blank shots", () => {
  for (let x = 26; x <= 934; x += 10) {
    for (let y = 83; y <= 537; y += 10) {
      const shots = planVolley({ x, y }, 10, 0);
      assert.equal(shots.length, 3);
      for (const shot of shots) assert.ok(Math.hypot(shot.x - x, shot.y - y) >= 260);
    }
  }
});
