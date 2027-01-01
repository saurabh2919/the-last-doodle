import test from "node:test";
import assert from "node:assert/strict";
import { levels, selectLevel } from "../src/levels.js";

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
