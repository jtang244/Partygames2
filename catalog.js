import { goalStatus } from "./modes.js?v=14";
import { tile } from "./mode-ui.js?v=14";
import { doors, doorTypes, monsterPower } from "./doors.js?v=14";
import {
  cards,
  description,
  blocked,
  traitTypes,
  cardPower,
} from "./cards.js?v=14";
import {
  plays,
  traitWindow,
  traitActions,
  mayHex,
  saleItems,
  sale,
} from "./adventure.js?v=14";
// Each atlas is a 5×5 grid in deck order. The two reprints use their first copy's art.
// The original Door sheet has gaps where retired cards used to be.
const doorSlots = { "Cold Forge": 18, "Ember Sigil": 21 };
const art = new Map(
  doorTypes.map(({ name }, i) => [name, ["doors", doorSlots[name] ?? i]]),
);
const uniqueTreasures = [...new Set(cards.map((c) => c.name))];
uniqueTreasures.forEach((name, i) =>
  art.set(name, [["gear", "relics", "magic"][Math.floor(i / 25)], i % 25]),
);
export function artwork(name) {
  const [sheet, index] = art.get(name);
  return `<i class="cardArt" aria-hidden="true" style="background-image:url(art/cards/${sheet}.webp?v=10);background-position:${(index % 5) * 25}% ${Math.floor(index / 5) * 25}%"></i>`;
}
const colors = {
  Goal: "#316283",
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
    h?.rune === i ? "Runestone · +1 included" : "",
    c.value ? c.value.toLocaleString("en-US") + " GP" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return face(
    c.name,
    c.gear ? "Gear" : "Treasure",
    bonus ? (h?.rune === i ? "◆ " : "") + "+" + bonus : "",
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
      button(o.action, o.label, o.action.startsWith("card:") ? "upgrade" : ""),
    )
    .join("");
  return details(i, h, moves);
}
function inventoryOptions(s) {
  const h = s.party[s.t];
  const binds =
    s.rules?.runes &&
    traitWindow(s.phase) &&
    s.respond == null &&
    s.t === s.owner
      ? h.equipment
          .filter((i) => h.rune !== i)
          .map((id) => ({
            id,
            action: "bind:" + id,
            label: h.rune == null ? "Bind rune · +1" : "Move rune here · +1",
          }))
      : [];
  return [
    ...binds,
    ...plays(s),
    ...saleItems(s).map((id) => ({
      id,
      action: "offer:" + id,
      label: "Sell…",
    })),
  ];
}
function goalCard(h, button, change) {
  const goal = goalStatus(h);
  if (!goal) return [];
  return [
    face(
      goal.name,
      "Goal",
      goal.progress,
      goal.text + " Claim for +1 power for the rest of the game.",
      change && goal.ready
        ? button("claim", "Claim · +1 power", "upgrade")
        : "",
      '<i class="cardArt goalArt">' + tile("goals") + "</i>",
    ),
  ];
}
export function hand(s, h, button, allowed, showGoal = true) {
  const opts = allowed ? inventoryOptions(s) : [];
  const change = allowed && traitWindow(s.phase);
  return [
    ...(showGoal ? goalCard(h, button, change) : []),
    ...h.doors.map((name) => held(s, h, name, change, button)),
    ...h.hand.map((i) => treasure(i, h, opts, button)),
  ];
}
export function treasurePanel(s, p, button, allowed, own = true) {
  const h = s.party[p],
    change = allowed && traitWindow(s.phase);
  const opts = allowed ? inventoryOptions(s) : [];
  const active = traitActions(h)
    .filter((o) => o.action.startsWith("dropTrait:"))
    .map((o) => doorCard(o.name, h, change ? button(o.action, o.label) : ""));
  const gear = [
    ...active,
    ...h.equipment.map((i) => treasure(i, h, opts, button)),
  ];
  const count = h.hiddenCount ?? h.hand.length + h.doors.length;
  return `<div class="supplies">${allowed && saleItems(s).length ? button("offer", "Sell items", "smallBtn") : ""}<span>${s.treasuresLeft ?? s.deck.length} in deck</span></div>
 ${h.badge ? "<p>Goal earned · +1 power</p>" : own ? spread(goalCard(h, button, change), "objective") : ""}
 ${s.rules?.runes && own && h.rune == null ? "<p>Tap equipped gear to bind your +1 rune.</p>" : ""}
 ${gear.length ? "<h3>In play</h3>" + spread(gear, "inPlay") : ""}
 <h3>Hand · ${count}</h3>${own ? spread(hand(s, h, button, allowed, false), "heldDoors") : ""}
 ${resources(s, h, button, allowed)}
 ${allowed && s.phase === "end" ? button("end", "End turn", "gold") : ""}`;
}
export function cardActions(s, button) {
  const h = s.party[s.respond ?? s.t];
  const opts = s.edition ? plays(s) : [];
  const hex =
    s.phase === "reaction" && mayHex(s, s.respond ?? s.t)
      ? [hexCard(h, button, true)]
      : [];
  const ids = [...new Set(opts.map((o) => o.id))];
  return spread(
    [...hex, ...ids.map((i) => treasure(i, h, opts, button))],
    "cardRail",
  );
}
export function quickCard(id, name, type, stat, effect, moves = "") {
  const art = `<i class="cardArt" aria-hidden="true" style="background-image:url(art/cards/quick.webp);background-size:600% 600%;background-position:${(id % 6) * 20}% ${Math.floor(id / 6) * 20}%"></i>`;
  return face(name, type, stat, effect, moves, art);
}
function hexCard(h, button, allowed) {
  return quickCard(
    34,
    "Hex",
    "Curse",
    "×" + h.hexes,
    "+2 monster power.",
    allowed ? button("hex", "Cast hex", "upgrade") : "",
  );
}
export function resources(s, h, button, allowed) {
  const active =
    allowed && s.phase === "reaction" && mayHex(s, s.respond ?? s.t);
  return h.hexes
    ? "<h3>Supplies</h3>" + spread([hexCard(h, button, active)])
    : "";
}

