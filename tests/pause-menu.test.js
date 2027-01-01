import test from "node:test";
import assert from "node:assert/strict";
import { setupPauseMenu } from "../src/pause-menu.js";

test("repeated practice pauses exclude only the time spent in the menu", t => {
  const resume = {}, change = {}, pause = { blur() {} };
  const menu = {
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector(id) { return id === "#resume" ? resume : change; },
  };
  const elements = {
    "#pause": pause, "#pause-menu": menu,
    "#course": { href: "./play.html", textContent: "Star course" },
    "#current-mode": {},
  };
  let keydown;
  globalThis.document = {
    querySelector: id => elements[id],
    addEventListener(type, listener) { keydown = listener; },
  };
  t.after(() => delete globalThis.document);
  const scene = {
    pausedMs: 0, time: { now: 200 }, game: { loop: { now: 3500 } },
    events: { once() {} },
    sys: { pause() {}, resume() {} },
    drawing: { cancel: t.mock.fn() },
  };
  setupPauseMenu(scene, true);
  assert.equal(change.href, "./play.html");
  pause.onclick();
  assert.equal(scene.drawing.cancel.mock.callCount(), 1);
  resume.onclick();
  assert.equal(scene.pausedMs, 3300);
  scene.time.now = 3800;
  scene.game.loop.now = 4300;
  const escape = { key: "Escape", preventDefault() {} };
  keydown(escape);
  keydown({ ...escape, repeat: true });
  assert.equal(menu.open, true);
  keydown(escape);
  assert.equal(scene.pausedMs, 3800);
  assert.equal(menu.open, false);
});
