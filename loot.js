export const heroes = ["Ember", "Frost", "Fern", "Honey", "Dusk", "Bloom"];
export const slots = ["Weapon", "Helm", "Armor"];
export const gear = [
  ["Tin cutter", "Wood axe", "Oak mallet"],
  ["Scout cap", "Guard helm", "Moon hood"],
  ["Trail vest", "Ring mail", "Hide coat"],
  ["Briar blade", "Moon axe", "Brass bell"],
  ["Winged helm", "Bull helm", "Oracle hood"],
  ["Jade mail", "Cobalt plate", "Ruby coat"],
  ["Dawn edge", "Sun cleaver", "Star breaker"],
  ["Phoenix helm", "Storm horns", "Astral hood"],
  ["Dragon plate", "Sun mail", "Void armor"],
];
export const itemName = (i) => gear[Math.floor(i / 3)][i % 3];
export const slot = (i) => Math.floor(i / 3) % 3;
export const bonus = (i) => 1 + Math.floor(i / 9);
export const monsters = [
  ["Moss Muncher", 0, "slime", "#63de85"],
  ["Fangberry", 1, "bat", "#ce62fe"],
  ["The Grabbag", 2, "chest", "#da6748"],
  ["Spore Lord", 2, "cap", "#fe484e"],
  ["Glacier Gulp", 3, "slime", "#41cafa"],
  ["The Night Tax", 4, "bat", "#6571ff"],
  ["Crown Crusher", 5, "chest", "#933ebb"],
  ["Doom Bloom", 6, "cap", "#fa619d"],
];
export const power = (h) => h.level + h.worn.reduce((a, i) => a + bonus(i), 0);
export const target = (s) => s.foe.base + (s.hex ? 2 : 0);
export const strength = (s) =>
  power(s.party[s.t]) +
  (s.boost ? 3 : 0) +
  (s.helper != null ? Math.ceil(power(s.party[s.helper]) / 2) : 0);
