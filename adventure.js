import { battlePower, enemyPower, escapeBonus } from "./modes.js?v=14";
import {
  doors,
  doorPack,
  monsters,
  monsterPower,
  hunts,
  curses,
  caches,
} from "./doors.js?v=14";
import {
  cards,
  blocked,
  hirelingItem,
  cardPower,
  equipmentPower,
  genders,
  traitTypes,
  traitSlot,
} from "./cards.js?v=14";

// The player owning a turn can differ from the fighter after a transfer.
export const score = (h) => h.level + equipmentPower(h) + Number(!!h.badge);
export const defense = (s) =>
  s.foe.base + (s.hex ? 2 : 0) + s.foeBonus + enemyPower(s);
export const attack = (s) =>
  battlePower(s) +
  (score(s.party[s.t]) + s.heroBonus) * (s.double ? 2 : 1) +
  (s.helper == null ? 0 : Math.ceil(score(s.party[s.helper]) / 2));
const roll = (n) => Math.floor(Math.random() * n);
const who = (p) => "P" + (p + 1);
const remove = (a, i) => a.splice(a.indexOf(i), 1);
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function note(s, msg) {
  s.message = msg;
  s.log.unshift(msg);
  s.log.length = Math.min(60, s.log.length);
}
function draw(s, p, n = 1) {
  let hoard = false;
  const names = [];
  while (n-- > 0) {
    if (!s.deck.length) s.deck = shuffle(s.discard.splice(0));
    if (!s.deck.length) {
      names.push("no more treasure");
      break;
    }
    const id = s.deck.pop();
    names.push(cards[id].name);
    if (id === 62) {
      hoard = true;
      n += 3;
      continue;
    }
    s.party[p].hand.push(id);
  }
  // Keep Hoard out of its own draws, even on an empty deck.
  if (hoard) s.discard.push(62);
  return names.join(", ");
}
// Only assisted combat rewards are face up. Never put a private draw in
// the shared event history, including the extra cards drawn by Hoard.
function reward(s, p, count = 1, faceUp = false) {
  const before = s.party[p].hand.length;
  const names = draw(s, p, count);
  const drawn = s.party[p].hand.length - before;
  if (faceUp || !drawn) return names;
  s.lastLoot = names;
  s.lootSeat = p;
  s.lootRev = s.rev + 1;
  return drawn === 1 ? "a Treasure card" : drawn + " Treasure cards";
}
function reset(s) {
  Object.assign(s, {
    t: s.owner,
    phase: "door",
    respond: null,
    helper: null,
    asked: false,
    hex: false,
    die: 0,
    foe: null,
    result: null,
    caught: false,
    curse: null,
    opened: null,
    lastLoot: null,
    lootSeat: null,
    lootRev: null,
    openedRev: null,
    heroBonus: 0,
    foeBonus: 0,
    double: false,
    forced: false,
    glued: false,
    combatDone: false,
    transferred: false,
    queue: [],
    rolling: null,
    fx: null,
  });
}
function nextDoor(s) {
  if (!s.doorDeck.length) s.doorDeck = shuffle(s.doorDiscard.splice(0));
  return s.doorDeck.pop();
}
function takeDoor(s, p) {
  const name = nextDoor(s);
  if (name) s.party[p].doors.push(name);
  return name;
}
// The host keeps draw order and private hands out of guest updates.
export function seatState(s, seat) {
  if (!s?.edition) return s;
  return {
    ...s,
    deck: [],
    queue: [],
    doorDeck: [],
    treasuresLeft: s.deck.length,
    lastLoot: s.lootSeat === seat ? s.lastLoot : null,
    party: s.party.map((h, i) => {
      if (i === seat) return h;
      const { hand, doors, goal, ...visible } = h;
      return {
        ...visible,
        hand: [],
        doors: [],
        hiddenCount: hand.length + doors.length,
      };
    }),
  };
}
export function expanded(s) {
  s.doorDeck = shuffle(doorPack());
  s.doorDiscard = [];
  s.edition = "Expanded";
  s.deck = shuffle(cards.map((_, i) => i));
  s.discard = [];
  s.owner = 0;
  reset(s);
  s.party.forEach((h, i) => {
    Object.assign(h, {
      role: "Classless",
      race: "Human",
      doors: [],
      hand: [],
      equipment: [],
    });
    draw(s, i, 4);
    for (let j = 0; j < 4; j++) takeDoor(s, i);
  });
  return s;
}
function tidy(h) {
  while (blocked(h, h.equipment)) {
    const extra = h.equipment.find(
      (i) =>
        !blocked(
          h,
          h.equipment.filter((j) => i !== j),
        ),
    );
    const id =
      extra ?? h.equipment.find((i) => blocked(h, [i])) ?? h.equipment.at(-1);
    remove(h.equipment, id);
    h.hand.push(id);
  }
  if (!h.equipment.includes(h.rune)) delete h.rune;
}
function spend(s, p, id) {
  const h = s.party[p];
  if (h.hand.includes(id)) remove(h.hand, id);
  else {
    const extra = id === 4 ? hirelingItem(h) : undefined;
    if (extra != null) {
      remove(h.equipment, extra);
      s.discard.push(extra);
    }
    remove(h.equipment, id);
    tidy(h);
  }
  s.discard.push(id);
}
function cast(s, card, target, kicked = false) {
  const { name, id } = card;
  s.doorDiscard.push(name);
  if (kicked && s.party[target].equipment.includes(35)) {
    s.phase = "cache";
    note(s, "Sandals blocked " + name + ".");
    return;
  }
  s.curse = { id, target, resume: kicked ? "cache" : s.phase };
  s.queue = Array.from({ length: s.n }, (_, i) => (target + i) % s.n).filter(
    (i) => plays(s, i, "curse").length,
  );
  note(s, name + " on " + who(target) + ". " + curses[id][1]);
  nextResponse(s, "curse");
}
function endCurse(s, msg) {
  s.phase = s.curse.resume;
  s.curse = null;
  s.respond = null;
  s.queue = [];
  note(s, msg);
}
function curse(s) {
  const { id, target } = s.curse;
  const h = s.party[target];
  switch (id) {
    case 0:
      h.gender = h.gender === genders[0] ? genders[1] : genders[0];
      tidy(h);
      break;
    case 1:
      if (h.equipment.length) {
        const id = [...h.equipment].sort(
          (a, b) => cardPower(h, b) - cardPower(h, a),
        )[0];
        remove(h.equipment, id);
        h.hand.push(id);
        tidy(h);
      }
      break;
  }
  endCurse(s, who(target) + " · " + curses[id][0] + " · " + curses[id][1]);
}
function nextResponse(s, phase) {
  s.respond = s.queue.shift() ?? null;
  if (s.respond != null) s.phase = phase;
  else if (phase === "curse") curse(s);
  else s.phase = "combat";
}
export const mayHex = (s, p) =>
  !s.hex && s.round > 1 && p === (s.t + 1) % s.n && !!s.party[p].hexes;
