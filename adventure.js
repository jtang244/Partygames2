import {
  cards,
  blocked,
  cardPower,
  equipmentPower,
  genders,
  traitTypes,
  traitSlot,
} from "./cards.js?v=7";

// The player owning a turn can differ from the fighter after a transfer.
export const score = (h) => h.level + equipmentPower(h);
export const defense = (s) => s.foe.base + (s.hex ? 2 : 0) + s.foeBonus;
export const attack = (s) =>
  (score(s.party[s.t]) + (s.boost ? 3 : 0) + s.heroBonus) * (s.double ? 2 : 1) +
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
      names.push("1 gold (empty deck)");
      s.party[p].coins++;
      continue;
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
function reset(s) {
  Object.assign(s, {
    t: s.owner,
    phase: "door",
    respond: null,
    helper: null,
    asked: false,
    boost: false,
    hex: false,
    die: 0,
    foe: null,
    result: null,
    caught: false,
    curse: null,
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
function drawTrait(s, h) {
  const eligible = (name) =>
    !h.traits.includes(name) && h[traitSlot(name)] !== name;
  if (!s.traitDeck.some(eligible)) {
    s.traitDeck = shuffle([...s.traitDeck, ...s.traitDiscard.splice(0)]);
  }
  const index = s.traitDeck.findIndex(eligible);
  if (index < 0) return;
  const [name] = s.traitDeck.splice(index, 1);
  h.traits.push(name);
  return name;
}
export function expanded(s) {
  s.traitDeck = shuffle([...traitTypes, ...traitTypes, ...traitTypes]);
  s.traitDiscard = [];
  s.edition = "Expanded";
  s.deck = shuffle(cards.map((_, i) => i));
  s.discard = [];
  s.owner = 0;
  reset(s);
  s.party.forEach((h, i) => {
    Object.assign(h, {
      role: "Classless",
      race: "Human",
      traits: [],
      hand: [],
      equipment: [],
      gold: 0,
    });
    draw(s, i, 4);
    drawTrait(s, h);
    drawTrait(s, h);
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
}
function spend(s, p, id) {
  const h = s.party[p];
  if (h.hand.includes(id)) remove(h.hand, id);
  else {
    remove(h.equipment, id);
    tidy(h);
  }
  s.discard.push(id);
}
const cursetext = [
  "Mirror mist swaps your hero’s gender.",
  "Pocket leak costs up to 300 gold pieces.",
  "Cold forge puts your strongest item back into your hand.",
  "Dry spell costs a power potion.",
];
function curse(s) {
  const h = s.party[s.t];
  switch (s.curse) {
    case 0:
      h.gender = h.gender === genders[0] ? genders[1] : genders[0];
      tidy(h);
      break;
    case 1:
      h.gold = Math.max(0, h.gold - 300);
      break;
    case 2:
      if (h.equipment.length) {
        const id = [...h.equipment].sort(
          (a, b) => cardPower(h, b) - cardPower(h, a),
        )[0];
        remove(h.equipment, id);
        h.hand.push(id);
        tidy(h);
      }
      break;
    case 3:
      h.potions = Math.max(0, h.potions - 1);
      break;
  }
  s.phase = "cache";
  note(s, cursetext[s.curse] + " Take treasure or hunt.");
}
function nextResponse(s, phase) {
  s.respond = s.queue.shift() ?? null;
  if (s.respond != null) s.phase = phase;
  else if (phase === "curse") curse(s);
  else s.phase = "combat";
}
export const mayHex = (s, p) =>
  s.round > 1 && p === (s.t + 1) % s.n && !!s.party[p].hexes;
const others = (s) =>
  Array.from({ length: s.n - 1 }, (_, i) => (s.t + 1 + i) % s.n);
function challenge(s, monsters) {
  const h = s.party[s.t],
    id = roll(s.round === 1 ? 4 : monsters.length);
  s.foe = { id, base: 3 + Math.floor(h.level * 1.65) + monsters[id][1] };
  s.queue = others(s).filter(
    (p) => mayHex(s, p) || plays(s, p, "reaction").length,
  );
  nextResponse(s, "reaction");
  note(s, monsters[id][0] + " guards the vault.");
}
function finish(s, result, msg, fx) {
  s.respond = null;
  s.result = result;
  s.phase = "end";
  s.fx = fx;
  s.combatDone = !!s.foe;
  if (s.transferred && s.party[s.t].level < s.max) s.t = s.owner;
  note(s, msg);
}
function win(s, msg) {
  const h = s.party[s.t],
    p = s.forced ? s.t : (s.helper ?? s.t);
  h.level++;
  h.coins++;
  finish(
    s,
    "won",
    msg +
      " " +
      who(s.t) +
      " gains a level and 1 gold. " +
      who(p) +
      " gets " +
      draw(s, p) +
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
  } else if (h.potions) {
    h.potions--;
    penalty = "Lost a potion.";
  } else if (h.coins) {
    h.coins--;
    penalty = "Lost 1 gold.";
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
  const prizes = draw(s, s.t, s.party[s.t].equipment.includes(37) ? 2 : 1);
  finish(s, "fled", "Escaped! Found " + prizes + ".", "run");
}
function resolve(s) {
  if (s.rolling === "fight") {
    const total = attack(s) + s.die;
    if (total >= defense(s))
      win(s, "Rolled " + s.die + " · " + total + " vs " + defense(s) + ".");
    else loss(s, false);
  } else if (s.die + escapeBoost(s.party[s.t]) >= 3) escape(s);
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
  for (const name of h.traits) {
    const current = h[traitSlot(name)];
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
  if (traitTypes.includes(h[slot])) s.traitDiscard.push(h[slot]);
  if (playing) remove(h.traits, name);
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
  if (phase === "curse") {
    h.hand
      .filter((id) => [38, 39].includes(id))
      .forEach((id) => add(id, who(p) + " cancels curse", p));
    return opts;
  }
  for (const id of [...h.hand, ...h.equipment]) {
    const c = cards[id],
      worn = h.equipment.includes(id);
    if (camp(phase)) {
      if (worn) add(id, "Remove");
      else {
        if (c.gear && !blocked(h, [...h.equipment, id])) add(id, "Equip");
        if (id === 44)
          for (const target of s.discard)
            add(id, "Recover " + cards[target].name, target);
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
        opts.push({
          id,
          action: "sellcard:" + id,
          label: c.value ? "Sell · " + c.value : "Discard",
        });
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
      if (id === 55 || id === 59)
        add(id, id === 55 ? "Claim treasure" : "Loot the room");
      if (id === 58 && !s.transferred)
        s.party.forEach((u, i) => {
          if (i !== s.t) add(id, "Transfer to " + who(i), i);
        });
      if (id === 60 && s.foe.id === 8) add(id, "Defeat the Nose", "nose");
    }
    if (phase === "combat") {
      if ([31, 40].includes(id) || id === 4 || (id === 2 && defense(s) <= 5))
        add(id, "Escape");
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
  if (action.startsWith("sellcard:")) {
    spend(s, p, id);
    h.gold += c.value;
  } else if (c.gear && camp(s.phase)) {
    const on = h.equipment.includes(id);
    remove(on ? h.equipment : h.hand, id);
    (on ? h.hand : h.equipment).push(id);
    tidy(h);
    if (!on) s.fx = "equip";
  } else if (id === 41) {
    s.asked = true;
    s.helper = k;
    s.forced = true;
  } else if (id === 38 || id === 39) {
    spend(s, k, id);
    s.respond = null;
    s.phase = "cache";
    note(s, who(k) + " cancelled the curse. Take treasure or hunt.");
    return;
  } else {
    spend(s, p, id);
    if (id >= 63) {
      h.level++;
      if (id === 63) s.party[k].level--;
    } else if (id === 44) {
      remove(s.discard, k);
      if (k === 62) {
        const reward = draw(s, p, 3);
        s.discard.push(k);
        note(s, "Hoard! " + reward);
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
    } else if (id === 43 || id === 55 || id === 59) {
      finish(
        s,
        "loot",
        c.name + " · " + who(s.t) + " found " + draw(s, s.t) + ".",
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
        boost: false,
        double: false,
        phase: "combat",
      });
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
export function moveExpanded(s, a, monsters) {
  const p = s.respond ?? s.t,
    h = s.party[p],
    phase = s.phase;
  const choice = plays(s).find((x) => x.action === a);
  const is = (state, cmd) => phase === state && a === cmd;
  const old = s.fx;
  s.fx = null;
  const trait =
    traitWindow(phase) && traitActions(h).find((x) => x.action === a);
  if (trait) useTrait(s, h, trait);
  else if (choice) use(s, choice);
  else if (is("door", "kick")) {
    const event = roll(10);
    if (s.round > 1 && event === 0) {
      s.curse = roll(cursetext.length);
      if (h.equipment.includes(35)) {
        s.phase = "cache";
        note(s, "Sandals blocked the curse. Take treasure or hunt.");
      } else {
        s.queue = [p, ...others(s)].filter((i) => plays(s, i, "curse").length);
        note(s, who(p) + " · " + cursetext[s.curse]);
        nextResponse(s, "curse");
      }
    } else if (s.round > 1 && event === 1) {
      s.phase = "cache";
      h.coins += 2;
      note(s, "Found 2 gold. Take treasure or hunt.");
    } else if (s.round > 1 && (event === 2 || event === 3)) {
      const name = drawTrait(s, h);
      if (name) {
        s.phase = "cache";
        note(s, "Drew " + name + ". Play it in Loadout.");
      } else challenge(s, monsters);
    } else challenge(s, monsters);
    s.fx = "kick";
  } else if (is("curse", "pass")) nextResponse(s, "curse");
  else if (is("cache", "hunt")) {
    challenge(s, monsters);
    s.fx = "summon";
  } else if (is("cache", "take"))
    finish(s, "loot", "Found " + draw(s, p) + ".", "equip");
  else if (is("reaction", "pass") || (is("reaction", "hex") && mayHex(s, p))) {
    if (a === "hex") {
      s.hex = true;
      h.hexes--;
      s.fx = "hex";
      note(s, who(p) + " cast a hex.");
    }
    nextResponse(s, "reaction");
  } else if (is("combat", "drink") && !s.boost && h.potions) {
    h.potions--;
    s.boost = true;
    s.fx = "equip";
    note(s, "Potion · +3 power.");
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
  } else if (camp(phase) && a === "brew" && h.coins >= 3) {
    h.coins -= 3;
    h.potions++;
    note(s, "Brewed a power potion.");
  } else if (
    camp(phase) &&
    a === "buyLevel" &&
    h.gold >= 1000 &&
    h.level < s.max - 1
  ) {
    h.gold -= 1000;
    h.level++;
    note(s, "Bought a level for 1,000 gold pieces.");
  } else if (is("end", "end")) {
    s.owner = (s.owner + 1) % s.n;
    if (s.owner === 0 && ++s.round % 3 === 0)
      s.party.forEach((u) => (u.hexes = 1));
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
    const trait = h.traits.find(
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
    if (h.gold >= 1000 && h.level < s.max - 1) return "buyLevel";
    if (h.coins >= 3 && !h.potions) return "brew";
    const sell = opts.find(
      (o) => o.action.startsWith("sellcard") && cards[o.id].gear,
    );
    if (sell) return sell.action;
    return s.phase === "door" ? "kick" : "end";
  }
  if (s.phase === "cache") return "hunt";
  if (s.phase === "die") return "card:42:6";
  if (s.phase === "reaction")
    return mayHex(s, p)
      ? "hex"
      : opts.find((o) => o.action.endsWith(":foe"))?.action || "pass";
  if (s.phase === "request")
    return s.party[s.t].level < s.max - 1 ? "accept" : "decline";
  if (s.phase === "combat") {
    const need = defense(s) - attack(s);
    if (need > 3) {
      const boost = opts.find((o) => o.action.endsWith(":hero") || o.id === 45);
      if (boost) return boost.action;
      if (h.potions && !s.boost) return "drink";
      if (!s.asked && !s.double) return "ask:" + ((p + 1) % s.n);
    }
    return need > 5 ? "run" : "fight";
  }
  return opts[0]?.action || "pass";
}
