import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { start } from "./loot.js";
import {
  artwork,
  catalog,
  treasurePanel,
  cardActions,
  quickCard,
} from "./catalog.js";
import { cards } from "./cards.js";
import { doorTypes } from "./doors.js";

test("Every distinct card has a unique illustration on a shipped sheet", () => {
  const names = new Set([...doorTypes, ...cards].map((c) => c.name));
  const pictures = new Set([...names].map(artwork));
  assert.equal(pictures.size, names.size);
  for (const picture of pictures) {
    const [, src, x, y] = picture.match(
      /url\((art\/cards\/\w+\.webp)\?v=\d+\);background-position:(\d+)% (\d+)%/,
    );
    assert(existsSync(new URL(src, import.meta.url)));
    for (const offset of [x, y])
      assert([0, 25, 50, 75, 100].includes(Number(offset)));
  }
});

test("The catalog keeps card effects behind the illustrated summary", () => {
  const html = catalog();
  assert.equal(
    html.match(/class="cardArt"/g).length,
    doorTypes.length + cards.length,
  );
  assert.doesNotMatch(html, /hunt from hand/i);
  assert.match(
    html,
    /Cold Forge<\/b><\/span><\/summary>.*Return your strongest item to hand\./,
  );
  assert.match(
    html,
    /Broad Sword<\/b><\/span><\/summary><div class="cardEffect">1 Hand · Female only · 400 GP/,
  );
});

const button = (command) => `<button>${command}</button>`;
test("Selecting cards separates hand and equipped actions from party inspection", () => {
  const s = start(2, [], [], "Expanded");
  Object.assign(s.party[0], {
    doors: ["Wizard", "Ember Sigil", "Mirror Mist"],
    hand: [3],
    equipment: [0],
  });
  const hand = treasurePanel(s, 0, button, true);
  for (const action of [
    "playTrait:Wizard",
    "collect:Ember Sigil",
    "cast:Mirror Mist:1",
    "card:3",
    "offer:3",
    "offer:0",
    "card:0",
  ]) {
    assert(hand.includes(">" + action + "<"));
  }
  assert(hand.includes("quest:select"));
  const other = treasurePanel(s, 0, button, false, false);
  assert(!other.includes("Wizard"));
  assert(other.includes("Spiky Knees"));
  assert(!other.includes("card:0"));
  assert(!other.includes("offer:"));
  assert.doesNotMatch(hand, /Brew|\d+ gold|>Potion<|>Gold<|buyLevel/);
});
test("Combat rail only presents usable cards and the current seat's supplies", () => {
  const s = start(2, [], [], "Expanded");
  Object.assign(s, { phase: "combat", foe: { id: 0, base: 4 } });
  s.party[0].hand = [3, 47];
  const html = cardActions(s, button);
  assert(html.includes("Pretty Balloons"));
  assert(!html.includes("Helm of Courage"));
  assert(!html.includes("offer:"));
  assert(!cardActions(s, button).includes(">drink<"));
  assert.equal(
    new Set(
      Array.from({ length: 36 }, (_, i) =>
        quickCard(i, "Card", "Gear", "", ""),
      ),
    ).size,
    36,
  );
});
