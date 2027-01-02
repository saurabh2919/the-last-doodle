import test from "node:test";
import assert from "node:assert/strict";
import { levels, selectLevel } from "../src/levels.ts";

test("every menu destination opens its matching level", () => {
  for (const level of Object.values(levels)) {
    const url = new URL(level.href, "https://example.org/game/");
    assert.equal(selectLevel(url.searchParams), level);
    assert.ok(level.layout[0][1] < level.height);
  }
});

test("known arenas win over drills and unknown routes fall back to training", () => {
  const select = query => selectLevel(new URLSearchParams(query));
  assert.equal(select("drill=parry&arena=classroom&preview=damage"), levels.classroom);
  assert.equal(select("arena=unknown&drill=parry"), levels.parry);
  assert.equal(select("arena=constructor"), levels.course);
  assert.equal(select("arena=parry"), levels.course);
});

test("practice keeps its jump distances on the same page and floor as the duel", () => {
  for (const mode of [levels.course, levels.parry]) {
    assert.equal(mode.height, levels.classroom.height);
    assert.deepEqual(mode.layout[0], levels.classroom.layout[0]);
  }
  const floor = levels.course.layout[0][1];
  assert.deepEqual(levels.course.layout.map(([, y]) => floor - y), [0, 110]);
});
