import {
  roles,
  defaults,
  specials,
  dark,
  shadows,
  size,
  valid,
  forSeat,
  choices,
} from "./watch.js?v=11";
const portrait = (r) => {
  const i = Object.keys(roles).indexOf(r);
  return `<i class="watchArt" aria-hidden="true" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></i>`;
};
const side = (r) => (dark(r) ? "Shadows" : "Keepers");
const route = (n) => (n === 1 ? "Cove" : "Ridge");
export const watchRules =
  `<h3>Veilwatch</h3>
<p>Keepers light beacons. Shadows secretly try to put them out. First side to 4 points wins. Talk at the table or on a call. Bluff freely, but keep your screen private.</p>
<h3>Choose a crew</h3><p>The captain chooses the Cove for 1 point or the Ridge for 2. The Ridge takes one extra sailor. The captain can stay ashore.</p>
<p>Everyone votes in secret. A majority must approve. Votes are revealed together. A tie rejects the crew. Three rejections in a row give Shadows 1 point. The captain changes after every proposal.</p>
<h3>At sea</h3><p>Crew members secretly light or douse. Only Shadows can douse. A single unblocked douse gives Shadows the route’s points. Otherwise Keepers score. Only totals are revealed.</p>
<p>Shadows recognize one another except the Castaway. Special roles replace basic Keepers or Shadows.</p>` +
  specials
    .map((r) => `<p><b>${r} · ${side(r)}</b><br>${roles[r]}</p>`)
    .join("");
const action = (id, text, cls = "", off = false, pressed = null) =>
  `<button data-a="watch:${id}" class="wBtn ${cls}" ${off ? "disabled" : ""} ${pressed === null ? "" : 'aria-pressed="' + pressed + '"'}>${text}</button>`;
