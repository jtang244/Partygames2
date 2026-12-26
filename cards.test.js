import test from "node:test";
import assert from "node:assert/strict";
import { cards, blocked, cardPower, description, traitTypes } from "./cards.js";
import {
  start,
  move,
  actor,
  bot,
  power,
  strength,
  target,
  canEquip,
  isUpgrade,
  monsters,
} from "./loot.js";
import { plays } from "./adventure.js";
function state(...hands) {
  const s = start(hands.length, [], [], "Expanded");
  s.party.forEach((h, i) => (h.hand = hands[i]));
  s.deck = cards.map((_, i) => i).filter((i) => !hands.flat().includes(i));
  s.discard = [];
  return s;
}
function run(s, ...actions) {
  for (const action of actions)
    assert(move(s, action), action + " invalid during " + s.phase);
}
function invalid(s, a) {
  const before = structuredClone(s);
  assert(!move(s, a));
  assert.deepEqual(s, before);
}
function rng(n, callback) {
  const old = Math.random;
  try {
    Math.random = () => n;
    callback();
  } finally {
    Math.random = old;
  }
}
function combat(s, base = 5) {
  s.phase = "combat";
  s.foe = { id: 0, base };
  return s;
}
function totalCards(s) {
  const traits = [
    ...s.traitDeck,
    ...s.traitDiscard,
    ...s.party.flatMap((h) =>
      [...h.traits, h.role, h.race].filter((name) => traitTypes.includes(name)),
    ),
  ];
  assert.deepEqual(
    traits.sort(),
    [...traitTypes, ...traitTypes, ...traitTypes].sort(),
  );
  totalTreasures(s);
}
function totalTreasures(s) {
  const ids = [
    ...s.deck,
    ...s.discard,
    ...s.party.flatMap((h) => [...h.equipment, ...h.hand]),
  ];
  assert.deepEqual(
    ids.sort((a, b) => a - b),
    cards.map((_, i) => i),
  );
}
test("Sheet order, repeat counts and legal gear", () => {
  assert.equal(cards.length, 70);
  assert.equal(new Set(cards.map((c) => c.name)).size, 68);
  assert.equal(cards[31].name, cards[40].name);
  assert.equal(cards[38].name, cards[39].name);
  assert(cards.every((c, i) => description(i)));
  for (const id of cards.keys()) {
    if (!cards[id].gear) continue;
    const s = state([id], []),
      h = s.party[0];
    const trait = cards[id].only;
    if (trait) {
      let key = ["Male", "Female"].includes(trait)
        ? "gender"
        : ["Elf", "Human", "Dwarf", "Halfling"].includes(trait)
          ? "race"
          : "role";
      h[key] = trait.startsWith("!") ? trait.slice(1) : "Other";
      invalid(s, "card:" + id);
      h[key] = trait.startsWith("!") ? "Other" : trait;
    }
    run(s, "card:" + id);
    assert.equal(power(h), 1 + cardPower(h, id));
    run(s, "card:" + id, "sellcard:" + id);
    assert.equal(h.gold, cards[id].value);
    totalTreasures(s);
  }
});
test("Both Quick gender sets reject unavailable upgrades without losing the item or hanging the CPU", () => {
  for (const [i, gender] of ["Male", "Female"].entries()) {
    const s = start(2, [], [gender]),
      h = s.party[0];
    for (let k = 27; k <= 31; k += 2) {
      h.bag = [k + 1 - i, k + i];
      assert(!canEquip(h, h.bag[0]));
      assert(!isUpgrade(h, h.bag[0]));
      invalid(s, "wear:0");
      assert.equal(bot(s), "wear:1");
      run(s, "wear:1", "sell:0");
    }
    assert.equal(power(h), 10);
  }
});
test("Gender, hands, headgear, Big items, Elf helmet and Hireling exception", () => {
  const s = state([1, 3, 4, 5, 23, 24, 21, 22], []),
    h = s.party[0];
  assert.equal(cardPower({ ...s.party[1], race: "Elf" }, 5), 3);
  invalid(s, "card:23");
  run(s, "card:24", "card:4", "card:23");
  invalid(s, "card:1");
  run(s, "card:4");
  assert.deepEqual(h.equipment, [24]);
  run(s, "card:3");
  invalid(s, "card:5");
  assert(blocked(h, [14, 21]));
  assert(blocked(h, [21, 22]));
  assert(!blocked({ ...h, race: "Dwarf" }, [21, 19]));
  totalTreasures(s);
});
test("Curse changes equipped gender and rings may be passed in sequence", () => {
  const s = state([24], [38], [39]);
  s.round = 2;
  rng(0, () => run(s, "card:24", "kick"));
  assert.equal(actor(s), 1);
  invalid(s, "card:39:2");
  run(s, "pass");
  assert.equal(actor(s), 2);
  run(s, "card:39:2");
  assert.equal(s.party[0].gender, "Male");
  const t = state([24], []);
  t.round = 2;
  rng(0, () => run(t, "card:24", "kick"));
  assert.equal(t.party[0].gender, "Female");
  assert.deepEqual(t.party[0].hand, [24]);
  const u = state([35], []);
  u.round = 2;
  rng(0, () => run(u, "card:35", "kick"));
  assert.equal(u.party[0].gender, "Male");
});
test("All instant combat boosts can strengthen either side, use once, and respect Elf count", () => {
  for (const id of [47, 48, 49, 50, 51, 52, 54, 56, 57, 60, 61])
    for (const side of ["hero", "foe"]) {
      const s = combat(state([id], []));
      s.party[0].race = "Elf";
      const n = cards[id].boost || 2;
      run(s, "card:" + id + ":" + side);
      assert.equal(strength(s), 1 + (side === "hero" ? n : 0));
      assert.equal(target(s), 5 + (side === "foe" ? n : 0));
      invalid(s, "card:" + id + ":" + side);
      totalTreasures(s);
    }
  const t = combat(state([60], []));
  t.foe.id = monsters.findIndex((m) => m[0] === "Floating Nose");
  run(t, "card:60:nose");
  assert.equal(t.result, "won");
});
test("Forced help pays no treasure to the helper, double power requires fighting alone", () => {
  const s = state([41, 45], []);
  s.party[1].level = 2;
  run(s, "card:41");
  combat(s, 1);
  run(s, "card:41:1");
  invalid(s, "card:45");
  run(s, "fight");
  assert.equal(s.party[1].hand.length, 0);
  const t = combat(state([45], []));
  run(t, "card:45");
  assert.equal(strength(t), 2);
  invalid(t, "ask:1");
});
test("Escape, Glue, retry, Loaded Die, invisibility, Tuba and bonus treasure", () => {
  for (const id of [2, 4, 31, 40]) {
    const s = combat(state([id, 42], [46]));
    run(s, "card:" + id);
    assert.equal(actor(s), 1);
    run(s, "card:46", "card:42:6");
    assert.equal(s.caught, false);
    totalTreasures(s);
  }
  const t = combat(state([53], []));
  rng(0, () => run(t, "run", "card:53"));
  assert.equal(t.phase, "end");
  for (const id of [36, 37]) {
    const s = state([id], []);
    run(s, "card:" + id);
    rng(0, () => run(combat(s), "run"));
    assert.equal(s.party[0].hand.length, id === 36 ? 1 : 2);
  }
});
test("Transfer awards the new fighter then returns the turn to the original seat", () => {
  const s = combat(state([58], [], []), 1);
  run(s, "card:58:2");
  assert.equal(actor(s), 2);
  run(s, "fight");
  assert.equal(s.party[2].level, 2);
  assert.equal(actor(s), 0);
  run(s, "end");
  assert.equal(actor(s), 1);
  totalTreasures(s);
});
test("Lamp, Polymorph and Friendship give treasure without a combat level", () => {
  for (const id of [43, 55, 59]) {
    const s = combat(state([id], []));
    run(s, "card:" + id);
    assert.equal(s.party[0].level, 1);
    assert.equal(s.party[0].hand.length, 1);
    totalTreasures(s);
  }
});
test("Wand and Hoard recover exact cards including matching copies", () => {
  const s = state([31, 40, 44], []);
  run(s, "sellcard:31", "sellcard:40", "card:44:31");
  assert.deepEqual(s.party[0].hand, [31]);
  totalTreasures(s);
  const t = state([44], []);
  t.deck.splice(t.deck.indexOf(62), 1);
  t.deck.push(62);
  t.phase = "cache";
  run(t, "take", "card:44:62");
  assert.equal(t.party[0].hand.length, 6);
  totalCards(t);
});
test("Level cards enforce standings, post-combat timing and final level restriction", () => {
  for (let i = 63; i < 70; i++) {
    const s = state([i], []);
    if (i === 65) {
      invalid(s, "card:65");
      s.combatDone = true;
      s.phase = "end";
    }
    if (i === 64) invalid(s, "card:64");
    s.party[1].level = 3;
    run(s, "card:" + i + (i === 63 ? ":1" : ""));
    assert.equal(s.party[0].level, 2);
    if (i === 63) assert.equal(s.party[1].level, 2);
  }
  const s = state([69], []);
  s.party[0].level = 6;
  s.party[0].gold = 1000;
  invalid(s, "buyLevel");
  invalid(s, "card:69");
  run(combat(s, 1), "fight");
  assert.equal(s.phase, "over");
  invalid(s, "end");
});
test("Hex refresh happens simultaneously when the third round starts", () => {
  for (const edition of ["Quick", "Expanded"]) {
    const s = start(4, [], [], edition);
    s.round = 2;
    for (const h of s.party) h.hexes = 0;
    for (let i = 0; i < 4; i++) {
      s.phase = "end";
      run(s, "end");
    }
    assert.equal(s.round, 3);
    assert(s.party.every((h) => h.hexes === 1));
  }
});
test("Expanded games preserve all 70 cards, legal loadouts and valid actions across 2–6 players", () => {
  for (let n = 2; n <= 6; n++)
    for (let i = 0; i < 10; i++) {
      const s = start(n, [], [], "Expanded");
      while (s.phase !== "over") {
        assert(s.rev < 2000);
        if (["glue", "rescue", "curse", "die"].includes(s.phase))
          assert(plays(s).length);
        run(s, bot(s));
        totalCards(s);
        for (const h of s.party) assert(!blocked(h, h.equipment));
      }
      assert.equal(s.party[s.t].level, 7);
    }
});

