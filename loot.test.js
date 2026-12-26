import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  move,
  actor,
  power,
  strength,
  target,
  bonus,
  slot,
  bot,
} from "./loot.js";

function withRoll(value, fn) {
  const old = Math.random;
  try {
    Math.random = () => value;
    fn();
  } finally {
    Math.random = old;
  }
}
test("All colors start classless with identical starter gear", () => {
  const s = start(6, [2, 0, 1, 3, 4, 5]);
  for (const h of s.party) {
    assert.deepEqual(h.worn, [0, 3, 6]);
    assert.equal(h.role, "Classless");
  }
  for (const h of s.party) assert.equal(power(h), 4);
  assert(!move(s, "fight"));
  assert(!move(s, "end"));
  assert(!move(s, "kick:0"));
  assert.equal(s.rev, 0);
});
test("Fight, help, potion and gear are restricted to the right phase", () =>
  withRoll(0.4, () => {
    const s = start(3);
    assert(move(s, "kick"));
    assert.equal(s.fx, "kick");
    assert(!move(s, "kick"));
    assert(!move(s, "ask:0"));
    assert(!move(s, "ask:3"));
    assert(move(s, "ask:2"));
    assert.equal(actor(s), 2);
    assert(!move(s, "fight"));
    assert(move(s, "accept"));
    assert.equal(actor(s), 0);
    assert.equal(strength(s), 6);
    assert(!move(s, "ask:1"));
    assert(move(s, "drink"));
    assert(!move(s, "drink"));
    assert.equal(strength(s), 9);
    assert(move(s, "fight"));
    assert.equal(s.result, "won");
    assert.equal(s.party[0].level, 2);
    assert.equal(s.party[0].coins, 1);
    assert.equal(s.party[0].bag.length, 0);
    assert.equal(s.party[2].level, 1);
    assert.equal(s.party[2].bag.length, 1);
    assert(!move(s, "wear:0"));
  }));
test("Escape uses a 3+ roll and a failed escape cannot drop below level one", () => {
  const s = start(2);
  withRoll(0.25, () => {
    move(s, "kick");
    move(s, "run");
  });
  assert.equal(s.caught, true);
  assert.equal(s.party[0].potions, 0);
  assert.equal(s.party[0].level, 1);
  move(s, "end");
  withRoll(0.4, () => {
    move(s, "kick");
    move(s, "run");
  });
  assert.equal(s.caught, false);
  const h = s.party[1];
  assert.equal(h.level, 1);
  const item = h.bag[0],
    k = slot(item),
    old = h.worn[k];
  assert(move(s, "wear:0"));
  assert.equal(h.worn[k], item);
  assert.equal(h.bag[0], old);
  assert.equal(power(h), 5);
  assert(move(s, "sell:0"));
  assert.equal(h.coins, bonus(old));
  assert(!move(s, "brew"));
  h.coins = 3;
  assert(move(s, "brew"));
  assert.equal(h.coins, 0);
  assert.equal(h.potions, 2);
});
test("Hex, cache choices, losses and round changes", () =>
  withRoll(0.95, () => {
    const s = start(2);
    s.round = 2;
    s.party[0].level = 2;
    move(s, "kick");
    assert.equal(actor(s), 1);
    assert(!move(s, "run"));
    let base = target(s);
    assert(move(s, "hex"));
    assert.equal(target(s), base + 2);
    assert.equal(s.party[1].hexes, 0);
    assert(!move(s, "hex"));
    move(s, "fight");
    assert.equal(s.result, "lost");
    assert.equal(s.party[0].level, 1);
    move(s, "end");
    withRoll(0, () => move(s, "kick"));
    assert.equal(s.phase, "cache");
    assert.equal(s.party[1].coins, 2);
    assert(move(s, "take"));
    assert(!move(s, "hunt"));
    assert(move(s, "end"));
    assert.equal(s.round, 3);
  }));
test("Full packs convert items to gold and winning ends the game", () =>
  withRoll(0.98, () => {
    const s = start(2),
      h = s.party[0];
    h.bag = [1, 2, 3, 5, 6, 7];
    h.level = 6;
    move(s, "kick");
    move(s, "drink");
    move(s, "fight");
    assert.equal(s.phase, "over");
    assert.equal(h.level, 7);
    assert.equal(h.coins, 3);
    assert.equal(h.bag.length, 6);
    assert(!move(s, "end"));
  }));
test("Bot games finish with valid inventories at every player count", () => {
  for (let n = 2; n <= 6; n++)
    for (let k = 0; k < 20; k++) {
      const s = start(n);
      while (s.phase !== "over") {
        assert(move(s, bot(s)));
        assert(s.rev < 2000);
        for (const h of s.party) {
          assert(h.level >= 1 && h.level <= 7);
          assert(h.worn.every((item, i) => slot(item) === i));
          assert(h.bag.length <= 6);
          assert(h.coins >= 0 && h.potions >= 0 && h.hexes >= 0);
        }
      }
      assert.equal(s.party[s.t].level, 7);
    }
});
