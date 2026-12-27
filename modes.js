import { cardPower } from "./cards.js?v=14";
// Lobby settings are public. Secret objectives live only on individual heroes.
export const rulesVersion = 14;
export const modes = {
  standard: ["Standard", "Start each turn at the door."],
  trail: ["Crossroads", "Paths shift each round."],
  dice: ["Dice Run", "Roll for up to +3 power. Stop before you roll a 1."],
};
export const extras = {
  weather: ["Weather", "One shared effect per round."],
  runes: ["Runestones", "Add +1 to one equipped item."],
  goals: ["Secret goals", "Finish a goal for +1 power."],
};
export function rulesFor(edition, choice = {}) {
  const expanded = edition === "Expanded";
  return {
    version: rulesVersion,
    mode:
      typeof choice?.mode === "string" && Object.hasOwn(modes, choice.mode)
        ? choice.mode
        : "standard",
    weather: choice?.weather === true,
    runes: expanded && choice?.runes === true,
    goals: expanded && choice?.goals === true,
  };
}
export function configure(room, seat, choice) {
  if (
    seat !== 0 ||
    room.game !== "loot" ||
    room.s ||
    !["Expanded", "Quick"].includes(choice?.edition)
  )
    return false;
  room.edition = choice.edition;
  room.rules = rulesFor(room.edition, choice);
  return true;
}
export const skies = [
  { name: "Sunrise", text: "Heroes gain 1 combat power.", power: 1 },
  { name: "Red moon", text: "Monsters gain 2 power.", foe: 2 },
  { name: "Tailwind", text: "Add 1 to every escape roll.", escape: 1 },
  {
    name: "Frost",
    text: "Monsters gain 1 power. Heroes gain 1 on escape rolls.",
    foe: 1,
    escape: 1,
  },
];
export const paths = [
  { name: "Ridge", text: "+2 power", power: 2 },
  { name: "Grove", text: "+1 power · +2 escape", power: 1, escape: 2 },
  { name: "Ruins", text: "Gain 1 hex", hex: 1 },
];
export const goals = [
  ["Outfitter", "Equip two items.", (h) => h.equipment.length, 2],
  ["Rising star", "Reach level 3.", (h) => h.level, 3],
  ["Collector", "Hold six Treasure cards in hand.", (h) => h.hand.length, 6],
  ["Pathfinder", "Hold five Door cards in hand.", (h) => h.doors.length, 5],
  [
    "Apprentice",
    "Play a class or race.",
    (h) => Number(h.role !== "Classless" || h.race !== "Human"),
    1,
  ],
  [
    "Heavy hitter",
    "Equip gear worth at least 4 power.",
    (h) => h.equipment.reduce((sum, id) => sum + cardPower(h, id), 0),
    4,
  ],
];
export function goalStatus(h) {
  if (h.goal == null) return null;
  const [name, text, read, need] = goals[h.goal];
  const count = read(h);
  return {
    name,
    text,
    ready: count >= need,
    progress: Math.min(count, need) + "/" + need,
  };
}
export function startModes(s, choice) {
  s.rules = rulesFor(s.edition, choice);
  if (s.rules.goals) {
    const ids = goals.map((_, i) => i);
    for (const h of s.party)
      h.goal = ids.splice(Math.floor(Math.random() * ids.length), 1)[0];
  }
  if (s.rules.weather) s.skyOffset = Math.floor(Math.random() * skies.length);
  if (s.rules.mode === "trail")
    s.mapOffset = Math.floor(Math.random() * paths.length);
  beginTurn(s);
  return s;
}
export function beginTurn(s) {
  s.route = null;
  s.streak = 0;
  s.rolls = [];
  if (s.rules.mode !== "standard") {
    s.phase = s.rules.mode;
    s.message = s.phase === "trail" ? "Choosing a path." : "Rolling for power.";
  }
}
export function sky(s) {
  return s.rules?.weather
    ? skies[(s.skyOffset + s.round - 1) % skies.length]
    : null;
}
export const pathAt = (s, lane, ahead = 0) =>
  paths[(s.mapOffset + s.round - 1 + lane + ahead) % 3];
export const reachable = (s, lane) =>
  Math.abs(lane - (s.party[s.t].lane ?? 1)) <= 1;
export const battlePower = (s) =>
  (sky(s)?.power || 0) + (s.route?.power || 0) + (s.streak || 0);
export const enemyPower = (s) => sky(s)?.foe || 0;
export const escapeBonus = (s) =>
  (sky(s)?.escape || 0) + (s.route?.escape || 0);
export function modeAction(s, a) {
  const h = s.party[s.t];
  if (s.phase === "dice" && s.rules.mode !== "dice") return false;
  let msg;
  if (s.phase === "trail" && /^lane:[0-2]$/.test(a)) {
    const lane = Number(a[5]);
    if (s.rules.mode !== "trail" || !reachable(s, lane)) return false;
    h.lane = lane;
    s.route = pathAt(s, lane);
    h.hexes += s.route.hex || 0;
    msg = s.route.name + " · " + s.route.text;
    s.phase = "door";
  } else if (s.phase === "dice" && a === "push") {
    const die = 1 + Math.floor(Math.random() * 6);
    s.rolls.push(die);
    s.streak = die === 1 ? 0 : Math.min(3, s.streak + (die >= 5 ? 2 : 1));
    msg =
      "Rolled " +
      die +
      " · " +
      (s.streak ? "+" + s.streak + " power" : "Bonus lost");
    if (!s.streak || s.streak === 3) s.phase = "door";
  } else if (s.phase === "dice" && a === "bank" && s.streak) {
    msg = "Banked +" + s.streak + " power.";
    s.phase = "door";
  } else if (
    s.edition &&
    s.respond == null &&
    s.t === s.owner &&
    ["door", "cache", "end"].includes(s.phase)
  ) {
    if (s.rules.goals && a === "claim" && goalStatus(h)?.ready) {
      delete h.goal;
      h.badge = true;
      msg = "Completed a secret goal. +1 power.";
    } else if (s.rules.runes && /^bind:(0|[1-9]\d?)$/.test(a)) {
      const id = Number(a.slice(5));
      if (!h.equipment.includes(id) || h.rune === id) return false;
      h.rune = id;
      msg = "Bound a runestone. +1 power.";
    }
  }
  if (!msg) return false;
  s.message = "P" + (s.t + 1) + " · " + msg;
  s.log.unshift(s.message);
  s.log.length = Math.min(60, s.log.length);
  s.fx = null;
  s.rev++;
  return true;
}
export function modeBot(s) {
  if (s.phase === "dice") return s.streak >= 2 ? "bank" : "push";
  if (s.phase === "trail") {
    const lanes = [0, 1, 2].filter((i) => reachable(s, i));
    return (
      "lane:" +
      lanes.sort(
        (i, j) => (pathAt(s, j).power || 0) - (pathAt(s, i).power || 0),
      )[0]
    );
  }
  if (
    s.edition &&
    s.respond == null &&
    ["door", "cache", "end"].includes(s.phase)
  ) {
    const h = s.party[s.t];
    if (goalStatus(h)?.ready) return "claim";
    if (s.rules.runes && h.rune == null && h.equipment.length)
      return "bind:" + h.equipment[0];
  }
}
