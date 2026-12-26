import { doors, doorTypes, monsterPower } from "./doors.js?v=9";
import {
  cards,
  description,
  blocked,
  traitTypes,
  cardPower,
} from "./cards.js?v=9";
import { plays, traitWindow, traitActions } from "./adventure.js?v=9";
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
function face(name, type, stat = "", effect = "") {
  return `<details class="cardFace" style="--ink:${colors[type]}"><summary>${artwork(name)}<span><small>${type}${stat ? " · " + stat : ""}</small><b>${name}</b></span></summary>${effect ? `<div class="cardEffect">${effect}</div>` : ""}</details>`;
}
function details(i, h) {
  const c = cards[i];
  const bonus = h && c.gear ? cardPower(h, i) : c.bonus;
  const stats = bonus
    ? "+" + bonus + " power"
    : c.boost
      ? "+" + c.boost + " power"
      : "";
  const extra = [
    description(i, false),
    c.value ? c.value.toLocaleString("en-US") + " GP" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return face(c.name, c.gear ? "Gear" : "Treasure", stats, extra);
}
function traitCard(name, control = "", active = false) {
  return `<div class="traitCard${active ? " inPlay" : ""}">${face(name, doors[name].type)}${control}</div>`;
}
function activeTraits(h, editable, button) {
  const rows = traitActions(h)
    .filter((o) => o.action.startsWith("dropTrait:"))
    .map(({ name, action, label }) =>
      traitCard(name, editable ? button(action, label) : "", true),
    );
  return rows.length
    ? '<div class="traitCards">' + rows.join("") + "</div>"
    : "";
}
function doorTile(card, h, controls = "") {
  const { type, name, text, id } = card;
  const stat = type === "Monster" && h ? monsterPower(h, id) + " power" : "";
  return `<div class="doorCard treasureRow">${face(name, type, stat, text)}${controls}</div>`;
}
function handDoors(s, h, change, button) {
  return h.doors
    .map((name) => {
      if (traitTypes.includes(name)) {
        const opt = traitActions(h).find(
          (o) => o.action === "playTrait:" + name,
        );
        return traitCard(
          name,
          change && opt ? button(opt.action, opt.label, "upgrade") : "",
        );
      }
      const card = doors[name];
      let controls = "";
      if (change) {
        if (card.type === "Cache")
          controls = button("collect:" + name, "Use", "upgrade");
        if (card.type === "Monster" && s.phase === "cache")
          controls = button("hunt:" + name, "Hunt", "upgrade");
        if (card.type === "Curse")
          controls = `<details class="curseTargets"><summary>Cast curse</summary><div class="cardMoves">${s.party.map((_, p) => button("cast:" + name + ":" + p, p === s.t ? "Self" : "P" + (p + 1))).join("")}</div></details>`;
      }
      return doorTile(card, h, controls);
    })
    .join("");
}
export function catalog() {
  const entries = [
    ...doorTypes.map((d) => face(d.name, d.type, "", d.text)),
    ...cards.map((_, i) => details(i)),
  ];
  return `<label>Find a card<input type="search" id="findCard" placeholder="Name, ability or restriction"></label>
 <div class="catalog">${entries.map((entry) => `<div class="treasureRow">${entry}</div>`).join("")}</div>`;
}
export function treasurePanel(s, p, button, allowed, own = true) {
  const h = s.party[p];
  const opts = allowed ? plays(s) : [];
  const show = (i) => {
    const c = cards[i],
      on = h.equipment.includes(i);
    const reason = !on && c.gear ? blocked(h, [...h.equipment, i]) : "";
    const buttons = opts
      .filter((o) => o.id === i)
      .map((o) =>
        button(
          o.action,
          o.label,
          o.action.startsWith("sellcard") ? "" : "upgrade",
        ),
      )
      .join("");
    return `<div class="treasureRow">${details(i, h)}${reason ? "<em>" + reason + "</em>" : ""}${buttons ? '<div class="cardMoves">' + buttons + "</div>" : ""}</div>`;
  };
  const change = allowed && traitWindow(s.phase);
  const active = activeTraits(h, change, button);
  return `<div class="supplies"><span>${h.gold} GP</span><span>${h.coins} gold</span></div>
 <p>${h.potions} potion${h.potions === 1 ? "" : "s"} · ${h.hexes} hex · ${s.treasuresLeft ?? s.deck.length} treasures left</p>
 ${allowed && ["door", "end"].includes(s.phase) ? (h.gold >= 1000 && h.level < s.max - 1 ? button("buyLevel", "Buy level · 1,000 GP", "gold") : "") + (h.coins >= 3 ? button("brew", "Brew potion · 3 gold") : "") : ""}
 ${active || h.equipment.length ? `<h3>In play</h3>${active}${h.equipment.map(show).join("")}` : ""}
 <h3>Hand · ${h.hiddenCount ?? h.hand.length + h.doors.length}</h3>${
   own
     ? `<div class="traitCards heldDoors">${handDoors(s, h, change, button)}</div>${h.hand
         .slice()
         .sort(
           (a, b) =>
             Number(opts.some((o) => o.id === b)) -
             Number(opts.some((o) => o.id === a)),
         )
         .map(show)
         .join("")}`
     : ""
 }
 ${allowed && s.phase === "end" ? button("end", "End turn", "gold") : ""}`;
}
export function cardActions(s, button) {
  const opts = plays(s);
  return [...new Set(opts.map((x) => x.id))]
    .map(
      (i) =>
        `<div class="treasureRow">${details(i)}<div class="cardMoves">${opts
          .filter((o) => o.id === i)
          .map((o) => button(o.action, o.label, "upgrade"))
          .join("")}</div></div>`,
    )
    .join("");
}
