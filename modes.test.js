import test from "node:test";
import assert from "node:assert/strict";
import { start, move, bot, actor, strength, target, power } from "./loot.js";
import { seatState } from "./adventure.js";
import {
  configure,
  rulesFor,
  modes,
  sky,
  goalStatus,
  escapeBonus,
} from "./modes.js";
import { treasurePanel } from "./catalog.js";
const all = { weather: true, goals: true, runes: true, mode: "trail" };
function play(s, ...commands) {
  for (const a of commands) {
    const rev = s.rev;
    assert(move(s, a), a + " during " + s.phase);
    assert.equal(s.rev, rev + 1);
  }
}
function denied(s, a) {
  const before = structuredClone(s);
  assert(!move(s, a));
  assert.deepEqual(s, before);
}
function game(opts = {}, edition = "Expanded") {
  const s = start(2, [], [], edition, opts);
  if (s.edition)
    for (const h of s.party) {
      h.hand = [];
      h.doors = [];
    }
  return s;
}
function rolls(values, fn) {
  const old = Math.random;
  Math.random = () => (values.shift() - 0.5) / 6;
  try {
    fn();
  } finally {
    Math.random = old;
  }
}
test("Only the host can choose modes before dealing and Quick drops incompatible packs", () => {
  const r = { game: "loot" };
  assert(!configure(r, 1, { edition: "Expanded", ...all }));
  assert(configure(r, 0, { edition: "Expanded", ...all }));
  assert.deepEqual(r.rules, rulesFor("Expanded", all));
  assert(configure(r, 0, { ...r.rules, edition: "Quick" }));
  assert.deepEqual(
    r.rules,
    rulesFor("Quick", { mode: "trail", weather: true }),
  );
  assert(!r.rules.runes && !r.rules.goals);
  assert.equal(rulesFor("Expanded", { mode: "constructor" }).mode, "standard");
  r.s = start(2, [], [], r.edition, r.rules);
  assert(!configure(r, 0, { edition: "Expanded" }));
  assert(!r.s.party[0].hand);
  denied(r.s, "claim");
  denied(r.s, "kick");
  denied(r.s, "lane:3");
});
test("Dice Run banks only rolled power, caps at 3 and clears after a bust or turn", () => {
  for (const version of ["Quick", "Expanded"]) {
    const s = game({ mode: "dice" }, version);
    denied(s, "bank");
    denied(s, "kick");
    rolls([3], () => play(s, "push", "bank"));
    assert.equal(strength(s), power(s.party[0]) + 1);
    denied(s, "push");
    s.phase = "end";
    play(s, "end");
    assert.equal(s.streak, 0);
    rolls([6, 1], () => play(s, "push", "push"));
    assert.equal(s.phase, "door");
    assert.equal(s.streak, 0);
    s.phase = "end";
    play(s, "end");
    rolls([6, 5], () => play(s, "push", "push"));
    assert.equal(s.phase, "door");
    assert.equal(s.streak, 3);
  }
});
test("Crossroads restricts movement by seat and weather changes once per round", () => {
  const s = game({ mode: "trail", weather: true });
  s.mapOffset = s.skyOffset = 0;
  play(s, "lane:0");
  assert.equal(strength(s), 4);
  denied(s, "lane:1");
  s.phase = "end";
  play(s, "end", "lane:2");
  assert.equal(s.party[1].hexes, 2);
  assert.equal(sky(s).power, 1);
  s.phase = "end";
  play(s, "end");
  denied(s, "lane:2");
  play(s, "lane:0");
  assert.equal(escapeBonus(s), 2);
  s.foe = { base: 4 };
  assert.equal(target(s), 6);
});
test("Combat modifiers apply once after transfer, even with a helper or duplicate", () => {
  const s = game({ weather: true, mode: "trail" });
  s.skyOffset = s.mapOffset = 0;
  s.party[0].hand = [58];
  s.party[1].hand = [45];
  s.doorDeck = ["Moss Muncher"];
  play(s, "lane:0", "kick", "card:58:1");
  assert.equal(strength(s), 4);
  play(s, "card:45");
  assert.equal(strength(s), 5);
});
test("The rune moves between equipped items, clearing after a curse or sale", () => {
  const s = game({ runes: true });
  const h = s.party[0];
  h.hand = [0, 5, 16];
  h.doors = ["Cold Forge"];
  denied(s, "bind:0");
  play(s, "card:0", "card:5", "card:16", "bind:0");
  assert.equal(power(h), 7);
  denied(s, "bind:0");
  play(s, "bind:16");
  assert.equal(power(h), 7);
  play(s, "cast:Cold Forge:0");
  assert.equal(h.rune, undefined);
  assert.equal(power(h), 3);
  play(s, "bind:5", "sell:5,16");
  assert.equal(h.rune, undefined);
  assert.equal(power(h), 3);
  s.phase = "combat";
  s.foe = { id: 0, base: 4 };
  denied(s, "bind:0");
});
test("Private goals are dealt once, invisible to other seats, and claimed once", () => {
  const s = start(6, [], [], "Expanded", all);
  assert.equal(new Set(s.party.map((h) => h.goal)).size, 6);
  for (let p = 0; p < 6; p++) {
    const seat = seatState(s, p);
    seat.party.forEach((h, i) => assert.equal(!!goalStatus(h), i === p));
  }
  play(s, "lane:0");
  const h = s.party[0];
  h.goal = 0;
  h.hand = [0, 3];
  const panel = (own) => treasurePanel(s, 0, (a) => a, own, own);
  assert(!panel(false).includes("Outfitter"));
  assert(panel(true).includes("Outfitter"));
  denied(s, "claim");
  play(s, "card:0", "card:3");
  assert(panel(true).includes("claim"));
  const before = power(h);
  play(s, "claim");
  assert.equal(power(h), before + 1);
  assert.equal(h.goal, undefined);
  assert(!s.log.join(" ").includes("Outfitter"));
  denied(s, "claim");
});
test("All 30 compatible settings finish for 2–6 players using only acting-seat decisions", () => {
  let seed = 994;
  const old = Math.random;
  Math.random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  try {
    for (const edition of ["Expanded", "Quick"])
      for (const mode of Object.keys(modes))
        for (let bits = 0; bits < (edition === "Quick" ? 2 : 8); bits++)
          for (let n = 2; n <= 6; n++) {
            const s = start(n, [], [], edition, {
              mode,
              weather: !!(bits & 1),
              runes: !!(bits & 2),
              goals: !!(bits & 4),
            });
            while (s.phase !== "over") {
              assert(
                s.rev < 3000,
                JSON.stringify([s.rules, s.phase, s.party.map((h) => h.level)]),
              );
              play(s, bot(seatState(s, actor(s))));
              for (const h of s.party)
                if (h.rune != null) assert(h.equipment.includes(h.rune));
            }
            assert.equal(s.party[s.t].level, 7);
          }
  } finally {
    Math.random = old;
  }
});
