import test from "node:test";
import assert from "node:assert/strict";
import { drawEdgeArrows } from "../src/attacks/arrows.ts";
import { AimedShot } from "../src/attacks/aimed.ts";
import { BouncingShot, BouncingVolley } from "../src/attacks/bounce.ts";
import { LaneRain } from "../src/attacks/rain.ts";
import { GroundSweep } from "../src/attacks/sweep.ts";
import { classroom } from "../src/bosses/classroom.ts";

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
    body: { center: { x: 100, y: 537 } },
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
    assert.equal(rain.release, 710);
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
  assert.deepEqual(sweep.advance(sweep.release, 0), { x: 140, y: 537 });
  sweep.hit = true;
  assert.equal(sweep.advance(sweep.release + 16, 16), null);
});

test("three arrows point inward only at the entry edge", () => {
  for (const direction of [-1, 1]) {
    const tips = new Set();
    drawEdgeArrows({
      lineStyle() { return this; },
      lineBetween(x, y, end, bottom) {
        if (bottom === 547) {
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
  assert.equal(shot.release, 500);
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
    if (contact) nearest = Math.min(nearest, Math.hypot(contact.x - 100, contact.y - 537));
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
  assert.deepEqual(volley.shots.map(s => s.release), [400, 450, 500]);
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
    [5, 850, 100, 665], [4, 620, 75, 735], [3, 400, 50, 820], [2, 350, 35, 930], [1, 280, 25, 1020],
  ]) {
    s.boss.health.hp = hp;
    volley.start(1000, 100);
    assert.equal(volley.speed, speed);
    assert.deepEqual(volley.shots.map(shot => shot.release - 1000),
      [warning, warning + gap, warning + 2 * gap]);
    volley.reset();
  }
});

test("classroom rain keeps its fall distance and hits a released roof before the player", () => {
  const s = scene();
  const rain = new LaneRain(s, 18);
  s.drawing = { blocks: (drop, radius) => Math.abs(drop.y - 445) <= radius };
  rain.start(0, 26);
  assert.equal(rain.drops[0].y, 216);
  for (let t = rain.release; t <= rain.release + 600; t += 16)
    rain.advance(t, 16);
  assert.equal(rain.active, false);
});

test("a late dash clears the low-HP volley at the center and both walls", () => {
  for (const x of [26, 480, 934]) {
    const s = scene();
    s.boss.attacks = classroom;
    s.boss.health.hp = 1;
    s.boss.sprite.x = 620;
    s.boss.shotOrigin = side => ({ x: 620 + side * 68, y: 147 });
    s.body.center.x = x;
    s.drawing = { blocks: () => false };
    s.dust = { explode() {} };
    const volley = new AimedShot(s);
    volley.start(0, x);
    for (let t = 0; volley.active && t < 2000; t += 16) {
      const moving = Math.max(0, t - 220);
      const travel = Math.min(145, moving) * 0.81 + Math.max(0, moving - 145) * 0.31;
      s.body.center.x = x + (x < 480 ? travel : -travel);
      const contact = volley.advance(t, 16);
      if (contact) assert.ok(Math.hypot(contact.x - s.body.center.x, contact.y - 537) > 29 + volley.radius);
    }
    assert.equal(volley.active, false);
  }
});

test("only blue shots fire in staggered parallel lanes from the chosen hand", () => {
  const s = scene();
  s.boss.attacks = classroom;
  const volley = new BouncingVolley(s, 18);
  const pink = new BouncingShot(s.boss, 18);
  const shot = { ball: image(), feedback: { setText() {} } };
  for (const [hp, speed] of [[5, 460], [4, 490], [3, 540], [2, 585], [1, 640]]) {
    s.boss.health.hp = hp;
    pink.launch(shot, { x: 480 }, 1);
    assert.equal(shot.ball.texture, "pinkStar");
    assert.equal(pink.speed, speed);
    for (const side of [-1, 1]) {
      volley.start(0, 400 + side * 220, side);
      assert.equal(volley.count, hp <= 2 ? 4 : 3);
      assert.equal(volley.speed, speed);
      const first = volley.shots[0];
      const vx = first.vx;
      s.body.center.x = 400 - side * 300;
      for (let t = 0; t <= 650; t += 10) {
        volley.advance(t, 10);
        assert.equal(volley.shots.filter(a => a.ball.visible).length,
          Math.min(volley.count, 1 + Math.floor(t / 100)));
        if (t % 100 === 0 && t / 100 < volley.count) {
          const { ball } = volley.shots[t / 100];
          assert.deepEqual([ball.x, ball.y, ball.texture], [400 + side * 25, 135, "blueCross"]);
        }
      }
      for (const a of volley.shots.slice(0, volley.count)) {
        assert.equal(a.vx, vx);
        const lane = a.ball.x - a.distance * vx - volley.origin.x;
        assert.ok(Math.abs(lane - a.offset) < 0.001);
      }
      for (let t = 660; t < 4000 && volley.active; t += 10) volley.advance(t, 10);
      assert.ok(volley.shots.slice(0, volley.count).every(a => a.flight.bounced));
      assert.ok(!volley.active && volley.shots.every(a => !a.ball.visible));
    }
  }
});

test("blue volley catches a short sidestep and can be reset mid-launch", () => {
  const s = scene();
  s.boss.attacks = classroom;
  s.boss.health.hp = 1;
  const volley = new BouncingVolley(s, 18);
  volley.start(0, 480, 1);
  volley.advance(110, 10);
  volley.reset();
  assert.ok(!volley.active && volley.shots.every(a => !a.ball.visible));
  for (const x of [400, 560]) {
    volley.start(0, 480, 1);
    s.body.center.x = x;
    let closest = Infinity;
    for (let t = 0; volley.active && t < 3000; t += 10) {
      const ball = volley.advance(t, 10);
      if (ball) closest = Math.min(closest, Math.hypot(ball.x - x, ball.y - 537));
    }
    assert.ok(closest < 29 + volley.radius);
  }
});
