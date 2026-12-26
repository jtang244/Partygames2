import { portrait } from "./avatar.js?v=7";
import { treasurePanel, cardActions } from "./catalog.js?v=7";
import { plays, mayHex } from "./adventure.js?v=7";
import { blocked, cards } from "./cards.js?v=7";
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
} from "./loot.js?v=7";

export const instructions = `<h3>Lootbound</h3>
<p>Be the first to reach level 7. Kick down a door each turn. If you find a cache, keep the gold and choose an item or hunt for a monster.</p>
<div class="light tip">Your power is your level plus equipped gear. Fight to roll a six-sided die. Match or beat the monster with your power plus the roll to win a level, a gold coin and an item.</div>
<p>Before fighting, you may drink one potion for +3 power and also offer the item to a helper for half their power, rounded up. You keep the level and gold. From round 2 the next player can hex your monster for +2. Everyone refills one hex at the start of rounds 3, 6, 9 and so on.</p>
<p>Run away on a roll of 3 or higher and sneak off with an item. Lose a fight or get caught and lose a level. At level 1 you lose a potion, then a coin if out of potions.</p>
<p>Open Loadout before kicking or after an encounter to equip or sell items. Spend 3 gold to brew a potion. Tap a party member to inspect their gear.</p>
<h3>Quick</h3><p>Choose a male or female hero. Six relics have gender requirements. You can sell any item. Duplicate loot and items beyond the six in your pack turn into 2 gold.</p>
<h3>Expanded · 70 treasures</h3><p>Draw four treasures and two class or race cards. Play them from Loadout before kicking, at a cache or after an encounter. Some doors give another card. Keep one class and one race in play. Replacing or discarding a card returns incompatible gear to your hand.</p>
<p>Use Loadout to equip an item or sell it for gold pieces (GP). Spend 1,000 GP to gain a level. Only combat can win the game.</p>
<p>You have two hands and one slot each for headgear, armor and footgear. Carry one equipped Big item unless you’re a Dwarf. Hireling allows one exception. Removing it or changing gender returns incompatible gear to your hand.</p>
<p>Play cards during combat. Rivals with playable cards can respond before you fight. Only the next player can hex you. Ring holders can block door curses. A transferred fight goes to the new fighter, then turn order resumes. Discards are shuffled back in when the draw pile runs out. All hands are visible in Party.</p>`;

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
export function dungeon({ main, btn, icon, esc, beep, canPlay, act, publish }) {
  let showCards = false,
    room,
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
      ? h.traits.length > 0 ||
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
    const hasCards = s.edition && plays(s).length;
    const openCards = hasCards ? button("cards", "Play card", "upgrade") : "";
    if (showCards)
      return (
        title("Play a card") + button("back", "Back") + cardActions(s, button)
      );
    switch (s.phase) {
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
            openCards,
          )
        );

      case "door":
        return (
          title(
            room.code ? "Your turn" : name(s.t) + "’s turn",
            s.edition
              ? "Play cards in Loadout."
              : "Defeat monsters to reach level 7.",
          ) + primary("kick", "Kick down door", "sword")
        );
      case "cache":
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
          row(
            mayHex(s, p) ? primary("hex", "Hex +2") : "",
            button("pass", "Pass"),
            openCards,
          )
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
          title(
            chance,
            h.equipment?.some((i) => [36, 37].includes(i))
              ? "Your gear guarantees escape."
              : "Run on 3+ to escape with an item.",
          ) +
          row(
            primary("fight", "Fight", "sword"),
            button("run", "Run away"),
            openCards,
          ) +
          row(
            h.potions && !s.boost
              ? button(
                  "drink",
                  icon("potion") + "Drink +3 (" + h.potions + ")",
                  "smallBtn",
                )
              : "",
            !s.asked && !s.double
              ? button("help", icon("people") + "Ask for help", "smallBtn")
              : "",
          )
        );
      }
      case "end":
        return (
          title(
            {
              won: "Victory!",
              lost: "Defeat",
              fled: s.caught ? "Caught!" : "Escaped!",
            }[s.result] || "Loot secured",
            esc(s.message),
          ) +
          row(
            upgrade(h) ? button("gear", "Equip loot", "upgrade") : "",
            primary("end", "End turn"),
          )
        );
    }
  }
  function gear() {
    const h = s.party[seat],
      change = seat === s.t && editable();
    if (h.hand)
      return treasurePanel(s, seat, button, canPlay() && seat === actor(s));
    const item = (i) =>
      `<div class="gearLine"><div><small>${slots[slot(i)]}${requirement(i) ? " · " + requirement(i) + " only" : ""}</small>${itemName(i)}</div><b>+${bonus(i)}</b></div>`;
    return (
      `<div class="supplies"><span>${h.coins} gold</span><span>${h.potions} potion${h.potions === 1 ? "" : "s"}</span><span>${h.hexes} hex</span></div>
 <div class="equipped">${h.worn.map(item).join("")}</div>
 <h3>Backpack · ${h.bag.length}/6</h3>` +
      (h.bag
        .map(
          (i, j) =>
            `<div class="pack">${item(i)}${change ? (canEquip(h, i) ? button("wear:" + j, "Equip", isUpgrade(h, i) ? "upgrade" : "") : "") + button("sell:" + j, "Sell · " + bonus(i)) : ""}</div>`,
        )
        .join("") || "<p>Find items behind doors and in battle.</p>") +
      (change
        ? h.coins >= 3
          ? button("brew", "Brew potion · 3 gold", "gold")
          : "<p>Collect 3 gold to brew a potion.</p>"
        : seat === baseSeat()
          ? "<p>Change gear before a kick or after an encounter.</p>"
          : "") +
      (change && s.phase === "end" ? button("end", "End turn") : "")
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
          s.boost ? "Potion +3" : "",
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
    panel.classList.toggle("expanded", tab !== "quest" || asking || showCards);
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
      const wait = /^(Equipped|Sold|Brewed)/.test(s.message) ? 600 : 1250;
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
      if (
        tab !== "gear" ||
        !editable() ||
        seat !== s.t ||
        s.fx === "run" ||
        s.fx === "win" ||
        s.fx === "lose"
      ) {
        tab = "quest";
        seat = baseSeat();
      }
      showCards = false;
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
  import("./vault.js?v=7")
    .then(({ vault }) => {
      if (!dead) view = vault(stage);
    })
    .catch((error) => {
      console.warn("3D dungeon unavailable", error);
      stage.innerHTML =
        '<img src="art/loot.webp?v=5" alt=""><small>3D needs WebGL 2</small>';
    })
    .finally(() => {
      if (!dead) {
        ready = true;
        display();
        schedule();
      }
    });
  function click(a) {
    if (!ready || busy) return;
    const [key, val] = a.split(":");
    asking = false;
    showCards = key === "cards";
    if (showCards) {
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
