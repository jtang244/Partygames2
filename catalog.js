import { doors, doorTypes, monsterPower } from "./doors.js?v=8";
import {
  cards,
  description,
  blocked,
  traitTypes,
  traitSlot,
} from "./cards.js?v=8";
import { plays, traitWindow, traitActions } from "./adventure.js?v=8";
const art = [
  3, 6, 6, 2, 15, 2, 3, 3, 1, 0, 4, 3, 0, 15, 15, 15, 3, 7, 2, 3, 3, 0, 1, 0, 6,
  0, 0, 1, 3, 6, 5, 1, 6, 6, 6, 4, 4, 6, 11, 11, 1, 4, 12, 13, 6, 15, 9, 10, 8,
  9, 10, 8, 10, 9, 9, 10, 8, 9, 10, 8, 9, 6, 14, 15, 15, 0, 15, 14, 14, 15,
];
const details = (i) => {
  const c = cards[i];
  return `<div class="treasureFace"><span style="--pos:${((art[i] % 4) * 100) / 3}% ${(Math.floor(art[i] / 4) * 100) / 3}%"><i>${String(i + 1).padStart(2, "0")}</i></span><div><b>${c.name}</b><small>${description(i)}</small></div></div>`;
};
const crests = {
  Warrior: ["#922e25", "M12 2 21 6V12Q20 19 12 22Q4 19 3 12V6ZM12 5V19M6 9H18"],
  Wizard: [
    "#574493",
    "M12 2 14.5 9.5 22 12 14.5 14.5 12 22 9.5 14.5 2 12 9.5 9.5ZM4 3V7M2 5H6M19 17V21M17 19H21",
  ],
  Thief: [
    "#414963",
    "M2 6Q6 6 12 9Q18 6 22 6L21 13Q18 20 12 15Q6 20 3 13ZM6 11 9 12M18 11 15 12",
  ],
  Cleric: ["#98641e", "M9 2H15V7H21V13H15V22H9V13H3V7H9Z"],
  Elf: ["#167458", "M21 3Q2 3 5 18Q20 23 21 3ZM3 21 16 8M10 14V10M12 12H16"],
  Dwarf: ["#954125", "M4 3H20V10H4ZM10 10V21H14V10M7 3V10M17 3V10"],
  Halfling: [
    "#526f2a",
    "M12 12C1 3 14 0 12 7C17 0 22 10 12 12C23 6 24 19 17 16C20 23 9 23 12 12C8 23 1 16 6 14C0 10 5 5 12 12ZM12 12Q10 19 4 21",
  ],
};
function traitCard(name, control = "", active = false) {
  const [color, path] = crests[name];
  return `<div class="traitCard${active ? " inPlay" : ""}" style="--crest:${color}"><div>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>
  <div><small>${traitSlot(name) === "role" ? "Class" : "Race"}</small><b>${name}</b></div></div>${control}</div>`;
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
const emblems = {
  Monster: [
    "#872c21",
    "M4 4L9 7H15L20 4L19 11L21 15L16 20H8L3 15L5 11ZM7 11L10 12M17 11L14 12M10 16H14",
  ],
  Curse: [
    "#602b89",
    "M3 12Q12 -1 21 12Q12 25 3 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12M12 2V5M12 19V22",
  ],
  Cache: [
    "#966222",
    "M3 10V7Q3 4 6 4H18Q21 4 21 7V20H3ZM3 10H21M10 10V14H14V10M7 4V20M17 4V20",
  ],
};
function doorTile(card, h, controls = "") {
  const { type, name, text, id } = card;
  const [color, path] = emblems[type];
  const detail =
    type === "Monster"
      ? h
        ? monsterPower(h, id) + " power"
        : "Hunt from hand after a peaceful door."
      : text;
  return `<div class="doorCard treasureRow" style="--crest:${color}"><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><div><small>${type}</small><b>${name}</b><small>${detail}</small></div></div>${controls}</div>`;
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
          controls = `<details><summary>Cast curse</summary><div class="cardMoves">${s.party.map((_, p) => button("cast:" + name + ":" + p, p === s.t ? "Self" : "P" + (p + 1))).join("")}</div></details>`;
      }
      return doorTile(card, h, controls);
    })
    .join("");
}
export function catalog() {
  return `<label>Find a card<input type="search" id="findCard" placeholder="Name, ability or restriction"></label>
 <div class="catalog">${traitTypes.map((name) => `<div class="treasureRow traitEntry">${traitCard(name)}</div>`).join("")}${doorTypes
   .filter((d) => emblems[d.type])
   .map((d) => doorTile(d))
   .join(
     "",
   )}${cards.map((c, i) => `<div class="treasureRow">${details(i)}<em>${c.gear ? "Gear" : "One use"} · ${c.value ? c.value + " gold pieces" : "No value"}</em></div>`).join("")}</div>`;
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
    return `<div class="treasureRow">${details(i)}${reason && !description(i).includes(reason) ? "<em>" + reason + "</em>" : ""}${buttons ? '<div class="cardMoves">' + buttons + "</div>" : ""}</div>`;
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
