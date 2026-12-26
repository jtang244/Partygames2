export const colors = [
  "#f3414e",
  "#177aff",
  "#09b273",
  "#ffae0a",
  "#974ef2",
  "#ef57ac",
];
export const district = [
  "#ff7646",
  "#02c4b3",
  "#f357a1",
  "#9666ec",
  "#48b238",
  "#208dee",
  "#ed4752",
  "#ffb311",
];
export const names = [
  "Port",
  "Bay",
  "Reef",
  "News",
  "Dock",
  "Palm",
  "Pier",
  "Cove",
  "Expo",
  "Rose",
  "Lily",
  "Iris",
  "Metro",
  "Silk",
  "News",
  "Mill",
  "Park",
  "Elm",
  "Oak",
  "News",
  "Rail",
  "Lake",
  "Falls",
  "Mist",
  "Tax",
  "Hill",
  "Peak",
  "Cliff",
  "Tram",
  "Star",
  "News",
  "Moon",
];
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const lots = range(32).filter((i) => i % 4 && names[i] !== "News");
export const group = (i) => Math.floor(i / 4);
export const price = (i) => (lots.includes(i) ? 100 + group(i) * 30 : 0);
export const fee = (i) => 50 + 10 * group(i);
export const value = (s, i) => price(i) + fee(i) * s.level[i];
export const deeds = (s, p) => lots.filter((i) => s.own[i] === p);
export const total = (s, p) =>
  s.cash[p] + deeds(s, p).reduce((sum, i) => sum + value(s, i), 0);
export const full = (s, i) =>
  s.own[i] >= 0 &&
  lots.every((j) => group(j) !== group(i) || s.own[j] === s.own[i]);
export const rent = (s, i) =>
  Math.round(price(i) * 0.3) * (1 + s.level[i]) * (full(s, i) ? 2 : 1);
