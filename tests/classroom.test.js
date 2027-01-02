import test from "node:test";
import assert from "node:assert/strict";
import { createPatternPicker } from "../src/attacks/patterns.ts";
import { AttackScheduler } from "../src/combat/attack-scheduler.ts";
import { classroom } from "../src/bosses/classroom.ts";

test("all six moves can open, with fewer pink attacks and more sweeps at lower HP", () => {
  for (const [hp, stars, polygons, sweeps] of [[5, 14, 14, 19], [4, 9, 9, 22], [3, 3, 5, 25], [2, 0.6, 1.75, 28], [1, 0.1, 0.75, 30]]) {
    const counts = { bounce: 0, polygon: 0, rain: 0, aimed: 0, dodgeBall: 0, sweep: 0 };
    for (let i = 0; i < 2000; i++) {
      const pick = classroom.createAttackPicker(() => (i + 0.5) / 2000);
      counts[pick(hp)]++;
    }
    assert.ok(Object.values(counts).every(count => count > 0));
    assert.equal(counts.bounce / 20, stars);
    assert.equal(counts.polygon / 20, polygons);
    assert.equal(counts.sweep / 20, sweeps);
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

test("rain, needles and sweep can lead a star at low HP, with overlap reserved for the finale", () => {
  for (const hp of [5, 4, 3, 2, 1]) {
    const pick = classroom.createAttackPicker(() => 0.2);
    for (let i = 1; i <= 4; i++) {
      pick(hp);
      assert.equal(pick.followUp(hp, "dodgeBall"), null);
      if (i < 3 || (hp === 1 && i === 3)) assert.equal(pick.followUp(hp, "rain"), null);
    }
    const follow = pick.followUp(hp, "sweep");
    if (hp > 2) assert.equal(follow, null);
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
        const move = pick(hp);
        if (move === "bounce" || move === "polygon") break;
        const sweep = pick.sweepDelay(hp, move);
        if (hp > 2) assert.equal(sweep, null);
        assert.ok(++count <= [0, 6, 6, 5, 5, 4][hp]);
        if (pick.followUp(hp, move)) {
          assert.equal(sweep, null);
          pairs[hp]++;
          break;
        }
      }
    }
  }
  assert.equal(pairs[3] + pairs[4] + pairs[5], 0);
  assert.ok(pairs[2] > 300 && pairs[1] > pairs[2]);
});

test("paired sweeps respect HP, chance, a solo turn and the guaranteed counter", () => {
  for (const [hp, chance] of [[5, 0], [4, 0], [3, 0], [2, 0.43], [1, 0.6]]) {
    for (const [lead, roll] of [["rain", hp === 5 ? 0.35 : 0.2], ["aimed", hp === 5 ? 0.5 : 0.39], ["dodgeBall", 0.66]]) {
      for (const chanceRoll of [0, chance]) {
        const rolls = [roll, chanceRoll];
        const pick = classroom.createAttackPicker(() => rolls.shift() ?? 0);
        assert.equal(pick(hp), lead);
        const delay = pick.sweepDelay(hp, lead);
        assert.equal(delay !== null, chanceRoll < chance);
        if (delay === null) continue;
        assert.equal(pick.followUp(hp, "sweep"), null);
        pick(hp);
        assert.equal(pick.sweepDelay(hp, lead), null);
      }
    }
  }
});

test("three pairs and three solo turns fill exactly six hazard turns", () => {
  for (const hp of [2, 1]) {
    const rolls = [0.6, 0, 0.15, 0.6, 0, 0.15, 0.6, 0, 0.15, 0.99];
    const pick = classroom.createAttackPicker(() => rolls.shift());
    for (let i = 0; i < 3; i++) {
      assert.equal(pick(hp), "dodgeBall");
      assert.ok(pick.sweepDelay(hp, "dodgeBall") > 0);
      assert.equal(pick(hp), "rain");
      assert.equal(pick.sweepDelay(hp, "rain"), null);
      assert.equal(pick.followUp(hp, "rain"), null);
    }
    assert.equal(pick(hp), "polygon");
  }
});

test("needles can cue a star when the ruler was not selected", () => {
  for (const hp of [2, 1]) {
    const rolls = [0.35, 0.55, 0.15, 0.35, 0.9, 0];
    const pick = classroom.createAttackPicker(() => rolls.shift());
    for (let i = 0; i < 3; i++) pick(hp);
    assert.equal(pick(hp), "aimed");
    assert.equal(pick.sweepDelay(hp, "aimed"), null);
    assert.equal(pick.followUp(hp, "aimed").delay, hp === 2 ? 780 : 600);
  }
});

test("a paired ruler keeps its full warning even when the needles clear early", () => {
  const boss = { attacks: classroom, health: { hp: 1 }, windUp() {} };
  const aimed = {
    start() { this.active = true; this.release = 280; },
    advance() { return null; }, reset() { this.active = false; },
  };
  const sweep = {
    start(now) { this.active = true; this.release = now + classroom.phase(1).sweepWarning; },
    advance() { return null; }, reset() { this.active = false; },
  };
  const shot = { ball: { visible: false }, feedback: { setText() {} } };
  const scheduler = new AttackScheduler({ boss }, shot, { aimed, sweep });
  scheduler.pickAttack = classroom.createAttackPicker(() => 0.32);
  scheduler.nextAttack = scheduler.pickAttack(1);
  scheduler.nextShot = 0;
  const step = now => scheduler.advance(now, 16, { x: 30 }, 29);
  step(0);
  step(279);
  assert.equal(scheduler.sweepAt, 280);
  assert.ok(!sweep.active);
  step(280);
  assert.equal(sweep.release, 810);
  aimed.reset();
  step(400);
  assert.equal(scheduler.wave, null);
  assert.ok(sweep.active);
  assert.equal(scheduler.nextShot, 0);
  scheduler.reset();
  assert.equal(scheduler.sweepAt, null);
  assert.ok(!sweep.active);
});

test("a rain follow-up keeps its gap aim and schedules only one live star", () => {
  for (const hp of [2, 1]) {
    const boss = { health: { hp }, sprite: { x: 610 }, attacks: classroom, windUp() {} };
    const target = { x: 934 };
    const rain = {
      safeX: 560, release: 1000,
      start() { this.active = true; },
      advance() { return null; },
    };
    const launches = [];
    const rolls = hp === 1 ? [0.33, 0.54, 0.33, 0.15, 0.9, 0] : [0.33, 0.54, 0.15, 0.9, 0];
    const pick = classroom.createAttackPicker(() => rolls.shift());
    while (rolls.length > 3) pick(hp);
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

test("each classroom phase uses its configured warning times", () => {
  for (const [hp, rain, sweep, needles, polygon, hand] of [
    [5, 980, 770, 850, 330, 450],
    [4, 830, 700, 620, 330, 450],
    [3, 710, 640, 400, 330, 450],
    [2, 660, 610, 350, 360, 500],
    [1, 590, 530, 280, 360, 500],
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
