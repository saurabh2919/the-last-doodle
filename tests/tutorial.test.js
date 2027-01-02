import test from "node:test";
import assert from "node:assert/strict";
import { lessonPassed } from "../src/tutorial/tutorial.ts";
import { FLOOR } from "../src/shared/constants/arena.ts";

test("the movement stars require the right height and an active dash at the last star", () => {
  const center = { x: 290, y: FLOOR - 35 };
  const player = { body: { center }, grounded: true, dashEnd: 1000 };
  assert.ok(lessonPassed("move", player, 500));
  center.x = 430;
  assert.equal(lessonPassed("jump", player, 500), false);
  center.y -= 130;
  assert.ok(lessonPassed("jump", player, 500));
  center.x = 630;
  assert.equal(lessonPassed("dash", player, 500), false);
  center.y = FLOOR - 35;
  assert.ok(lessonPassed("dash", player, 999));
  assert.equal(lessonPassed("dash", player, 1000), false);
});

test("a missed parry, broken shield or dodge cannot substitute for the requested action", () => {
  const player = { body: { center: {} } };
  for (const [lesson, required] of [["parry", "parried"], ["dodge", "dodged"], ["shield", "blocked"]]) {
    for (const outcome of [undefined, "hit", "dodged", "blocked", "parried"])
      assert.equal(lessonPassed(lesson, player, 0, outcome), outcome === required);
  }
});

test("the last lesson requires landing on a live platform drawn in either direction", () => {
  const body = { center: {}, bottom: FLOOR, left: 460, right: 512 };
  const lines = [{ x: 565, y: FLOOR - 108, dx: -160, zone: {} }];
  const player = { body, grounded: true, drawing: { lines } };
  assert.equal(lessonPassed("platform", player, 0), false);
  body.bottom = lines[0].y;
  player.grounded = false;
  assert.equal(lessonPassed("platform", player, 0), false);
  player.grounded = true;
  assert.ok(lessonPassed("platform", player, 0));
  lines[0].x = 405;
  lines[0].dx = 160;
  assert.ok(lessonPassed("platform", player, 0));
  lines.pop();
  assert.equal(lessonPassed("platform", player, 0), false);
});
