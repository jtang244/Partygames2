import { trailView, diceView, indicator, conditions } from "./mode-ui.js?v=14";
import { escapeBonus } from "./modes.js?v=14";
import { hunts, doors } from "./doors.js?v=14";
import { portrait } from "./avatar.js?v=14";
import {
  openSale,
  hand,
  spread,
  quickCard,
  resources,
  doorCard,
  treasurePanel,
  cardActions,
} from "./catalog.js?v=14";
import { traitActions } from "./adventure.js?v=14";
import { blocked, cards } from "./cards.js?v=14";
import {
  actor,
  power,
  strength,
  target,
  monsters,
  itemName,
  bonus,
  slot,
  slots,
  canEquip,
  requirement,
  isUpgrade,
  bot,
  move,
  duration,
} from "./loot.js?v=14";

export const instructions = `<h3>Lootbound</h3>
<p>Be the first to reach level 7. Kick down a door each turn.</p>
<div class="light tip">Your power is your level plus equipped gear. Fight to roll a six-sided die. Match or beat the monster with your power plus the roll to win a level and an item.</div>
<p>Before fighting, you may offer the item to a helper for half their power, rounded up. You keep the level. From round 2 the next player can hex your monster for +2. At the start of every third round, heroes with no hexes get one.</p>
<p>Run away on a roll of 3 or higher. Lose a fight or get caught and lose a level. You cannot drop below level 1.</p>
<p>Tap a card to inspect it and choose an action. Gold corners mark playable cards. Open Loadout to see your hand, equipped items and supplies. Tap a party member to inspect their gear.</p>
<h3>Quick</h3><p>A successful escape earns an item. At a cache, take an item or hunt a random monster. Six relics have gender requirements. Your pack holds six items. Discard spare gear to make space. You can’t keep duplicates.</p>
<h3>Expanded · 70 treasures</h3><p>Start with four Door cards and four treasures. A face-up monster attacks. A curse takes effect immediately. Keep a class or race card until you play it. If there’s no fight, loot a face-down Door card or hunt a monster from your hand.</p>
<p>Use Loadout to cast held curses, collect supplies or play cards before kicking, after a peaceful door or at the end of your turn. Keep one class and one race in play. Replacing or discarding a card returns incompatible gear to your hand.</p>
<p>On your turn outside combat, select Sell items in Loadout. Combine items from your hand and equipment in one sale. Each full 1,000 GP gains a level. Any excess is lost. Only combat can win the game.</p>
<p>You have two hands and one slot each for headgear, armor and footgear. Carry one equipped Big item unless you’re a Dwarf. Hireling allows one extra item. Sacrifice it to escape and lose its extra item too.</p>
<p>Escaping earns no treasure unless you have the Tuba of Charm. Solo rewards are private. Assisted combat rewards are public. Rivals with playable cards can respond before you fight. Only the next player can hex you. Ring holders can block door curses. After a transferred fight, the original player may loot the room. Discards are shuffled back in when the draw pile runs out. Party shows cards in play and hand sizes.</p>`;

