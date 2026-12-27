// Row-major physical cards from the supplied ten by seven treasure sheet.
// Repeated names are distinct, independently drawable copies.
export const roles = ["Classless", "Warrior", "Wizard", "Thief", "Cleric"];
export const races = ["Human", "Elf", "Dwarf", "Halfling"];
// Three copies per non-default class and race, separate from the treasure deck.
export const traitTypes = [...roles.slice(1), ...races.slice(1)];
export const traitSlot = (name) => (roles.includes(name) ? "role" : "race");
export const genders = ["Male", "Female"];
export const editions = ["Quick", "Expanded"];
const gear = (
  name,
  bonus,
  value,
  slot = "",
  only = "",
  big = false,
  text = "",
) => ({ name, bonus, value, slot, only, big, text, gear: true });
const use = (name, value, text, boost = 0) => ({ name, value, text, boost });
const wall = () =>
  use("Instant Wall", 300, "Escape automatically, alone or with a helper.");
const ring = () => use("Wishing Ring", 500, "Cancel a curse on any hero.");
const boost = (name, value, n, extra = "") =>
  use(name, value, "Add " + n + " power to either side in combat." + extra, n);
const level = (name, extra = "") => use(name, 0, "Gain a level." + extra);
export const cards = [
  gear("Spiky Knees", 1, 200),
  gear("Eleven-Foot Pole", 1, 200, "2 Hands"),
  gear(
    "Rat on a Stick",
    1,
    0,
    "1 Hand",
    "",
    false,
    "Discard to escape a monster of power 5 or less, even from your hand.",
  ),
  gear("Helm of Courage", 1, 200, "Headgear"),
  gear(
    "Hireling",
    1,
    0,
    "",
    "",
    false,
    "Use one extra item despite its limits. Discard this card and its extra item to escape.",
  ),
  gear("Horny Helmet", 1, 600, "Headgear", "", false, "+3 instead for an Elf."),
  gear("Slimy Armor", 1, 200, "Armor"),
  gear("Leather Armor", 1, 200, "Armor"),
  gear("Buckler of Swashing", 2, 400, "1 Hand"),
  gear("Singing & Dancing Sword", 2, 400, "", "!Thief"),
  gear("Boots of Butt-Kicking", 2, 400, "Footgear"),
  gear("Flaming Armor", 2, 400, "Armor"),
  gear("Sneaky Bastard Sword", 2, 400, "1 Hand"),
  gear("Limburger and Anchovy Sandwich", 3, 400, "", "Halfling"),
  gear("Stepladder", 3, 400, "", "Halfling", true),
  gear("Really Impressive Title", 3, 0),
  gear("Pantyhose of Giant Strength", 3, 600, "", "!Warrior"),
  gear("Pointy Hat of Power", 3, 400, "Headgear", "Wizard"),
  gear("Bad-Ass Bandana", 3, 400, "Headgear", "Human"),
  gear("Mithril Armor", 3, 600, "Armor", "!Wizard", true),
  gear("Short Wide Armor", 3, 400, "Armor", "Dwarf"),
  gear("Chainsaw of Bloody Dismemberment", 3, 600, "2 Hands", "", true),
  gear("Huge Rock", 3, 0, "2 Hands", "", true),
  gear("Broad Sword", 3, 400, "1 Hand", "Female"),
  gear("Gentlemen’s Club", 3, 400, "1 Hand", "Male"),
  gear("Dagger of Treachery", 3, 400, "1 Hand", "Thief"),
  gear("Rapier of Unfairness", 3, 600, "1 Hand", "Elf"),
  gear("Cheese Grater of Peace", 3, 400, "1 Hand", "Cleric"),
  gear("Cloak of Obscurity", 4, 600, "", "Thief"),
  gear("Swiss Army Polearm", 4, 600, "2 Hands", "Human", true),
  gear("Bow with Ribbons", 4, 800, "2 Hands", "Elf", true),
  wall(),
  gear("Mace of Sharpness", 4, 600, "1 Hand", "Cleric"),
  gear("Hammer of Kneecapping", 4, 600, "1 Hand", "Dwarf"),
  gear("Staff of Napalm", 5, 800, "1 Hand", "Wizard"),
  gear(
    "Sandals of Protection",
    0,
    700,
    "Footgear",
    "",
    false,
    "Ignore curses found when kicking down a door.",
  ),
  gear(
    "Boots of Running Really Fast",
    0,
    400,
    "Footgear",
    "",
    false,
    "Add 2 to escape rolls.",
  ),
  gear(
    "Tuba of Charm",
    0,
    300,
    "1 Hand",
    "",
    true,
    "Add 3 to escape rolls and take one treasure on a successful escape.",
  ),
  ring(),
  ring(),
  wall(),
  gear(
    "Kneepads of Allure",
    0,
    600,
    "",
    "!Cleric",
    false,
    "Recruit a higher-level hero without paying them. Cannot be used for the winning level.",
  ),
  use("Loaded Die", 300, "After your roll, choose which face shows."),
  use(
    "Magic Lamp",
    500,
    "On your turn, send the monster away and take its treasure without gaining a level.",
  ),
  use(
    "Wand of Dowsing",
    1000,
    "Retrieve one card of your choice from the discards.",
  ),
  use(
    "Doppelganger",
    300,
    "Double your own combat power while fighting alone.",
  ),
  use(
    "Flask of Glue",
    100,
    "Undo another hero’s successful escape and make them roll again.",
  ),
  boost("Pretty Balloons", 0, 5),
  boost("Potion of Idiotic Bravery", 100, 2),
  use("Yuppie Water", 100, "Add 2 to either side for each Elf fighting."),
  boost("Freezing Explosive Potion", 100, 3),
  boost("Flaming Poison", 100, 3),
  boost("Sleep Potion", 100, 2),
  use(
    "Invisibility Potion",
    200,
    "After a failed escape roll, escape automatically.",
  ),
  boost("Electric Radioactive Acid Potion", 200, 5),
  use(
    "Polymorph Potion",
    1300,
    "Turn the monster into a parrot. It leaves its treasure behind.",
  ),
  boost("Cotion of Ponfusion", 100, 3),
  boost("Nasty-Tasting Sports Drink", 200, 2),
  use(
    "Transferral Potion",
    300,
    "Choose a new fighter. They keep the rewards. The original player may then loot the room.",
  ),
  use(
    "Friendship Potion",
    200,
    "Dismiss the monster without treasure. The fighter may loot the room.",
  ),
  boost(
    "Potion of Halitosis",
    100,
    2,
    " Or instantly defeat the Floating Nose.",
  ),
  boost("Magic Missile", 300, 5),
  use("Hoard!", 0, "Immediately draw three more treasures."),
  use(
    "Steal a Level",
    0,
    "Gain a level and take one from another hero above level 1.",
  ),
  level("Whine at the GM", " You must be below the highest level."),
  level("Mutilate the Bodies", " Play after any combat."),
  level("Convenient Addition Error"),
  level("1,000 Gold Pieces"),
  level("Bribe GM with Food"),
  level("Invoke Obscure Rules"),
];
export function description(i, includePower = true) {
  const c = cards[i];
  return [
    includePower && c.bonus ? "+" + c.bonus + " power" : "",
    c.slot,
    c.big ? "Big" : "",
    c.only
      ? c.only[0] === "!"
        ? "Except " + c.only.slice(1)
        : c.only + " only"
      : "",
    c.text,
  ]
    .filter(Boolean)
    .join(" · ");
}
export const cardPower = (hero, id) =>
  (id === 5 && hero.race === "Elf" ? 3 : cards[id].bonus) +
  Number(hero.rune === id);
