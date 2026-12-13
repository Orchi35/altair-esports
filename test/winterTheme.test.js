import { test } from "node:test";
import assert from "node:assert/strict";
import { isWinterTheme } from "../src/utils/winterTheme.js";

test("New Year artwork switches at midnight in Istanbul", () => {
  for (const [instant, active] of [
    ["2026-11-30T20:59:59Z", false], ["2026-11-30T21:00:00Z", true],
    ["2027-01-07T20:59:59Z", true], ["2027-01-07T21:00:00Z", false],
  ]) assert.equal(isWinterTheme(new Date(instant)), active);
});
