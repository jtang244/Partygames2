import { home, sky, icon } from "./home.js";
import {
  start,
  move,
  bot,
  price,
  fee,
  deeds,
  names,
  total,
  rent,
  full,
  actor,
  colors,
  range,
  alive,
  minBid,
  district,
  group,
} from "./rules.js";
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
  retry,
  starting = false;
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
function pop(title, body) {
  dialog.innerHTML = `<div class="stack"><div class="between"><h2>${title}</h2>${btn("close", icon("close"), "close")}</div>${body}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function bar() {
  $("header")?.remove();
  main.insertAdjacentHTML(
    "beforebegin",
    `<header><div class="bar"><button class="brand" data-a="${room ? "leave" : "home"}">${room ? icon("back") + "City Tycoon" : '<img src="die.svg" alt="">Boardly'}</button>
 <div class="row"><button aria-label="Toggle sound" data-a="sound" class="round">${icon(sound ? "sound" : "mute")}</button>${room ? btn("help", icon("help") + " Rules", "help") : btn("join", icon("join") + " Join room", "help")}</div></div></header>`,
  );
}
function library() {
  bar();
  main.innerHTML = home();
}
function play() {
  pop(
    "City Tycoon",
    `<p class="muted">2–6 players · Property trading</p>${nameField()}${btn("host", icon("plus") + "Host a room", "btn primary")}${btn("join", icon("join") + "Join a room")}${btn("local", icon("people") + "Play locally or vs computer", "light")}`,
  );
}
function help() {
  pop(
    "How to play",
    `<h3>City Tycoon</h3><p>Start with $750. Finish with the most cash and property value, or be the last player standing.</p>
 <div class="light tip">Player numbers match the colored pawns. Tap a space to inspect it. Use the arrow to rotate the board or switch to the overhead view.</div>
 <p>Roll two dice to move clockwise. Collect $200 each time you pass Port. News brings surprises, transit costs $30, tax costs $100, and Expo and Park pay $100.</p>
 <p>Buy a vacant block or put it up for auction. Bidding rotates, and passing is final. Highest bid wins. If everyone passes, it stays vacant.</p>
 <p>Collect rent when rivals visit. Own all blocks of one color to double rent. Build up to three floors per block. Each floor adds another base rent.</p>
 <p>Before rolling or after resolving a landing, open Properties to build or Trade to offer a deal. One offer per turn. Rivals can accept or decline.</p>
 <p>Short on rent or fees? The bank sells your cheapest properties first for 70% of value. Unpaid debt eliminates you. Final wealth counts buildings and land at full list price.</p>${btn("close", "Got it", "btn blue")}`,
  );
}
function nickname() {
  return (localStorage.nickname =
    $("#name")?.value.trim().slice(0, 16) || "Player");
}
const player = (name, bot = false) => ({ name, bot, offline: false });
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
  disconnect();
  clearTimeout(botTimer);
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
      `<p>${esc(msg)}</p>${btn("again", "Reconnect", "btn primary")}${btn("exit", "Back to library")}`,
    );
    return;
  }
  pop(
    "Room unavailable",
    `<p>${esc(msg)}</p>${btn("play", "Back to game options")}`,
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
      room = { code, players: [player(name)], max: 12 };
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
      metadata: { name, key },
    }));
    c.on("data", (data) => {
      if (peer !== net || host !== c) return;
      if (data.error) return fail(data.error);
      if (data.room?.code !== code || !data.room.players?.[data.seat]) return;
      clearTimeout(connecting);
      if (!room || dialog.textContent.includes("Joining room")) dialog.close();
      me = data.seat;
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
        let i = secrets.findIndex((x) => x === key);
        if (
          typeof key !== "string" ||
          key.length !== 36 ||
          (i < 0 && (room.s || room.players.length >= 6)) ||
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
    if (c?.open) c.send({ room, seat: i });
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
  return `<div class="person"><span class="token" style="--color:${colors[i]}">${i + 1}</span><b>${esc(u.name)}${u.offline ? " (away)" : u.bot ? " · CPU" : room.code && i === me ? " · You" : ""}</b></div>`;
}
function lobby() {
  let { code, players, max } = room;
  main.innerHTML =
    sky() +
    `<div class="lobby"><div class="panel stack">
 <h2>${code ? "Game room" : "Local game"}</h2>
 ${code ? `<div class="between light"><span class="code">${code}</span>${btn("copy", "Copy invite", "link")}</div><p class="tip muted">Share the code with friends. Keep the host’s tab open during play.</p>` : '<p class="muted">Pass one device around or add computer opponents.</p>'}
 <div class="between"><h3>Players · ${players.length}/6</h3>${me ? "" : btn("addbot", "+ Computer", "link", players.length === 6)}</div>
 ${players.map((u, i) => `<div class="between">${person(i)}${!me && i ? btn("remove:" + i, icon("close"), "close") : i === 0 ? "<small>Host</small>" : ""}</div>`).join("")}
 ${code || players.length >= 6 ? "" : btn("add", "+ Add player", "light")}
 ${me ? `<p>Waiting for host · ${max} rounds</p>` : `<label>Game length<select id="rounds">${[6, 12, 24].map((n, i) => `<option value="${n}" ${max === n ? "selected" : ""}>${["Quick", "Standard", "Extended"][i]} · ${n} rounds</option>`).join("")}</select></label>${btn("start", "Start game", "btn primary", players.length < 2)}`}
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
function paint() {
  bar();
  clearTimeout(botTimer);
  if (!room.s) {
    lobby();
    return;
  }
  if (!$("#board")) {
    main.innerHTML =
      sky() +
      `<div class="table"><section><div class="between tools"><b id="round"></b><div class="row">${btn("log", "History", "mini")}${btn("rotate", icon("rotate"), "mini")}${btn("top", "Top view", "mini")}</div></div><div id="board"></div></section><aside class="panel stack"></aside></div>`;
    scrollTo(0, 0);
  }
  const s = room.s,
    q = actor(s),
    u = room.players[q];
  const rollChanged = main.dataset.roll !== String(s.rolls);
  main.dataset.roll = s.rolls;
  if (!view && !starting) {
    starting = true;
    import("./board.js").then(({ board }) => {
      starting = false;
      if (!$("#board")) return;
      view = board($("#board"), inspect);
      view.update(room.s);
    });
  } else view?.update(s);
  $("#round").textContent = "Round " + s.round + " / " + s.max;
  $("aside").innerHTML = controls();
  if (rollChanged) {
    $("aside").classList.add("rolling");
    setTimeout(() => $("aside")?.classList.remove("rolling"), 650);
  }
  if (!me && u.bot && s.phase !== "over")
    botTimer = setTimeout(
      () => {
        if (move(s, bot(s))) publish();
      },
      s.phase === "roll" ? 820 : 1350,
    );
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
      )} won!</h3>${ranking.map((a) => `<div class="between">${person(a)} $${total(s, a)}</div>`).join("")}${me ? "" : btn("start", "Play again", "btn primary")}${btn("exit", "Library")}`;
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
  return `<div class="between"><h3>${s.bid ? "Bidder" : s.trade ? "Decision" : "Turn"}</h3>${person(q)}</div>
 <div class="light"><div class="between"><h3>${heading}</h3><div class="row">${s.dice.map((d) => `<span class="die">${"⚀⚁⚂⚃⚄⚅"[d - 1]}</span>`).join("")}</div></div><p class="tip muted">${esc(text)}</p></div>
 <div class="options">${can ? actions : waiting}</div>
 <div class="options">${btn("property", "Properties", "mini")}${btn("trade", "Trade", "mini", !can || s.bid || s.trade || s.traded || s.out[p] || s.phase === "buy" || !s.own.some((v) => v >= 0))}</div>
 <div class="roster">${players.map((u, j) => `<button class="score ${q === j ? "current" : ""}" data-a="portfolio:${j}">${person(j)}<small>${s.out[j] ? "Out" : "$" + s.cash[j]}</small></button>`).join("")}</div>`;
}
function inspect(i) {
  const s = room.s,
    o = s.own[i];
  pop(
    names[i],
    price(i)
      ? `<div class="light" style="border-top:10px solid ${district[group(i)]}">${o === -1 ? "Vacant" : person(o)}<p>List price $${price(i)} · Rent $${rent(s, i)}</p><p>Floors ${s.level[i]}/3 ${full(s, i) ? "· Double rent" : ""}</p></div>${o === s.t && canPlay() && !s.trade && !s.bid && s.phase !== "buy" ? btn("do:build:" + i, "Build floor · $" + fee(i), "btn primary", s.level[i] >= 3 || s.cash[o] < fee(i)) : ""}`
      : `<p>${names[i] === "News" ? "A surprise expense or windfall." : i === 0 ? "Collect $200 each lap." : i === 24 ? "Pay $100 tax." : i % 8 ? "Pay $30 transit fare." : "Collect $100."}</p>`,
  );
}
function portfolio(p) {
  const s = room.s;
  pop(
    "Properties",
    person(p) +
      `<p>Cash $${s.cash[p]} · Wealth $${total(s, p)}</p>` +
      (deeds(s, p)
        .map((i) =>
          btn(
            "lot:" + i,
            `${names[i]} · Rent $${rent(s, i)} · Floor ${s.level[i]}/3`,
            "light",
          ),
        )
        .join("") || "<p>No properties yet.</p>") +
      "<small>Choose a property to inspect it or build on your turn.</small>",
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
          `<option value="${i}">${names[i]} · Floor ${s.level[i]}</option>`,
      )
      .join("");
  pop(
    "Make a deal",
    `<label>Trade with<select id="to">${list.map((i) => `<option value="${i}" ${to === i ? "selected" : ""}>P${i + 1} · ${esc(room.players[i].name)}</option>`).join("")}</select></label><label>You give<select id="give">${choices(p)}</select></label><label>You get<select id="want">${choices(to)}</select></label>
 <div class="row"><select id="sign" class="grow"><option value="1">You pay</option><option value="-1">You get</option></select><input class="grow" type="number" min="0" placeholder="$0" id="pay"></div><small id="msg">Offer property or cash on both sides.</small>${btn("offer", "Send offer", "btn primary")}`,
  );
}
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
      room = { players: [player(nickname()), player("Penny", true)], max: 12 };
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
      play();
      break;
    case "help":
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
        `<p>${room.code && !me ? "This closes the room for everyone." : "You’ll return to the library."}</p>${btn("exit", "Leave", "btn primary")}${btn("close", "Stay")}`,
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
      if (room.players.length < 6) {
        const k = room.players.length;
        room.players.push(
          key === "save"
            ? player($("#new").value.trim() || "Player " + (k + 1))
            : player(
                ["Penny", "Pip", "Chip", "Kit", "Ace", "Rio"].find(
                  (n) => !room.players.some((p) => p.name === n),
                ) || "Bot",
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
        room.players[i] = player(room.players[i].name, true);
        secrets[i] = null;
        publish();
      }
      break;
    case "start":
      room.s = start(room.players.length, room.max);
      publish();
      break;
    case "do":
      dialog.close();
      act(a.slice(3));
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
      act(action);
      break;
    }
    case "rotate":
      view?.rotate();
      break;
    case "top":
      view?.top();
      e.target.textContent =
        e.target.textContent === "Top view" ? "3D view" : "Top view";
      break;
    case "log":
      pop(
        "Game history",
        room.s.log.map((v) => "<p>" + esc(v) + "</p>").join(""),
      );
      break;
  }
});
library();
const code = new URLSearchParams(location.search).get("room");
if (code) join(code);
