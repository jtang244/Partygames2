// Veilwatch. Only the hosting browser holds the deal and unsealed ballots.
export const roles = {
  Keeper: "Keep the beacons burning.",
  Oracle: "Two players in your clue are on opposite sides.",
  Guardian: "Once per game, block one douse on your voyage.",
  Ranger: "Learn the Shadow count on the first voyage you sit out.",
  Scribe: "Learn one other Keeper’s identity.",
  Shadow: "Douse the beacons or blend in.",
  Stormcaller: "Once per game, play two douses at once.",
  Spy: "Learn who holds one special Keeper role, if any.",
  Castaway: "Know one fellow Shadow. Other Shadows cannot see you.",
};
export const defaults = ["Oracle", "Guardian", "Stormcaller", "Spy"];
export const specials = Object.keys(roles).filter(
  (r) => !["Keeper", "Shadow"].includes(r),
);
export const dark = (r) =>
  ["Shadow", "Stormcaller", "Spy", "Castaway"].includes(r);
export const shadows = (n) => (n >= 10 ? 4 : n >= 7 ? 3 : 2);
export const size = (n, stake) => Math.ceil(n / 3) + stake - 1;
export function valid(n, list) {
  const evil = list.filter(dark).length;
  return (
    Number.isInteger(n) &&
    n >= 5 &&
    n <= 10 &&
    list.every((r) => specials.includes(r)) &&
    new Set(list).size === list.length &&
    evil <= shadows(n) &&
    list.length - evil <= n - shadows(n)
  );
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function mix(input) {
  const out = input.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function start(n, list = defaults) {
  if (!valid(n, list)) throw new Error("Invalid crew or roles");
  const team = (evil, total, basic) => {
    const selected = list.filter((r) => dark(r) === evil);
    return selected.concat(Array(total - selected.length).fill(basic));
  };
  const deal = mix([
    ...team(false, n - shadows(n), "Keeper"),
    ...team(true, shadows(n), "Shadow"),
  ]);
  const seats = deal.map((_, i) => i);
  const privateCards = deal.map((role, i) => {
    const others = seats.filter((p) => p !== i),
      light = others.filter((p) => !dark(deal[p])),
      foes = others.filter((p) => dark(deal[p]));
    const card = { role };
    if (role === "Oracle") card.pair = mix([pick(light), pick(foes)]);
    if (role === "Scribe") card.friend = pick(light);
    if (dark(role))
      card.contacts =
        role === "Castaway"
          ? [pick(foes)]
          : foes.filter((p) => deal[p] !== "Castaway");
    if (role === "Spy")
      card.source = pick(light.filter((p) => deal[p] !== "Keeper")) ?? null;
    return card;
  });
  return {
    kind: "watch",
    rev: 0,
    n,
    privateCards,
    phase: "deal",
    captain: pick(seats),
    round: 1,
    crew: [],
    stake: 1,
    score: [0, 0],
    stalls: 0,
    history: [],
    answers: {},
    pending: seats,
  };
}
export function forSeat(s, p) {
  const {
    kind,
    rev,
    n,
    phase,
    captain,
    round,
    crew,
    stake,
    score,
    stalls,
    history,
    pending,
  } = s;
  return {
    kind,
    rev,
    n,
    phase,
    captain,
    round,
    crew,
    stake,
    score,
    stalls,
    history,
    pending,
    card: s.privateCards[p],
    ...(phase === "over" ? { reveal: s.privateCards.map((c) => c.role) } : {}),
  };
}
function enter(s, phase, seats = s.privateCards.map((_, i) => i)) {
  s.phase = phase;
  s.pending = seats.slice();
  s.answers = {};
  s.rev++;
}
function report(s, side, amount) {
  if (amount) s.score[side] += amount;
  if (s.score.some((x) => x >= 4)) enter(s, "over", []);
  else enter(s, "report", [0]);
}
export function choices(card) {
  if (card.role === "Guardian" && !card.spent) return ["light", "shield"];
  if (!dark(card.role)) return ["light"];
  return card.role === "Stormcaller" && !card.spent
    ? ["light", "douse", "storm"]
    : ["light", "douse"];
}
// A revision identifies a decision window. Everyone can submit in parallel,
// but each seat can submit only once before the revision changes.
export function move(s, p, a, rev) {
  if (s.rev !== rev || !s.pending.includes(p)) return false;
  if (s.phase === "propose") {
    if (
      ![1, 2].includes(a?.stake) ||
      !Array.isArray(a.crew) ||
      a.crew.length !== size(s.n, a.stake) ||
      new Set(a.crew).size !== a.crew.length ||
      a.crew.some((i) => !Number.isInteger(i) || i < 0 || i >= s.n)
    )
      return false;
    s.crew = a.crew.slice();
    s.stake = a.stake;
    enter(s, "vote");
    return true;
  }
  const card = s.privateCards[p];
  if (
    !(
      s.phase === "vote"
        ? ["yes", "no"]
        : s.phase === "sail"
          ? choices(card)
          : ["ready"]
    ).includes(a)
  )
    return false;
  s.answers[p] = a;
  s.pending = s.pending.filter((i) => i !== p);
  if (s.pending.length) return true;
  if (s.phase === "deal" || s.phase === "report") {
    if (s.phase === "report") {
      s.captain = (s.captain + 1) % s.n;
      s.round++;
    }
    s.crew = [];
    s.stake = 1;
    enter(s, "propose", [s.captain]);
  } else if (s.phase === "vote") {
    const votes = s.privateCards.map((_, i) => s.answers[i] === "yes");
    const passed = votes.filter(Boolean).length > s.n / 2;
    const { captain, stake, crew, round } = s;
    const entry = { round, captain, stake, crew, votes, passed };
    s.history.unshift(entry);
    if (passed) {
      s.stalls = 0;
      enter(s, "sail", crew);
    } else {
      s.stalls++;
      entry.penalty = s.stalls === 3;
      if (entry.penalty) s.stalls = 0;
      report(s, 1, entry.penalty ? 1 : 0);
    }
  } else {
    let douses = 0,
      shield = false;
    for (const i of s.crew) {
      const answer = s.answers[i];
      if (answer === "storm" || answer === "shield")
        s.privateCards[i].spent = true;
      if (answer === "shield") shield = true;
      if (answer === "storm") douses += 2;
      if (answer === "douse") douses++;
    }
    const success = douses <= Number(shield);
    Object.assign(s.history[0], { douses, shield, success });
    s.privateCards.forEach((c, i) => {
      if (c.role === "Ranger" && !c.scout && !s.crew.includes(i))
        c.scout = {
          round: s.round,
          count: s.crew.filter((j) => dark(s.privateCards[j].role)).length,
        };
    });
    report(s, success ? 0 : 1, s.stake);
  }
  return true;
}
export function bot(s, p) {
  const c = s.card,
    evil = dark(c.role);
  if (s.phase === "sail") {
    if (choices(c).includes("shield")) return "shield";
    if (choices(c).includes("storm")) return "storm";
    if (evil && (s.stake === 2 || s.score[0] >= 2 || Math.random() < 0.85))
      return "douse";
    return "light";
  }
  if (s.phase === "propose") {
    const stake = Math.random() < (evil ? 0.43 : 0.21) ? 2 : 1;
    const confidence = (i) =>
      i === c.friend
        ? 5
        : s.history.reduce(
            (v, r) =>
              !r.passed || !r.crew.includes(i) ? v : v + (r.success ? 1 : -2),
            0,
          );
    const others = mix(
      Array.from({ length: s.n }, (_, i) => i).filter((i) => i !== p),
    );
    if (!evil) others.sort((a, b) => confidence(b) - confidence(a));
    return { stake, crew: [p, ...others.slice(0, size(s.n, stake) - 1)] };
  }
  if (s.phase === "vote") {
    const aboard = s.crew.includes(p);
    const risk =
      c.pair?.every((i) => s.crew.includes(i)) ||
      s.history.some(
        (r) => r.success === false && r.crew.every((i) => s.crew.includes(i)),
      );
    const odds = evil
      ? aboard || c.contacts.some((i) => s.crew.includes(i))
        ? 0.94
        : 0.27
      : s.stalls === 2
        ? 0.96
        : risk
          ? 0.12
          : aboard
            ? 0.94
            : 0.59;
    return Math.random() < odds ? "yes" : "no";
  }
  return "ready";
}
