import test from "node:test";
import assert from "node:assert/strict";
import {
  dailyHeroImage,
  initials,
  istanbulDateKey,
  mostAppearances,
  pickDailyHeroId,
  portraitPlayers,
} from "../src/mobile/shared/portraitModel.js";

test("the hero day follows the Istanbul calendar, not UTC", () => {
  assert.equal(istanbulDateKey(Date.parse("2026-12-06T22:30:00Z")), "2026-12-07");
  assert.equal(istanbulDateKey(Date.parse("2026-12-06T20:59:00Z")), "2026-12-06");
});

test("the daily pick is stable for a day and varies across a month", () => {
  const ids = ["a", "b", "c"];
  const first = pickDailyHeroId("2026-12-07", ids);
  assert.equal(pickDailyHeroId("2026-12-07", ids), first);
  assert.ok(ids.includes(first));
  const picked = new Set();
  for (let day = 1; day <= 31; day += 1) picked.add(pickDailyHeroId(`2026-12-${String(day).padStart(2, "0")}`, ids));
  assert.ok(picked.size > 1, "more than one player across December");
  assert.equal(pickDailyHeroId("2026-12-07", []), null);
});

test("the daily hero image is a 720 VPG portrait", () => {
  const image = dailyHeroImage(Date.parse("2026-12-07T10:00:00Z"));
  assert.match(image.src, /^\/players\/vpg\/\d+-720\.webp$/);
  assert.ok(image.id);
  assert.ok(image.objectPosition);
});

test("most appearances takes the first of a tie and needs a real number", () => {
  assert.equal(mostAppearances([{ id:"1", apps:5 }, { id:"2", apps:9 }, { id:"3", apps:9 }]).id, "2");
  assert.equal(mostAppearances([{ id:"1" }]), null);
  assert.equal(mostAppearances([{ id:"1", apps:0 }]), null);
  assert.equal(mostAppearances([]), null);
});

test("portrait players keep only mapped art, goalkeepers before forwards", () => {
  const players = [
    { id:"868786", name:"Xwrdodo", position:"ST" },
    { id:"999999", name:"Yok", position:"CM" },
    { id:"893787", name:"mcb06099", position:"GK" },
  ];
  assert.deepEqual(portraitPlayers(players, "vpg", "tr").map((player) => player.id), ["893787", "868786"]);
  assert.deepEqual(portraitPlayers([], "vpg", "tr"), []);
});

test("initials keep letters and digits, two at most", () => {
  assert.equal(initials("Ad Soyad"), "AD", "same rule as the squad list: the first two letters");
  assert.equal(initials("x"), "X");
  assert.equal(initials(""), "AL");
});