export const equipmentPower = (hero) =>
  hero.equipment.reduce((n, i) => n + cardPower(hero, i), 0);
export function equipLimits(h, ids) {
  let hands = 0,
    big = 0;
  const occupied = new Set();
  for (const id of ids) {
    const c = cards[id];
    if (!c?.gear) return "One use";
    if (c.only) {
      const excluded = c.only.startsWith("!");
      const matches = [h.gender, h.role, h.race].includes(
        c.only.replace("!", ""),
      );
      if (matches === excluded)
        return excluded ? "Not for " + c.only.slice(1) : c.only + " only";
    }
    if (c.slot.endsWith("Hand") || c.slot.endsWith("Hands"))
      hands += parseInt(c.slot);
    else if (c.slot) {
      if (occupied.has(c.slot)) return c.slot + " in use";
      occupied.add(c.slot);
    }
    if (c.big) big++;
  }
  if (hands > 2) return "Hands full";
  if (big > 1 && h.race !== "Dwarf") return "Big item limit";
  return "";
}
// Prefer the newest item when more than one could be the Hireling's extra.
export function hirelingItem(h, ids = h.equipment) {
  if (!ids.includes(4) || !equipLimits(h, ids)) return;
  return [...ids].reverse().find(
    (i) =>
      i !== 4 &&
      !equipLimits(
        h,
        ids.filter((x) => x !== i),
      ),
  );
}
export function blocked(h, ids) {
  const reason = equipLimits(h, ids);
  return reason && hirelingItem(h, ids) != null ? "" : reason;
}
