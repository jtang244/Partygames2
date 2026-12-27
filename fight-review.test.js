import test from "node:test";
import assert from "node:assert/strict";
import { actor, move, start } from "./loot.js";
import { cards } from "./cards.js";
import { doorPack } from "./doors.js";
import { plays, seatState } from "./adventure.js";

// Put the same monster on top, with no incidental reactions from a random deal.
function encounter(...hands) {
  const s = start(hands.length, [], [], "Expanded");
  s.party.forEach((h, i) => {
    h.hand = hands[i];
    h.doors = [];
  });
  s.deck = cards.map((_, i) => i).filter((i) => !hands.flat().includes(i));
  s.discard = [];
  s.doorDeck = doorPack();
  s.doorDeck.splice(s.doorDeck.indexOf("Moss Muncher"), 1);
  s.doorDeck.push("Moss Muncher");
  return s;
}
function play(s, ...actions) {
  for (const action of actions)
    assert(
      move(s, action),
      "P" + (actor(s) + 1) + " cannot " + action + " during " + s.phase,
    );
}

test("Transferring a fight leaves other eligible rivals a chance to respond", () => {
  const s = encounter([], [58], [50], []);
  play(s, "kick", "card:58:3");
  assert.equal(s.t, 3);
  assert.equal(actor(s), 2);
  assert.equal(s.phase, "reaction");
  play(s, "card:50:foe");
  assert.equal(s.foeBonus, 3);
});

test("An Elf joining as helper activates a rival’s Yuppie Water", () => {
  const s = encounter([], [], [49]);
  s.party[1].race = "Elf";
  play(s, "kick");
  assert.equal(s.phase, "combat");
  play(s, "ask:1", "accept");
  assert.equal(s.phase, "reaction");
  assert.equal(actor(s), 2);
  assert(plays(s).some(({ action }) => action === "card:49:hero"));
  play(s, "card:49:foe");
  assert.equal(s.foeBonus, 2);
});

test("An automatic escape gives no ordinary treasure and one with the Tuba", () => {
  for (const tuba of [false, true]) {
    const s = encounter(tuba ? [31, 37] : [31], []);
    if (tuba) play(s, "card:37");
    play(s, "kick", "card:31");
    assert.equal(s.result, "fled");
    assert.equal(s.caught, false);
    assert.equal(s.party[0].hand.length, Number(tuba));
    assert.equal(s.party[0].level, 1);
  }
});

test("A solo Hoard reward keeps all three drawn cards out of public messages", () => {
  const s = encounter([15, 24], []);
  const drawOrder = [62, 0, 1, 2];
  s.deck = s.deck
    .filter((id) => !drawOrder.includes(id))
    .concat(drawOrder.reverse());
  play(s, "card:15", "card:24", "kick", "fight");
  assert.equal(s.result, "won");
  assert.deepEqual(seatState(s, 0).party[0].hand, [0, 1, 2]);
  const guest = seatState(s, 1);
  assert.deepEqual(guest.party[0].hand, []);
  for (const id of [0, 1, 2]) {
    for (const msg of [s.message, ...s.log, guest.message, ...guest.log])
      assert(
        !msg.includes(cards[id].name),
        "Leaked private treasure in " + msg,
      );
  }
});

test("Either Instant Wall lets a helper get both heroes out of combat", () => {
  for (const id of [31, 40]) {
    const s = encounter([], [id], []);
    play(s, "kick", "ask:1", "accept");
    assert.equal(actor(s), 1);
    play(s, "card:" + id);
    assert.equal(s.result, "fled");
    assert.equal(s.phase, "end");
    assert.equal(actor(s), 0);
    assert.deepEqual(s.discard, [id]);
    assert(s.party.every((h) => h.level === 1 && !h.hand.length));
  }
});

test("A hex cannot be spent twice when a new helper joins", () => {
  const s = encounter([], [51], []);
  s.round = 2;
  s.party[1].hexes = 2;
  play(s, "kick", "hex", "card:51:foe", "pass", "ask:2", "accept");
  assert.equal(s.phase, "combat");
  assert.equal(s.party[1].hexes, 1);
  assert.equal(s.foeBonus, 3);
  assert(s.hex);
});

test("A reaction Polymorph gives the treasure to the fighter, not the responder", () => {
  const s = encounter([], [55]);
  play(s, "kick");
  assert.match(plays(s)[0].label, /P1/);
  play(s, "card:55");
  assert.deepEqual(s.party[0].hand, [69]);
  assert.deepEqual(s.party[1].hand, []);
  assert.equal(seatState(s, 1).lastLoot, null);
  assert.equal(s.party[0].level, 1);
});

test("An assisted victory reveals the promised treasure to everyone", () => {
  const s = encounter([], [], []);
  s.party[1].level = 5;
  play(s, "kick", "ask:1", "accept", "fight");
  assert.equal(s.result, "won");
  assert.deepEqual(s.party[1].hand, [69]);
  assert(seatState(s, 2).message.includes(cards[69].name));
});
