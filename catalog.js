import { heroLabel } from "./avatar.js?v=6";
import { cards, description, blocked } from "./cards.js?v=6";
import { plays } from "./adventure.js?v=6";
const art = [
  3, 6, 6, 2, 15, 2, 3, 3, 1, 0, 4, 3, 0, 15, 15, 15, 3, 7, 2, 3, 3, 0, 1, 0, 6,
  0, 0, 1, 3, 6, 5, 1, 6, 6, 6, 4, 4, 6, 11, 11, 1, 4, 12, 13, 6, 15, 9, 10, 8,
  9, 10, 8, 10, 9, 9, 10, 8, 9, 10, 8, 9, 6, 14, 15, 15, 0, 15, 14, 14, 15,
];
const details = (i) => {
  const c = cards[i];
  return `<div class="treasureFace"><span style="--pos:${((art[i] % 4) * 100) / 3}% ${(Math.floor(art[i] / 4) * 100) / 3}%"><i>${String(i + 1).padStart(2, "0")}</i></span><div><b>${c.name}</b><small>${description(i)}</small></div></div>`;
};
export function catalog() {
  return `<p>Expanded · 70 treasures in sheet order. Each copy has its own number. Gear stays equipped until removed. Other cards are used once.</p>
 <label>Find a card<input type="search" id="findCard" placeholder="Name, ability or restriction"></label>
 <div class="catalog">${cards.map((c, i) => `<div class="treasureRow">${details(i)}<em>${c.gear ? "Gear" : "One use"} · ${c.value ? c.value + " gold pieces" : "No value"}</em></div>`).join("")}</div>`;
}
export function treasurePanel(s, p, button, allowed) {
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
  const label = heroLabel(h);
  return `<div class="supplies">${label ? "<span>" + label + "</span>" : ""}<span>${h.gold} GP</span><span>${h.coins} gold</span></div>
 <p>${h.potions} potion${h.potions === 1 ? "" : "s"} · ${h.hexes} hex · ${s.deck.length} left in deck</p>
 ${allowed && ["door", "end"].includes(s.phase) ? (h.gold >= 1000 && h.level < s.max - 1 ? button("buyLevel", "Buy level · 1,000 GP", "gold") : "") + (h.coins >= 3 ? button("brew", "Brew potion · 3 gold") : "") : ""}
 ${h.equipment.length ? `<h3>Equipped · ${h.equipment.length}</h3>${h.equipment.map(show).join("")}` : ""}
 <h3>Hand · ${h.hand.length}</h3>${
   h.hand
     .slice()
     .sort(
       (a, b) =>
         Number(opts.some((o) => o.id === b)) -
         Number(opts.some((o) => o.id === a)),
     )
     .map(show)
     .join("") || "<p>No cards in hand.</p>"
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
