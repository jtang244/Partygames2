import { rulesVersion, rulesFor, configure } from "./modes.js?v=14";
import { modeSummary, modeSettings, rulesHelp } from "./mode-ui.js?v=14";
import * as watch from "./watch.js?v=11";
import { watchLobby, watchTable, watchRules } from "./watch-ui.js?v=11";
import { seatState } from "./adventure.js?v=14";
import {
  paints,
  editor,
  appearance,
  portrait,
  safePortrait,
} from "./avatar.js?v=14";
import { catalog } from "./catalog.js?v=14";
import * as loot from "./loot.js?v=14";
import { dungeon, instructions } from "./dungeon.js?v=14";
import { pieceNames, walkTime, throwTime } from "./motion.js?v=3";
import { home, sky, icon } from "./home.js?v=13";
import {
  start,
  move as cityMove,
  bot,
  price,
  fee,
  deeds,
  names,
  total,
  rent,
  full,
  actor as cityActor,
  colors,
  range,
  alive,
  minBid,
  district,
  group,
} from "./rules.js?v=3";
let selected = "city",
  quest;
let tableWatch;
const isWatch = () => (room?.game ?? selected) === "watch";
const limit = () => (isWatch() ? 10 : 6);
const isLoot = () => (room?.game ?? selected) === "loot";
const actor = (s) => (s.kind === "loot" ? loot.actor(s) : cityActor(s));
const move = (s, a) => (s.kind === "loot" ? loot.move(s, a) : cityMove(s, a));
const gameTitle = () =>
  isWatch() ? "Veilwatch" : isLoot() ? "Lootbound" : "City Tycoon";

const $ = (q) => document.querySelector(q),
  main = $("main"),
  dialog = $("dialog");
const btn = (a, label, c = "btn", disabled = false) =>
  `<button class="${c}" ${a === "rotate" ? 'aria-label="Rotate board"' : a === "close" ? 'aria-label="Close"' : ""} data-a="${a}" ${disabled ? "disabled" : ""}>${label}</button>`;
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const nameField = () =>
  `<label>Your name<input id="name" maxlength="16" placeholder="Player" value="${esc(localStorage.nickname || "")}" autocomplete="nickname"></label>`;
let sound = localStorage.sound !== "off",
  audio,
  timer,
  room,
  me = 0,
  peer,
  host,
  connections = [],
  secrets = [],
  view,
  botTimer,
  connecting,
  retry;
