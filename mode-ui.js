import {
  modes,
  extras,
  rulesFor,
  pathAt,
  reachable,
  sky,
} from "./modes.js?v=14";

// Small tile art shares the palette and pixel grid of the dungeon.
const tiles = {
  standard:
    '<path fill="#4e2828" d="M3 14V4h2V2h6v2h2v10z"/><path fill="#cb7031" d="M5 14V5h1V4h4v1h1v9z"/><path fill="#ffe57e" d="M9 9h2v2H9z"/>',
  trail:
    '<path fill="#f3c467" d="M1 3h6v2h4V2l4 4-4 4V7H7V5H1zm0 8h6V9h2v4H1z"/><path fill="#4a2825" d="M7 1h2v14H7z"/>',
  dice: '<path fill="#ad7c43" d="M2 3h12v12H2z"/><path fill="#fff5c9" d="M2 1h12v12H2z"/><path fill="#7f3038" d="M4 3h2v2H4zm6 0h2v2h-2zM7 6h2v2H7zm-3 3h2v2H4zm6 0h2v2h-2z"/>',
  weather:
    '<path fill="#ffcc4b" d="M4 1h6v2h2v6H2V3h2z"/><path fill="#c5f2ec" d="M1 9h3V7h4V5h5v3h2v5H1z"/><path fill="#80c5de" d="M1 11h14v2H1z"/>',
  runes:
    '<path fill="#4b2b74" d="M8 0l6 6v4l-6 6-6-6V6z"/><path fill="#bf8efa" d="M8 1l5 6-5 7-5-7z"/><path fill="#fff4fc" d="M8 3l2 4-2 3-2-3z"/>',
  goals:
    '<path fill="#935f40" d="M2 2h12v12H2z"/><path fill="#ffedab" d="M2 1h12v3h-1v7h1v2H2v-2h1V4H2z"/><path fill="#b06842" d="M5 4h6v1H5zm0 2h4v1H5z"/><path fill="#bf4747" d="M9 9h5v5h-2v-1h-1v1H9z"/>',
  Ridge:
    '<path fill="#86699b" d="M0 14L8 1l8 13z"/><path fill="#f1f8fd" d="M4 8l4-7 4 7-3-1-2 2-1-2z"/><path fill="#66456d" d="M8 10l2-2 6 6H8z"/>',
  Grove:
    '<path fill="#744631" d="M7 9h2v6H7z"/><path fill="#207551" d="M8 0l7 12H1z"/><path fill="#83cf61" d="M8 0v10H2z"/>',
  Ruins:
    '<path fill="#756183" d="M1 13h14v2H1zM2 2h4v11H2zm8 4h4v7h-4z"/><path fill="#f8c47a" d="M1 1h6v3H1zm8 4h6v3H9zM3 4h1v8H3zm8 4h1v4h-1z"/>',
};
export const tile = (key) =>
  `<svg class="modeTile" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">${tiles[key]}</svg>`;
