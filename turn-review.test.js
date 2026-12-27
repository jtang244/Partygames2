import test from "node:test";
import assert from "node:assert/strict";
import { start, move, actor, bot } from "./loot.js";
import { plays, seatState } from "./adventure.js";

function game(...hands) {
  const s = start(hands.length, [], [], "Expanded");
  s.party.forEach((h, i) => {
    h.hand = hands[i];
    h.doors = [];
  });
  s.discard = [];
  s.deck = [3];
  s.doorDeck = ["Wizard", "Moss Muncher"];
  return s;
}
function play(s, ...actions) {
  for (const a of actions) assert(move(s, a), a + " during " + s.phase);
}
function fight(s) {
  play(s, "kick");
  s.foe.base = 1; // Guaranteed victory regardless of the roll.
  play(s, "fight");
}

test("Third-round refill restores empty hexes without deleting Ember Sigil gains", () => {
  const s = game([], [], []);
  s.round = 2;
  s.party[0].doors.push("Ember Sigil");
  s.party[1].hexes = 0;
  play(s, "collect:Ember Sigil");
  for (let i = 0; i < s.n; i++) {
    s.phase = "end";
    play(s, "end");
  }
  assert.equal(s.round, 3);
  assert.deepEqual(
    s.party.map((h) => h.hexes),
    [2, 1, 1],
  );
});

test("A rival can play Mutilate the Bodies after another hero's combat", () => {
  const s = game([], [], [65, 67]);
  fight(s);
  assert.equal(actor(s), 2);
  assert.equal(s.phase, "afterCombat");
  assert.equal(move(s, "end"), false);
  assert.equal(move(s, "card:67"), false);
  const seat = seatState(s, 2);
  assert.deepEqual(
    plays(seat).map((o) => o.action),
    ["card:65"],
  );
  assert(["pass", "card:65"].includes(bot(seat)));
  play(s, "card:65");
  assert.equal(s.phase, "end");
  assert.equal(actor(s), 0);
  assert.deepEqual(
    s.party.map((h) => h.level),
    [2, 1, 2],
  );
  assert.deepEqual(s.party[2].hand, [67]);
  assert.deepEqual(s.discard, [65]);
  play(s, "end");
  assert.equal(actor(s), 1);
});

test("Passing Mutilate the Bodies after a transfer resumes the owner's loot choice once", () => {
  const s = game([58], [], [65]);
  play(s, "kick", "card:58:1");
  s.foe.base = 1;
  play(s, "fight");
  assert.equal(actor(s), 2);
  play(s, "pass");
  assert.equal(actor(s), 0);
  assert.equal(s.phase, "returnLoot");
  play(s, "take");
  assert.equal(s.phase, "end");
  assert.deepEqual(s.party[0].doors, ["Wizard"]);
  assert.deepEqual(s.party[2].hand, [65]);
  assert.deepEqual(
    s.party.map((h) => h.level),
    [1, 2, 1],
  );
});

test("No post-combat level reaction on a peaceful turn, at the level cap, or after victory", () => {
  const s = game([], [65]);
  s.doorDeck.push("Elf");
  play(s, "kick", "take");
  assert.equal(s.phase, "end");
  assert.equal(actor(s), 0);
  const t = game([], [65]);
  t.party[1].level = t.max - 1;
  fight(t);
  assert.equal(t.phase, "end");
  assert.equal(actor(t), 0);
  const u = game([], [65]);
  u.party[0].level = u.max - 1;
  fight(u);
  assert.equal(u.phase, "over");
  assert.equal(actor(u), 0);
  assert.equal(move(u, "card:65"), false);
});
