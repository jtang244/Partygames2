import test from "node:test";
import assert from "node:assert/strict";
import { start, move, power } from "./loot.js";
import { cards } from "./cards.js";
import { doorPack } from "./doors.js";
import { treasurePanel } from "./catalog.js";

function game(hand, held, next) {
  const s = start(2, [], ["Male", "Female"], "Expanded");
  s.party.forEach((h) => Object.assign(h, { hand: [], doors: [] }));
  Object.assign(s.party[0], { hand, doors: held });
  s.deck = cards.map((_, id) => id).filter((id) => !hand.includes(id));
  s.discard = [];
  s.doorDeck = doorPack();
  for (const name of [...held, next])
    s.doorDeck.splice(s.doorDeck.indexOf(name), 1);
  s.doorDeck.push(next);
  return s;
}

function play(s, ...actions) {
  for (const action of actions)
    assert.ok(move(s, action), action + " during " + s.phase);
}

test("A peaceful door lets the new Wizard change gear before hunting", () => {
  const s = game([3, 17], ["Moss Muncher"], "Wizard");
  const h = s.party[0];
  play(s, "card:3", "kick", "playTrait:Wizard");
  const panel = () => treasurePanel(s, 0, (a) => "[" + a + "]", true);
  assert.match(panel(), /\[card:3\]/);
  play(s, "card:3");
  assert.match(panel(), /\[card:17\]/);
  play(s, "card:17", "hunt:Moss Muncher");
  assert.deepEqual(h.equipment, [17]);
  assert.equal(power(h), h.level + 3);
  assert.equal(move(s, "card:17"), false);
});

test("Wand retrieval and level cards work between a peaceful door and looting", () => {
  const s = game([44], [], "Elf");
  s.discard.push(...s.deck.splice(s.deck.indexOf(66), 1));
  play(s, "kick", "card:44:66", "card:66");
  assert.equal(s.party[0].level, 2);
  assert.equal(s.phase, "cache");
  assert.deepEqual(s.discard, [44, 66]);
  play(s, "take");
  assert.equal(s.phase, "end");
});

test("Sacrificing Hireling discards its extra item and leaves legal gear alone", () => {
  const s = game([4, 23, 3], [], "Fangberry");
  const h = s.party[0];
  // Only the Hireling can wield the Broad Sword for this male hero.
  play(s, "card:3", "card:4", "card:23", "kick", "card:4");
  assert.deepEqual(h.equipment, [3]);
  assert.ok(!h.hand.includes(23));
  assert.deepEqual(
    [...s.discard].sort((a, b) => a - b),
    [4, 23],
  );
});

test("With two helmets the escape action names the newer one before it is lost", () => {
  const s = game([3, 4, 5], [], "Fangberry");
  play(s, "card:3", "card:4", "card:5", "kick");
  assert.match(
    treasurePanel(s, 0, (a, label) => label, true),
    /Escape and lose Horny Helmet/,
  );
  play(s, "card:4");
  assert.deepEqual(s.party[0].equipment, [3]);
  assert.deepEqual(s.discard, [5, 4]);
});