export const actor = (s) => s.respond ?? s.t;
const roll = (n) => Math.floor(Math.random() * n);
const die = () => 1 + roll(6);
const pick = (arr) => arr[roll(arr.length)];
function note(s, msg) {
  s.log.unshift(msg);
  s.log.length = Math.min(40, s.log.length);
  s.message = msg;
}
export function start(n, skins = []) {
  return {
    kind: "loot",
    n,
    t: 0,
    rev: 0,
    round: 1,
    max: 7,
    phase: "door",
    log: [],
    message: "Reach level 7 to claim the vault.",
    party: Array.from({ length: n }, (_, i) => ({
      level: 1,
      worn: [0, 1, 2].map((k) => 3 * k + (((skins[i] ?? i) + k) % 3)),
      bag: [],
      potions: 1,
      hexes: 1,
      coins: 0,
    })),
    respond: null,
    helper: null,
  };
}
function gain(s, p, i) {
  const h = s.party[p];
  if (h.worn.includes(i) || h.bag.includes(i) || h.bag.length >= 6) {
    h.coins += 2;
    return "2 gold";
  }
  h.bag.push(i);
  return itemName(i);
}
function treasure(h) {
  const tier = h.level >= 4 && roll(3) !== 0 ? 2 : 1;
  const types = [0, 1, 2].filter((k) => bonus(h.worn[k]) <= tier);
  return tier * 9 + 3 * (types.length ? pick(types) : roll(3)) + roll(3);
}
function encounter(s) {
  const h = s.party[s.t];
  const id = pick(s.round === 1 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7]);
  const [name, mod] = monsters[id];
  s.foe = { id, base: 4 + Math.floor(h.level * 1.65) + mod };
  note(s, name + " guards the vault.");
  const rival = (s.t + 1) % s.n;
  if (s.round > 1 && s.party[rival].hexes) {
    s.phase = "reaction";
    s.respond = rival;
  } else s.phase = "combat";
}
function harm(s) {
  const h = s.party[s.t];
  if (h.level > 1) {
    h.level--;
    return "Lost a level.";
  }
  if (h.potions) {
    h.potions--;
    return "Lost a potion.";
  }
  if (h.coins) {
    h.coins--;
    return "Lost 1 gold.";
  }
  return "Your starter gear kept you safe.";
}
function next(s) {
  s.t = (s.t + 1) % s.n;
  if (!s.t) s.round++;
  Object.assign(s, {
    phase: "door",
    foe: null,
    respond: null,
    helper: null,
    asked: false,
    hex: false,
    boost: false,
    die: 0,
    result: null,
  });
  if (s.round % 3 === 0) s.party[s.t].hexes = 1;
  s.message = "A sealed door awaits.";
}
export function move(s, a) {
  if (typeof a !== "string" || s.phase === "over") return false;
  const h = s.party[s.t],
    p = actor(s);
  const id = Number(a.split(":")[1]);
  let fx = null;
  if (s.phase === "reaction") {
    if (!["hex", "pass"].includes(a)) return false;
    if (a === "hex") {
      if (!s.party[p].hexes) return false;
      s.party[p].hexes--;
      s.hex = true;
      fx = "hex";
      note(s, "P" + (p + 1) + " empowered the monster by 2!");
    }
    s.phase = "combat";
    s.respond = null;
  } else if (s.phase === "request") {
    if (!["accept", "decline"].includes(a)) return false;
    s.respond = null;
    s.phase = "combat";
    if (a === "accept") {
      s.helper = p;
      note(
        s,
        "P" + (p + 1) + " joined the fight. They get the item if you win.",
      );
    } else note(s, "P" + (p + 1) + " declined the deal.");
  } else if (a === "kick" && s.phase === "door") {
    fx = "kick";
    if (s.round > 1 && h.level < 6 && roll(5) === 0) {
      s.phase = "cache";
      h.coins += 2;
      note(s, "Found 2 gold. Take an item or hunt a monster for a level.");
    } else encounter(s);
  } else if (s.phase === "cache" && a === "take") {
    s.phase = "end";
    fx = "equip";
    note(s, "Found " + gain(s, s.t, treasure(h)) + ".");
  } else if (s.phase === "cache" && a === "hunt") {
    encounter(s);
    fx = "summon";
  } else if (s.phase === "combat" && a === "drink" && !s.boost && h.potions) {
    h.potions--;
    s.boost = true;
    fx = "equip";
    note(s, "Potion · +3 power this fight.");
  } else if (
    s.phase === "combat" &&
    /^ask:[0-5]$/.test(a) &&
    !s.asked &&
    id !== s.t &&
    id < s.n
  ) {
    s.asked = true;
    s.phase = "request";
    s.respond = id;
    note(s, "P" + (s.t + 1) + " offers the item for help.");
  } else if (s.phase === "combat" && a === "fight") {
    s.die = die();
    const total = strength(s) + s.die;
    s.phase = "end";
    if (total >= target(s)) {
      fx = "win";
      s.result = "won";
      h.level++;
      h.coins++;
      const recipient = s.helper ?? s.t;
      const prize = gain(s, recipient, treasure(h));
      note(
        s,
        "Rolled " +
          s.die +
          " · " +
          total +
          " vs " +
          target(s) +
          ". Level up! +1 gold. " +
          (s.helper != null ? "P" + (recipient + 1) + " gets " : "Found ") +
          prize +
          ".",
      );
      if (h.level >= s.max) s.phase = "over";
    } else {
      fx = "lose";
      s.result = "lost";
      note(
        s,
        "Rolled " +
          s.die +
          " · " +
          total +
          " vs " +
          target(s) +
          ". Defeat! " +
          harm(s),
      );
    }
  } else if (s.phase === "combat" && a === "run") {
    s.die = die();
    s.phase = "end";
    fx = "run";
    s.result = "fled";
    s.caught = s.die < 3;
    note(
      s,
      "Rolled " +
        s.die +
        " · " +
        (s.caught
          ? "Caught! " + harm(s)
          : "Escaped! Found " + gain(s, s.t, treasure(h)) + "."),
    );
  } else if (s.phase === "end" && a === "end") {
    next(s);
  } else if (
    ["door", "end"].includes(s.phase) &&
    /^(wear|sell):[0-5]$/.test(a) &&
    h.bag[id] != null
  ) {
    const item = h.bag[id];
    if (a.startsWith("wear")) {
      const k = slot(item);
      h.bag[id] = h.worn[k];
      h.worn[k] = item;
      fx = "equip";
      note(s, "Equipped " + itemName(item) + ".");
    } else {
      h.coins += bonus(item);
      h.bag.splice(id, 1);
      note(s, "Sold " + itemName(item) + " for " + bonus(item) + " gold.");
    }
  } else if (
    ["door", "end"].includes(s.phase) &&
    a === "brew" &&
    h.coins >= 3
  ) {
    h.coins -= 3;
    h.potions++;
    note(s, "Brewed a power potion.");
  } else return false;
  s.rev++;
  s.fx = fx;
  return true;
}
export function bot(s) {
  const h = s.party[s.t];
  switch (s.phase) {
    case "reaction":
      return h.level >= 4 || roll(3) === 0 ? "hex" : "pass";
    case "request":
      return h.level < 6 ? "accept" : "decline";
    case "cache":
      return "hunt";
    case "combat": {
      const need = target(s) - strength(s);
      if (need > 3 && h.potions && !s.boost) return "drink";
      if (need > 4 && !s.asked) return "ask:" + ((s.t + 1) % s.n);
      return need > 5 ? "run" : "fight";
    }
    case "door":
    case "end": {
      const id = h.bag.findIndex((i) => bonus(i) > bonus(h.worn[slot(i)]));
      if (id >= 0) return "wear:" + id;
      if (h.bag.length) return "sell:0";
      if (h.coins >= 3 && !h.potions) return "brew";
      return s.phase === "door" ? "kick" : "end";
    }
  }
}
export const duration = {
  kick: 1760,
  win: 2200,
  lose: 2200,
  run: 2450,
  equip: 850,
  hex: 810,
  summon: 810,
};