const scenes = {
  kick: "Kicking down the door…",
  win: "In battle…",
  lose: "In battle…",
  run: "Running for safety…",
  equip: "Powering up…",
  hex: "Casting a hex…",
  summon: "Hunting a monster…",
};
const tabs = [
  ["quest", "sword", "Adventure"],
  ["gear", "bag", "Loadout"],
  ["party", "people", "Party"],
  ["log", "log", "Log"],
];
export function dungeon({
  main,
  btn,
  icon,
  esc,
  beep,
  canPlay,
  act,
  publish,
  pop,
  dialog,
}) {
  let room,
    me,
    s,
    rev = -1,
    tab = "quest",
    seat = 0,
    view,
    ready = false,
    dead = false,
    busy = "",
    fxTimer,
    soundTimer,
    cpuTimer,
    hunting = false,
    asking = false;
  main.innerHTML = `<div class="dungeon"><section class="cavern"><div class="stage3d"></div><div class="hud"></div></section><div class="console"><div class="commands" aria-live="polite"></div><nav aria-label="Game"></nav></div></div>`;
  const find = (q) => main.querySelector(q),
    stage = find(".stage3d"),
    panel = find(".commands"),
    hud = find(".hud"),
    nav = find("nav");
  const name = (i) => esc(room.players[i].name);
  const who = (i) => "P" + (i + 1) + " · " + name(i);
  const button = (a, label, style = "") =>
    btn("quest:" + a, label, "dBtn " + style);
  const face = (i) => `<img alt="" src="${portrait(room.players[i])}">`;
  const baseSeat = () => (room.code ? me : actor(s));
  const upgrade = (h) =>
    h.hand
      ? h.doors.some((name) => doors[name].type !== "Monster") ||
        h.hand.some((i) => cards[i].gear && !blocked(h, [...h.equipment, i]))
      : h.bag.some((i) => isUpgrade(h, i));
  const fighting = () =>
    ["combat", "request", "reaction", "die", "rescue", "glue"].includes(
      s.phase,
    );
  const editable = () =>
    canPlay() &&
    (["door", "end"].includes(s.phase) || (s.edition && s.phase === "cache"));
  const row = (...buttons) =>
    '<div class="moves">' + buttons.join("") + "</div>";
  const primary = (a, label, svg = "") =>
    button(a, (svg ? icon(svg) : "") + label, "gold");
  const title = (heading, description = "") =>
    "<h2>" +
    heading +
    "</h2>" +
    (description ? "<p>" + description + "</p>" : "");
  function actions() {
    const p = actor(s),
      h = s.party[s.t],
      mine = canPlay();
    if (busy)
      return (
        title(scenes[busy]) +
        '<div class="timer"><i style="animation-duration:' +
        duration[busy] +
        'ms"></i></div>'
      );
    if (!ready) return title("Entering the dungeon…");
    if (s.phase === "over")
      return (
        title(name(s.t) + " wins!", esc(s.message)) +
        btn("exit", "Back to games", "dBtn gold")
      );
    if (room.players[p].offline)
      return (
        title(name(p) + " is away") +
        (me
          ? "Waiting for the host"
          : btn("replace:" + p, "Replace with computer", "dBtn"))
      );
    if (!mine)
      return title(
        room.players[p].bot ? name(p) + " · CPU" : "Waiting for " + who(p),
        esc(s.message),
      );
    const shared = !room.code && room.players.filter((u) => !u.bot).length > 1;
    const privateHand = () =>
      shared
        ? button("gear", "Show hand", "upgrade")
        : spread(hand(s, h, button, true), "cardRail");
    const responses = () => {
      const actions = cardActions(s, button);
      return shared && actions
        ? button("gear", "Show cards", "upgrade")
        : actions;
    };
    switch (s.phase) {
      case "dice":
        return diceView(s, button);
      case "trail":
        return trailView(s);
      case "afterCombat":
      case "die":
      case "curse":
      case "rescue":
      case "glue":
        return (
          title(who(p), esc(s.message)) +
          row(
            s.phase === "die"
              ? button("keep", "Keep " + s.die)
              : button("pass", "Pass"),
          ) +
          responses()
        );

      case "door":
        return (
          (s.edition
            ? ""
            : title(room.code ? "Your turn" : name(s.t) + "’s turn")) +
          primary("kick", "Kick down door", "sword") +
          (s.edition ? privateHand() : "")
        );
      case "returnLoot":
        return (
          title("Your turn resumes", esc(s.message)) +
          row(primary("take", "Loot room"), button("skip", "Skip"))
        );
      case "peace":
        return (
          title("Peace offering", esc(s.message)) +
          row(primary("take", "Loot room"), button("skip", "Skip"))
        );
      case "cache":
        if (s.edition) {
          const held = hunts(h);
          const face = s.opened && doors[s.opened];
          if (hunting)
            return (
              button("back", "Back") +
              spread(
                held.map((n) =>
                  doorCard(n, h, button("hunt:" + n, "Hunt", "upgrade")),
                ),
              )
            );
          const play =
            face &&
            h.doors.includes(face.name) &&
            traitActions(h).find((o) => o.action === "playTrait:" + face.name);
          const fresh = face && s.rev === s.openedRev;
          return (
            (fresh
              ? spread(
                  [
                    doorCard(
                      face.name,
                      h,
                      play ? button(play.action, play.label, "upgrade") : "",
                    ),
                  ],
                  "singleCard",
                )
              : title("Open door", esc(s.message))) +
            row(
              primary("take", "Loot room"),
              held.length ? button("hunts", "Hunt") : "",
            )
          );
        }
        return (
          title(s.curse != null ? "Cursed door" : "Cache", esc(s.message)) +
          row(primary("take", "Take item"), button("hunt", "Hunt a monster"))
        );
      case "reaction":
        return (
          title(
            who(p) + ", respond?",
            s.edition
              ? "Play a card or pass the fight to " + name(s.t) + "."
              : "Add 2 power to the monster facing " + name(s.t) + ".",
          ) +
          button("pass", "Pass") +
          responses()
        );
      case "request":
        return (
          title(
            who(p) + ", join the fight?",
            "Give " +
              name(s.t) +
              " +" +
              Math.ceil(power(s.party[p]) / 2) +
              " power. Get the item if they win.",
          ) + row(primary("accept", "Help"), button("decline", "Decline"))
        );
      case "combat": {
        const escapeNeed =
          3 -
          escapeBonus(s) -
          (h.equipment?.includes(36) ? 2 : 0) -
          (h.equipment?.includes(37) ? 3 : 0);
        const escapeText =
          escapeNeed <= 1
            ? "Guaranteed escape"
            : "Escape on " + escapeNeed + "+";
        const prize =
          !s.edition || h.equipment?.includes(37) ? " with an item." : ".";
        if (asking)
          return (
            title("Offer the item for help") +
            room.players
              .map((u, i) =>
                i === s.t
                  ? ""
                  : button(
                      "ask:" + i,
                      face(i) +
                        name(i) +
                        " · +" +
                        Math.ceil(power(s.party[i]) / 2) +
                        " power",
                      "member",
                    ),
              )
              .join("") +
            button("back", "Cancel")
          );
        const need = target(s) - strength(s);
        const chance =
          need <= 1
            ? "Guaranteed win"
            : need > 6
              ? "Too strong to beat"
              : "Roll " + need + (need < 6 ? "+" : "") + " to win";
        return (
          title(chance, escapeText + prize) +
          row(
            primary("fight", "Fight", "sword"),
            button("run", "Run away"),
            !s.asked && !s.double
              ? button("help", icon("people") + "Help", "smallBtn")
              : "",
          ) +
          responses()
        );
      }
      case "end":
        return (
          title(
            {
              peace: "Peace offering",
              won: "Victory!",
              lost: "Defeat",
              fled: s.caught ? "Caught!" : "Escaped!",
            }[s.result] || "Loot secured",
            s.lastLoot &&
              !shared &&
              s.lootSeat === baseSeat() &&
              !room.players[s.t].bot &&
              s.rev === s.lootRev
              ? "Drew " + esc(s.lastLoot) + "."
              : esc(s.message),
          ) +
          row(
            !s.edition && upgrade(h)
              ? button("gear", "Equip loot", "upgrade")
              : "",
            primary("end", "End turn"),
          ) +
          (s.edition ? privateHand() : "")
        );
    }
  }
  function gear() {
    const h = s.party[seat],
      change = seat === s.t && editable();
    if (h.hand)
      return treasurePanel(
        s,
        seat,
        button,
        canPlay() && seat === actor(s),
        seat === baseSeat() && !room.players[seat].bot,
      );
    const item = (i, moves = "") =>
      quickCard(
        i,
        itemName(i),
        slots[slot(i)],
        "+" + bonus(i),
        requirement(i) ? requirement(i) + " only" : "",
        moves,
      );
    return (
      "<h3>Equipped</h3>" +
      spread(
        h.worn.map((i) => item(i)),
        "inPlay",
      ) +
      "<h3>Backpack · " +
      h.bag.length +
      "/6</h3>" +
      (h.bag.length
        ? spread(
            h.bag.map((i, j) =>
              item(
                i,
                change
                  ? (canEquip(h, i)
                      ? button("wear:" + j, "Equip", "upgrade")
                      : "") + button("discard:" + j, "Discard")
                  : "",
              ),
            ),
          )
        : "<p>Your backpack is empty.</p>") +
      resources(s, h, button, canPlay() && actor(s) === seat) +
      (change && s.phase === "end" ? button("end", "End turn", "gold") : "")
    );
  }
  function party() {
    return (
      title("Party", "Choose a hero to see their loadout.") +
      room.players
        .map((u, i) =>
          button(
            "see:" + i,
            face(i) +
              "<span>" +
              who(i) +
              (u.bot ? " · CPU" : room.code && me === i ? " · You" : "") +
              "</span><b>Lv " +
              s.party[i].level +
              " · " +
              power(s.party[i]) +
              " power</b> ›",
            "member",
          ),
        )
        .join("")
    );
  }
  function display() {
    const inspect = tab === "gear",
      i = inspect ? seat : s.t,
      h = s.party[i];
    const enemy = !inspect && fighting() && !["kick", "summon"].includes(busy);
    const score = enemy ? strength(s) : power(h);
    const buffs = enemy
      ? [
          s.helper != null
            ? "P" +
              (s.helper + 1) +
              " +" +
              Math.ceil(power(s.party[s.helper]) / 2)
            : s.asked && s.phase === "combat"
              ? "Help declined"
              : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : "";
    hud.innerHTML =
      `<div><strong>${who(i)}</strong>Lv ${h.level} · ${score} power${buffs ? "<small>" + buffs + "</small>" : ""}</div>` +
      (inspect
        ? `<div>${h.gender}<small>Drag to rotate</small></div>`
        : enemy
          ? `<div class="foe"><strong>${monsters[s.foe.id][0]}</strong>${target(s)} power${s.hex ? " · Hex" : ""}</div>`
          : !busy && s.die
            ? `<div class="dieResult">${icon("dice")} Rolled ${s.die}</div>`
            : "");
    hud.insertAdjacentHTML("beforeend", indicator(s));
    panel.innerHTML = inspect
      ? gear()
      : tab === "party"
        ? party()
        : tab === "log"
          ? title("Adventure log") +
            (s.log
              .map((msg) => '<p class="event">' + esc(msg) + "</p>")
              .join("") || "<p>Kick down a door to begin.</p>")
          : actions();
    panel.classList.toggle("expanded", tab !== "quest" || asking || hunting);
    nav.innerHTML = tabs
      .map(
        ([id, svg, label]) =>
          `<button data-a="quest:${id}" aria-pressed="${tab === id}" ${busy || !ready ? "disabled" : ""}>${icon(svg)}${label}${id === "gear" && upgrade(s.party[baseSeat()]) ? "<i></i>" : ""}</button>`,
      )
      .join("");
    view?.show(s, room.players, i, busy, inspect);
  }
  function schedule() {
    clearTimeout(cpuTimer);
    if (
      !me &&
      ready &&
      !busy &&
      s.phase !== "over" &&
      room.players[actor(s)].bot
    ) {
      const wait = /^(Equipped|Discarded)/.test(s.message) ? 600 : 1250;
      cpuTimer = setTimeout(() => {
        if (move(s, bot(s))) publish();
      }, wait);
    }
  }
  function paint(state, player) {
    room = state;
    me = player;
    s = room.s;
    if (rev === s.rev && busy) return;
    const changed = rev !== s.rev;
    if (changed) {
      if (dialog.querySelector(".bigCard, .salePicker, .activeEffects"))
        dialog.close();
      clearTimeout(fxTimer);
      clearTimeout(soundTimer);
      const effect = rev < 0 ? "" : s.fx;
      busy =
        view &&
        effect &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
          ? effect
          : "";
      rev = s.rev;
      const observing =
        room.code &&
        tab === "gear" &&
        !canPlay() &&
        seat === s.t &&
        ["door", "cache", "end"].includes(s.phase) &&
        (!s.fx || s.fx === "equip");
      if (
        !observing &&
        (tab !== "gear" ||
          !editable() ||
          seat !== s.t ||
          s.fx === "run" ||
          s.fx === "win" ||
          s.fx === "lose")
      ) {
        tab = "quest";
        seat = baseSeat();
      }

      hunting = false;
      asking = false;
      panel.scrollTop = 0;
    }
    display();
    if (busy) {
      const ms = duration[busy];
      soundTimer = setTimeout(
        () => beep(busy === "kick" ? 95 : busy === "win" ? 770 : 185),
        ms * 0.46,
      );
      fxTimer = setTimeout(() => {
        busy = "";
        display();
        schedule();
      }, ms);
    }
    schedule();
  }
  import("./vault.js?v=14")
    .then(({ vault }) => {
      if (!dead) view = vault(stage);
    })
    .catch((error) => {
      console.warn("3D dungeon unavailable", error);
      stage.innerHTML =
        '<img src="art/loot.webp?v=10" alt=""><small>3D needs WebGL 2</small>';
    })
    .finally(() => {
      if (!dead) {
        ready = true;
        display();
        schedule();
      }
    });
  function click(a, source) {
    if (!ready || busy) return;
    if (a === "conditions") {
      pop(
        "Active effects",
        '<div class="activeEffects">' + conditions(s) + "</div>",
      );
      return;
    }
    if (a === "select") {
      const title = source.querySelector("b").textContent;
      let badge = source.querySelector("small").textContent;
      if (
        badge.startsWith("Monster · ") ||
        badge.includes(" · +") ||
        badge.includes("◆ +")
      )
        badge += " power";
      pop(
        esc(title),
        '<div class="cardBadge">' +
          esc(badge) +
          "</div>" +
          source.nextElementSibling.innerHTML,
      );
      return;
    }
    const [key, val] = a.split(":");
    if (key === "offer") {
      if (canPlay()) openSale(s, Number(val), dialog, pop, btn);
      return;
    }
    if (
      dialog.open &&
      dialog.querySelector(".bigCard, .salePicker, .activeEffects")
    )
      dialog.close();
    asking = false;

    hunting = key === "hunts";
    if (hunting) {
      tab = "quest";
    } else if (tabs.some(([id]) => id === key)) {
      tab = key;
      seat = baseSeat();
    } else if (key === "see") {
      tab = "gear";
      seat = +val;
    } else if (key === "help") asking = true;
    else if (key !== "back") {
      act(a);
      return;
    }
    panel.scrollTop = 0;
    display();
  }
  return {
    paint,
    click,
    dispose() {
      dead = true;
      clearTimeout(cpuTimer);
      clearTimeout(fxTimer);
      clearTimeout(soundTimer);
      view?.dispose();
    },
  };
}
