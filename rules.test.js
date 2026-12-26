import test from "node:test";
import assert from "node:assert/strict";
import { start, move, bot, actor, total, rent, fee, price } from "./rules.js";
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
