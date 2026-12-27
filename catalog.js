import { doors, doorTypes, monsterPower } from "./doors.js?v=9";
import {
  cards,
  description,
  blocked,
  traitTypes,
  cardPower,
} from "./cards.js?v=9";
import { plays, traitWindow, traitActions, mayHex } from "./adventure.js?v=9";
// Each atlas is a 5×5 grid in deck order. The two reprints use their first copy's art.
const art = new Map(doorTypes.map(({ name }, i) => [name, ["doors", i]]));
const uniqueTreasures = [...new Set(cards.map((c) => c.name))];
uniqueTreasures.forEach((name, i) =>
  art.set(name, [["gear", "relics", "magic"][Math.floor(i / 25)], i % 25]),
);
export function artwork(name) {
  const [sheet, index] = art.get(name);
  return `<i class="cardArt" aria-hidden="true" style="background-image:url(art/cards/${sheet}.webp?v=10);background-position:${(index % 5) * 25}% ${Math.floor(index / 5) * 25}%"></i>`;
}
const colors = {
  Class: "#7145a2",
  Race: "#156c54",
  Monster: "#912b23",
  Curse: "#772681",
  Cache: "#855e13",
  Gear: "#864420",
  Treasure: "#186361",
};
// In play the face selects the card. Its actions live in an inert template
// until the player opens it. Catalog entries expand in the search dialog.
function face(
  name,
  type,
  stat = "",
  effect = "",
  moves = null,
  art = artwork(name),
) {
  const ink = colors[type] ?? colors.Gear;
  const front = `<small>${type}${stat ? " · " + stat : ""}</small>${art}<b${name.length > 19 ? ' class="longTitle"' : ""}>${name}</b>`;
  if (moves === null)
    return `<div class="treasureRow"><details class="cardFace" style="--ink:${ink}"><summary>${art}<span><small>${type}${stat ? " · " + stat : ""}</small><b>${name}</b></span></summary>${effect ? `<div class="cardEffect">${effect}</div>` : ""}</details></div>`;
  return `<div class="playingCard${moves ? " playable" : ""}" style="--suit:${ink}">
 <button class="paper" data-a="quest:select" aria-haspopup="dialog">${front}</button>
 <template><section class="bigCard" style="--suit:${ink}">${art}${effect ? `<div class="cardEffect">${effect}</div>` : ""}${moves ? `<div class="cardMoves">${moves}</div>` : ""}</section></template></div>`;
}
function details(i, h, moves = null) {
  const c = cards[i],
    bonus = (h && c.gear ? cardPower(h, i) : c.bonus) || c.boost;
  const reason =
    h && !h.equipment.includes(i) && c.gear
      ? blocked(h, [...h.equipment, i])
      : "";
  const extra = [
    description(i, false),
    c.value ? c.value.toLocaleString("en-US") + " GP" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return face(
    c.name,
    c.gear ? "Gear" : "Treasure",
    bonus ? "+" + bonus : "",
    extra + (reason ? "<em>" + reason + "</em>" : ""),
    moves,
  );
}
export function catalog() {
  const entries = [
    ...doorTypes.map((d) => face(d.name, d.type, "", d.text)),
    ...cards.map((_, i) => details(i)),
  ];
  return `<label>Find a card<input type="search" id="findCard" placeholder="Name, ability or restriction"></label>
 <div class="catalog">${entries.join("")}</div>`;
}
export function spread(items, cls = "") {
  return items.length
    ? `<div class="cardGrid ${cls}">${items.join("")}</div>`
    : "";
}
export function doorCard(name, h, controls = "") {
  const { type, text, id } = doors[name];
  return face(
    name,
    type,
    type === "Monster" ? monsterPower(h, id) : "",
    text,
    controls,
  );
}
function held(s, h, name, change, button) {
  let moves = "";
  if (change) {
    const card = doors[name];
    if (traitTypes.includes(name)) {
      const opt = traitActions(h).find((o) => o.action === "playTrait:" + name);
      if (opt) moves = button(opt.action, opt.label, "upgrade");
    }
    if (card.type === "Cache")
      moves = button("collect:" + name, "Use", "upgrade");
    if (card.type === "Monster" && s.phase === "cache")
      moves = button("hunt:" + name, "Hunt", "upgrade");
    if (card.type === "Curse")
      moves = s.party
        .map((_, i) =>
          button(
            "cast:" + name + ":" + i,
            "Cast on " + (i === s.t ? "self" : "P" + (i + 1)),
          ),
        )
        .join("");
  }
  return doorCard(name, h, moves);
}
function treasure(i, h, opts, button) {
  const moves = opts
    .filter((o) => o.id === i)
    .map((o) =>
      button(
        o.action,
        o.label,
        o.action.startsWith("sellcard") ? "" : "upgrade",
      ),
    )
    .join("");
  return details(i, h, moves);
}
export function hand(s, h, button, allowed) {
  const opts = allowed ? plays(s) : [];
  const change = allowed && traitWindow(s.phase);
  return [
    ...h.doors.map((name) => held(s, h, name, change, button)),
    ...h.hand.map((i) => treasure(i, h, opts, button)),
  ];
}
export function treasurePanel(s, p, button, allowed, own = true) {
  const h = s.party[p],
    change = allowed && traitWindow(s.phase);
  const opts = allowed ? plays(s) : [];
  const active = traitActions(h)
    .filter((o) => o.action.startsWith("dropTrait:"))
    .map((o) => doorCard(o.name, h, change ? button(o.action, o.label) : ""));
  const gear = [
    ...active,
    ...h.equipment.map((i) => treasure(i, h, opts, button)),
  ];
  const count = h.hiddenCount ?? h.hand.length + h.doors.length;
  return `<div class="supplies"><span>${h.gold} GP · ${h.coins} gold</span><span>${s.treasuresLeft ?? s.deck.length} in deck</span></div>
 ${gear.length ? "<h3>In play</h3>" + spread(gear, "inPlay") : ""}
 <h3>Hand · ${count}</h3>${own ? spread(hand(s, h, button, allowed), "heldDoors") : ""}
 ${resources(s, h, button, allowed)}
 ${allowed && ["door", "end"].includes(s.phase) && h.gold >= 1000 && h.level < s.max - 1 ? button("buyLevel", "Buy level · 1,000 GP", "gold") : ""}
 ${allowed && s.phase === "end" ? button("end", "End turn", "gold") : ""}`;
}
export function cardActions(s, button) {
  const h = s.party[s.respond ?? s.t];
  const opts = s.edition ? plays(s) : [];
  const powers = supplyCards(s, h, button, true, true);
  const ids = [...new Set(opts.map((o) => o.id))];
  return spread(
    [...powers, ...ids.map((i) => treasure(i, h, opts, button))],
    "cardRail",
  );
}
export function quickCard(id, name, type, stat, effect, moves = "") {
  const art = `<i class="cardArt" aria-hidden="true" style="background-image:url(art/cards/quick.webp);background-size:600% 600%;background-position:${(id % 6) * 20}% ${Math.floor(id / 6) * 20}%"></i>`;
  return face(name, type, stat, effect, moves, art);
}
export function resources(s, h, button, allowed) {
  return "<h3>Supplies</h3>" + spread(supplyCards(s, h, button, allowed));
}
function supplyCards(s, h, button, allowed, activeOnly = false) {
  const brew = allowed && ["door", "end"].includes(s.phase) && h.coins >= 3;
  const drink = allowed && s.phase === "combat" && h.potions && !s.boost;
  const hex = allowed && s.phase === "reaction" && mayHex(s, s.respond ?? s.t);
  return [
    (!activeOnly || drink) &&
      quickCard(
        33,
        "Potion",
        "Boost",
        "×" + h.potions,
        "+3 power for one fight.",
        drink ? button("drink", "Drink · +3", "upgrade") : "",
      ),
    (!activeOnly || hex) &&
      quickCard(
        34,
        "Hex",
        "Curse",
        "×" + h.hexes,
        "+2 monster power.",
        hex ? button("hex", "Cast hex", "upgrade") : "",
      ),
    (!activeOnly || brew) &&
      quickCard(
        35,
        "Gold",
        "Coins",
        "×" + h.coins,
        "Brew a potion for 3 gold.",
        brew ? button("brew", "Brew · 3 gold", "upgrade") : "",
      ),
  ].filter(Boolean);
}
