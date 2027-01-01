import test from "node:test";
import assert from "node:assert/strict";
import { readSettings, saveSettings } from "../src/settings.ts";

test("display options default to on and remember independent choices", t => {
  const storage = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
  const mock = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: mock });
  assert.deepEqual(readSettings(), { fps: true, hints: true });
  assert.equal(saveSettings({ fps: false, hints: true }), true);
  assert.deepEqual(readSettings(), { fps: false, hints: true });
  mock.getItem = () => "invalid JSON";
  assert.deepEqual(readSettings(), { fps: true, hints: true });
  mock.setItem = () => { throw new Error("Storage unavailable"); };
  assert.equal(saveSettings({ fps: false }), false);
});
