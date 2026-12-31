import test from "node:test";
import assert from "node:assert/strict";
import { Practice } from "../src/parry.js";
import { classroom } from "../src/bosses/classroom.js";

test("all five moves can open, with fewer pink attacks and more sweeps at lower HP", () => {
  for (const [hp, pink, sweeps] of [[5, 70, 10], [4, 56, 16], [3, 40, 24], [2, 30, 32], [1, 20, 40]]) {
    const counts = { bounce: 0, polygon: 0, rain: 0, aimed: 0, sweep: 0 };
    for (let i = 0; i < 100; i++) {
      const pick = classroom.createAttackPicker(() => (i + 0.5) / 100);
      counts[pick(hp)]++;
    }
    assert.ok(Object.values(counts).every(count => count > 0));
    assert.equal(counts.bounce + counts.polygon, pink);
    assert.equal(counts.sweep, sweeps);
  }
});

test("no repeats across phases and at most three hazards between pink attacks", () => {
  const pick = classroom.createAttackPicker(() => 0.999);
  assert.deepEqual([pick(3), pick(3), pick(3), pick(3)], ["sweep", "aimed", "sweep", "polygon"]);
  assert.deepEqual([pick(2), pick(2), pick(2), pick(2)], ["sweep", "aimed", "sweep", "polygon"]);
  assert.deepEqual([pick(1), pick(1), pick(1), pick(1)], ["sweep", "aimed", "sweep", "polygon"]);
  const pink = classroom.createAttackPicker(() => 0);
  assert.deepEqual([pink(3), pink(2), pink(1)], ["bounce", "polygon", "bounce"]);
});

test("the Professor speeds up and leaves shorter pauses after each return", () => {
  assert.equal(classroom.maxHP, 5);
  for (let hp = classroom.maxHP; hp > 1; hp--) {
    const before = classroom.phase(hp);
    const after = classroom.phase(hp - 1);
    for (const key of ["bounceSpeed", "sweepSpeed", "acceleration"])
      assert.ok(after[key] > before[key]);
    assert.ok(after.shrinkTime < before.shrinkTime);
    for (const key of ["dodge", "hurt", "returned", "beforePolygon"])
      assert.ok(after.recovery[key] < before.recovery[key]);
  }
});

test("scheduleBoss uses remaining HP, respects warnings and stops at victory", () => {
  const health = { hp: 5 };
  const practice = Object.create(Practice.prototype);
  practice.scene = { boss: { attacks: classroom, health } };
  practice.pickAttack = () => "aimed";
  practice.scheduleBoss(1000, "dodge");
  assert.equal(practice.nextShot, 1240);
  health.hp = 1;
  practice.scheduleBoss(1000, "dodge");
  assert.equal(practice.nextShot, 1110);
  practice.pickAttack = () => "bounce";
  practice.scheduleBoss(1000, "returned");
  assert.equal(practice.nextShot, 1340 + classroom.bounce.warning);
  practice.pickAttack = () => "polygon";
  practice.scheduleBoss(1000, "dodge");
  assert.equal(practice.nextShot, 1360);
  practice.scheduleBoss(1000, "hurt");
  assert.equal(practice.nextShot, 1430);
  health.hp = 0;
  practice.pickAttack = () => assert.fail("attack scheduled after victory");
  practice.scheduleBoss(2000, "returned");
});
