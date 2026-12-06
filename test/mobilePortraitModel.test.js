import test from "node:test";
import assert from "node:assert/strict";
import { initials } from "../src/mobile/shared/portraitModel.js";

test("initials keep letters and digits, two at most", () => {
  assert.equal(initials("Ad Soyad"), "AD", "same rule as the squad list: the first two letters");
  assert.equal(initials("x"), "X");
  assert.equal(initials(""), "AL");
});