export function watchLobby(room, me, { esc, btn, icon }) {
  const n = room.players.length,
    capacity = Math.max(5, n),
    list = room.lineup ?? defaults;
  const section = (evil) => {
    const count = evil ? shadows(capacity) : capacity - shadows(capacity);
    const left = count - list.filter((r) => dark(r) === evil).length;
    return (
      `<section class="wFaction ${evil ? "violet" : ""}"><div class="between"><h3>${evil ? "Shadows" : "Keepers"} · ${count}</h3><small>${left < 0 ? "Remove " + -left : left + " basic"}</small></div>` +
      specials
        .filter((r) => dark(r) === evil)
        .map((r) =>
          action(
            "role:" + r,
            portrait(r) +
              `<span><b>${r}</b><small>${roles[r]}</small></span><i class="wCheck"></i>`,
            "wOption",
            !!me || (!list.includes(r) && left <= 0),
            list.includes(r),
          ),
        )
        .join("") +
      "</section>"
    );
  };
  const possible = valid(n, list);
  return `<div class="watch"><div class="wBox"><section class="wPanel">
 <div class="between"><h2>${room.code ? "Game room" : "Local crew"}</h2><b>${n} / 10</b></div>
 ${room.code ? `<div class="between"><span class="code">${room.code}</span>${btn("copy", "Copy invite", "link")}</div>` : ""}
 <div class="wGrid">${room.players.map((u, i) => `<div class="wSeat"><b>${i + 1}</b><span>${esc(u.name)}${u.bot ? " · CPU" : i === me ? " · You" : ""}</span>${!me && i ? btn("remove:" + i, icon("close"), "close") : ""}</div>`).join("")}</div>
 ${!me && n < 10 ? '<div class="wPair">' + (!room.code ? btn("add", "+ Player", "wBtn") : "") + btn("addbot", "+ Computer", "wBtn") + "</div>" : ""}
 ${me ? "<p>Waiting for the host</p>" : btn("start", n < 5 ? "Need " + (5 - n) + " more" : possible ? "Deal roles" : "Adjust roles", "wBtn amber", !possible)}
 </section><section class="wPanel"><div class="between"><h2>Roles</h2>${!me ? action("reset", "Reset", "wText") : ""}</div>
 <p>${n < 5 ? "Preview for 5 players. " : ""}Open seats get basic roles.</p>${section(false) + section(true)}</section></div></div>`;
}
export function watchTable({ main, esc, btn, send }) {
  let room,
    me,
    seat,
    s,
    passed = false,
    peek = false,
    crew = [],
    stake = 1,
    previous = "";
  const player = (i) => `#${i + 1} ${esc(room.players[i].name)}`;
  const names = (ids) => ids.map(player).join(", ");
  function clues(c) {
    const hints = [];
    if (c.friend != null) hints.push(player(c.friend) + " is a Keeper.");
    if (c.pair) hints.push(names(c.pair) + " · One Keeper, one Shadow.");
    if (c.contacts)
      hints.push(
        c.contacts.length
          ? "Known Shadows · " + names(c.contacts)
          : "No visible allies.",
      );
    if (c.source != null)
      hints.push(player(c.source) + " holds a special Keeper role.");
    if (c.scout)
      hints.push(`Voyage ${c.scout.round} · Shadows aboard: ${c.scout.count}`);
    if (c.spent) hints.push("Power spent");
    return `<div class="wIdentity ${dark(c.role) ? "violet" : ""}">${portrait(c.role)}<small>${side(c.role)}</small><h2>${c.role}</h2><p>${roles[c.role]}</p>${hints.map((t) => "<b>" + t + "</b>").join("")}</div>`;
  }
  function summary(entry) {
    const result = !entry.passed
      ? entry.penalty
        ? "Stalled · Shadows +1"
        : "Crew rejected"
      : entry.success == null
        ? "Crew approved"
        : (entry.success ? "Keepers" : "Shadows") + " +" + entry.stake;
    return `<article class="wSummary"><small>Voyage ${entry.round} · ${route(entry.stake)} · ${player(entry.captain)}</small><h3>${result}</h3>
   <p>${names(entry.crew)}</p>${entry.success != null ? `<b>${entry.douses} douse${entry.douses === 1 ? "" : "s"}${entry.shield ? " · Shield raised" : ""}</b>` : ""}
   <div class="wVotes">${entry.votes.map((v, i) => `<span class="${v ? "" : "no"}">${v ? "✓" : "✕"} ${player(i)}</span>`).join("")}</div></article>`;
  }
  function proposal() {
    const count = size(s.n, stake);
    return `<h2>Choose your crew</h2><div class="wPair">${[1, 2].map((v) => action("route:" + v, `${route(v)} · ${v} pt${v === 1 ? "" : "s"}`, "", false, v === stake)).join("")}</div>
  <div class="wGrid">${room.players.map((_, i) => action("pick:" + i, player(i), "", !crew.includes(i) && crew.length >= count, crew.includes(i))).join("")}</div>${action("propose", "Call vote · " + crew.length + " / " + count, "amber", crew.length !== count)}`;
  }
  function controls(can) {
    if (s.phase === "over")
      return `<h2>${s.score[0] >= 4 ? "Keepers" : "Shadows"} win</h2>${summary(s.history[0])}<div class="wGrid">${s.reveal.map((r, i) => `<div class="wSeat ${dark(r) ? "violet" : ""}">${portrait(r)}<span>${player(i)}<small>${r}</small></span></div>`).join("")}</div>${!me ? action("again", "Return to lobby", "amber") : ""}${btn("exit", "Leave game", "wBtn")}`;
    if (s.phase === "report")
      return (
        summary(s.history[0]) +
        (!me
          ? action(
              "ready",
              "Next captain · " + player((s.captain + 1) % s.n),
              "amber",
            )
          : "<p>Waiting for the host</p>")
      );
    let body = "";
    if (s.phase === "vote" || s.phase === "sail") {
      body = `<div class="wParty"><small>${route(s.stake)} · ${s.stake} pt${s.stake === 1 ? "" : "s"}</small><h3>${names(s.crew)}</h3></div>`;
    }
    if (!can)
      return (
        body +
        `<h3>${s.phase === "propose" ? "Choosing the crew" : s.phase === "vote" ? "Voting" : s.phase === "sail" ? "At sea" : "Reading roles"}</h3><p>Waiting for ${names(s.pending)}</p>`
      );
    if (s.phase === "deal")
      return (
        (peek ? clues(s.card) : "<h2>Your role is sealed</h2>") +
        (peek
          ? action("ready", "Hide & continue", "amber")
          : action("peek", "Reveal my role", "amber"))
      );
    if (s.phase === "propose") return proposal();
    if (s.phase === "vote")
      return (
        body +
        '<h3>Send this crew?</h3><div class="wPair">' +
        action("yes", "Approve", "green") +
        action("no", "Reject", "red") +
        "</div>"
      );
    const labels = {
      light: "Light beacon",
      douse: "Douse",
      shield: "Shield · once",
      storm: "Double douse · once",
    };
    return (
      body +
      "<h3>Secret action</h3>" +
      choices(s.card)
        .map((v) =>
          action(
            v,
            labels[v],
            v === "light" ? "green" : v === "shield" ? "amber" : "red",
          ),
        )
        .join("")
    );
  }
  function draw() {
    const local = !room.code && room.players.filter((u) => !u.bot).length > 1;
    const can = s.pending.includes(seat) && !room.players[seat].bot;
    const handoff = local && can && s.phase !== "report" && !passed;
    const review =
      s.phase !== "over" &&
      s.phase !== "deal" &&
      (!local || (can && passed && s.phase !== "report"));
    const scoreboard = ["Keepers", "Shadows"]
      .map(
        (side, i) =>
          `<div>${side}<span aria-label="${s.score[i]} points">${[1, 2, 3, 4].map((n) => `<i class="${n <= s.score[i] ? "lit" : ""}"></i>`).join("")}</span></div>`,
      )
      .join("");
    const away = room.players
      .map((u, i) =>
        u.offline && !me && s.phase !== "over"
          ? btn("replace:" + i, "Replace " + player(i) + " with CPU", "wBtn")
          : "",
      )
      .join("");
    main.innerHTML = `<div class="watch"><div class="wBox">
   <div class="wScore">${scoreboard}</div>
   <section class="wPanel"><div class="wMinor">Captain · ${player(s.captain)} <span>Rejects ${s.stalls}/3</span></div>
   ${handoff ? `<h2>Pass to ${player(seat)}</h2>${action("open", "I’m ready", "amber")}` : controls(can)}
   ${review ? action("peek", peek ? "Hide role" : "My role", "wText") + (peek ? clues(s.card) : "") : ""}${away}
   </section>
   <details class="wPanel"><summary>Roles in play</summary>${Object.keys(roles)
     .map((r) => {
       const list = room.lineup ?? defaults;
       const count = specials.includes(r)
         ? Number(list.includes(r))
         : (dark(r) ? shadows(s.n) : s.n - shadows(s.n)) -
           list.filter((v) => dark(v) === dark(r)).length;
       return count
         ? `<div class="wSeat">${portrait(r)}<span>${r} × ${count}<small>${roles[r]}</small></span></div>`
         : "";
     })
     .join("")}</details>
   ${s.history.length ? `<details class="wPanel"><summary>Voyage log · ${s.history.length}</summary>${s.history.map(summary).join("")}</details>` : ""}
   </div></div>`;
  }
  return {
    paint(state, i) {
      room = state;
      me = i;
      const raw = room.s;
      seat =
        room.code || raw.phase === "report"
          ? i
          : (raw.pending.find((j) => !room.players[j].bot) ?? 0);
      s = me ? raw : forSeat(raw, seat);
      const id = s.rev + "-" + seat;
      if (previous !== id) {
        previous = id;
        passed = peek = false;
        stake = 1;
        crew = [];
        scrollTo(0, 0);
      }
      draw();
    },
    click(key, arg) {
      if (key === "open") passed = true;
      else if (key === "peek") peek = !peek;
      else if (key === "route") {
        stake = Number(arg);
        crew = crew.slice(0, size(s.n, stake));
      } else if (key === "pick") {
        const i = Number(arg);
        crew = crew.includes(i) ? crew.filter((v) => v !== i) : [...crew, i];
      } else {
        peek = passed = false;
        send(seat, key === "propose" ? { crew, stake } : key, s.rev);
        return;
      }
      draw();
    },
  };
}
