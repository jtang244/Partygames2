import { traitTypes, traitSlot } from "./cards.js?v=9";
export const monsters = [
  ["Moss Muncher", 0, "slime", "#63de85"],
  ["Fangberry", 1, "bat", "#ce62fe"],
  ["The Grabbag", 2, "chest", "#da6748"],
  ["Spore Lord", 2, "cap", "#fe484e"],
  ["Glacier Gulp", 3, "slime", "#41cafa"],
  ["The Night Tax", 4, "bat", "#6571ff"],
  ["Crown Crusher", 5, "chest", "#933ebb"],
  ["Doom Bloom", 6, "cap", "#fa619d"],
  ["Floating Nose", 4, "nose", "#ff9966"],
];

export const curses = [
  ["Mirror Mist", "Swap gender. Return incompatible gear to hand."],
  ["Pocket Leak", "Lose up to 300 GP."],
  ["Cold Forge", "Return your strongest item to hand."],
  ["Dry Spell", "Lose one potion."],
];
export const caches = [
  ["Sunleaf", "Gain a power potion.", "potions", 1],
  ["Ember Sigil", "Gain a hex.", "hexes", 1],
  ["Hidden Purse", "Gain 2 gold.", "coins", 2],
];
export const doorTypes = [
  ...traitTypes.map((name) => ({
    name,
    type: traitSlot(name) === "role" ? "Class" : "Race",
    copies: 3,
  })),
  ...monsters.map(([name], id) => ({ name, id, type: "Monster", copies: 4 })),
  ...curses.map(([name, text], id) => ({
    name,
    text,
    id,
    type: "Curse",
    copies: 3,
  })),
  ...caches.map(([name, text], id) => ({
    name,
    text,
    id,
    type: "Cache",
    copies: 3,
  })),
];
export const doors = Object.fromEntries(doorTypes.map((d) => [d.name, d]));
export const doorPack = () =>
  doorTypes.flatMap((d) => Array(d.copies).fill(d.name));
export const monsterPower = (h, id) =>
  3 + Math.floor(h.level * 1.65) + monsters[id][1];
export const hunts = (h) =>
  [...new Set(h.doors)]
    .filter((name) => doors[name].type === "Monster")
    .sort((a, b) => monsters[doors[a].id][1] - monsters[doors[b].id][1]);