export function modeSummary(room) {
  const rules = rulesFor(room.edition, room.rules);
  const active = Object.keys(extras)
    .filter((k) => rules[k])
    .map((k) => extras[k][0]);
  return `<button data-a="tune" class="tune">${tile(rules.mode)}<span>Game mode · ${modes[rules.mode][0]}${active.length ? `<small>${active.join(" · ")}</small>` : ""}</span><b>›</b></button>`;
}
export function modeSettings(room, readonly) {
  const r = rulesFor(room.edition, room.rules);
  function option(key, [label, text], radio = false) {
    const enabled = radio ? r.mode === key : r[key];
    return `<label>${tile(key)}<span>${label}<small>${text}</small></span><input type="${radio ? "radio" : "checkbox"}" name="${radio ? "mode" : key}" value="${key}" ${enabled ? "checked" : ""} ${readonly ? "disabled" : ""}></label>`;
  }
  return `<div class="modeSettings">${Object.entries(modes)
    .map(([key, v]) => option(key, v, true))
    .join("")}
 <h3>${room.edition} add-ons</h3>${Object.entries(extras)
   .filter(([k]) => k === "weather" || room.edition === "Expanded")
   .map(([k, v]) => option(k, v))
   .join("")}
 ${room.edition === "Quick" ? "<small>Switch to Expanded for runestones and secret goals.</small>" : ""}</div>`;
}
export function rulesHelp(r) {
  if (!r) return "";
  const active = [
    r.mode === "trail" && [
      "Crossroads",
      "Choose your lane or a neighboring one. Paths shift each round. Power and escape bonuses last one turn, even if the fight changes hands. The Ruins grant one hex to keep.",
    ],
    r.mode === "dice" && [
      "Dice Run",
      "Roll before opening the door. A 2–4 adds 1 power and a 5–6 adds 2. A 1 clears this turn’s bonus. Keep it at any time or bank automatically at +3.",
    ],
    r.weather && [
      "Weather",
      "Tap the scene’s weather icon to see the effect for this round. It applies once per encounter, including when a helper joins.",
    ],
    r.runes && [
      "Runestones",
      "Tap an equipped item in Loadout outside combat to bind or move your +1 rune. When the item leaves play, you can use the rune again.",
    ],
    r.goals && [
      "Secret goals",
      "Tap your goal in Loadout to see its requirements. Claim it on your turn outside combat for a permanent +1 power. Only the bonus is public.",
    ],
  ].filter(Boolean);
  return active.length
    ? `<div class="light tip">${active.map(([name, text]) => `<p><b>${name}</b> · ${text}</p>`).join("")}</div>`
    : "";
}
export function trailView(s) {
  const last = s.party[s.t].lane ?? 1;
  const branches = [0, 1, 2].map((i) => {
    const path = pathAt(s, i);
    return `<button data-a="quest:lane:${i}" ${reachable(s, i) ? "" : "disabled"}>${tile(path.name)}<b>${path.name}</b><span>${path.text}</span></button>`;
  });
  const lines = [0, 1, 2]
    .filter((i) => reachable(s, i))
    .map(
      (i) =>
        `<line x1="${50 + i * 100}" y1="0" x2="${50 + last * 100}" y2="26"/>`,
    )
    .join("");
  return `<h2>Choose a path</h2><div class="trailMap"><div>${branches.join("")}</div>
 <svg viewBox="0 0 300 35" aria-hidden="true" stroke="#fad178" stroke-width="2" stroke-dasharray="5 3">${lines}<circle cx="${50 + last * 100}" cy="26" r="7" fill="#fff7cf" stroke-dasharray="none"/></svg></div><p>Next round · ${[0, 1, 2].map((i) => pathAt(s, i, 1).name).join(" / ")}</p>`;
}
export function diceView(s, button) {
  const dice = s.rolls
    .map((d) => `<i aria-label="Rolled ${d}">${"⚀⚁⚂⚃⚄⚅"[d - 1]}</i>`)
    .join("");
  return `<h2>Dice Run · +${s.streak} power</h2><div class="riskDice">${dice || tile("dice")}</div><p>2–4 adds 1 · 5–6 adds 2 · 1 loses the bonus<br>+3 banks automatically.</p><div class="moves">${button("push", s.streak ? "Roll again" : "Roll die", "gold")}${s.streak ? button("bank", "Keep +" + s.streak) : ""}</div>`;
}
function effects(s) {
  const now = sky(s),
    list = [];
  if (now)
    list.push([
      "weather",
      now.name,
      now.text + " Ends after round " + s.round + ".",
    ]);
  if (s.route)
    list.push([
      s.route.name,
      s.route.name,
      s.route.hex
        ? "The turn owner gained one hex."
        : s.route.text + " until the turn ends.",
    ]);
  if (s.rolls.length && s.phase !== "dice")
    list.push([
      "dice",
      s.streak ? "+" + s.streak + " power" : "Rolled 1",
      "Rolls · " +
        s.rolls.join(", ") +
        ". " +
        (s.streak ? "Bonus lasts until the turn ends." : "Bonus lost."),
    ]);
  return list;
}
export function indicator(s) {
  const lines = effects(s);
  return lines.length
    ? `<button class="conditions" data-a="quest:conditions">${lines.map(([k, n]) => tile(k) + n).join("")} <b>ⓘ</b></button>`
    : "";
}
export function conditions(s) {
  return effects(s)
    .map(
      ([k, n, text]) =>
        `<div class="effectRow">${tile(k)}<span>${n}<small>${text}</small></span></div>`,
    )
    .join("");
}
