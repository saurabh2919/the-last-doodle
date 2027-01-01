import test from "node:test";
import assert from "node:assert/strict";
import { createPatternPicker } from "../src/attacks/patterns.js";
import { AttackScheduler } from "../src/combat/attack-scheduler.js";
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
  for (const [hp, limit] of [[5, 4], [4, 5], [3, 5], [2, 6], [1, 6]]) {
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

test("schedule uses remaining HP, respects warnings and stops at victory", () => {
  const health = { hp: 5 };
  const scheduler = new AttackScheduler({ boss: { attacks: classroom, health } });
  scheduler.pickAttack = () => "aimed";
  scheduler.schedule(1000, "dodge");
  assert.equal(scheduler.nextShot, 1240);
  health.hp = 1;
  scheduler.schedule(1000, "dodge");
  assert.equal(scheduler.nextShot, 1110);
  scheduler.pickAttack = () => "bounce";
  scheduler.schedule(1000, "returned");
  assert.equal(scheduler.nextShot, 1340 + classroom.bounce.warning);
  scheduler.pickAttack = () => "dodgeBall";
  scheduler.schedule(1000, "dodge");
  assert.equal(scheduler.nextShot, 1110 + classroom.dodgeBall.warning);
  scheduler.pickAttack = () => "polygon";
  scheduler.schedule(1000, "dodge");
  assert.equal(scheduler.nextShot, 1360);
  scheduler.schedule(1000, "hurt");
  assert.equal(scheduler.nextShot, 1430);
  health.hp = 0;
  scheduler.pickAttack = () => assert.fail("attack scheduled after victory");
  scheduler.schedule(2000, "returned");
});

test("another boss can set its own HP, repeat rules, counters and combo timing", () => {
  const pick = createPatternPicker({
    weights: hp => hp === 9 ? { rain: 80, bounce: 10, pearl: 10 } : { sweep: 90, pearl: 10 },
    counters: ["bounce", "pearl"],
    rules: () => ({
      maxHazards: 2, maxRepeat: 2,
      combo: { minHazards: 2, chance: 1, launchAfter: { rain: 710 } },
    }),
  }, () => 0);
  assert.equal(pick.followUp(9, pick(9)), null);
  assert.equal(pick.followUp(9, pick(9)).delay, 710);
  assert.deepEqual([pick(8), pick(8), pick(8)], ["sweep", "sweep", "pearl"]);
});

test("only rain and sweep can lead a star, with overlap reserved for the finale", () => {
  for (const hp of [5, 4, 3, 2, 1]) {
    const pick = classroom.createAttackPicker(() => 0.2);
    for (let i = 1; i <= 4; i++) {
      pick(hp);
      assert.equal(pick.followUp(hp, "aimed"), null);
      if (i < 3 || (hp === 1 && i === 3)) assert.equal(pick.followUp(hp, "rain"), null);
    }
    const follow = pick.followUp(hp, "sweep");
    if (hp > 3) assert.equal(follow, null);
    else {
      assert.equal(!!follow.overlap, hp === 1);
      assert.equal(follow.delay, hp === 1 ? 780 : 1240);
    }
  }
});

test("an entire duel has bounded waits and more paired counters at one HP", () => {
  let seed = 73;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pairs = [0, 0, 0, 0, 0, 0];
  for (let run = 0; run < 1000; run++) {
    const pick = classroom.createAttackPicker(random);
    for (let hp = 5; hp > 0; hp--) {
      let count = 0;
      while (true) {
        const move = (count && pick.afterDodge(hp)) || pick(hp);
        if (move === "bounce" || move === "polygon") break;
        assert.ok(++count <= [0, 6, 6, 5, 5, 4][hp]);
        if (pick.followUp(hp, move)) {
          pairs[hp]++;
          break;
        }
      }
    }
  }
  assert.equal(pairs[4] + pairs[5], 0);
  assert.ok(pairs[3] > 200 && pairs[2] > 400 && pairs[1] > pairs[2]);
});

test("a dodge can chain into a full ruler warning but never a third attack", () => {
  const pick = classroom.createAttackPicker(() => 0.32);
  const scheduler = new AttackScheduler({ boss: { attacks: classroom, health: { hp: 1 } } });
  scheduler.pickAttack = pick;
  assert.equal(pick(1), "aimed");
  assert.equal(pick(1), "aimed");
  pick(1);
  assert.equal(pick(1), "aimed");
  scheduler.schedule(1000, "dodge");
  assert.equal(scheduler.nextAttack, "sweep");
  assert.equal(scheduler.nextShot, 1000);
  assert.equal(pick.followUp(1, "sweep"), null);
  assert.equal(pick.afterDodge(1), null);
});

test("a rain follow-up keeps its gap aim and schedules only one live star", () => {
  for (const hp of [3, 1]) {
    const boss = { health: { hp }, sprite: { x: 610 }, attacks: classroom, windUp() {} };
    const target = { x: 934 };
    const rain = {
      safeX: 560, release: 1000,
      start() { this.active = true; },
      advance() { return null; },
    };
    const launches = [];
    const rolls = hp === 1 ? [0.33, 0.54, 0.33, 0.15, 0] : [0.33, 0.54, 0.15, 0];
    const pick = classroom.createAttackPicker(() => rolls.shift());
    while (rolls.length > 2) pick(hp);
    const shot = {
      ball: { visible: false }, feedback: { setText() {} },
      attack: { launch(shot, aim) { launches.push(aim.x); shot.ball.visible = true; } },
    };
    const scheduler = new AttackScheduler({ boss }, shot, { rain });
    scheduler.pickAttack = pick;
    scheduler.nextAttack = pick(hp);
    scheduler.nextShot = 0;
    scheduler.advance(0, 16, target, 29);
    const launch = hp === 1 ? 1260 : 1620;
    scheduler.advance(launch - 300, 16, target, 29);
    assert.deepEqual(launches, []);
    target.x = 650;
    scheduler.advance(launch, 16, target, 29);
    assert.equal(launches.length, hp === 1 ? 1 : 0);
    rain.active = false;
    scheduler.advance(launch + 16, 16, target, 29);
    assert.deepEqual(launches, [560]);
    assert.equal(scheduler.wave, null);
    assert.equal(scheduler.followUp, null);
  }
});

test("early warnings shorten for all moves while the last two phases keep their timings", () => {
  for (const [hp, rain, sweep, needles, polygon, hand] of [
    [5, 980, 810, 850, 330, 450],
    [4, 830, 740, 620, 330, 450],
    [3, 710, 680, 400, 330, 450],
    [2, 660, 650, 350, 360, 500],
    [1, 590, 570, 280, 360, 500],
  ]) {
    const phase = classroom.phase(hp);
    assert.deepEqual([phase.rainWarning, phase.sweepWarning, phase.aimedWarning, phase.polygonWarning],
      [rain, sweep, needles, polygon]);
    const scheduler = new AttackScheduler({ boss: { attacks: classroom, health: { hp } } });
    for (const name of ["bounce", "dodgeBall"]) {
      scheduler.pickAttack = () => name;
      scheduler.schedule(1000, "dodge");
      assert.equal(scheduler.nextShot, 1000 + phase.recovery.dodge + hand);
    }
  }
});

test("a returned shot schedules no attack in damage preview or after victory", () => {
  for (const [hp, previewHit] of [[4, true], [0, false]]) {
    const scene = { boss: { health: { hp }, attacks: classroom }, previewHit };
    const scheduler = new AttackScheduler(scene);
    scheduler.schedule(1000, "returned");
    assert.equal(scheduler.nextShot, Infinity);
    assert.equal(scheduler.nextAttack, null);
  }
});

test("an interrupted pair keeps the promised star and retry clears the warning", () => {
  const boss = { attacks: classroom, health: { hp: 1 }, windUp() {} };
  const scheduler = new AttackScheduler({ boss });
  let cleared = 0;
  scheduler.followUp = { deadline: 1500 };
  scheduler.wave = { reset() { cleared++; } };
  scheduler.side = -1;
  scheduler.interrupt(1000, true);
  assert.equal(cleared, 1);
  assert.equal(scheduler.nextAttack, "bounce");
  assert.equal(scheduler.nextShot, 1000 + classroom.phase(1).recovery.hurt + classroom.bounce.warning);
  assert.equal(scheduler.followUp, null);
  assert.equal(scheduler.side, 0);
  scheduler.reset();
  assert.equal(scheduler.nextShot, Infinity);
  assert.equal(scheduler.nextAttack, null);
  assert.equal(scheduler.wave, null);
});
