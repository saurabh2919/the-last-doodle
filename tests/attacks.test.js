import test from "node:test";
import assert from "node:assert/strict";
import { drawEdgeArrows } from "../src/attacks/arrows.js";
import { AimedShot } from "../src/attacks/aimed.js";
import { BouncingShot } from "../src/attacks/bounce.js";
import { LaneRain } from "../src/attacks/rain.js";
import { GroundSweep } from "../src/attacks/sweep.js";
import { classroom } from "../src/bosses/classroom.js";

// Stand in for the handful of Phaser methods these mechanics use.
function image(x, y, texture) {
  return {
    x, y, texture, displayWidth: 120, displayHeight: 36,
    setRotation(angle) { this.rotation = angle; return this; },
    setOrigin() { return this; },
    setAlpha() { return this; },
    setPosition(x, y) { this.x = x; this.y = y; return this; },
    setTexture(key) { this.texture = key; return this; },
    setVisible(value) { this.visible = value; return this; },
  };
}

function scene() {
  const attacks = {
    ...classroom,
    phase: hp => {
      assert.equal(hp, 7);
      return { ...classroom.phase(3), bounceSpeed: 425 };
    },
    aimed: { ...classroom.aimed, offsets: [0] },
    bounce: { ...classroom.bounce, texture: "inkBall" },
    rain: { ...classroom.rain, texture: "inkDrop" },
    sweep: { ...classroom.sweep, texture: "tentacle" },
  };
  return {
    boss: {
      health: { hp: 7 }, sprite: { x: 400 }, attacks,
      shotOrigin: side => ({ x: 400 + side * 25, y: 135 }),
      windUp() {},
    },
    body: { center: { x: 100, y: 437 } },
    add: { image, graphics: () => ({
      ...image(), setDepth() { return this; }, clear() {},
      strokeCircle() {}, lineStyle() { return this; }, lineBetween() { return this; },
      fillStyle() { return this; }, fillTriangle() {},
    }) },
  };
}

test("bounce uses the boss's origin, texture and speed, then skips once", () => {
  const attack = new BouncingShot(scene().boss, 18);
  const shot = { ball: image(), feedback: { setText() {} } };
  attack.launch(shot, { x: 120 }, -1);
  assert.equal(shot.ball.texture, "inkBall");
  assert.deepEqual([shot.ball.x, shot.ball.y, attack.speed], [375, 135, 425]);
  for (let i = 0; i < 100 && !attack.bounced; i++) attack.advance(shot, 16);
  assert.ok(attack.bounced && shot.vy < 0);
});

test("rain keeps two lanes open and reuses its drops after reset", () => {
  const rain = new LaneRain(scene(), 18);
  const first = rain.drops[0];
  for (const x of [26, 934]) {
    rain.start(0, x);
    assert.equal(rain.release, 780);
    assert.ok(rain.drops.every(d => d.texture === "inkDrop"));
    assert.deepEqual(rain.drops.filter(d => !d.visible).map(d => d.x),
      [rain.safeX - 40, rain.safeX + 40]);
    assert.equal(first, rain.drops[0]);
    rain.reset();
    assert.ok(rain.drops.every(d => !d.visible));
  }
});

test("sweep uses the displayed texture bounds and stops reporting contact after a hit", () => {
  const sweep = new GroundSweep(scene());
  sweep.start(0, 100);
  assert.equal(sweep.sprite.texture, "tentacle");
  assert.equal(sweep.sprite.x, 1020);
  assert.equal(sweep.advance(200, 16), null);
  sweep.sprite.x = 200;
  assert.deepEqual(sweep.advance(sweep.release, 0), { x: 140, y: 437 });
  sweep.hit = true;
  assert.equal(sweep.advance(sweep.release + 16, 16), null);
});

test("three arrows point inward only at the entry edge", () => {
  for (const direction of [-1, 1]) {
    const tips = new Set();
    drawEdgeArrows({
      lineStyle() { return this; },
      lineBetween(x, y, end, bottom) {
        if (bottom === 447) {
          assert.equal(Math.sign(end - x), direction);
          assert.ok(direction > 0 ? end < 120 : end > 840);
          tips.add(end);
        }
        return this;
      },
    }, direction, 1, 2);
    assert.equal(tips.size, 3);
  }
});