export const alive = (s) => range(s.n).filter((p) => !s.out[p]);
export const actor = (s) => s.bid?.who ?? s.trade?.to ?? s.t;
export const minBid = (s) => s.bid.amount + 10;
export function start(n, max) {
  const all = range(n);
  return {
    n,
    max,
    t: 0,
    rev: 0,
    round: 1,
    phase: "roll",
    cash: all.map(() => 750),
    out: all.map(() => false),
    pos: all.map(() => 0),
    own: Array(32).fill(-1),
    level: Array(32).fill(0),
    dice: [],
    log: ["Welcome to the city!"],
    rolls: 0,
  };
}
const die = () => Math.floor(Math.random() * 6) + 1;
function note(s, msg) {
  s.log.unshift(msg);
  s.log.length = Math.min(50, s.log.length);
}
function pay(s, amount, to = -1) {
  const p = s.t;
  while (s.cash[p] < amount && deeds(s, p).length) {
    const i = deeds(s, p).sort((i, j) => value(s, i) - value(s, j))[0];
    const proceeds = Math.floor((value(s, i) * 7) / 10);
    s.cash[p] += proceeds;
    s.own[i] = -1;
    s.level[i] = 0;
    note(s, "Sold " + names[i] + " for $" + proceeds);
  }
  const paid = Math.min(s.cash[p], amount);
  if (to >= 0) s.cash[to] += paid;
  s.cash[p] -= paid;
  if (paid < amount) {
    s.out[p] = true;
    note(s, "P" + (p + 1) + " went bankrupt");
    if (alive(s).length === 1) s.phase = "over";
  }
}
function land(s) {
  const p = s.t,
    i = s.pos[p],
    o = s.own[i];
  s.phase = "end";
  if (price(i)) {
    if (o < 0) {
      s.phase = "buy";
      note(s, names[i] + " is for sale");
    } else if (o === p) note(s, "Welcome back to " + names[i]);
    else {
      note(s, "Rent due to P" + (o + 1) + " · $" + rent(s, i));
      pay(s, rent(s, i), o);
    }
  } else if (names[i] === "News") {
    let [title, sum] = [
      ["Street repairs", -90],
      ["Tourism boom", 130],
      ["Festival grant", 80],
      ["Storm damage", -70],
      ["New investor", 160],
      ["Parking fine", -50],
    ][die() - 1];
    note(s, title + " · " + (sum < 0 ? "−" : "+") + "$" + Math.abs(sum));
    pay(s, -sum);
  } else if (i === 24) {
    note(s, "City tax · −$100");
    pay(s, 100);
  } else if (i % 8 === 4) {
    note(s, "Transit fare · −$30");
    pay(s, 30);
  } else if (i) {
    note(s, names[i] + " bonus · +$100");
    s.cash[p] += 100;
  }
}
function advanceBid(s) {
  let b = s.bid;
  for (let d = 1; d <= s.n; d++) {
    let q = (b.who + d) % s.n;
    if (
      q !== b.top &&
      !b.passed.includes(q) &&
      !s.out[q] &&
      s.cash[q] >= minBid(s)
    ) {
      b.who = q;
      return;
    }
  }
  if (b.top >= 0) {
    s.cash[b.top] -= b.amount;
    s.own[s.pos[s.t]] = b.top;
    note(s, "P" + (b.top + 1) + " won for $" + b.amount);
  } else note(s, "No bids · Block stays vacant");
  s.bid = null;
  s.phase = "end";
}
export function move(s, a) {
  if (typeof a !== "string" || a.length > 60 || s.phase === "over")
    return false;
  let p = s.t,
    i = s.pos[p],
    q = actor(s);
  if (s.bid) {
    if (a === "pass") s.bid.passed.push(q);
    else if (
      /^bid:\d+$/.test(a) &&
      +a.slice(4) >= minBid(s) &&
      +a.slice(4) <= s.cash[q]
    ) {
      s.bid.top = q;
      s.bid.amount = +a.slice(4);
    } else return false;
    advanceBid(s);
  } else if (s.trade) {
    const { want, give, pay } = s.trade;
    if (a === "accept") {
      if (want >= 0) s.own[want] = p;
      if (give >= 0) s.own[give] = q;
      s.cash[p] -= pay;
      s.cash[q] += pay;
      note(s, "Deal closed with P" + (q + 1));
    } else if (a === "decline") note(s, "Deal declined");
    else return false;
    s.trade = null;
  } else if (a === "roll" && s.phase === "roll") {
    s.dice = [die(), die()];
    s.rolls++;
    let dest = i + s.dice[0] + s.dice[1];
    s.pos[p] = dest % 32;
    note(s, "P" + (p + 1) + " rolled " + (dest - i) + " · " + names[dest % 32]);
    if (dest >= 32) {
      s.cash[p] += 200;
      note(s, "Passed Port · +$200");
    }
    land(s);
  } else if (s.phase === "buy") {
    if (a === "buy" && s.cash[p] >= price(i)) {
      s.cash[p] -= price(i);
      s.own[i] = p;
      s.phase = "end";
      note(s, "Bought " + names[i] + " for $" + price(i));
    } else if (a === "auction") {
      s.bid = { top: -1, amount: 0, who: p, passed: [] };
      advanceBid(s);
    } else return false;
  } else if (s.out[p] && a !== "end") return false;
  else if (a === "end" && s.phase === "end") {
    s.traded = false;
    s.phase = "roll";
    do {
      p = (p + 1) % s.n;
      if (!p) {
        if (s.round === s.max) {
          s.phase = "over";
          break;
        }
        s.round++;
      }
    } while (s.out[p]);
    s.t = p;
  } else if (/^build:\d+$/.test(a)) {
    let j = +a.slice(6);
    if (
      !lots.includes(j) ||
      s.own[j] !== p ||
      s.level[j] >= 3 ||
      s.cash[p] < fee(j)
    )
      return false;
    s.level[j]++;
    s.cash[p] -= fee(j);
    note(s, "Built on " + names[j] + " · −$" + fee(j));
  } else if (!s.traded && /^trade:\d+:-?\d+:-?\d+:-?\d+$/.test(a)) {
    const [, to, want, give, pay] = a.split(":").map(Number);
    if (
      to === p ||
      !alive(s).includes(to) ||
      pay > s.cash[p] ||
      -pay > s.cash[to] ||
      !(want === -1 ? pay < 0 : s.own[want] === to) ||
      !(give === -1 ? pay > 0 : s.own[give] === p)
    )
      return false;
    s.trade = { to, want, give, pay };
    s.traded = true;
  } else return false;
  s.rev++;
  return true;
}
export function bot(s) {
  const p = actor(s),
    i = s.pos[s.t];
  if (s.trade) {
    const { want, give, pay } = s.trade;
    return (give < 0 ? 0 : value(s, give)) + pay >=
      (want < 0 ? 0 : (value(s, want) * 11) / 10)
      ? "accept"
      : "decline";
  }
  if (s.bid)
    return minBid(s) <= Math.min(price(i) * 0.9, s.cash[p] - 60)
      ? "bid:" + Math.min(price(i) * 0.9, s.cash[p] - 60, minBid(s) + 20)
      : "pass";
  if (s.phase === "buy") return s.cash[p] >= price(i) + 70 ? "buy" : "auction";
  let j = deeds(s, p).find((j) => s.level[j] < 3 && s.cash[p] > fee(j) + 340);
  if (j != null) return "build:" + j;
  return s.phase;
}
