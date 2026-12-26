import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  move,
  bot,
  actor,
  total,
  rent,
  fee,
  price,
  alive,
  lots,
  full,
  value,
  names,
} from "./rules.js";
test("Games finish at every table size and length", () => {
  for (let n = 2; n <= 6; n++)
    for (let rounds of [6, 12, 24])
      for (let k = 0; k < 10; k++) {
        const s = start(n, rounds);
        while (s.phase !== "over") {
          assert(move(s, bot(s)));
          assert(s.rev < 4000);
          assert(s.cash.every((v) => v >= 0));
        }
        assert(!move(s, "roll"));
      }
});
test("Bidding rotates, rejects invalid bids and pays the bank", () => {
  let s = start(3, 6);
  s.pos[0] = 1;
  s.phase = "buy";
  assert(move(s, "auction"));
  assert.equal(actor(s), 1);
  assert(!move(s, "bid:9"));
  assert(!move(s, "bid:900"));
  assert(move(s, "bid:70"));
  assert(move(s, "pass"));
  assert(move(s, "pass"));
  assert.equal(s.own[1], 1);
  assert.equal(s.cash[1], 680);
});
test("Buying a pair doubles rent, building conserves wealth", () => {
  let s = start(2, 12);
  s.own[1] = 0;
  s.own[2] = 1;
  assert(!move(s, "trade:1:2:-1:2000"));
  assert(move(s, "trade:1:2:-1:100"));
  assert.equal(actor(s), 1);
  assert(!move(s, "roll"));
  assert(move(s, "accept"));
  assert.equal(s.cash[1], 850);
  assert.equal(rent(s, 1), 60);
  assert.equal(total(s, 0), 650 + price(1) + price(2));
  assert(move(s, "build:1"));
  assert.equal(s.cash[0], 650 - fee(1));
  assert.equal(rent(s, 1), 120);
  assert.equal(total(s, 0), 850);
});

// Deterministic rolls isolate landing and settlement rules without changing
// the random source for any other test.
function roll(s, ...faces) {
  const random = Math.random;
  Math.random = () => {
    const face = faces.shift();
    assert.ok(face >= 1 && face <= 6, "Unexpected die roll");
    return (face - 0.5) / 6;
  };
  try {
    assert(move(s, "roll"));
    assert.equal(faces.length, 0);
  } finally {
    Math.random = random;
  }
}

function reject(s, ...actions) {
  const unchanged = structuredClone(s);
  for (const a of actions) {
    assert.equal(move(s, a), false, a);
    assert.deepEqual(s, unchanged, a);
  }
}

test("Every starting seat and every pair of dice move clockwise, awarding one Port bonus per lap", () => {
  for (let from = 0; from < 32; from++)
    for (let a = 1; a <= 6; a++)
      for (let b = 1; b <= 6; b++) {
        const s = start(2, 6);
        s.pos[0] = from;
        const dest = from + a + b,
          i = dest % 32;
        const news = [3, 14, 19, 30].includes(i);
        roll(s, a, b, ...(news ? [2] : []));
        assert.deepEqual(s.dice, [a, b]);
        assert.equal(s.pos[0], i);
        assert.equal(s.rolls, 1);
        assert.equal(
          s.cash[0],
          750 +
            (dest >= 32 ? 200 : 0) +
            (news
              ? 130
              : i === 24
                ? -100
                : [8, 16].includes(i)
                  ? 100
                  : [4, 12, 20, 28].includes(i)
                    ? -30
                    : 0),
          names[i],
        );
        assert.equal(s.phase, i % 4 && !news ? "buy" : "end");
        assert.equal(s.cash[1], 750);
      }
});

test("All six News events debit or credit the current seat only", () => {
  [-90, 130, 80, -70, 160, -50].forEach((delta, i) => {
    const s = start(3, 12);
    s.t = 1;
    roll(s, 1, 2, i + 1);
    assert.deepEqual(s.cash, [750, 750 + delta, 750]);
    assert.equal(s.phase, "end");
  });
});

test("An unclaimed block must be settled before continuing, even without purchase funds", () => {
  const s = start(2, 6);
  roll(s, 1, 1);
  reject(s, "end", "roll", "build:2", "trade:1:-1:2:-10", "pass");
  assert(move(s, "buy"));
  assert.equal(s.own[2], 0);
  assert.equal(s.cash[0], 650);
  reject(s, "buy", "auction", "roll");
  assert(move(s, "end"));
  s.cash[1] = 5;
  roll(s, 1, 5);
  reject(s, "buy", "end");
  assert(move(s, "auction"));
  assert.equal(actor(s), 0);
  assert(move(s, "pass"));
  assert.equal(s.own[6], -1);
  assert.equal(s.phase, "end");
  assert.equal(s.cash[1], 5);
});

test("All districts double rent only when completed, capped at three houses and no charge to the owner", () => {
  for (const lot of lots) {
    const s = start(2, 6);
    s.own[lot] = 0;
    assert(!full(s, lot));
    const base = (price(lot) * 3) / 10;
    assert.equal(rent(s, lot), base);
    for (const j of lots)
      if (Math.floor(j / 4) === Math.floor(lot / 4)) s.own[j] = 0;
    assert(full(s, lot));
    for (let n = 1; n <= 3; n++) {
      assert(move(s, "build:" + lot));
      assert.equal(rent(s, lot), 2 * (n + 1) * base);
      assert.equal(s.cash[0], 750 - n * fee(lot));
    }
    reject(s, "build:" + lot);
    const cash = s.cash[0];
    s.pos[0] = (lot + 30) % 32;
    roll(s, 1, 1);
    assert.equal(s.cash[0], cash + (lot < 2 ? 200 : 0));
    assert(move(s, "end"));
    reject(s, "build:" + lot);
  }
});