const gp = (n) => n.toLocaleString("en-US") + " GP";
// The draft lives only in this dialog. The host receives just the selected
// IDs when confirmed and rechecks their ownership, values and level cap.
export function openSale(s, first, dialog, pop, btn) {
  const items = saleItems(s);
  if (!items.length) return;
  const hero = s.party[s.t];
  const row = (id) => `<label class="saleItem">
    <input type="checkbox" value="${id}" ${id === first ? "checked" : ""}>
    ${artwork(cards[id].name)}
    <span>${cards[id].name}${hero.equipment.includes(id) ? "<small>Equipped</small>" : ""}</span>
    <b>${gp(cards[id].value)}</b></label>`;
  pop(
    "Sell items",
    `<section class="salePicker">
    <p>1,000 GP per level. No change. Combat earns the final level.</p>
    <div class="saleList">${items.map(row).join("")}</div>
    <output aria-live="polite"></output>
    <div class="row">${btn("close", "Cancel")}${btn("quest:confirmSale", "Sell", "btn blue", true)}</div>
  </section>`,
  );
  const picker = dialog.querySelector(".salePicker");
  const confirm = picker.querySelector(".blue");
  function preview() {
    const ids = Array.from(picker.querySelectorAll("input:checked"), (el) =>
      Number(el.value),
    );
    const { total, levels, unused } = sale(s, ids);
    picker.querySelector("output").textContent =
      gp(total) +
      (levels
        ? unused
          ? " · " + gp(unused) + " lost"
          : " · Exact"
        : " · " + gp(1000 - total) + " short");
    confirm.disabled = !levels;
    confirm.textContent = levels
      ? "Sell for " + levels + " level" + (levels === 1 ? "" : "s")
      : "Sell";
    confirm.dataset.a = "quest:sell:" + ids.join(",");
  }
  picker.addEventListener("change", preview);
  preview();
  picker.querySelector("input:checked")?.scrollIntoView({ block: "nearest" });
}