function beep(freq = 460) {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.frequency.value = freq;
  osc.frequency.exponentialRampToValueAtTime(
    freq * 1.36,
    audio.currentTime + 0.08,
  );
  gain.gain.setValueAtTime(0.06, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.15);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.16);
}
function notice(t) {
  clearTimeout(timer);
  $("#notice").textContent = t;
  timer = setTimeout(() => ($("#notice").textContent = ""), 3400);
}
let customization, customSeat;
function clearEditor() {
  customization?.dispose();
  customization = null;
  dialog.classList.remove("customizing");
}
dialog.addEventListener("close", clearEditor);
function pop(title, body) {
  clearEditor();
  dialog.innerHTML = `<div class="stack"><div class="between"><h2>${title}</h2>${btn("close", icon("close"), "close")}</div>${body}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function bar() {
  $("header")?.remove();
  if (room?.s) {
    main.insertAdjacentHTML(
      "beforebegin",
      `<header class="playing"><div class="bar"><button class="back" data-a="leave" aria-label="Leave game">${icon("back")}</button><span class="roundNum">${isWatch() ? `Veilwatch <small>Voyage ${room.s.round}</small>` : isLoot() ? `Lootbound <small>Round ${room.s.round}</small>` : `Round ${room.s.round} <small>/ ${room.s.max}</small>`}</span><div class="row"><button aria-label="Toggle sound" data-a="sound">${icon(sound ? "sound" : "mute")}</button><button aria-label="Rules" data-a="help">${icon("help")}</button></div></div></header>`,
    );
    return;
  }

  main.insertAdjacentHTML(
    "beforebegin",
    `<header><div class="bar"><button class="brand" data-a="${room ? "leave" : "home"}">${room ? icon("back") + gameTitle() : '<img src="die.svg" alt="">Boardly'}</button>
 <div class="row"><button aria-label="Toggle sound" data-a="sound" class="round">${icon(sound ? "sound" : "mute")}</button>${room ? btn("help", icon("help") + " Rules", "help") : btn("join", icon("join") + " Join room", "help")}</div></div></header>`,
  );
}
function library() {
  bar();
  main.innerHTML = home();
  const seats = main.querySelector("#seats");
  seats.onchange = () => {
    const count = Number(seats.value);
    for (const box of main.querySelectorAll(".boxArt")) {
      box.hidden = count > 0 && (box.classList.contains("watch") ? count < 5 : count > 6);
    }
  };
}
function play() {
  pop(
    gameTitle(),
    `<p class="muted">${isWatch() ? "5–10" : "2–6"} players · ${isWatch() ? "Hidden roles" : isLoot() ? "Dungeon adventure" : "Property trading"}</p>${nameField()}${btn("host", icon("plus") + "Host a room", "btn primary")}${btn("join", icon("join") + "Join a room")}${btn("local", icon("people") + "Play locally or vs computer", "light")}`,
  );
}
function help() {
  if (isWatch())
    return pop("How to play", watchRules + btn("close", "Got it", "btn blue"));
  if (isLoot())
    return pop(
      "How to play",
      rulesHelp(room?.rules) +
        instructions +
        btn("catalog", "Browse cards", "btn") +
        btn("close", "Got it", "btn blue"),
    );
  pop(
    "How to play",
    `<h3>City Tycoon</h3><p>Start with $750. Finish with the most cash and property value, or be the last player standing.</p>
 <div class="light tip">Swipe the dice up or tap Roll dice. Tap any space to inspect it. Open Full board and select a numbered marker for player assets. Close up follows the current piece.</div>
 <p>Roll two dice to move clockwise. Collect $200 each time you pass Port. News brings surprises, transit costs $30, tax costs $100, and Expo and Park pay $100.</p>
 <p>Buy a vacant block or put it up for auction. Bidding rotates, and passing is final. Highest bid wins. If everyone passes, it stays vacant.</p>
 <p>Collect rent when rivals visit. Own all blocks of one color to double rent. Build up to three houses per block. Each house adds another base rent.</p>
 <p>Before rolling or after resolving a landing, open Build to add houses or Trade to offer a deal. One offer per turn. Rivals can accept or decline.</p>
 <p>Short on rent or fees? The bank sells your cheapest properties first for 70% of value. Unpaid debt eliminates you. Final wealth counts buildings and land at full list price.</p>${btn("close", "Got it", "btn blue")}`,
  );
}
function nickname() {
  return (localStorage.nickname =
    $("#name")?.value.trim().slice(0, 16) || "Player");
}
const player = (
  name,
  bot = false,
  piece = room ? freePiece(room.players) : 0,
) => ({
  name,
  bot,
  piece,
  offline: false,
  ...(isLoot()
    ? {
        gender: loot.genders[(room?.players.length ?? (bot ? 1 : 0)) % 2],
      }
    : {}),
});
const roomId = (code) => "boardly-ct-v1-" + code;
function disconnect() {
  clearTimeout(connecting);
  clearTimeout(retry);
  const old = peer;
  peer = null;
  old?.destroy();
  host = null;
  connections = [];
  secrets = [];
}
function leave() {
  quest?.dispose();
  quest = null;
  tableWatch = undefined;
  disconnect();
  clearTimeout(botTimer);
  clearTimeout(arrivalTimer);
  clearTimeout(landTimer);
  throwing = false;
  roller?.dispose();
  roller = null;
  view?.dispose();
  view = null;
  room = null;
  me = 0;
  dialog.close();
  history.replaceState(null, "", location.pathname);
  library();
  scrollTo(0, 0);
}
function join(code = "") {
  pop(
    "Join room",
    `${nameField()}<label>Room code<input id="code" autocomplete="off" maxlength="6" style="text-transform:uppercase" placeholder="ABC123" value="${esc(code)}"></label>${btn("connect", "Join game", "btn primary")}`,
  );
}
function fail(msg) {
  disconnect();
  if (room && me) {
    pop(
      "Connection lost",
      `<p>${esc(msg)}</p>${btn("again", "Reconnect", "btn primary")}${btn("exit", "Back to home")}`,
    );
    return;
  }
  pop(
    "Room unavailable",
    `<p>${esc(msg)}</p>${btn(isWatch() ? "play:watch" : isLoot() ? "play:loot" : "play", "Back to game options")}`,
  );
}
function network(code, name) {
  disconnect();
  const joining = !!code;
  code ||= Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (v) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v % 32],
  ).join("");
  pop(
    joining ? "Joining room…" : "Opening room…",
    "<p>Connecting to the room service.</p>" + btn("cancel", "Cancel"),
  );
  // PeerJS's public ICE defaults with TCP alternatives for restrictive networks.
  const options = {
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        {
          urls: ["us", "eu"].flatMap((region) =>
            ["", "?transport=tcp"].map(
              (suffix) => "turn:" + region + "-0.turn.peerjs.com:3478" + suffix,
            ),
          ),
          username: "peerjs",
          credential: "peerjsp",
        },
      ],
    },
  };
  const net = (peer = joining
    ? new Peer(options)
    : new Peer(roomId(code), options));
  connecting = setTimeout(() => {
    if (peer === net)
      fail(
        "Connection timed out. Check your network or try another connection.",
      );
  }, 18000);
  net.on("error", (e) => {
    if (peer !== net || (room && !me)) return;
    if (room && host?.open) return;
    fail(
      e.type === "peer-unavailable"
        ? "Room not found. Check your code and make sure the host is online."
        : "Could not reach the room. Check your network and try again.",
    );
  });
  net.on("disconnected", () => {
    if (peer === net && !net.destroyed)
      retry = setTimeout(() => {
        if (peer === net && net.disconnected) net.reconnect();
      }, 2500);
  });
  net.on("open", () => {
    if (peer !== net) return;
    if (!joining) {
      if (room) return;
      clearTimeout(connecting);
      me = 0;
      room = {
        game: selected,
        edition: isLoot() ? "Expanded" : "Quick",
        ...(isLoot() ? { rules: rulesFor("Expanded") } : {}),
        code,
        players: [player(name)],
        max: 12,
      };
      dialog.close();
      paint();
      return;
    }
    if (host?.open) return;
    const id = "ct-" + code;
    const key = sessionStorage[id] || crypto.randomUUID();
    sessionStorage[id] = key;
    const c = (host = net.connect(roomId(code), {
      reliable: true,
      metadata: { name, key, rulesVersion },
    }));
    c.on("data", (data) => {
      if (peer !== net || host !== c) return;
      if (data.error) return fail(data.error);
      if (data.room?.code !== code || !data.room.players?.[data.seat]) return;
      clearTimeout(connecting);
      if (!room || dialog.textContent.includes("Joining room")) dialog.close();
      me = data.seat;
      if (
        data.room.game === "loot" &&
        data.room.rules?.version !== rulesVersion
      )
        return fail(
          "Lootbound versions differ. Check that everyone has the latest version.",
        );
      room = data.room;
      paint();
    });
    c.on("close", () => {
      if (peer === net && host === c)
        fail(
          "The host disconnected. You can rejoin if the host is still online.",
        );
    });
  });
  if (!joining)
    net.on("connection", (c) => {
      c.on("open", () => {
        if (peer !== net || !room) return;
        const { name, key } = c.metadata || {};
        if (isLoot() && c.metadata?.rulesVersion !== rulesVersion) {
          c.send({
            error:
              "Lootbound versions differ. Check that everyone has the latest version.",
          });
          setTimeout(() => c.close(), 800);
          return;
        }
        let i = secrets.findIndex((x) => x === key);
        if (
          typeof key !== "string" ||
          key.length !== 36 ||
          (i < 0 && (room.s || room.players.length >= limit())) ||
          (i >= 0 && connections[i]?.open)
        ) {
          c.send({
            error: "Room is full, already started, or this seat is in use.",
          });
          setTimeout(() => c.close(), 800);
          return;
        }
        if (i < 0) {
          i = room.players.length;
          room.players.push(player(String(name).slice(0, 16) || "Guest"));
        }
        secrets[i] = key;
        connections[i] = c;
        room.players[i].offline = false;
        c.on("data", (d) => {
          const k = connections.indexOf(c);
          if (isWatch()) {
            if (k >= 1 && room?.s && watch.move(room.s, k, d?.a, d?.rev))
              publish();
            return;
          }
          if (k >= 1 && !room?.s && Number.isInteger(d?.pick)) {
            changePiece(k, d.pick, d.hero);
            return;
          }
          if (
            k >= 1 &&
            room?.s &&
            actor(room.s) === k &&
            d?.rev === room.s.rev &&
            move(room.s, d.a)
          )
            publish();
        });
        c.on("close", () => {
          const k = connections.indexOf(c);
          if (peer !== net || k < 1) return;
          if (!room.s) remove(k);
          else {
            room.players[k].offline = true;
            publish();
          }
        });
        publish();
      });
    });
}
function publish() {
  connections.forEach((c, i) => {
    if (c?.open)
      c.send({
        room:
          isWatch() && room.s
            ? { ...room, s: watch.forSeat(room.s, i) }
            : room.s?.edition
              ? { ...room, s: seatState(room.s, i) }
              : room,
        seat: i,
      });
  });
  paint();
}
function remove(i) {
  room.players.splice(i, 1);
  const [c] = connections.splice(i, 1);
  secrets.splice(i, 1);
  c?.close();
  publish();
}
function person(i) {
  const u = room.players[i];
  return `<div class="person"><span class="token" style="--color:${isLoot() ? paints[u.piece] : colors[i]}">${i + 1}</span><b>${esc(u.name)}${u.offline ? " (away)" : u.bot ? " · CPU" : room.code && i === me ? " · You" : ""}</b></div>`;
}
function freePiece(players) {
  return pieceNames.findIndex((_, i) => !players.some((p) => p.piece === i));
}
function changePiece(seat, id, hero) {
  if (
    room.s ||
    !Number.isInteger(id) ||
    id < 0 ||
    id >= pieceNames.length ||
    !room.players[seat]
  )
    return;
  const other = room.players.find((p, i) => i !== seat && p.piece === id);
  if (other && room.code && !other.bot) return;
  if (isLoot() && hero) {
    if (!loot.genders.includes(hero.gender)) return;
    const { gender } = hero;
    Object.assign(room.players[seat], {
      gender,
      avatar: appearance(hero.avatar, gender),
      portrait: safePortrait(hero.portrait),
    });
  }
  if (other) {
    other.piece = room.players[seat].piece;
  }
  room.players[seat].piece = id;
  publish();
}
function editionMenu() {
  const expanded = room.edition === "Expanded";
  return `<div class="edition"><div class="between"><h3>Game version</h3>${btn("catalog", "Card list", "link")}</div>
 ${me ? `<b>${room.edition} · Host’s choice</b>` : `<div class="versionTabs">${loot.editions.map((v) => `<button data-a="edition:${v}" aria-pressed="${v === room.edition}">${v}</button>`).join("")}</div>`}
 <small>${expanded ? "Mixed doors · 70 treasures" : "Fast turns · Three gear slots"}</small>${modeSummary(room)}</div>`;
}
function piecePicker(i) {
  if (isLoot()) {
    pop("Customize hero", '<div id="editor"></div>');
    dialog.classList.add("customizing");
    customSeat = i;
    const swatches = loot.heroes
      .map((color, k) => {
        const taken = room.players.some(
          (p, j) => j !== i && p.piece === k && !p.bot,
        );
        return `<button data-piece="${k}" aria-label="${color}" style="--paint:${paints[k]}" ${room.code && taken ? "disabled" : ""}></button>`;
      })
      .join("");
    customization = editor($("#editor"), room.players[i], swatches);
    return;
  }
  const choices = pieceNames
    .map((name, k) => {
      const taken = room.players.some(
        (p, j) => j !== i && p.piece === k && !p.bot,
      );
      return btn(
        "pick:" + i + ":" + k,
        `<img src="art/piece${k}.webp?v=5" alt="">${name}`,
        "pieceOption" + (room.players[i].piece === k ? " chosen" : ""),
        !!(room.code && taken),
      );
    })
    .join("");
  pop(
    "Choose a piece",
    person(i) +
      '<div class="pieces">' +
      choices +
      "</div><small>Each player has a different gold piece. The base matches your player color.</small>",
  );
}
function seatPiece(i) {
  const k = room.players[i].piece;
  const u = room.players[i];
  const editable = !room.code || me === i || (!me && u.bot);
  if (isLoot()) {
    const content = `<img src="${portrait(u)}" alt="${loot.heroes[k]} · ${u.gender}">`;
    return editable
      ? `<button class="pieceChoice heroChoice" data-a="choose:${i}" aria-label="Edit ${esc(u.name)}’s hero">${content}${icon("edit")}</button>`
      : `<div class="pieceChoice heroChoice assigned">${content}</div>`;
  }
  const content = `<img src="art/piece${k}.webp" alt="">${pieceNames[k]}`;
  return editable
    ? btn("choose:" + i, content, "pieceChoice")
    : '<div class="pieceChoice assigned">' + content + "</div>";
}
function lobby() {
  if (me && isLoot() && dialog.open && dialog.querySelector(".modeSettings"))
    dialog.querySelector(".modeSettings").outerHTML = modeSettings(room, true);
  if (isWatch()) {
    tableWatch = undefined;
    main.innerHTML = watchLobby(room, me, { btn, esc, icon });
    return;
  }
  let { code, players, max } = room;
  main.innerHTML =
    (isLoot() ? '<div class="groveSky"></div>' : sky()) +
    `<div class="lobby"><div class="panel stack">
 <h2>${code ? "Game room" : "Local game"}</h2>
 ${code ? `<div class="between light"><span class="code">${code}</span>${btn("copy", "Copy invite", "link")}</div><p class="tip muted">Share the code with friends. Keep the host’s tab open during play.</p>` : isLoot() ? "" : '<p class="muted">Pass one device around or add computer opponents.</p>'}
 ${isLoot() ? editionMenu() : ""}
 <div class="between"><h3>Players · ${players.length}/6</h3>${me ? "" : btn("addbot", "+ Computer", "link", players.length === 6)}</div>
 ${players.map((u, i) => `<div class="between">${person(i)}<div class="row">${seatPiece(i)}${!me && i ? btn("remove:" + i, icon("close"), "close") : ""}</div></div>`).join("")}
 ${code || players.length >= 6 ? "" : btn("add", "+ Add player", "light")}
 ${isLoot() ? `${me ? "Waiting for host" : btn("start", "Enter dungeon", "btn primary", players.length < 2)}` : me ? `<p>Waiting for host · ${max} rounds</p>` : `<label>Game length<select id="rounds">${[6, 12, 24].map((n, i) => `<option value="${n}" ${max === n ? "selected" : ""}>${["Quick", "Standard", "Extended"][i]} · ${n} rounds</option>`).join("")}</select></label>${btn("start", "Start game", "btn primary", players.length < 2)}`}
 </div></div>`;
}
function act(a) {
  const s = room.s;
  if (!canPlay()) return;
  if (me) host?.send({ a, rev: s.rev });
  else if (move(s, a)) publish();
  else notice("That action is unavailable.");
}
function canPlay() {
  let s = room.s,
    q = actor(s);
  return s.phase !== "over" && !room.players[q].bot && (!room.code || me === q);
}
let arrivalTimer;
let tab = "turn",
  overview = false,
  throwing = false,
  roller,
  landTimer,
  previousActor;
const tabs = [
  ["turn", "dice", "Turn"],
  ["build", "build", "Build"],
  ["trade", "trade", "Trade"],
  ["players", "people", "Players"],
  ["log", "log", "History"],
];
function stage() {
  tab = "turn";
  overview = false;
  previousActor = null;
  main.innerHTML = `<div class="table">
 <section class="arena"><div id="board"></div>
 <div class="hud"></div>
 <div class="throwZone" hidden><button class="toss" aria-label="Throw dice"></button></div>
 </section>
 <aside><div id="sheet"></div><nav aria-label="Game actions">${tabs.map(([id, image, title]) => btn("tab:" + id, icon(image) + title, "tab")).join("")}</nav></aside>
 </div>`;
  scrollTo(0, 0);
  const stageRoot = $("#board");
  Promise.all([import("./board.js?v=4"), import("./dice.js?v=4")]).then(
    ([{ board }, { dice }]) => {
      if (stageRoot !== $("#board")) return;
      view = board(
        stageRoot,
        inspect,
        room.players.map((u, i) => u.piece ?? i),
      );
      roller = dice($(".throwZone"), () => {
        if (canPlay() && !throwing && room.s.phase === "roll") {
          beep(250);
          act("roll");
        }
      });
      if (!throwing) {
        view.update(room.s, overview);
        display();
      }
    },
  );
}
function watchPaint() {
  if (!tableWatch) {
    dialog.close();
    tableWatch = watchTable({
      main,
      esc,
      btn,
      send(p, a, rev) {
        if (me) host?.send({ a, rev });
        else if (watch.move(room.s, p, a, rev)) publish();
      },
    });
  }
  tableWatch.paint(room, me);
  if (me) return;
  const s = room.s;
  const p = s.pending.find((i) => room.players[i].bot);
  if (p !== undefined)
    botTimer = setTimeout(
      () => {
        if (watch.move(s, p, watch.bot(watch.forSeat(s, p), p), s.rev))
          publish();
      },
      s.phase === "propose" ? 950 : 320,
    );
}
function paint() {
  bar();
  clearTimeout(botTimer);
  if (!room.s) {
    lobby();
    return;
  }
  if (isWatch()) return watchPaint();
  if (isLoot()) {
    if (!quest) {
      dialog.close();
      quest = dungeon({
        main,
        btn,
        esc,
        icon,
        beep,
        canPlay,
        act,
        publish,
        pop,
        dialog,
      });
    }
    quest.paint(room, me);
    return;
  }
  const initial = !$("#board");
  if (initial) {
    if (dialog.open) dialog.close();
    stage();
  }
  const s = room.s,
    q = actor(s),
    u = room.players[q];
  const changed =
    !initial && s.rolls > 0 && main.dataset.roll !== String(s.rolls);
  main.dataset.roll = s.rolls;
  if (q !== previousActor || changed || s.bid || s.trade || s.phase === "over")
    tab = "turn";
  if (q !== previousActor && s.phase === "roll") overview = false;
  previousActor = q;
  const shouldAnimate =
    changed &&
    roller &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (shouldAnimate) {
    clearTimeout(landTimer);
    clearTimeout(arrivalTimer);
    throwing = true;
    overview = false;
    view.overview(false);
    document.querySelector(".table").classList.add("throwing");
    roller.set(false, s.dice);
    $("#sheet").innerHTML = '<div class="result"><h3>Rolling…</h3></div>';
    landTimer = setTimeout(() => {
      roller.set(false);
      view.update(room.s, overview);
      const steps = s.dice[0] + s.dice[1];
      $("#sheet").innerHTML =
        `<div class="result"><h3>Rolled ${steps}</h3></div>`;
      beep(710);
      arrivalTimer = setTimeout(() => {
        throwing = false;
        $(".table").classList.remove("throwing");
        display();
      }, walkTime(steps));
    }, throwTime);
  } else if (!throwing) {
    view?.update(s, overview);
    display();
  } else if (!changed) {
    clearTimeout(landTimer);
    clearTimeout(arrivalTimer);
    throwing = false;
    $(".table").classList.remove("throwing");
    view.update(s, overview);
    display();
  }
  if (!me && u.bot && s.phase !== "over")
    botTimer = setTimeout(
      () => {
        if (move(s, bot(s))) publish();
      },
      shouldAnimate
        ? throwTime + walkTime(s.dice[0] + s.dice[1]) + 1050
        : s.phase === "roll"
          ? 1150
          : 1550,
    );
}
function summary(p) {
  const s = room.s,
    owned = deeds(s, p);
  const houses = owned.reduce((n, i) => n + s.level[i], 0);
  return `<div class="balance">${[
    ["Cash", "$" + s.cash[p]],
    ["Properties", owned.length],
    ["Houses", houses],
    ["Wealth", "$" + total(s, p)],
  ]
    .map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`)
    .join("")}</div>`;
}
function propertyList(p) {
  const s = room.s;
  return (
    deeds(s, p)
      .map((i) =>
        btn(
          "lot:" + i,
          `<i style="background:${district[group(i)]}"></i>${names[i]} <small>Rent $${rent(s, i)}</small><b>${icon("build")}${s.level[i]}/3</b>`,
          "asset",
        ),
      )
      .join("") || '<p class="muted">No properties yet.</p>'
  );
}
function sheet() {
  const { s, players } = room,
    p = room.code ? me : actor(s);
  if (tab === "turn" || s.phase === "over") return controls();
  if (tab === "build")
    return `<h3>My properties</h3>${summary(p)}${propertyList(p)}<small>Select a property to build up to three houses.</small>`;
  if (tab === "players")
    return `<h3>Players</h3>${players.map((u, j) => btn("portfolio:" + j, person(j) + `<small>${s.out[j] ? "Out" : names[s.pos[j]]}</small><b>$${s.cash[j]}</b>`, "asset")).join("")}`;
  if (tab === "log")
    return (
      "<h3>History</h3>" +
      s.log.map((v) => '<div class="entry">' + esc(v) + "</div>").join("")
    );
  const unavailable =
    !canPlay() || s.bid || s.trade || s.out[p] || s.phase === "buy";
  return `<h3>Trade</h3>${
    unavailable
      ? "<p>Offer a trade on your turn before rolling or after settling a landing.</p>"
      : s.traded
        ? "<p>You’ve already made an offer this turn.</p>"
        : !s.own.some((v) => v >= 0)
          ? "<p>Buy a property first, then trade for cash or another block.</p>"
          : "<p>Choose a trading partner.</p>" +
            alive(s)
              .filter((j) => j !== p)
              .map((j) =>
                btn(
                  "deal:" + j,
                  person(j) +
                    "<small>" +
                    deeds(s, j).length +
                    " properties</small>" +
                    icon("trade"),
                  "asset",
                  !deeds(s, p).length && !deeds(s, j).length,
                ),
              )
              .join("")
  }`;
}
function display() {
  const { s } = room,
    q = actor(s);
  const show =
    tab === "turn" && s.phase === "roll" && !s.trade && canPlay() && !overview;
  roller?.set(show);
  $(".arena").classList.toggle("overview", overview);
  $(".hud").innerHTML =
    `<div class="between">${btn("portfolio:" + q, person(q) + "<strong>$" + s.cash[q] + "</strong>", "identity")}${btn("map", icon(overview ? "focus" : "board") + (overview ? "Close up" : "Full board"), "map")}</div>`;
  $("#sheet").innerHTML = sheet();
  $("#sheet").scrollTop = 0;
  $(".table").classList.toggle("finished", s.phase === "over");
  for (const b of document.querySelectorAll(".tab")) {
    b.setAttribute("aria-pressed", String(b.dataset.a === "tab:" + tab));
  }
}
function controls() {
  const { s, players } = room,
    p = s.t,
    q = actor(s),
    i = s.pos[p],
    can = canPlay();
  const doBtn = (a, label, disabled = false, c = "btn primary") =>
    btn("do:" + a, label, c, disabled);
  let heading = "",
    text = "",
    actions = "";
  if (s.phase === "over") {
    const ranking = alive(s).sort((a, b) => total(s, b) - total(s, a));
    return `<h2>Game over</h2><h3>${ranking
      .filter((a) => total(s, a) === total(s, ranking[0]))
      .map((a) => esc(players[a].name))
      .join(
        " & ",
      )} won!</h3>${ranking.map((a) => `<div class="between">${person(a)} $${total(s, a)}</div>`).join("")}${me ? "" : btn("start", "Play again", "btn primary")}${btn("exit", "Home")}`;
  }
  if (s.trade) {
    const { want, give, pay } = s.trade;
    heading = "Trade offer";
    text = `P${p + 1} offers ${[names[give], pay > 0 ? "$" + pay : ""].filter(Boolean).join(" + ")} for ${[names[want], pay < 0 ? "$" + -pay : ""].filter(Boolean).join(" + ")}`;
    actions =
      doBtn("accept", "Accept") + doBtn("decline", "Decline", false, "btn");
  } else if (s.bid) {
    heading = "Auction · " + names[i];
    text = s.bid.amount
      ? "P" + (s.bid.top + 1) + " leads at $" + s.bid.amount
      : "Opening bid · $10";
    actions =
      doBtn("bid:" + minBid(s), "$" + minBid(s)) +
      doBtn(
        "bid:" + (minBid(s) + 40),
        "$" + (minBid(s) + 40),
        s.cash[q] < minBid(s) + 40,
        "btn blue",
      ) +
      doBtn("pass", "Pass", false, "btn");
  } else if (s.phase === "buy") {
    heading = names[i] + " · $" + price(i);
    text = "Rent $" + rent(s, i) + " · Build $" + fee(i);
    actions =
      doBtn("buy", "Buy", s.cash[p] < price(i)) +
      doBtn("auction", "Auction", false, "btn");
  } else {
    heading = s.phase === "roll" ? "Ready to roll" : names[i];
    text = s.log[0];
    actions =
      s.phase === "roll"
        ? doBtn("roll", "Roll dice")
        : doBtn("end", "End turn");
  }
  const waiting =
    players[q].offline && !me
      ? btn("replace:" + q, "Replace with computer", "btn blue")
      : `<div class="light">Waiting for ${esc(players[q].name)}…</div>`;
  const ready = s.phase === "roll" && !s.bid && !s.trade;
  if (ready) {
    heading = can
      ? room.code
        ? "Your turn"
        : esc(players[q].name) + "’s turn"
      : esc(players[q].name) + "’s turn";
    text =
      can && !overview
        ? "Swipe the dice up or tap to throw"
        : names[i] + " · Round " + s.round;
  }
  return `<div class="turnRow"><div><h3>${heading}</h3><small>${esc(text)}</small></div>${!ready && s.dice.length ? `<div class="rolled">${s.dice.map((d) => `<span>${"⚀⚁⚂⚃⚄⚅"[d - 1]}</span>`).join("")}</div>` : ""}</div><div class="options">${can ? actions : waiting}</div>`;
}
function inspect(i) {
  const s = room.s,
    o = s.own[i];
  pop(
    names[i],
    price(i)
      ? `<div class="light" style="border-top:10px solid ${district[group(i)]}">${o === -1 ? "Vacant" : person(o)}<p>List price $${price(i)} · Rent $${rent(s, i)}</p><p>Houses ${s.level[i]}/3 ${full(s, i) ? "· Double rent" : ""}</p></div>${o === s.t && canPlay() && !s.trade && !s.bid && s.phase !== "buy" ? btn("do:build:" + i, "Build house · $" + fee(i), "btn primary", s.level[i] >= 3 || s.cash[o] < fee(i)) : ""}`
      : `<p>${names[i] === "News" ? "A surprise expense or windfall." : i === 0 ? "Collect $200 each lap." : i === 24 ? "Pay $100 tax." : i % 8 ? "Pay $30 transit fare." : "Collect $100."}</p>`,
  );
}
function portfolio(p) {
  const s = room.s;
  pop(
    "Player " + (p + 1) + " · " + pieceNames[room.players[p].piece ?? p],
    '<div class="between">' +
      person(p) +
      "<small>" +
      names[s.pos[p]] +
      "</small></div>" +
      summary(p) +
      '<div class="holdings">' +
      propertyList(p) +
      "</div>",
  );
}
function trade(to) {
  const s = room.s,
    p = s.t,
    list = alive(s).filter((i) => i !== p);
  to ??= list[0];
  const choices = (q) =>
    '<option value="-1">None</option>' +
    deeds(s, q)
      .map(
        (i) =>
          `<option value="${i}">${names[i]} · Houses ${s.level[i]}</option>`,
      )
      .join("");
  pop(
    "Make a deal",
    `<label>Trade with<select id="to">${list.map((i) => `<option value="${i}" ${to === i ? "selected" : ""}>P${i + 1} · ${esc(room.players[i].name)}</option>`).join("")}</select></label><label>You give<select id="give">${choices(p)}</select></label><label>You get<select id="want">${choices(to)}</select></label>
 <div class="row"><select id="sign" class="grow"><option value="1">You pay</option><option value="-1">You get</option></select><input class="grow" type="number" min="0" placeholder="$0" id="pay"></div><small id="msg">Offer property or cash on both sides.</small>${btn("offer", "Send offer", "btn primary")}`,
  );
}
document.addEventListener(
  "toggle",
  ({ target }) => {
    if (target.matches?.(".cardFace[open]"))
      target.scrollIntoView({ block: "nearest" });
  },
  true,
);
document.addEventListener("change", (e) => {
  if (e.target.id === "rounds") {
    room.max = +e.target.value;
    publish();
  }
  if (e.target.id === "to") trade(+e.target.value);
});
dialog.oncancel = () => {
  if (peer && !room) disconnect();
  if (room && me && !host?.open) leave();
};
document.addEventListener("click", async (e) => {
  const a = e.target.closest("button")?.dataset.a;
  if (!a) return;
  const [key, arg] = a.split(":"),
    i = +arg;
  if (key !== "sound") beep(a === "do:roll" ? 250 : 490);
  switch (key) {
    case "home":
      scrollTo(0, 0);
      break;
    case "sound":
      sound = !sound;
      localStorage.sound = sound ? "on" : "off";
      bar();
      beep();
      break;
    case "join":
      if ($("#name")) nickname();
      join();
      break;
    case "connect": {
      const code = $("#code").value.trim().toUpperCase();
      if (!/^[A-Z2-9]{6}$/.test(code)) {
        return $("#code").focus();
      }
      network(code, nickname());
      break;
    }
    case "again":
      network(room.code, room.players[me].name);
      break;
    case "host":
      network("", nickname());
      break;
    case "cancel":
      leave();
      break;
    case "local":
      room = {
        game: selected,
        edition: isLoot() ? "Expanded" : "Quick",
        ...(isLoot() ? { rules: rulesFor("Expanded") } : {}),
        players: isWatch()
          ? [
              player(nickname()),
              ...["Penny", "Pip", "Chip", "Kit"].map((n, j) =>
                player(n, true, j + 1),
              ),
            ]
          : [player(nickname()), player("Penny", true, 1)],
        max: 12,
      };
      dialog.close();
      paint();
      break;
    case "copy": {
      const url = location.origin + location.pathname + "?room=" + room.code;
      try {
        await navigator.clipboard.writeText(url);
        notice("Invite copied");
      } catch {
        pop("Invite link", '<input readonly value="' + esc(url) + '">');
      }
      break;
    }
    case "play":
      selected = arg || "city";
      play();
      break;
    case "help":
      if (!room) selected = arg || "city";
      help();
      break;
    case "close":
      dialog.close();
      if (!room) disconnect();
      else if (me && !host?.open) leave();
      break;
    case "leave":
      pop(
        "Leave game?",
        `<p>${room.code && !me ? "This closes the room for everyone." : "You’ll return to the home screen."}</p>${btn("exit", "Leave", "btn primary")}${btn("close", "Stay")}`,
      );
      break;
    case "exit":
      leave();
      break;
    case "add":
      pop(
        "New player",
        '<input id="new" maxlength="16" placeholder="Player name">' +
          btn("save", "Add player", "btn blue"),
      );
      break;
    case "save":
    case "addbot":
      if (!me && !room.s && room.players.length < limit()) {
        const k = room.players.length;
        room.players.push(
          key === "save"
            ? player($("#new").value.trim() || "Player " + (k + 1))
            : player(
                [
                  "Penny",
                  "Pip",
                  "Chip",
                  "Kit",
                  "Ace",
                  "Rio",
                  "Fern",
                  "Ivy",
                  "Gale",
                  "Ash",
                ].find((n) => !room.players.some((p) => p.name === n)) || "Bot",
                true,
              ),
        );
        dialog.close();
        publish();
      }
      break;
    case "remove":
      remove(i);
      break;
    case "replace":
      if (room.players[i].offline) {
        room.players[i] = { ...room.players[i], bot: true, offline: false };
        secrets[i] = null;
        publish();
      }
      break;
    case "catalog":
      pop("Card list", catalog());
      $("#findCard").oninput = (e) =>
        dialog
          .querySelectorAll(".treasureRow")
          .forEach(
            (el) =>
              (el.hidden = !el.textContent
                .toLowerCase()
                .includes(e.target.value.toLowerCase().trim())),
          );
      break;
    case "tune":
      if (isLoot() && room && !room.s)
        pop(
          "Game mode",
          modeSettings(room, !!me) +
            btn(
              me ? "close" : "applyMode",
              me ? "Done" : "Save settings",
              "btn blue",
            ),
        );
      break;
    case "applyMode": {
      const panel = dialog.querySelector(".modeSettings");
      if (!panel || !room || me || room.s || !isLoot()) break;
      const choice = {
        edition: room.edition,
        mode: panel.querySelector("[name=mode]:checked").value,
      };
      for (const option of panel.querySelectorAll("input[type=checkbox]"))
        choice[option.name] = option.checked;
      if (configure(room, me, choice)) {
        dialog.close();
        publish();
      }
      break;
    }
    case "edition":
      if (!me && room && !room.s && isLoot() && loot.editions.includes(arg)) {
        configure(room, me, { ...room.rules, edition: arg });
        publish();
      }
      break;
    case "choose":
      if (!room.s) piecePicker(i);
      break;
    case "saveHero": {
      const u = room.players[customSeat];
      if (!room.s && u && customization) {
        const { avatar, piece, portrait, gender } = customization.read();
        const hero = {
          gender,
          avatar,
          portrait,
        };
        if (me) host?.send({ pick: piece, hero });
        else changePiece(customSeat, piece, hero);
      }
      dialog.close();
      break;
    }
    case "pick": {
      const id = +a.split(":")[2];
      dialog.close();
      if (!room.s && !isLoot()) {
        if (me) host?.send({ pick: id });
        else changePiece(i, id);
      }
      break;
    }
    case "watch": {
      if (!room || !isWatch()) break;
      const param = a.split(":")[2];
      if (!room.s && !me) {
        const list = room.lineup ?? watch.defaults;
        if (arg === "reset") room.lineup = watch.defaults;
        else if (arg === "role" && watch.specials.includes(param)) {
          const next = list.filter((r) => r !== param);
          if (next.length === list.length) {
            next.push(param);
            if (!watch.valid(Math.max(5, room.players.length), next)) break;
          }
          room.lineup = next;
        }
        publish();
      } else if (arg === "again" && !me && room.s?.phase === "over") {
        delete room.s;
        publish();
      } else tableWatch?.click(arg, param);
      break;
    }
    case "start":
      if (me || room.s) break;
      room.s = isWatch()
        ? watch.start(room.players.length, room.lineup)
        : isLoot()
          ? loot.start(
              room.players.length,
              room.players.map((u) => u.piece),
              room.players.map((u) => u.gender),
              room.edition,
              room.rules,
            )
          : start(room.players.length, room.max);
      publish();
      break;
    case "quest":
      quest?.click(a.slice(6), e.target.closest("button"));
      break;
    case "do":
      dialog.close();
      if (!throwing) {
        tab = a.startsWith("do:build:") ? "build" : "turn";
        act(a.slice(3));
      }
      break;
    case "lot":
      inspect(i);
      break;
    case "property":
      portfolio(room.code ? me : actor(room.s));
      break;
    case "portfolio":
      portfolio(i);
      break;
    case "trade":
      trade();
      break;
    case "offer": {
      const action = [
        "trade",
        $("#to").value,
        $("#want").value,
        $("#give").value,
        $("#pay").value * $("#sign").value,
      ].join(":");
      if (!move(structuredClone(room.s), action)) {
        $("#msg").textContent =
          "Check both sides and available cash. Use whole dollars.";
        break;
      }
      dialog.close();
      tab = "turn";
      act(action);
      break;
    }
    case "map":
      if (throwing) break;
      overview = !overview;
      view?.overview(overview);
      tab = "turn";
      display();
      break;
    case "tab":
      if (throwing) break;
      tab = arg;
      display();
      break;
    case "deal":
      trade(i);
      break;
  }
});
library();
const code = new URLSearchParams(location.search).get("room");
if (code) join(code);