test("aimed shot locks the path before release and samples thin shields on long frames", () => {
  const s = scene();
  const shot = new AimedShot(s);
  shot.start(100, 100);
  assert.equal(shot.release, 550);
  const angle = shot.shots[0].sprite.rotation;
  s.body.center.x = 880;
  s.boss.sprite.x = 720;
  assert.equal(shot.advance(shot.release - 1, 16), null);
  assert.equal(shot.shots[0].sprite.x, 375);
  const samples = [];
  s.drawing = { blocks(point) {
    const d = Math.hypot(point.x - 375, point.y - 135);
    samples.push(d);
    return Math.abs(d - 17) <= 3;
  } };
  assert.equal(shot.advance(shot.release + 50, 50), null);
  assert.equal(shot.shots[0].sprite.rotation, angle);
  assert.ok(samples.length >= 3);
  assert.ok(shot.shots[0].sprite.x < 375);
  assert.ok(!shot.active && !shot.shots[0].sprite.visible);
  shot.start(1000, 880);
  assert.ok(shot.guide.visible && shot.vx > 0);
});

test("an unblocked aimed shot passes the locked position and ends at the floor", () => {
  const s = scene();
  s.drawing = { blocks: () => false };
  let bursts = 0;
  s.dust = { explode: () => bursts++ };
  const shot = new AimedShot(s);
  shot.start(0, 100);
  let nearest = Infinity;
  for (let t = shot.release; shot.active && t < 3000; t += 16) {
    const contact = shot.advance(t, 16);
    if (contact) nearest = Math.min(nearest, Math.hypot(contact.x - 100, contact.y - 437));
  }
  assert.ok(nearest < 1);
  assert.equal(bursts, 1);
  assert.equal(shot.active, false);
});

test("a bounced star retires only after passing the player beyond parry range", () => {
  const attack = new BouncingShot(scene().boss, 18);
  const shot = { ball: image(400, 300), vx: 1, vy: 0 };
  const player = { x: 530, y: 300 };
  attack.speed = 400;
  attack.bounced = true;
  assert.equal(attack.advance(shot, 0, player), false);
  shot.ball.x = 600;
  assert.equal(attack.advance(shot, 0, player), false);
  shot.ball.x = 655;
  assert.equal(attack.advance(shot, 0, player), true);
  attack.bounced = false;
  assert.equal(attack.advance(shot, 0, player), false);
});

test("three parallel needles lock together, launch in sequence and block independently", () => {
  const s = scene();
  s.boss.attacks.aimed = classroom.aimed;
  const volley = new AimedShot(s);
  volley.start(0, 100);
  const [first, second, third] = volley.shots;
  assert.deepEqual(volley.shots.map(s => s.release), [450, 500, 550]);
  for (const { sprite } of [second, third]) {
    assert.equal(sprite.rotation, first.sprite.rotation);
    assert.ok(Math.abs(Math.hypot(sprite.x - first.sprite.x, sprite.y - first.sprite.y) - 36) < 0.01);
  }
  s.drawing = { blocks: () => true };
  volley.advance(first.release + 16, 16);
  assert.deepEqual(volley.shots.map(s => s.sprite.visible), [false, true, true]);
  volley.advance(second.release + 16, 16);
  assert.deepEqual(volley.shots.map(s => s.sprite.visible), [false, false, true]);
  volley.advance(third.release + 16, 16);
  assert.equal(volley.active, false);
  volley.start(1200, 500);
  assert.ok(volley.shots.every(s => s.sprite.visible));
  volley.reset();
  assert.ok(volley.shots.every(s => !s.sprite.visible));
});

test("lower HP shortens the warning and launch intervals and increases flight speed", () => {
  const s = scene();
  s.boss.attacks = classroom;
  const volley = new AimedShot(s);
  for (const [hp, warning, gap, speed] of [
    [5, 950, 100, 540], [4, 700, 75, 600], [3, 450, 50, 660], [2, 350, 35, 755], [1, 280, 25, 840],
  ]) {
    s.boss.health.hp = hp;
    volley.start(1000, 100);
    assert.equal(volley.speed, speed);
    assert.deepEqual(volley.shots.map(shot => shot.release - 1000),
      [warning, warning + gap, warning + 2 * gap]);
    volley.reset();
  }
});