test("A passed, insolvent or eliminated bidder is skipped and only the final winner pays", () => {
  const s = start(6, 12);
  s.out[2] = true;
  s.cash[3] = 9;
  roll(s, 2, 3);
  assert(move(s, "auction"));
  assert.equal(actor(s), 1);
  assert(move(s, "pass"));
  assert.equal(actor(s), 4);
  assert(move(s, "bid:30"));
  assert.equal(actor(s), 5);
  reject(s, "end", "roll", "buy", "bid:39", "bid:-2");
  assert(move(s, "bid:40"));
  assert.equal(actor(s), 0);
  assert(move(s, "pass"));
  assert.equal(actor(s), 4);
  assert(move(s, "pass"));
  assert.equal(s.own[5], 5);
  assert.deepEqual(s.cash, [750, 750, 750, 9, 750, 710]);
  assert.equal(actor(s), 0);
});

test("Trade preview validates both sides, locks actions and transfers the entire developed block", () => {
  const s = start(3, 6);
  s.own[1] = 0;
  s.own[2] = 1;
  s.level[1] = 2;
  s.out[2] = true;
  reject(
    s,
    "trade:2:-1:1:-10",
    "trade:0:1:1:0",
    "trade:1:2:1:751",
    "trade:1:2:1:-751",
    "trade:1:-1:-1:0",
    "trade:1:1:2:0",
    "build:2",
  );
  assert(move(s, "trade:1:2:1:-20"));
  assert.equal(actor(s), 1);
  reject(s, "roll", "end", "build:1", "trade:1:2:1:-20");
  assert(move(s, "accept"));
  assert.equal(actor(s), 0);
  assert.deepEqual(s.cash, [770, 730, 750]);
  assert.equal(s.own[1], 1);
  assert.equal(s.own[2], 0);
  assert.equal(s.level[1], 2);
  roll(s, 4, 4);
  reject(s, "trade:1:1:2:10");
  assert(move(s, "end"));
  const original = structuredClone(s);
  assert(move(s, "trade:0:-1:1:-100"));
  assert(move(s, "decline"));
  assert.deepEqual(s.own, original.own);
  assert.deepEqual(s.cash, original.cash);
  reject(s, "trade:0:-1:1:-100");
});

test("Bank liquidation pays exactly 70% for every possible property value", () => {
  for (const lot of lots)
    for (let houses = 0; houses <= 3; houses++) {
      const s = start(2, 6);
      s.cash[0] = 0;
      s.own[lot] = 0;
      s.level[lot] = houses;
      const proceeds = (value(s, lot) * 7) / 10;
      roll(s, 2, 2);
      assert.equal(
        s.cash[0],
        proceeds - 30,
        names[lot] + " with " + houses + " houses",
      );
      assert.equal(s.own[lot], -1);
      assert.equal(s.level[lot], 0);
    }
});

test("A player who settles the last dollar of rent remains in the game", () => {
  const s = start(2, 6);
  s.cash[0] = 34;
  s.own[21] = 0;
  s.level[21] = 1;
  s.own[29] = 1;
  s.level[29] = 2;
  s.pos[0] = 27;
  roll(s, 1, 1);
  assert.deepEqual(s.cash, [0, 1029]);
  assert.deepEqual(alive(s), [0, 1]);
  assert.equal(s.phase, "end");
});

test("The bank sells only the cheapest holdings needed to pay a bill", () => {
  const s = start(2, 12);
  s.cash[0] = 0;
  s.own[29] = s.own[1] = s.own[6] = 0;
  s.pos[0] = 22;
  roll(s, 1, 1);
  assert.equal(s.cash[0], 70 + 91 - 100);
  assert.equal(s.own[1], -1);
  assert.equal(s.own[6], -1);
  assert.equal(s.own[29], 0);
});

test("Bankruptcy pays the creditor the available funds, skips the eliminated seat and ends with one survivor", () => {
  const s = start(3, 12);
  s.cash = [5, 0, 750];
  s.own[2] = 2;
  roll(s, 1, 1);
  assert.deepEqual(s.cash, [0, 0, 755]);
  assert.deepEqual(alive(s), [1, 2]);
  if (s.t === 0) assert(move(s, "end"));
  assert.equal(s.t, 1);
  roll(s, 2, 2);
  assert.deepEqual(alive(s), [2]);
  assert.equal(s.phase, "over");
  reject(s, "end", "roll", "build:2");
});

test("The last active seat of the last round closes play and wealth counts full list values", () => {
  const s = start(4, 6);
  s.out[0] = s.out[3] = true;
  s.t = 2;
  s.round = 5;
  s.own[2] = 1;
  s.level[2] = 2;
  assert.equal(total(s, 1), 950);
  for (const t of [2, 1, 2]) {
    assert.equal(s.t, t);
    roll(s, 4, 4);
    assert(move(s, "end"));
    assert.equal(s.round, 6);
  }
  assert.equal(s.phase, "over");
  reject(s, "end", "roll", "trade:2:-1:2:-50");
});
test("Computer bids respect the price ceiling and cash reserve", () => {
  for (const [cash, ceiling] of [
    [750, 90],
    [142, 82],
  ]) {
    const s = start(2, 6);
    s.pos[0] = 1;
    s.phase = "buy";
    s.cash[0] = cash;
    assert(move(s, "auction"));
    assert(move(s, "bid:70"));
    assert.equal(bot(s), "bid:" + ceiling);
  }
});
