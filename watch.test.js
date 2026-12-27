import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  move,
  forSeat,
  valid,
  bot,
  choices,
  dark,
  specials,
  shadows,
} from "./watch.js";
const play = (s, p, a) => assert(move(s, p, a, s.rev));
const all = (s, a) => s.pending.slice().forEach((i) => play(s, i, a));
const seat = (s, r) => s.privateCards.findIndex((c) => c.role === r);
test("Custom deals fill basic slots, validate team limits, and preserve clue rules", () => {
  assert.throws(() => start(4));
  assert.throws(() => start(11));
  assert(!valid(5, ["Spy", "Spy"]));
  assert(!valid(5, ["Guardian", "Scribe", "Oracle", "Ranger"]));
  assert(!valid(6, ["Stormcaller", "Spy", "Castaway"]));
  assert(!valid(6, ["unknown"]));
  for (let n = 5; n <= 10; n++) {
    const s = start(n, n >= 7 ? specials : []);
    const cards = s.privateCards;
    assert.equal(cards.filter((c) => dark(c.role)).length, shadows(n));
    if (n >= 7) {
      const get = (r) => cards[seat(s, r)];
      assert.equal(
        get("Oracle").pair.filter((i) => dark(cards[i].role)).length,
        1,
      );
      assert(!get("Oracle").pair.includes(seat(s, "Oracle")));
      assert(!dark(cards[get("Scribe").friend].role));
      assert.equal(get("Castaway").contacts.length, 1);
      assert(!get("Spy").contacts.includes(seat(s, "Castaway")));
      assert(!dark(cards[get("Spy").source].role));
    }
  }
});
test("A single ballot per seat, hidden until everyone votes, with host validation", () => {
  const s = start(5);
  all(s, "ready");
  for (const a of [
    { crew: [0, 0], stake: 1 },
    { crew: [1, 5], stake: 1 },
    { crew: [0, 1], stake: 2 },
    { crew: [1, 2], stake: 0 },
    null,
  ]) {
    assert(!move(s, s.captain, a, s.rev));
  }
  const proposal = { crew: [0, 1], stake: 1 };
  assert(!move(s, (s.captain + 1) % s.n, proposal, s.rev));
  play(s, s.captain, proposal);
  const rev = s.rev;
  play(s, 1, "yes");
  assert(!move(s, 1, "no", rev));
  const guest = forSeat(s, 2);
  for (const prop of ["privateCards", "answers", "reveal"])
    assert(!(prop in guest));
  assert.equal(guest.history.length, 0);
  all(s, "yes");
  assert.equal(s.phase, "sail");
  assert(!move(s, 0, "light", rev));
  assert(!move(s, 3, "light", s.rev));
  play(s, 0, "light");
  assert.equal(forSeat(s, 1).history[0].douses, undefined);
  play(s, 1, "light");
  assert.equal(s.score[0], 1);
});
test("Three consecutive ties cost one point and rotate the captain", () => {
  const s = start(6);
  all(s, "ready");
  for (let i = 0; i < 3; i++) {
    const cap = s.captain;
    play(s, cap, { stake: 1, crew: [1, 2] });
    for (let j = 0; j < 6; j++) play(s, j, j < 3 ? "yes" : "no");
    assert.equal(s.phase, "report");
    play(s, 0, "ready");
    assert.equal(s.captain, (cap + 1) % 6);
  }
  assert.equal(s.stalls, 0);
  assert.deepEqual(s.score, [0, 1]);
});
test("Storm and Shield spend once, with a private Ranger report and anonymous resolution", () => {
  const s = start(7, specials);
  const guardian = seat(s, "Guardian"),
    mage = seat(s, "Stormcaller"),
    ranger = seat(s, "Ranger");
  all(s, "ready");
  play(s, s.captain, {
    stake: 2,
    crew: [guardian, mage, seat(s, "Scribe"), seat(s, "Oracle")],
  });
  all(s, "yes");
  assert(!move(s, guardian, "douse", s.rev));
  play(s, guardian, "shield");
  play(s, mage, "storm");
  all(s, "light");
  assert.equal(s.score[1], 2);
  assert.equal(s.history[0].douses, 2);
  assert.deepEqual(choices(forSeat(s, guardian).card), ["light"]);
  assert.deepEqual(choices(forSeat(s, mage).card), ["light", "douse"]);
  assert.equal(forSeat(s, ranger).card.scout.count, 1);
  assert(!JSON.stringify(forSeat(s, guardian)).includes("scout"));
  assert(!JSON.stringify(s.history).includes("storm"));
});
test("All game sizes can finish using seat-only bot inputs, revealing the deal only at the end", () => {
  for (let n = 5; n <= 10; n++) {
    const s = start(n);
    for (let step = 0; step < 600 && s.phase !== "over"; step++) {
      const p = s.pending[0],
        v = forSeat(s, p);
      assert.equal(v.reveal, undefined);
      play(s, p, bot(v, p));
    }
    assert.equal(s.phase, "over");
    assert.equal(forSeat(s, 0).reveal.length, n);
    assert(s.score.some((v) => v >= 4));
  }
});
