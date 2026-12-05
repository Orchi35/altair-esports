import test from "node:test";
import assert from "node:assert/strict";
import { isKeyboardOpen } from "../src/mobile/shell/keyboard.js";

test("keyboard is open when the visual viewport shrinks by more than 150px", () => {
  assert.equal(isKeyboardOpen(500, 844), true);
  assert.equal(isKeyboardOpen(800, 844), false);
  assert.equal(isKeyboardOpen(844, 844), false);
});
