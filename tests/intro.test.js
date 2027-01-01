import test from "node:test";
import assert from "node:assert/strict";
import { DuelIntro } from "../src/intro.ts";
import { AttackScheduler } from "../src/combat/attack-scheduler.ts";
import { classroom } from "../src/bosses/classroom.ts";

test("a restarted countdown schedules exactly one opener at GO, even across skipped frames", () => {
  const calls = [], entrances = [];
  const image = {
    setVisible(value) { this.visible = value; return this; },
    setTexture(key) { this.key = key; return this; },
    setAngle() { return this; }, setScale() { return this; },
    setAlpha() { return this; }, setFlipX() { return this; }, setPosition() { return this; },
  };
  const intro = Object.assign(Object.create(DuelIntro.prototype), {
    label: { ...image },
    scene: {
      sprite: { ...image },
      body: { center: { x: 480 }, bottom: 335, setAllowGravity(value) { this.gravity = value; } },
      boss: { enter(progress) { entrances.push(progress); } },
      combat: { scheduler: { start(now) { calls.push(now); } } },
    },
  });
  intro.reset();
  intro.update(100);
  intro.update(600);
  assert.match(intro.scene.sprite.key, /^redraw/);
  intro.update(960);
  assert.equal(intro.scene.body.gravity, true);
  intro.update(4000, false);
  assert.deepEqual(entrances, [0]);
  assert.equal(intro.label.visible, false);
  intro.update(4100, true);
  intro.update(4500, true);
  assert.equal(entrances.at(-1), 0.5);
  intro.update(4900, true);
  assert.equal(intro.label.key, "beat0");
  intro.reset();
  intro.update(5000);
  assert.equal(intro.label.visible, false);
  intro.update(5860);
  intro.update(6500, true);
  intro.update(8859, true);
  assert.equal(intro.label.key, "beat2");
  assert.deepEqual(calls, []);
  intro.update(8860, true);
  assert.equal(intro.label.key, "beat3");
  intro.update(8900);
  intro.update(9300);
  assert.equal(intro.label.visible, false);
  intro.reset();
  intro.update(10000);
  intro.update(11000);
  intro.update(11600, true);
  intro.update(15000, true);
  assert.deepEqual(calls, [8860, 15000]);
  assert.equal(intro.scene.sprite.visible, true);
});

test("opening deadlines give the full warning after the intro", () => {
  for (const move of ["bounce", "dodgeBall", "rain", "aimed", "polygon", "sweep"]) {
    const attacks = { ...classroom, createAttackPicker: () => () => move };
    const scheduler = new AttackScheduler({ boss: { attacks, health: { hp: 5 } } });
    scheduler.start(3000);
    assert.equal(scheduler.nextAttack, move);
    const hand = move === "bounce" || move === "dodgeBall";
    assert.equal(scheduler.nextShot, 3000 + (hand ? 450 + classroom.phase(5).ballWarning : 950));
  }
});