const others = (s) =>
  Array.from({ length: s.n - 1 }, (_, i) => (s.t + 1 + i) % s.n);
function challenge(s, card) {
  const { id, name } = card;
  s.foe = { id, card: name, base: monsterPower(s.party[s.t], id) };
  reactions(s);
  note(s, monsters[id][0] + " guards the vault.");
}
function reactions(s) {
  s.queue = others(s).filter(
    (p) => mayHex(s, p) || plays(s, p, "reaction").length,
  );
  nextResponse(s, "reaction");
}
function finish(s, result, msg, fx) {
  const justFought = !!s.foe && !s.combatDone;
  s.respond = null;
  s.queue = [];
  if (s.foe?.card) {
    s.doorDiscard.push(s.foe.card);
    delete s.foe.card;
  }
  s.result = result;
  s.phase = "end";
  s.fx = fx;
  s.combatDone = !!s.foe;
  if (s.transferred && s.party[s.t].level < s.max) {
    s.t = s.owner;
    s.transferred = false;
    s.phase = "returnLoot";
  }
  note(s, msg);
  // The owner can already play this card during the end phase. Give a
  // different holder one opportunity before the owner resumes their turn.
  if (justFought && s.party[s.t].level < s.max) {
    const holder = s.party.findIndex(
      (h, i) => i !== s.owner && h.level < s.max - 1 && h.hand.includes(65),
    );
    if (holder >= 0) {
      s.resumeAfterCombat = s.phase;
      s.phase = "afterCombat";
      s.respond = holder;
    }
  }
}
function resumeTurn(s) {
  s.phase = s.resumeAfterCombat;
  delete s.resumeAfterCombat;
  s.respond = null;
}
function win(s, msg) {
  const h = s.party[s.t],
    p = s.forced ? s.t : (s.helper ?? s.t);
  h.level++;
  finish(
    s,
    "won",
    msg +
      " " +
      who(s.t) +
      " gains a level. " +
      who(p) +
      " gets " +
      reward(s, p, 1, s.helper != null) +
      ".",
    "win",
  );
  if (h.level >= s.max) s.phase = "over";
}
function loss(s, escape) {
  const h = s.party[s.t];
  let penalty = "No level to lose.";
  if (h.level > 1) {
    h.level--;
    penalty = "Lost a level.";
  }
  s.caught = escape;
  finish(
    s,
    escape ? "fled" : "lost",
    "Rolled " + s.die + ". " + (escape ? "Caught! " : "Defeat! ") + penalty,
    escape ? "run" : "lose",
  );
}
const escapeBoost = (h) =>
  (h.equipment.includes(36) ? 2 : 0) + (h.equipment.includes(37) ? 3 : 0);