import { appearance, safePortrait } from "./avatar.js";
test("Lobby options cannot grant a class or race, and only held cards are playable", () => {
  const s = start(6, [], [], "Expanded", [{ role: "Wizard", race: "Elf" }]);
  for (const h of s.party) {
    assert.equal(h.race, "Human");
    assert.equal(h.role, "Classless");
    assert.equal(new Set(h.traits).size, 2);
    assert.equal(blocked(h, [17]), "Wizard only");
  }
  const first = s.party[0].traits[0];
  invalid(
    s,
    "playTrait:" + traitTypes.find((name) => !s.party[0].traits.includes(name)),
  );
  invalid(s, "playTrait:Human");
  invalid(s, "dropTrait:Wizard");
  run(s, "playTrait:" + first);
  invalid(s, "playTrait:" + first);
  totalCards(s);
  run(s, "dropTrait:" + first);
  invalid(s, "dropTrait:" + first);
  totalCards(s);
  invalid(start(2), "playTrait:Elf");
});
test("Playing, replacing and dropping class and race cards updates legal gear", () => {
  const s = state([17, 26, 10], []),
    h = s.party[0];
  h.traits = ["Elf", "Wizard", "Thief", "Dwarf"];
  run(s, "playTrait:Elf", "playTrait:Wizard", "card:17", "card:26", "card:10");
  assert.equal(h.role, "Wizard");
  assert.equal(h.race, "Elf");
  assert.equal(s.traitDiscard.length, 0);
  run(s, "playTrait:Thief");
  assert.equal(h.role, "Thief");
  assert.equal(h.race, "Elf");
  assert.deepEqual(h.equipment, [26, 10]);
  run(s, "playTrait:Dwarf");
  assert.equal(h.role, "Thief");
  assert.equal(h.race, "Dwarf");
  assert.deepEqual(h.equipment, [10]);
  run(s, "dropTrait:Dwarf", "dropTrait:Thief");
  assert.equal(h.race, "Human");
  assert.equal(h.role, "Classless");
  assert.deepEqual(s.traitDiscard, ["Wizard", "Elf", "Dwarf", "Thief"]);
  assert.deepEqual(h.hand, [17, 26]);
});
test("A later door draws a card into hand, never auto-plays it, and combat locks changes", () => {
  const s = state([], []),
    h = s.party[0];
  s.round = 2;
  rng(0.25, () => run(s, "kick"));
  assert.equal(s.phase, "cache");
  assert.equal(h.traits.length, 3);
  const card = h.traits[2];
  assert.equal(h.role, "Classless");
  assert.equal(h.race, "Human");
  run(s, "playTrait:" + card, "hunt");
  invalid(s, "dropTrait:" + card);
  invalid(s, "playTrait:" + h.traits[0]);
  totalCards(s);
});
test("Male and female presets are distinct and accept the same edits", () => {
  const male = appearance(null, "Male"),
    female = appearance(null, "Female");
  assert.notEqual(male.style, female.style);
  assert.notEqual(male.face, female.face);
  assert.deepEqual(appearance(male, "Female"), male);
  assert.deepEqual(appearance({ iris: 2 }, "Female"), { ...female, iris: 2 });
  assert.deepEqual(appearance(null, "Female"), female);
});

test("Avatar settings survive a room sync and discard invalid inputs", () => {
  const custom = {
    build: 2,
    skin: 5,
    face: 1,
    shape: 2,
    hair: 7,
    iris: 3,
    detail: 4,
    style: 4,
  };
  assert.deepEqual(appearance(JSON.parse(JSON.stringify(custom))), custom);
  assert.deepEqual(
    appearance({
      skin: -1,
      shape: 1.5,
      hair: "0",
      untrusted: "text",
    }),
    appearance(),
  );
  assert.equal(safePortrait("https://invalid.example"), null);
  assert.equal(safePortrait('data:image/webp;base64,abc"onclick="x'), null);
});
