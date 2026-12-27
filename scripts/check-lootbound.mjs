// Run in its own Node process. Seed the shuffle, rolls and action choices
// so failures are repeatable across all five party sizes.
import { start, actor, move, bot } from "../loot.js";
import { plays, seatState } from "../adventure.js";
import { blocked, traitTypes, cards } from "../cards.js";
import { doorPack } from "../doors.js";
import assert from "node:assert/strict";
let seed = 13;
Math.random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const used = new Set(),
  phases = new Set(),
  expected = doorPack().sort().join("|");
let moves = 0;
for (let i = 0; i < 500; i++) {
  const s = start(2 + (i % 5), [], [], "Expanded");
  while (s.phase !== "over") {
    assert(s.rev < 3000, "Stalled at " + s.phase);
    const p = actor(s),
      seat = seatState(s, p),
      opts = plays(seat);
    assert.deepEqual(opts, plays(s));
    phases.add(s.phase);
    const special = opts.filter(
      (o) => o.action.startsWith("card:") && o.label !== "Remove",
    );
    const play =
      special.length && Math.random() < 0.4
        ? special[Math.floor(Math.random() * special.length)].action
        : bot(seat);
    if (play.startsWith("card:")) used.add(+play.split(":")[1]);
    const rev = s.rev;
    assert(move(s, play), play + " failed during " + s.phase);
    assert.equal(s.rev, rev + 1);
    moves++;
    const ids = [
      ...s.deck,
      ...s.discard,
      ...s.party.flatMap((h) => [...h.hand, ...h.equipment]),
    ];
    assert.equal(ids.length, 70);
    assert.equal(new Set(ids).size, 70);
    const doors = [
      ...s.doorDeck,
      ...s.doorDiscard,
      ...s.party.flatMap((h) => [
        ...h.doors,
        ...[h.role, h.race].filter((t) => traitTypes.includes(t)),
      ]),
    ];
    if (s.foe?.card) doors.push(s.foe.card);
    assert.equal(doors.sort().join("|"), expected);
    for (const h of s.party) assert(!blocked(h, h.equipment));
  }
}
const missed = cards
  .filter((_, i) => i !== 62 && !used.has(i))
  .map((c) => c.name);
assert.deepEqual(
  missed,
  [],
  "Expected to play every nonautomatic treasure at least once",
);
console.log(
  "500 Expanded games,",
  moves,
  "moves, all nonautomatic treasures played. Phases observed",
  ...phases,
);
