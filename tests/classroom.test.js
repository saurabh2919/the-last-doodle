import test from "node:test";
import assert from "node:assert/strict";
import { Practice } from "../src/parry.js";
import { classroom } from "../src/bosses/classroom.js";

test("all six moves can open, with fewer pink attacks and more sweeps at lower HP", () => {
  for (const [hp, stars, polygons, sweeps] of [[5, 14, 14, 19], [4, 9, 9, 22], [3, 5, 5, 25], [2, 1, 1.75, 28], [1, 0.25, 0.75, 30]]) {
    const counts = { bounce: 0, polygon: 0, rain: 0, aimed: 0, dodgeBall: 0, sweep: 0 };
    for (let i = 0; i < 400; i++) {
      const pick = classroom.createAttackPicker(() => (i + 0.5) / 400);
      counts[pick(hp)] += 0.25;
    }
    assert.ok(Object.values(counts).every(count => count > 0));
    assert.equal(counts.bounce, stars);
    assert.equal(counts.polygon, polygons);
    assert.equal(counts.sweep, sweeps);
  }
});

test("low HP allows one hazard repeat and limits the wait for a pink target", () => {
  for (const [hp, limit] of [[5, 4], [4, 5], [3, 7], [2, 9], [1, 11]]) {
    const pick = classroom.createAttackPicker(() => 0.999);
    const pattern = hp <= 2 ? ["sweep", "sweep", "dodgeBall"] : ["sweep", "dodgeBall"];
    for (let i = 0; i < limit; i++) assert.equal(pick(hp), pattern[i % pattern.length]);
    assert.equal(pick(hp), "polygon");
  }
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
  practice.pickAttack = () => "dodgeBall";
  practice.scheduleBoss(1000, "dodge");
  assert.equal(practice.nextShot, 1110 + classroom.dodgeBall.warning);
  practice.pickAttack = () => "polygon";
  practice.scheduleBoss(1000, "dodge");
  assert.equal(practice.nextShot, 1360);
  practice.scheduleBoss(1000, "hurt");
  assert.equal(practice.nextShot, 1430);
  health.hp = 0;
  practice.pickAttack = () => assert.fail("attack scheduled after victory");
  practice.scheduleBoss(2000, "returned");
});

test("pink opportunities decrease with boss HP even after repeat and streak rules", () => {
  // Keep one picker alive across turns so this includes forced pink attacks.
  let seed = 24369;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let previousRate = 1;
  for (let hp = classroom.maxHP; hp > 0; hp--) {
    const pick = classroom.createAttackPicker(random);
    let pink = 0, stars = 0;
    const turns = 10000;
    for (let i = 0; i < turns; i++) {
      const move = pick(hp);
      if (move === "bounce") stars++;
      if (move === "bounce" || move === "polygon") pink++;
    }
    const rate = pink / turns;
    assert.ok(rate < previousRate, `Pink rate did not fall at ${hp} HP`);
    const limits = { 5: [0.18, 0.18], 4: [0.14, 0.14], 3: [0.1, 0.1], 2: [0.05, 0.08], 1: [0.03, 0.075] };
    const [starLimit, polygonLimit] = limits[hp];
    assert.ok(stars / turns < starLimit, `Too many stars at ${hp} HP`);
    assert.ok((pink - stars) / turns < polygonLimit, `Too many polygons at ${hp} HP`);
    previousRate = rate;
  }
});
