import { sprite } from "./sprites.js?v=10";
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
export const paints = [
  "#d03739",
  "#3174ce",
  "#15895c",
  "#e77719",
  "#8056cc",
  "#d74c91",
];
export function appearance(input, gender = "Male") {
  const preset =
    gender === "Female"
      ? { skin: 1, style: 2, hair: 2, iris: 1, face: 1, detail: 1 }
      : { skin: 1, shape: 1, hair: 0 };
  return Object.fromEntries(
    Object.entries(fields).map(([k, [, opts]]) => {
      const i = input?.[k];
      return [
        k,
        Number.isInteger(i) && i >= 0 && i < opts.length ? i : (preset[k] ?? 0),
      ];
    }),
  );
}
function picture(a, piece, field) {
  return sprite(
    a,
    {
      skin: skins[a.skin],
      hair: hairColors[a.hair],
      iris: eyes[a.iris],
      scarf: paints[piece] ?? paints[0],
    },
    field,
  );
}
const sections = {
  Hero: ["build"],
  Face: ["face", "skin", "detail"],
  Eyes: ["shape", "iris"],
  Hair: ["style", "hair"],
};
export function editor(root, user, choices) {
  let gender = user.gender;
  const drafts = {
    Male: appearance(null, "Male"),
    Female: appearance(null, "Female"),
  };
  drafts[gender] = appearance(user.avatar, gender);
  let draft = drafts[gender];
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
    )}</div><div class="customBody"><div class="heroFields"><div class="presetRow">${["Male", "Female"].map((g) => `<button data-gender="${g}"><img alt="">${g}</button>`).join("")}</div><div class="customRow"><b>Color</b><div class="swatches">${choices}</div></div></div><div class="traits"></div></div><button class="btn blue" data-a="saveHero">Save hero</button>`;
  const stage = root.querySelector(".preview3d");
  const selects = root.querySelector(".heroFields");
  const controls = root.querySelector(".traits");
  function update() {
    root
      .querySelectorAll("[data-gender]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.gender === gender),
      );
    root
      .querySelectorAll("[data-group]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.group === active),
      );
    root
      .querySelectorAll("[data-piece]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", +b.dataset.piece === piece),
      );
    selects.hidden = active !== "Hero";
    if (controls.dataset.section !== active) {
      controls.dataset.section = active;
      controls.innerHTML = sections[active]
        .map((key) => {
          const [label, opts, names] = fields[key];
          const buttons = opts
            .map((choice, i) => {
              const content = names
                ? ""
                : `<img alt="" draggable="false"><span>${choice}</span>`;
              const attr = names
                ? `aria-label="${names[i]}" style="--swatch:${choice}"`
                : "";
              return `<button data-trait="${key}" data-index="${i}" aria-pressed="${draft[key] === i}" ${attr}>${content}</button>`;
            })
            .join("");
          return `<div class="customRow"><b>${label}</b><div class="traitOpts ${names ? "" : "pictured"}" data-field="${key}" style="--columns:${key === "style" ? 3 : opts.length}">${buttons}</div></div>`;
        })
        .join("");
    } else {
      controls
        .querySelectorAll("[data-trait]")
        .forEach((b) =>
          b.setAttribute(
            "aria-pressed",
            draft[b.dataset.trait] === +b.dataset.index,
          ),
        );
    }
    if (active === "Hero") {
      selects.querySelectorAll("[data-gender]").forEach((button) => {
        button.querySelector("img").src = picture(
          drafts[button.dataset.gender],
          piece,
          "preset",
        );
      });
    }
    controls.querySelectorAll(".pictured img").forEach((img) => {
      const { trait, index } = img.parentElement.dataset;
      const option = { ...draft, [trait]: +index };
      img.src = picture(option, piece, trait);
    });
    view?.show(
      {
        zoom: active !== "Hero",
        party: [{ role: "Classless", gender, worn: [0, 3, 6] }],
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
    if (b.dataset.gender) {
      gender = b.dataset.gender;
      draft = drafts[gender];
    }
    if (trait) draft[trait] = +index;
    if (id != null) piece = +id;

    update();
  };
  update();
  import("./vault.js?v=10")
    .then(({ vault }) => {
      if (disposed) return;
      view = vault(stage, { editing: true });
      update();
    })
    .catch(() => {
      stage.textContent = "3D preview requires WebGL 2";
    });
  return {
    read: () => ({
      piece,
      gender,
      avatar: { ...draft },
      portrait: picture(draft, piece),
    }),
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
  safePortrait(u.portrait) || picture(appearance(u.avatar, u.gender), u.piece);