function escape(s) {
  const rival = s.party.findIndex((h, i) => i !== s.t && h.hand.includes(46));
  if (!s.glued && rival !== -1) {
    s.phase = "glue";
    s.respond = rival;
    note(s, "Escape succeeded. Force another roll?");
    return;
  }
  const prize = s.party[s.t].equipment.includes(37)
    ? " Tuba of Charm found " + reward(s, s.t) + "."
    : "";
  finish(s, "fled", "Escaped!" + prize, "run");
}
function resolve(s) {
  if (s.rolling === "fight") {
    const total = attack(s) + s.die;
    if (total >= defense(s))
      win(s, "Rolled " + s.die + " · " + total + " vs " + defense(s) + ".");
    else loss(s, false);
  } else if (s.die + escapeBoost(s.party[s.t]) + escapeBonus(s) >= 3) escape(s);
  else if (plays(s, s.t, "rescue").length) {
    s.phase = "rescue";
    note(s, "Escape failed. Use a card?");
  } else loss(s, true);
}
function rollDie(s, action) {
  s.rolling = action;
  s.die = 1 + roll(6);
  if (s.party[s.t].hand.includes(42)) {
    s.phase = "die";
    note(s, "Rolled " + s.die + " to " + action + ". Keep or change the roll?");
  } else resolve(s);
}
const camp = (phase) => ["door", "end"].includes(phase);
export const traitWindow = (phase) => camp(phase) || phase === "cache";
export function traitActions(h) {
  const actions = [];
  for (const name of h.doors.filter((n) => traitTypes.includes(n))) {
    const current = h[traitSlot(name)];
    if (current === name) continue;
    actions.push({
      name,
      action: "playTrait:" + name,
      label: traitTypes.includes(current) ? "Replace " + current : "Play",
    });
  }
  for (const name of [h.role, h.race]) {
    if (traitTypes.includes(name))
      actions.push({ name, action: "dropTrait:" + name, label: "Discard" });
  }
  return actions;
}
function useTrait(s, h, { name, action }) {
  const slot = traitSlot(name);
  const playing = action.startsWith("playTrait:");
  if (traitTypes.includes(h[slot])) s.doorDiscard.push(h[slot]);
  if (playing) remove(h.doors, name);
  h[slot] = playing ? name : slot === "role" ? "Classless" : "Human";
  tidy(h);
  if (slot === "role") s.fx = "equip";
  note(s, who(s.t) + (playing ? " played " : " discarded ") + name + ".");
}
export function plays(s, p = s.respond ?? s.t, phase = s.phase) {
  const h = s.party[p],
    fighter = s.party[s.t],
    opts = [];
  const add = (id, label, arg = "") =>
    opts.push({
      id,
      label,
      action: "card:" + id + (arg === "" ? "" : ":" + arg),
    });
  if (phase === "afterCombat") {
    if (h.level < s.max - 1 && h.hand.includes(65)) add(65, "Gain level");
    return opts;
  }
  if (phase === "curse") {
    h.hand
      .filter((id) => [38, 39].includes(id))
      .forEach((id) => add(id, who(p) + " cancels curse", p));
    return opts;
  }
  for (const id of [...h.hand, ...h.equipment]) {
    const c = cards[id],
      worn = h.equipment.includes(id);
    if (traitWindow(phase)) {
      if (worn) add(id, "Remove");
      else {
        if (c.gear && !blocked(h, [...h.equipment, id])) add(id, "Equip");
        if (id === 44) {
          for (const target of s.discard)
            add(id, "Recover " + cards[target].name, target);
          for (const name of new Set(s.doorDiscard))
            add(id, "Recover " + name, "door-" + name);
        }
        if (id >= 63 && h.level < s.max - 1) {
          if (id === 63)
            s.party.forEach((u, i) => {
              if (i !== p && u.level > 1) add(id, "Steal from " + who(i), i);
            });
          else if (
            (id !== 64 || s.party.some((u) => u.level > h.level)) &&
            (id !== 65 || s.combatDone)
          )
            add(id, "Gain level");
        }
        if (!c.value)
          opts.push({ id, action: "discardcard:" + id, label: "Discard" });
      }
    }
    if (["combat", "reaction"].includes(phase)) {
      const elves = [s.t, s.helper].filter(
        (i) => i != null && s.party[i].race === "Elf",
      ).length;
      const n = c.boost || (id === 49 ? 2 * elves : 0);
      if (n) {
        add(id, "Hero +" + n, "hero");
        add(id, "Monster +" + n, "foe");
      }
      if (id === 55)
        add(id, p === s.t ? "Claim treasure" : "Give treasure to " + who(s.t));
      if (id === 59) add(id, "Dismiss monster");
      if (phase === "reaction" && p === s.helper && [31, 40].includes(id))
        add(id, "Escape together");
      if (id === 58 && !s.transferred)
        s.party.forEach((u, i) => {
          if (i !== s.t) add(id, "Transfer to " + who(i), i);
        });
      if (id === 60 && s.foe.id === 8) add(id, "Defeat the Nose", "nose");
    }
    if (phase === "combat") {
      if ([31, 40].includes(id) || id === 4 || (id === 2 && defense(s) <= 5)) {
        const extra = id === 4 && worn ? hirelingItem(h) : undefined;
        add(
          id,
          extra == null ? "Escape" : "Escape and lose " + cards[extra].name,
        );
      }
      if (id === 43 && s.t === s.owner) add(id, "Claim treasure");
      if (id === 45 && s.helper == null && !s.double) add(id, "Double power");
      if (id === 41 && worn && !s.asked && !s.double && h.level < s.max - 1)
        s.party.forEach((u, i) => {
          if (u.level > fighter.level) add(id, "Recruit " + who(i), i);
        });
    }
    if (phase === "glue" && id === 46) add(id, "Force reroll");
    if (phase === "rescue" && id === 53) add(id, "Escape");
    if (phase === "rescue" && id === 43 && s.owner === p)
      add(id, "Claim treasure");
    if (phase === "die" && id === 42)
      for (let i = 1; i <= 6; i++) add(id, "Roll " + i, i);
  }
  return opts;
}
function use(s, choice) {
  const p = s.respond ?? s.t,
    h = s.party[p],
    { id, label, action } = choice;
  const arg = action.split(":")[2],
    k = Number(arg),
    c = cards[id];
  const msg = who(p) + " · " + c.name + " · " + label;
  if (action.startsWith("discardcard:")) {
    spend(s, p, id);
  } else if (c.gear && traitWindow(s.phase)) {
    const on = h.equipment.includes(id);
    const extra = on && id === 4 ? hirelingItem(h) : undefined;
    if (extra != null) {
      remove(h.equipment, extra);
      h.hand.push(extra);
    }
    remove(on ? h.equipment : h.hand, id);
    (on ? h.hand : h.equipment).push(id);
    tidy(h);
    if (!on) s.fx = "equip";
  } else if (id === 41) {
    s.asked = true;
    s.helper = k;
    s.forced = true;
    reactions(s);
  } else if (id === 38 || id === 39) {
    spend(s, k, id);
    endCurse(s, who(k) + " cancelled the curse.");
    return;
  } else {
    spend(s, p, id);
    if (id >= 63) {
      h.level++;
      if (s.phase === "afterCombat") resumeTurn(s);
      if (id === 63) s.party[k].level--;
    } else if (id === 44) {
      if (arg.startsWith("door-")) {
        const name = arg.slice(5);
        remove(s.doorDiscard, name);
        h.doors.push(name);
        note(s, msg + ".");
        return;
      }
      remove(s.discard, k);
      if (k === 62) {
        const extra = reward(s, p, 3);
        s.discard.push(k);
        note(s, "Hoard! " + extra);
        return;
      }
      h.hand.push(k);
    } else if ([31, 40, 4, 2, 53].includes(id)) {
      escape(s);
      return;
    } else if (id === 46) {
      s.glued = true;
      s.respond = null;
      rollDie(s, "run");
      return;
    } else if (id === 42) {
      s.die = k;
      resolve(s);
      return;
    } else if (id === 59) {
      s.respond = null;
      s.queue = [];
      s.phase = "peace";
      s.fx = "equip";
      note(s, "The monster left without treasure.");
      return;
    } else if (id === 43 || id === 55) {
      finish(
        s,
        "loot",
        c.name +
          " · " +
          who(s.t) +
          " found " +
          reward(s, s.t, 1, s.helper != null) +
          ".",
        "equip",
      );
      return;
    } else if (id === 45) s.double = true;
    else if (id === 58) {
      Object.assign(s, {
        transferred: true,
        t: k,
        respond: null,
        helper: null,
        forced: false,
        asked: false,
        double: false,
        phase: "combat",
      });
      s.foe.base = monsterPower(s.party[k], s.foe.id);
      reactions(s);
    } else if (arg === "nose") {
      win(s, msg);
      return;
    } else {
      const n =
        c.boost ||
        2 *
          [s.t, s.helper].filter((i) => i != null && s.party[i].race === "Elf")
            .length;
      if (arg === "hero") s.heroBonus += n;
      else s.foeBonus += n;
    }
  }
  note(s, msg + ".");
}
function collect(s, card) {
  const [name, text] = caches[card.id];
  s.party[s.t].hexes++;
  s.doorDiscard.push(name);
  note(s, name + " · " + text);
}
function kick(s) {
  const name = nextDoor(s);
  s.phase = "cache";
  s.opened = name ?? null;
  if (!name) {
    note(s, "No Door cards left.");
    return;
  }
  const card = doors[name];
  if (card.type === "Monster") challenge(s, card);
  else if (card.type === "Curse") cast(s, card, s.t, true);
  else if (card.type === "Cache") collect(s, card);
  else {
    s.openedRev = s.rev + 1;
    s.party[s.t].doors.push(name);
    note(s, card.type + " · " + name + " added to hand.");
  }
}
function lootRoom(s) {
  const p = s.t;
  s.lootSeat = p;
  s.lootRev = s.rev + 1;
  s.lastLoot = takeDoor(s, p) ?? null;
  finish(
    s,
    "loot",
    who(p) + (s.lastLoot ? " drew a Door card." : " found an empty Door deck."),
    "equip",
  );
}
// A sale uses physical card IDs. No running balance or partial payment.
export function saleItems(s) {
  if (
    !s.edition ||
    s.respond != null ||
    s.t !== s.owner ||
    !traitWindow(s.phase)
  )
    return [];
  const h = s.party[s.t];
  if (h.level >= s.max - 1) return [];
  return [...h.hand, ...h.equipment].filter((id) => cards[id].value > 0);
}
export function sale(s, ids) {
  const available = new Set(saleItems(s));
  if (!available.size || ids.some((id) => !available.delete(id))) return null;
  const total = ids.reduce((sum, id) => sum + cards[id].value, 0);
  const levels = Math.min(
    Math.floor(total / 1000),
    s.max - 1 - s.party[s.t].level,
  );
  return { total, levels, unused: total - 1000 * levels };
}
export function moveExpanded(s, a) {
  if (a.startsWith("sell:")) {
    if (
      a.length > 5 + cards.length * 3 ||
      !/^sell:(0|[1-9]\d?)(,(0|[1-9]\d?))*$/.test(a)
    )
      return false;
    const ids = a.slice(5).split(",").map(Number);
    const quote = sale(s, ids);
    if (!quote?.levels) return false;
    for (const id of ids) spend(s, s.t, id);
    s.party[s.t].level += quote.levels;
    note(
      s,
      who(s.t) +
        " sold " +
        ids.map((id) => cards[id].name).join(", ") +
        " for " +
        quote.levels +
        " level" +
        (quote.levels === 1 ? "" : "s") +
        ".",
    );
    s.fx = "equip";
    s.rev++;
    return true;
  }
  const p = s.respond ?? s.t,
    h = s.party[p],
    phase = s.phase;
  const choice = plays(s).find((x) => x.action === a);
  const is = (state, cmd) => phase === state && a === cmd;
  const old = s.fx;
  s.fx = null;
  const trait =
    traitWindow(phase) && traitActions(h).find((x) => x.action === a);
  const [, held, target] = a.split(":");
  const card = h.doors.includes(held) ? doors[held] : null;
  if (trait) useTrait(s, h, trait);
  else if (choice) use(s, choice);
  else if (is("door", "kick")) {
    kick(s);
    s.fx = "kick";
  } else if (is("afterCombat", "pass")) resumeTurn(s);
  else if (is("curse", "pass")) nextResponse(s, "curse");
  else if (
    traitWindow(phase) &&
    card?.type === "Curse" &&
    /^cast:[^:]+:[0-5]$/.test(a) &&
    +target < s.n
  ) {
    remove(h.doors, held);
    cast(s, card, +target);
  } else if (
    traitWindow(phase) &&
    card?.type === "Cache" &&
    a === "collect:" + held
  ) {
    remove(h.doors, held);
    collect(s, card);
  } else if (is("cache", "hunt:" + held) && card?.type === "Monster") {
    remove(h.doors, held);
    challenge(s, card);
    s.fx = "summon";
  } else if (
    is("cache", "take") ||
    is("peace", "take") ||
    is("returnLoot", "take")
  )
    lootRoom(s);
  else if (is("returnLoot", "skip")) s.phase = "end";
  else if (is("peace", "skip")) finish(s, "peace", "The monster left.", null);
  else if (is("reaction", "pass") || (is("reaction", "hex") && mayHex(s, p))) {
    if (a === "hex") {
      s.hex = true;
      h.hexes--;
      s.fx = "hex";
      note(s, who(p) + " cast a hex.");
    }
    if (a === "pass" || !plays(s).length) nextResponse(s, "reaction");
  } else if (
    phase === "combat" &&
    /^ask:[0-5]$/.test(a) &&
    !s.asked &&
    !s.double &&
    +a[4] !== p &&
    +a[4] < s.n
  ) {
    s.asked = true;
    s.respond = +a[4];
    s.phase = "request";
    note(s, who(p) + " offers treasure for help.");
  } else if (is("request", "accept") || is("request", "decline")) {
    if (a === "accept") s.helper = p;
    s.respond = null;
    s.phase = "combat";
    if (a === "accept") reactions(s);
    note(
      s,
      who(p) + (a === "accept" ? " joined for the treasure." : " declined."),
    );
  } else if (is("combat", "fight") || is("combat", "run")) rollDie(s, a);
  else if (is("die", "keep")) resolve(s);
  else if (is("rescue", "pass")) loss(s, true);
  else if (is("glue", "pass")) {
    s.respond = null;
    s.glued = true;
    escape(s);
  } else if (is("end", "end")) {
    s.owner = (s.owner + 1) % s.n;
    if (s.owner === 0 && ++s.round % 3 === 0)
      s.party.forEach((u) => (u.hexes = Math.max(1, u.hexes)));
    reset(s);
    s.message = "A sealed door awaits.";
  } else {
    s.fx = old;
    return false;
  }
  s.rev++;
  return true;
}
export function botExpanded(s) {
  const p = s.respond ?? s.t,
    h = s.party[p],
    opts = plays(s);
  if (traitWindow(s.phase)) {
    const cache = h.doors.find((name) => doors[name].type === "Cache");
    if (cache) return "collect:" + cache;
    const curse = h.doors.find((name) => doors[name].type === "Curse");
    if (curse) return "cast:" + curse + ":" + ((p + 1) % s.n);
    const trait = h.doors
      .filter((name) => traitTypes.includes(name))
      .find(
        (name) =>
          !traitTypes.includes(h[traitSlot(name)]) &&
          !blocked({ ...h, [traitSlot(name)]: name }, h.equipment),
      );
    if (trait) return "playTrait:" + trait;
  }
  if (camp(s.phase)) {
    const equip = opts.find((o) => o.label === "Equip");
    if (equip) return equip.action;
    const level = opts.find((o) => o.id >= 63 && o.action.startsWith("card"));
    if (level) return level.action;
    // Bundle surplus gear only when it pays for a level.
    if (h.level < s.max - 1) {
      const bundle = [];
      for (const id of h.hand) {
        if (!cards[id].gear || !cards[id].value) continue;
        bundle.push(id);
        if (sale(s, bundle)?.levels) return "sell:" + bundle.join(",");
      }
    }
    return s.phase === "door" ? "kick" : "end";
  }
  if (s.phase === "cache") {
    const name = hunts(h)[0];
    return name ? "hunt:" + name : "take";
  }
  if (s.phase === "peace" || s.phase === "returnLoot") return "take";
  if (s.phase === "die") return "card:42:6";
  if (s.phase === "reaction") {
    if (s.helper === p)
      return opts.find((o) => o.action.endsWith(":hero"))?.action || "pass";
    return mayHex(s, p)
      ? "hex"
      : opts.find((o) => o.action.endsWith(":foe"))?.action || "pass";
  }
  if (s.phase === "request")
    return s.party[s.t].level < s.max - 1 ? "accept" : "decline";
  if (s.phase === "combat") {
    const need = defense(s) - attack(s);
    if (need > 3) {
      const boost = opts.find((o) => o.action.endsWith(":hero") || o.id === 45);
      if (boost) return boost.action;
      if (!s.asked && !s.double) return "ask:" + ((p + 1) % s.n);
    }
    return need > 5 ? "run" : "fight";
  }
  return opts[0]?.action || "pass";
}
