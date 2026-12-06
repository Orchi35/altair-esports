import test from "node:test";
import assert from "node:assert/strict";
import { initials, mostAppearances } from "../src/mobile/shared/portraitModel.js";

test("most appearances takes the first of a tie and needs a real number", () => {
  assert.equal(mostAppearances([{ id:"1", apps:5 }, { id:"2", apps:9 }, { id:"3", apps:9 }]).id, "2");
  assert.equal(mostAppearances([{ id:"1" }]), null);
  assert.equal(mostAppearances([{ id:"1", apps:0 }]), null);
  assert.equal(mostAppearances([]), null);
});

test("initials keep letters and digits, two at most", () => {
  assert.equal(initials("Ad Soyad"), "AD", "same rule as the squad list: the first two letters");
  assert.equal(initials("x"), "X");
  assert.equal(initials(""), "AL");
});
