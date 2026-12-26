export const skins = [
  "#ffdfbe",
  "#f4bc8d",
  "#d89163",
  "#ac6343",
  "#76402f",
  "#452623",
];
export const hairColors = [
  "#321f21",
  "#12111a",
  "#844529",
  "#bd4823",
  "#ffd05b",
  "#dddde7",
  "#713d91",
  "#258486",
];
export const eyes = [
  "#6c371b",
  "#047764",
  "#1160a8",
  "#6c35ad",
  "#e8961f",
  "#384053",
];
const fields = {
  visor: ["Headgear", ["Face only", "Open helm", "Closed helm"]],
  build: ["Build", ["Balanced", "Lean", "Broad", "Stout"]],
  face: ["Face", ["Round", "Oval", "Angular"]],
  skin: [
    "Skin tone",
    skins,
    ["Ivory", "Peach", "Honey", "Bronze", "Umber", "Ebony"],
  ],
  style: [
    "Hairstyle",
    ["Swept", "Curls", "Long", "Topknot", "Cropped", "Shaved"],
  ],
  hair: [
    "Hair color",
    hairColors,
    [
      "Espresso",
      "Black",
      "Chestnut",
      "Copper",
      "Gold",
      "Silver",
      "Violet",
      "Teal",
    ],
  ],
  shape: ["Eyes", ["Round", "Almond", "Fierce"]],
  iris: [
    "Eye color",
    eyes,
    ["Hazel", "Green", "Blue", "Violet", "Amber", "Slate"],
  ],
  detail: ["Detail", ["None", "Freckles", "Blush", "Scar", "Beard"]],
};
export function appearance(input) {
  return Object.fromEntries(
    Object.entries(fields).map(([k, [, opts]]) => {
      const i = input?.[k];
      return [
        k,
        Number.isInteger(i) && i >= 0 && i < opts.length
          ? i
          : k === "visor"
            ? 2
            : 0,
      ];
    }),
  );
}
const sections = {
  Hero: ["visor", "build"],
  Face: ["face", "skin", "detail"],
  Eyes: ["shape", "iris"],
  Hair: ["style", "hair"],
};
export function editor(root, user, setup, choices) {
  const draft = appearance(user.avatar);
  let piece = user.piece,
    active = "Hero",
    view,
    disposed = false;
  root.innerHTML = `<div class="preview3d"></div><div class="customTabs">${Object.keys(
    sections,
  )
    .map((t) => `<button data-group="${t}">${t}</button>`)
    .join(
      "",
    )}</div><div class="customBody"><div class="heroFields"><div class="pieces">${choices}</div>${setup}</div><div class="traits"></div></div><button class="btn blue" data-a="saveHero">Save hero</button>`;
  const stage = root.querySelector(".preview3d");
  const selects = root.querySelector(".heroFields");
  const controls = root.querySelector(".traits");
  function update() {
    root
      .querySelectorAll("[data-group]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.group === active),
      );
    root
      .querySelectorAll("[data-piece]")
      .forEach((b) => b.classList.toggle("chosen", +b.dataset.piece === piece));
    selects.hidden = active !== "Hero";
    controls.innerHTML = sections[active]
      .map((key) => {
        const [label, opts, names] = fields[key];
        return `<div class="customRow"><b>${label}</b><div class="traitOpts">${opts.map((x, i) => `<button data-trait="${key}" data-index="${i}" aria-pressed="${draft[key] === i}" ${names ? `aria-label="${names[i]}" style="--swatch:${x}"` : ""}>${names ? "" : x}</button>`).join("")}</div></div>`;
      })
      .join("");
    view?.show(
      {
        zoom: active !== "Hero",
        party: [{ worn: [0, 1, 2].map((k) => k * 3 + ((piece + k) % 3)) }],
      },
      [{ piece, avatar: draft }],
      0,
      "",
      true,
    );
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || b.dataset.a) return;
    const { group, trait, index, piece: id } = b.dataset;
    if (group) {
      active = group;
      root.querySelector(".customBody").scrollTop = 0;
    }
    if (trait) draft[trait] = +index;
    if (id != null) piece = +id;
    if (active !== "Hero" && draft.visor === 2) draft.visor = 0;
    if (active === "Hair") draft.visor = 0;
    update();
  };
  update();
  import("./vault.js?v=5")
    .then(({ vault }) => {
      if (disposed) return;
      view = vault(stage, { editing: true });
      update();
    })
    .catch(() => {
      stage.textContent = "3D preview requires WebGL 2";
    });
  return {
    read: () => ({ piece, avatar: { ...draft }, portrait: view?.portrait() }),
    dispose() {
      disposed = true;
      view?.dispose();
    },
  };
}

export function safePortrait(value) {
  return typeof value === "string" &&
    value.length <= 7000 &&
    /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value)
    ? value
    : null;
}
export const portrait = (u) =>
  safePortrait(u.portrait) || "art/hero" + u.piece + ".webp?v=5";
