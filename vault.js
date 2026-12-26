import { appearance, skins, hairColors, eyes, paints } from "./avatar.js?v=7";
import { cards } from "./cards.js?v=7";
import * as T from "./vendor/three.js?v=4";
import { monsters, bonus, duration, requirement } from "./loot.js?v=7";
const gold = "#ffc343",
  steel = "#b8d5f5",
  ink = "#151127",
  dark = "#30254c",
  ivory = "#fff3bf";
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const arc = (x) => sin(pi * clamp(x));
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function vault(root, { cover = false, editing = false } = {}) {
  const r = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: cover,
  });
  r.setPixelRatio(Math.min(1.5, devicePixelRatio));
  root.append(r.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(37, 1, 0.1, 60);
  const mats = new Map(),
    geos = new Map();
  const textures = [0, 1, 2].map((i) => {
    const img = new Image(),
      placeholder = document.createElement("canvas");
    placeholder.width = placeholder.height = 512;
    const ctx = placeholder.getContext("2d");
    ctx.fillStyle = ["#888875", "#73401c", "#d29944", "#106446"][i];
    ctx.fillRect(0, 0, 512, 512);
    const map = new T.CanvasTexture(placeholder);
    map.colorSpace = T.SRGBColorSpace;
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 512, 512);
      map.needsUpdate = true;
      if (!cover && !disposed) render(performance.now());
    };
    img.src = new URL("./art/texture" + i + ".webp", import.meta.url).href;
    return map;
  });
  const stones = ["#c2ceb8", "#d9dec4", "#b8cbb9", "#bec8b9", "#adc2b5"];
  const surface = (c) =>
    stones.includes(c)
      ? 0
      : ["#8e3924", "#b55020", "#964432", "#a04324", "#46203a"].includes(c)
        ? 1
        : c === gold
          ? 2
          : -1;
  function shape(g, key, make, c, x, y, z) {
    if (!geos.has(key)) geos.set(key, make());
    if (!mats.has(c))
      mats.set(
        c,
        c[0] === "!"
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshStandardMaterial({
              color: surface(c) > 0 ? "#ffffff" : c,
              map: textures[surface(c)] || null,
              metalness: c === gold || c === steel ? 0.35 : 0.04,
              roughness: c === gold || c === steel ? 0.44 : 0.86,
            }),
      );
    const m = new T.Mesh(geos.get(key), mats.get(c));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  function box(g, c, x, y, z, w, h, d, b = 0) {
    return shape(
      g,
      "b" + [w, h, d, b],
      () =>
        b
          ? new T.RoundedBoxGeometry(w, h, d, b < 0.08 ? 1 : 2, b)
          : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  }
  function orb(g, c, x, y, z, w, h = w, d = w) {
    const m = shape(
      g,
      "ball",
      () => new T.SphereGeometry(1, 18, 12),
      c,
      x,
      y,
      z,
    );
    m.scale.set(w, h, d);
    return m;
  }
  function tube(g, c, x, y, z, r, h, t = r, n = 16) {
    return shape(
      g,
      "t" + [r, h, t, n],
      () => new T.CylinderGeometry(t, r, h, n),
      c,
      x,
      y,
      z,
    );
  }
  function ring(g, c, x, y, z, rad, wire) {
    return shape(
      g,
      "r" + [rad, wire],
      () => new T.TorusGeometry(rad, wire, 8, 32),
      c,
      x,
      y,
      z,
    );
  }
  function diamond(g, c, x, y, z, size) {
    return (box(g, c, x, y, z, size, size, 0.06, 0.016).rotation.z = pi / 4);
  }
  function glow(g, c, x, y, z, w, h = w) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 96;
    const ctx = cv.getContext("2d"),
      grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, c);
    grad.addColorStop(1, c + "00");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 96, 96);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const plane = new T.PlaneGeometry(w, h);
    const m = new T.Mesh(plane, mat);
    m.position.set(x, y, z);
    g.add(m);
    geos.set(m, plane);
    mats.set(m, mat);
    return m;
  }
  const sun = new T.DirectionalLight(0xffe6bc, 2.25);
  sun.position.set(-4, 8, 5);
  const edge = new T.DirectionalLight(0xffe594, 3.65);
  edge.position.set(1, 4, -6);
  scene.add(sun, edge, new T.HemisphereLight(0xe0faff, 0xc8ac87, 1.41));
  function eye(g, x, y, z, shade = "!#ffef74", r = 0.056) {
    orb(g, shade, x, y, z, r, r * 1.86, r * 0.52);
    orb(g, "!#ffffff", x - 0.011, y + 0.035, z + r * 0.47, r * 0.43);
  }
  // Sculpted lines follow the contours of the head. Taper both ends for hair and brows.
  function stroke(parent, color, points, radius, taper = false) {
    return shape(
      parent,
      "curve" + [points, radius, taper],
      () => {
        const curve = new T.CatmullRomCurve3(
          points.map((pt) => new T.Vector3(...pt)),
        );
        const geo = new T.TubeGeometry(curve, 14, radius, 8, false);
        if (taper) {
          const pos = geo.attributes.position;
          for (let row = 0; row <= 14; row++) {
            const t = row / 14,
              center = curve.getPointAt(t);
            const scale = Math.pow(Math.sin(pi * t), 0.61) * (1.35 - 0.78 * t);
            for (let j = 0; j <= 8; j++) {
              const i = row * 9 + j,
                v = new T.Vector3().fromBufferAttribute(pos, i);
              v.sub(center).multiplyScalar(scale).add(center);
              pos.setXYZ(i, v.x, v.y, v.z);
            }
          }
          geo.computeVertexNormals();
        }
        return geo;
      },
      color,
      0,
      0,
      0,
    );
  }
  function face(head, a, hat) {
    const skin = skins[a.skin],
      hair = hairColors[a.hair],
      iris = eyes[a.iris],
      lids = [];
    const faceGroup = group(head);
    faceGroup.scale.set([1, 0.94, 1.025][a.face], [1, 1.055, 0.96][a.face], 1);
    // Short rounded chin, wider cheeks, and a soft temple.
    const jaw = a.face === 2 ? 0.355 : 0.284;
    const profile = [
      [0, -0.404],
      [0.155, -0.38],
      [jaw, -0.32],
      [0.409, -0.194],
      [0.466, -0.053],
      [0.475, 0.116],
      [0.45, 0.283],
      [0.36, 0.437],
      [0.204, 0.523],
      [0, 0.56],
    ];
    shape(
      faceGroup,
      "cheek" + a.face,
      () =>
        new T.LatheGeometry(
          profile.map(([x, y]) => new T.Vector2(x, y)),
          32,
        ),
      skin,
      0,
      0,
      0.042,
    );
    for (const k of [-1, 1]) {
      orb(faceGroup, skin, k * 0.457, -0.008, 0.047, 0.083, 0.114, 0.07);
      const eye = group(faceGroup, k * 0.185, 0.036, 0.476);
      eye.rotation.y = 0.41 * k;
      eye.rotation.z = a.shape === 2 ? k * 0.23 : 0;
      const lid = group(eye);
      lids.push(lid);
      const size = [0.098, 0.082, 0.077][a.shape];
      orb(lid, "#261b1c", 0, 0.003, 0, 0.064, size + 0.006, 0.022);
      orb(lid, iris, 0, -0.006, 0.012, 0.054, size - 0.008, 0.019);
      orb(lid, "#191619", 0, 0.012, 0.023, 0.036, size * 0.67, 0.014);
      orb(lid, "!#fff5d9", -0.017, 0.042, 0.037, 0.015);
      stroke(
        eye,
        hair,
        [
          [-0.095 * k, 0.148, 0],
          [0.015 * k, 0.172, 0.002],
          [0.093 * k, 0.156, -0.013],
        ],
        0.023,
        true,
      );
      if (a.detail === 1)
        for (const [x, y] of [
          [0.188, -0.112],
          [0.239, -0.087],
          [0.275, -0.128],
        ]) {
          orb(
            faceGroup,
            "#a65b3c",
            x * k,
            y,
            0.044 + Math.sqrt((0.465 + (y + 0.05) * 0.4) ** 2 - x * x),
            0.012,
          );
        }
      if (a.detail === 2)
        orb(
          faceGroup,
          "#e58271",
          k * 0.231,
          -0.111,
          0.414,
          0.06,
          0.025,
          0.016,
        ).rotation.y = k * 0.54;
    }
    if (a.detail === 3)
      stroke(
        faceGroup,
        "#9a493b",
        [
          [0.19, -0.197, 0.411],
          [0.222, -0.134, 0.427],
          [0.255, -0.08, 0.428],
        ],
        0.015,
        true,
      );
    if (a.detail === 4)
      orb(faceGroup, hair, 0, -0.255, 0.17, 0.38, 0.204, 0.282);
    orb(faceGroup, skin, 0, -0.077, 0.503, 0.03, 0.032, 0.037);
    const z = a.detail === 4 ? 0.456 : 0.437;
    stroke(
      faceGroup,
      "#5c2c24",
      [
        [-0.082, -0.163, z],
        [-0.015, -0.187, z + 0.006],
        [0.05, -0.174, z + 0.01],
        [0.093, -0.139, z + 0.017],
      ],
      0.014,
      true,
    );
    if (a.style === 5) return lids;
    const cap = group(head);
    // Tuck the hair under the brim without changing the saved hairstyle.
    if (hat) {
      cap.scale.y = 0.67;
      cap.position.y = 0.065;
    }
    // A continuous hair cap, with a part and individually swept fringe.
    orb(cap, hair, 0, 0.169, -0.106, 0.503, 0.482, 0.443);
    orb(cap, hair, 0, 0.383, 0.071, 0.47, 0.275, 0.401);
    for (const k of [-1, 1]) {
      stroke(
        cap,
        hair,
        [
          [0.27 * k, 0.53, 0.04],
          [0.43 * k, 0.304, 0.147],
          [0.441 * k, 0.096, 0.149],
          [0.453 * k, -0.063, 0.188],
        ],
        0.088,
        true,
      );
    }
    if (a.style === 4) return lids;
    if (a.style === 1) {
      for (let j = 0; j < 12; j++) {
        const u = (2 * pi * j) / 12;
        orb(
          cap,
          hair,
          0.391 * cos(u),
          0.356 + 0.045 * sin(j * 7),
          0.34 * sin(u),
          0.176,
          0.166,
          0.181,
        );
      }
      orb(cap, hair, 0, 0.5, 0, 0.369, 0.217, 0.342);
    } else {
      const lock = (points, r) => stroke(cap, hair, points, r, true);
      lock(
        [
          [0.174, 0.52, 0.25],
          [0.06, 0.408, 0.414],
          [-0.172, 0.323, 0.428],
          [-0.424, 0.21, 0.214],
        ],
        0.112,
      );
      lock(
        [
          [0.09, 0.563, 0.221],
          [-0.122, 0.49, 0.375],
          [-0.31, 0.346, 0.342],
          [-0.447, 0.147, 0.261],
        ],
        0.115,
      );
      lock(
        [
          [0.092, 0.483, 0.329],
          [0.268, 0.38, 0.36],
          [0.391, 0.268, 0.267],
          [0.455, 0.072, 0.237],
        ],
        0.096,
      );
      if (a.style === 0) {
        lock(
          [
            [-0.252, 0.433, 0.25],
            [0.005, 0.611, 0.178],
            [0.205, 0.634, 0.136],
            [0.35, 0.715, 0.009],
          ],
          0.094,
        );
        lock(
          [
            [-0.021, 0.53, 0.164],
            [-0.246, 0.511, 0.151],
            [-0.426, 0.375, 0.06],
            [-0.576, 0.271, -0.033],
          ],
          0.114,
        );
      }
      if (a.style === 2) {
        orb(cap, hair, 0, -0.084, -0.255, 0.518, 0.624, 0.32);
        for (const k of [-1, 1]) {
          lock(
            [
              [0.32 * k, 0.47, 0.166],
              [0.444 * k, 0.145, 0.163],
              [0.433 * k, -0.229, 0.178],
              [0.546 * k, -0.468, 0.149],
            ],
            0.118,
          );
          lock(
            [
              [0.337 * k, 0.46, -0.079],
              [0.461 * k, 0.124, -0.189],
              [0.447 * k, -0.359, -0.166],
              [0.617 * k, -0.64, -0.186],
            ],
            0.171,
          );
        }
      }
      if (a.style === 3 && !hat) {
        tube(cap, gold, 0, 0.638, -0.164, 0.148, 0.094);
        orb(cap, hair, 0, 0.773, -0.191, 0.235, 0.204, 0.248);
      }
    }
    return lids;
  }
  function heroModel(parent, seat, role, blade, a) {
    const g = group(parent),
      body = group(g, 0, 0.56),
      head = group(body, 0, 1.04),
      legs = [],
      arms = [];
    const [width, height] = [
      [1, 1],
      [0.84, 1.075],
      [1.18, 1.02],
      [1.13, 0.91],
    ][a.build];
    g.scale.y = height;
    body.scale.x = width;
    head.scale.set(1 / width, 1 / height, 1);
    const c = paints[seat] ?? "#e4c28e",
      leather = "#634132",
      linen = "#fff1cd",
      bronze = "#dc9a48",
      denim = "#36424c";
    const warrior = role === "Warrior",
      wizard = role === "Wizard",
      thief = role === "Thief",
      cleric = role === "Cleric";
    const tunic = cleric
      ? linen
      : thief
        ? "#323449"
        : wizard
          ? "#352953"
          : warrior
            ? "#485a68"
            : "#e4c28e";
    const collar = group(body, 0, 0.516);
    const belt = group(body, 0, 0.064);
    tube(body, tunic, 0, 0.279, 0, 0.316, 0.469, 0.365, 18).scale.z = 0.744;
    // Hem and folded collar, belt, diagonal satchel strap.
    const long = wizard || cleric;
    tube(
      body,
      tunic,
      0,
      long ? -0.083 : -0.017,
      0,
      0.405,
      long ? 0.351 : 0.203,
      0.323,
      16,
    ).scale.z = 0.778;
    tube(
      body,
      long ? bronze : leather,
      0,
      long ? -0.238 : -0.102,
      0,
      0.407,
      0.031,
      0.401,
    ).scale.z = 0.78;
    tube(belt, leather, 0, 0, 0, 0.367, 0.106, 0.346).scale.z = 0.803;
    box(belt, bronze, 0.014, 0, 0.296, 0.124, 0.109, 0.03, 0.016);
    box(belt, leather, 0.014, 0, 0.31, 0.073, 0.061, 0.02, 0.01);
    box(belt, leather, -0.31, -0.053, 0.144, 0.198, 0.171, 0.147, 0.03);
    box(belt, "#996444", -0.31, -0.008, 0.184, 0.2, 0.092, 0.096, 0.02);
    orb(belt, bronze, -0.31, -0.026, 0.236, 0.021);
    box(
      body,
      leather,
      0.001,
      0.295,
      0.265,
      0.075,
      0.588,
      0.037,
      0.015,
    ).rotation.z = -0.899;
    tube(collar, c, 0, 0, 0, 0.371, 0.125, 0.334, 18).scale.z = 0.889;
    tube(collar, c, 0, 0.05, 0.02, 0.355, 0.084, 0.333).rotation.z = -0.13;
    for (const k of [-1, 1]) {
      const flap = box(
        body,
        c,
        k * 0.159,
        0.31,
        -0.288,
        0.355,
        0.715,
        0.065,
        0.028,
      );
      flap.rotation.x = 0.25;
      flap.rotation.z = k * 0.116;
    }
    diamond(body, bronze, -0.172, 0.461, 0.302, 0.112);
    if (cleric) {
      box(body, bronze, 0, 0.298, 0.298, 0.041, 0.223, 0.031);
      box(body, bronze, 0, 0.343, 0.301, 0.155, 0.04, 0.033);
      tube(head, bronze, 0, 0.31, 0, 0.56, 0.055, 0.558);
      diamond(head, c, 0, 0.31, 0.557, 0.114);
    }
    if (wizard) {
      tube(head, "#302452", 0, 0.425, -0.03, 0.709, 0.099, 0.685);
      tube(head, "#403764", 0, 0.651, -0.021, 0.518, 0.46, 0.233).rotation.z =
        0.117;
      tube(
        head,
        "#403764",
        -0.127,
        0.913,
        -0.03,
        0.251,
        0.35,
        0.022,
      ).rotation.z = 0.58;
      tube(head, bronze, 0, 0.526, -0.021, 0.546, 0.103, 0.508);
      diamond(head, c, 0, 0.538, 0.518, 0.134);
    }
    if (thief) {
      orb(head, "#323449", 0, 0.224, -0.174, 0.624, 0.602, 0.536);
      tube(body, "#303144", 0, 0.571, 0.002, 0.457, 0.165, 0.423);
      for (let j = -1; j <= 1; j++)
        box(
          body,
          steel,
          j * 0.108,
          0.247,
          0.29,
          0.059,
          0.144,
          0.04,
          0.009,
        ).rotation.z = -0.39;
    }
    const lids = face(head, a, wizard);
    for (const side of [-1, 1]) {
      const leg = group(g, side * 0.176 * width, 0.49);
      tube(leg, denim, 0, -0.131, 0, 0.125, 0.33, 0.148);
      box(leg, leather, 0, -0.371, 0.057, 0.279, 0.233, 0.392, 0.08);
      tube(leg, "#84523a", 0, -0.264, 0, 0.149, 0.095, 0.158);
      box(leg, "#382920", 0, -0.468, 0.063, 0.281, 0.061, 0.391, 0.026);
      leg.scale.x = width;
      legs.push(leg);
      const arm = group(body, side * 0.385, 0.443);
      orb(arm, tunic, 0, -0.078, 0, 0.154, 0.193, 0.17);
      tube(arm, skins[a.skin], 0, -0.238, 0, 0.095, 0.235, 0.117);
      tube(arm, c, 0, -0.177, 0, 0.145, 0.072, 0.151);
      tube(arm, leather, 0, -0.32, 0, 0.123, 0.135, 0.134);
      orb(arm, skins[a.skin], 0, -0.427, 0.036, 0.12, 0.129, 0.13);
      if (warrior) {
        orb(arm, steel, 0, 0.013, 0, 0.222, 0.13, 0.214);
        tube(arm, bronze, 0, -0.061, 0, 0.215, 0.047, 0.217);
      }
      arms.push(arm);
    }
    if (warrior) {
      const shield = group(arms[1], 0.054, -0.335, 0.24);
      for (const [depth, r, col] of [
        [0, 0.354, bronze],
        [0.064, 0.29, c],
        [0.1, 0.168, steel],
      ])
        tube(shield, col, 0, 0, depth, r, 0.105, r, 8).rotation.x = pi / 2;
      diamond(shield, bronze, 0, 0, 0.17, 0.157);
    }
    const gem = (i) => (requirement(i) === "Female" ? "!#ff8055" : "!#45faff");
    const weapon = group(arms[0], 0, -0.38, 0.11);
    weapon.rotation.x = 1.31;
    tube(weapon, "#60383a", 0, 0.068, 0, 0.045, 0.5);
    orb(weapon, gold, 0, -0.205, 0, 0.082);
    const bladeTint = requirement(blade)
      ? gem(blade)
      : [steel, "#5cffe4", "#ffdd4c"][bonus(blade) - 1];
    const shaft = group(weapon, 0, 0.29);
    box(shaft, gold, 0, 0, 0, 0.45, 0.092, 0.114, 0.022);
    if (blade % 3 === 0) {
      box(shaft, bladeTint, 0, 0.346, 0, 0.184, 0.64, 0.069, 0.015);
      tube(shaft, bladeTint, 0, 0.765, 0, 0.129, 0.198, 0, 4).scale.z = 0.46;
      box(shaft, "!#ffffff", -0.058, 0.368, 0.04, 0.018, 0.586, 0.012);
    } else if (blade % 3 === 1) {
      tube(shaft, "#9e6552", 0, 0.25, 0, 0.049, 0.55);
      for (const side of [-1, 1])
        box(
          shaft,
          bladeTint,
          side * 0.143,
          0.4,
          0,
          0.274,
          0.354,
          0.116,
          0.051,
        ).rotation.z = side * 0.31;
      box(shaft, gold, 0, 0.409, 0, 0.101, 0.245, 0.159, 0.03);
    } else {
      tube(shaft, dark, 0, 0.251, 0, 0.05, 0.52);
      box(shaft, bladeTint, 0, 0.48, 0, 0.61, 0.35, 0.35, 0.064);
      for (const side of [-1, 1])
        box(shaft, gold, side * 0.221, 0.48, 0, 0.073, 0.38, 0.38, 0.032);
      diamond(shaft, c, 0, 0.48, 0.18, 0.137);
    }
    diamond(shaft, c, 0, 0, 0.08, 0.119);
    return { g, body, head, legs, arms, weapon, lids, appearance: a };
  }
  function beast(parent, monster) {
    const g = group(parent),
      [, , kind, c] = monsters[monster],
      wings = [];
    if (kind === "loot" || kind === "chest") {
      box(g, "#964432", 0, 0.64, 0, 1.53, 1.16, 1.17, 0.125);
      box(g, ink, 0, 0.58, 0.36, 1.55, 0.39, 0.549, 0.078);
      for (let k of [-1, 1])
        box(g, gold, 0.562 * k, 0.67, 0, 0.132, 1.277, 1.216, 0.065);
      box(g, gold, 0, 1.21, 0, 1.591, 0.111, 1.18, 0.04);
      diamond(g, gold, 0, 0.309, 0.606, 0.292);
      for (let i = -2; i <= 2; i++)
        tube(g, ivory, i * 0.265, 0.657, 0.653, 0, 0.225, 0.105);
    } else {
      orb(g, c, 0, 0.703, 0, 0.814, 0.749, 0.721);
      for (let k of [-1, 1])
        orb(g, c, k * 0.46, 0.18, 0.14, 0.355, 0.192, 0.361);
      box(g, ink, 0, 0.513, 0.68, 0.4, 0.18, 0.093, 0.058);
      for (const k of [-1, 1])
        tube(g, ivory, k * 0.117, 0.531, 0.755, 0.003, 0.164, 0.069);
    }
    if (kind === "nose") {
      orb(g, c, 0, 0.89, 0.78, 0.31, 0.59, 0.48);
      for (let k of [-1, 1])
        orb(g, ink, k * 0.15, 0.62, 1.125, 0.095, 0.082, 0.05);
    }
    if (kind === "cap") {
      for (let i = 0; i < 10; i++)
        orb(
          g,
          ivory,
          0.93 * cos(i * 0.628),
          1.35,
          0.8 * sin(i * 0.628),
          0.097,
          0.111,
          0.101,
        );
    }
    if (kind !== "chest") {
      for (let k of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const thorn = tube(
            g,
            kind === "bat" ? "#622288" : gold,
            0.61 * k,
            0.91 - i * 0.138,
            0.258,
            0.115,
            0.443 - i * 0.08,
            0,
            6,
          );
          thorn.rotation.z = -k * (0.723 + 0.411 * i);
        }
      diamond(g, gold, 0, 1.222, 0.58, 0.21);
      diamond(g, "!#ff9673", 0, 1.222, 0.617, 0.136);
    }
    if (kind === "cap") {
      orb(g, c, 0, 1.38, 0, 1.061, 0.599, 0.92);
      orb(g, ivory, 0, 1.266, 0, 1.07, 0.144, 0.94);
      for (let i = -1; i <= 1; i++)
        orb(
          g,
          ivory,
          0.594 * i,
          1.63,
          0.767 - 0.137 * Math.abs(i),
          0.14,
          0.121,
          0.101,
        );
    } else if (kind === "bat") {
      for (let k of [-1, 1]) {
        const wing = group(g, k * 0.57, 0.875, -0.09);
        for (let i = 0; i < 4; i++)
          tube(
            wing,
            "#351934",
            k * (0.16 + i * 0.141),
            0.351 + i * 0.081,
            0,
            0.082,
            0.677,
            0.005,
            6,
          ).rotation.z = -k * 0.45;
        for (let i = 0; i < 3; i++)
          box(
            wing,
            c,
            k * (0.147 + i * 0.15),
            0.041 + 0.1 * i,
            0,
            0.203,
            0.77 - 0.116 * i,
            0.15,
            0.047,
          ).rotation.z = -k * 0.25;
        tube(g, c, k * 0.493, 1.38, 0, 0.233, 0.674, 0.012).rotation.z =
          -k * 0.42;
        wings.push(wing);
      }
    } else if (kind === "slime") {
      orb(g, "#a3e938", 0.158, 1.57, 0, 0.277, 0.064, 0.15).rotation.z = 0.658;
      orb(g, "#45b46a", -0.146, 1.578, 0, 0.259, 0.069, 0.134).rotation.z =
        -0.66;
    } else {
      for (let k of [-1, 1])
        tube(g, c, k * 0.55, 1.339, 0, 0.161, 0.485, 0.014).rotation.z =
          -k * 0.51;
    }
    for (let k of [-1, 1]) {
      const z = kind === "chest" ? 0.56 : 0.657;
      orb(g, ink, k * 0.264, 0.94, z, 0.157, 0.185, 0.081);
      eye(g, k * 0.258, 0.931, z + 0.078, "!#ffdd5d", 0.059);
      box(
        g,
        ink,
        k * 0.238,
        1.106,
        z + 0.064,
        0.364,
        0.102,
        0.084,
        0.028,
      ).rotation.z = k * 0.37;
    }
    return { g, wings };
  }
  function pose(hero, time, run = 0) {
    const { arms, legs, body, head, weapon } = hero;
    const blink = 1 - 0.93 * arc(((time % 4.15) - 3.91) / 0.19);
    hero.lids.forEach((lid) => (lid.scale.y = blink));
    body.position.y =
      0.56 + 0.032 * sin(time * 3) + 0.101 * Math.abs(sin(time * 12)) * run;
    body.rotation.set(run * 0.26, 0, 0);
    head.rotation.set(0, -0.26, 0.052 * sin(time * 2));
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? -1 : 1;
      arms[i].rotation.set(
        (i === 0 ? -0.98 : -0.28) +
          0.068 * cos(time * 3) +
          run * 0.81 * sign * sin(time * 12),
        0,
        sign * 0.21,
      );
      legs[i].scale.y = 1;
      legs[i].rotation.set(-run * 1.09 * sign * sin(time * 12), 0, sign * 0.08);
    }
    weapon.rotation.set(1.94, 0, 0.42);
  }
  if (cover) {
    const hero = heroModel(scene, 0, "Classless", 18, appearance()),
      monster = beast(scene, 1);
    pose(hero, 0.35);
    hero.g.position.set(-0.86, -0.892, 0.28);
    hero.g.rotation.y = 0.59;
    hero.arms[0].rotation.x = -1.72;
    hero.arms[0].rotation.z = -0.78;
    monster.g.position.set(0.95, -0.41, -0.47);
    monster.g.rotation.y = -0.45;
    monster.g.rotation.z = -0.19;
    for (const [x, y, z] of [
      [-1.7, -0.72, 0.68],
      [0.37, 1.32, 0],
      [1.72, -0.58, 0.22],
      [0.33, -0.93, 0.72],
    ]) {
      tube(scene, gold, x, y, z, 0.225, 0.097, 0.225, 24).rotation.set(
        1.21,
        x * 0.3,
        x,
      );
    }
    camera.position.set(0, 1.11, 8);
    camera.lookAt(0, 0.35, 0);
    camera.fov = 23;
    camera.aspect = 1.42;
    camera.updateProjectionMatrix();
    r.setSize(1050, 740);
    r.render(scene, camera);
    return r.domElement.toDataURL();
  }
  const masonry = group(scene);
  if (!editing) {
    for (let i = -9; i <= 7; i++) {
      for (let j = -3; j < 6; j++)
        box(
          masonry,
          stones[Math.abs(i * 11 + j * 3) % 5],
          i,
          -0.126,
          j,
          0.99,
          0.24,
          0.99,
          0.022,
        );
      if (Math.abs(i) > 1) {
        box(
          masonry,
          stones[Math.abs(i) % 5],
          i,
          0.109,
          -2.88,
          0.975,
          0.36,
          0.68,
          0.07,
        );
        for (let n = 0; n < 6; n++) {
          const x = i - 0.4 + n * 0.15;
          orb(
            masonry,
            n % 2 ? "#4e7934" : "#759f23",
            x,
            0.315 + sin(n * i) * 0.06,
            -2.69,
            0.086,
            0.18,
            0.055,
          ).rotation.z = n * 2 + i;
        }
      }
    }
    for (let i = 0; i < 58; i++) {
      const x = sin(i * 93.76) * 6,
        z = cos(i * 2.596) * 3.6;
      orb(
        masonry,
        i % 3 ? "#bb7722" : "#dbb548",
        x,
        0.002,
        z,
        0.083,
        0.009,
        0.037,
      ).rotation.y = i * 2;
    }
    for (let k of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = k * (2.6 + i * 3.58);
        for (const [y, r, h] of [
          [0.14, 0.41, 0.28],
          [0.63, 0.275, 0.78],
          [1.04, 0.34, 0.14],
          [1.19, 0.44, 0.16],
        ]) {
          tube(masonry, stones[i], x, y, -2.1, r, h, r, 8);
        }
        tube(masonry, gold, x, 0.96, -2.1, 0.29, 0.109, 0.29, 8);
      }
  }
  // Batch the fixed walls and floor by material, retaining separate articulated parts.
  const batches = new Map();
  for (let m of masonry.children) {
    m.updateMatrix();
    const geo = (
      m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    ).applyMatrix4(m.matrix);
    if (!batches.has(m.material)) batches.set(m.material, []);
    batches.get(m.material).push(geo);
  }
  masonry.clear();
  for (const [mat, items] of batches) {
    const merged = T.mergeGeometries(items);
    geos.set(mat, merged);
    masonry.add(new T.Mesh(merged, mat));
    items.forEach((m) => m.dispose());
  }
  const motes = Array.from({ length: editing ? 0 : 24 }, (_, i) =>
    orb(scene, i % 2 ? "!#fff6a5" : "!#b7ffeb", 0, 0, 0, 0.015),
  );
  const fire = [];
  if (!editing)
    for (let k of [-1, 1]) {
      const x = k * 2.6;
      const torch = new T.PointLight(0xff6a19, 9, 5);
      torch.position.set(x, 1.67, -1.78);
      scene.add(torch);

      tube(scene, ink, x, 1.311, -2.1, 0.115, 0.293, 0.286);
      tube(scene, gold, x, 1.43, -2.1, 0.287, 0.068, 0.28);
      const flame = group(scene, x, 1.47, -2.1);
      orb(flame, "!#ff7315", 0, 0.181, 0, 0.226, 0.36, 0.19);
      tube(flame, "!#ff7315", 0, 0.491, 0, 0.164, 0.481, 0.01).rotation.z =
        k * 0.229;
      orb(flame, "!#ffeb83", 0, 0.144, 0.101, 0.146, 0.26, 0.136);
      glow(flame, "#ff8a26", 0, 0.187, 0.23, 1.77);
      fire.push({ flame, torch });
    }
  const door = group(scene, 0.99, 0, 0.14);
  door.rotation.y = -0.75;
  const planks = [];
  for (let i = -2; i <= 2; i++) {
    const g = group(door, 0.445 * i, 1.455, 0);
    box(g, i % 2 ? "#8e3924" : "#b55020", 0, 0, 0, 0.438, 2.89, 0.222, 0.039);
    for (let y of [-1.12, 0.8, 1.299]) {
      box(g, ink, 0, y, 0.136, 0.445, 0.156, 0.104, 0.018);
      orb(g, gold, 0, y, 0.2, 0.042);
    }
    for (const y of [-0.9, 0.62]) box(g, gold, 0, y, 0.143, 0.438, 0.034, 0.04);
    if (Math.abs(i) === 1) {
      diamond(g, gold, 0, -0.14, 0.132, 0.27);
      diamond(g, "#12413f", 0, -0.14, 0.17, 0.202);
      diamond(g, "!#68f8ff", 0, -0.14, 0.202, 0.072);
    }
    if (i === 0) {
      box(g, "#583046", 0, -0.011, 0.16, 0.469, 0.49, 0.14, 0.044);
      diamond(g, gold, 0, 0.017, 0.245, 0.285);
      ring(g, gold, 0, -0.126, 0.32, 0.225, 0.043);
      ring(g, gold, 0, -0.105, 0.254, 0.431, 0.026);
      diamond(g, "!#68f8ff", 0, 0.032, 0.332, 0.11);
    }
    planks.push(g);
  }
  for (let k of [-1, 1]) {
    box(door, "#46203a", k * 1.163, 1.472, 0, 0.162, 2.988, 0.271, 0.035);
    box(door, gold, k * 1.163, 1.48, 0.148, 0.054, 2.9, 0.056, 0.014);
  }
  box(door, ink, 0, 3, 0, 2.53, 0.208, 0.3, 0.043);
  diamond(door, gold, 0, 3.035, 0.158, 0.35);
  diamond(door, "!#68f8ff", 0, 3.035, 0.216, 0.178);
  const mainShadow = glow(scene, "#100520", 0, 0.043, 0, 2.62, 1.85),
    enemyShadow = glow(scene, "#100520", 0, 0.041, 0, 2.8, 1.84);
  mainShadow.rotation.x = enemyShadow.rotation.x = -pi / 2;
  const sparks = Array.from({ length: 24 }, (_, i) =>
    box(scene, i % 3 ? "!#ffce42" : "!#fff1ce", 0, 0, 0, 0.075, 0.225, 0.064),
  );
  const flash = glow(scene, "#ffde6c", 0, 1.185, 1, 4);
  const slash = shape(
    scene,
    "slash",
    () => new T.TorusGeometry(1.159, 0.066, 7, 36, 2.6),
    "!#fff7b3",
    0,
    1,
    0.85,
  );
  const chest = group(scene);
  box(chest, "#a04324", 0, 0.55, 0, 1.43, 1.073, 1.02, 0.164);
  for (const k of [-1, 1])
    box(chest, gold, 0.48 * k, 0.55, 0, 0.127, 1.116, 1.09, 0.042);
  box(chest, gold, 0, 0.62, 0, 1.49, 0.126, 1.064);
  diamond(chest, gold, 0, 0.626, 0.551, 0.269);
  for (let i = -2; i <= 2; i++)
    tube(chest, gold, i * 0.182, 1.128, 0.14, 0.173, 0.067, 0.17);
  chest.position.set(1.2, 0, 0);
  let hero,
    enemy,
    foeId,
    key,
    current,
    playing = "",
    began = 0,
    preview = false,
    spin = 0,
    frame,
    disposed = false,
    w,
    h;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function show(s, players, seat, fx = "", inspect = false) {
    const heroState = s.party[seat],
      skin = players[seat].piece;
    // Color only dyes the accents. Gear can swap the held tool, never the outfit.
    const role = heroState.role ?? "Classless";
    let blade = heroState.worn[0];
    for (const id of heroState.equipment || []) {
      const { slot, bonus } = cards[id];
      const tier = bonus > 3 ? 18 : 9;
      if (slot.includes("Hand") || [9, 12].includes(id))
        blade =
          tier +
          ([24, 22, 33].includes(id) ? 2 : [21, 27, 29].includes(id) ? 1 : 0);
    }
    const a = appearance(
      players[seat].avatar,
      players[seat].gender ?? heroState.gender,
    );
    const nextKey = [seat, skin, role, blade, ...Object.values(a)].join();
    if (nextKey !== key) {
      if (hero) scene.remove(hero.g);
      hero = heroModel(scene, skin, role, blade, a);
      key = nextKey;
      if (!editing) spin = 0;
    }
    if (foeId !== s.foe?.id) {
      if (enemy) scene.remove(enemy.g);
      foeId = s.foe?.id;
      enemy = foeId != null ? beast(scene, foeId) : null;
    }
    current = s;
    preview = inspect;
    playing = reduced.matches ? "" : fx;
    began = performance.now();
    render(began);
  }
  function render(now) {
    if (!current || disposed || !w || !h) return;
    const s = current,
      fx = playing,
      f = clamp((now - began) / (duration[fx] || 1)),
      t = reduced.matches ? 0 : now / 1000;
    let kick = fx === "kick",
      battle = fx === "win" || fx === "lose",
      flee = fx === "run",
      win = fx === "win",
      caught = !!s.caught;
    const active = !preview;
    const hit = kick ? 0.432 : battle ? 0.47 : fx === "run" ? 0.72 : 0.27;
    const impact = clamp((f - hit) / 0.33),
      burst = fx ? arc(impact) : 0;
    const smash = kick ? ease((f - 0.418) / 0.365) : 0;
    const slashTime = battle ? ease((f - 0.255) / 0.32) : 0;
    const run = flee ? ease((f - 0.16) / 0.84) : 0;
    const walk = kick
      ? ease(f / 0.327) - ease((f - 0.53) / 0.31)
      : battle
        ? ease((f - 0.105) / 0.271) - ease((f - 0.53) / 0.331)
        : 0;
    let x = preview
        ? 0
        : -1.27 + walk * (kick ? 1.15 : 0.892) - run * (caught ? 2.17 : 5.52),
      z = 0.395;
    if (fx === "lose") x -= 0.472 * arc((f - 0.635) / 0.343);
    if (fx === "equip") x += 0.152 * arc(f);
    const turn = flee ? ease(f / 0.167) : 0;
    const enemyPresent =
      active &&
      enemy &&
      (s.phase === "combat" ||
        s.phase === "reaction" ||
        s.phase === "request" ||
        ["die", "glue", "rescue"].includes(s.phase) ||
        battle ||
        flee ||
        s.result === "lost");
    const doorPresent = active && (s.phase === "door" || (kick && smash < 1));
    door.visible = doorPresent;
    if (doorPresent) {
      door.position.y = -smash * 3.37;
      for (let i = 0; i < 5; i++) {
        const g = planks[i];
        g.position.set(
          (i - 2) * (0.445 + smash * 0.44),
          1.455 + smash * (3.46 + cos(i) * 1.41),
          -smash * (2.18 + sin(i)),
        );
        g.rotation.set(
          -smash * (1.29 + i * 0.366),
          smash * sin(i * 3.7),
          smash * (i - 2) * 0.82,
        );
      }
    }
    pose(hero, t, flee ? 1 : walk * 0.59);
    const wind = arc((f - 0.15) / 0.3);
    hero.g.position.set(
      x,
      kick
        ? 0.12 * walk
        : battle
          ? 0.244 * walk
          : fx === "equip"
            ? 0.294 * arc(f)
            : 0,
      z,
    );
    hero.g.rotation.set(
      0,
      preview
        ? spin + 0.11 * sin(t * 1.7)
        : 0.99 - turn * 2.246 + (kick ? 0.69 : battle ? 0.26 : 0) * walk,
      0,
    );
    hero.weapon.visible = !editing;
    if (preview) hero.weapon.rotation.z = 0.24;
    hero.head.rotation.y = preview ? 0 : flee ? 0.19 : -0.22;
    if (kick) {
      const extension = arc((f - 0.287) / 0.296);
      hero.legs[0].rotation.x = -1.94 * extension;
      hero.legs[0].scale.y = 1 + 0.26 * extension;
      hero.arms[0].rotation.x += 1.96 * extension;
      hero.body.rotation.x = -0.4 * extension;
      hero.arms[1].rotation.x = -0.79 + extension;
      hero.legs[1].rotation.x = 0.43 * extension;
    }
    if (battle) {
      hero.arms[0].rotation.x = -1 - 1.81 * wind - 0.56 * arc(slashTime);
      hero.arms[0].rotation.z = -0.23 - 0.53 * wind + 0.27 * arc(slashTime);
      hero.weapon.rotation.set(1.61 + 1.66 * arc(slashTime), 0, 0.15);
      hero.body.rotation.y = -0.66 * wind + 0.18 * arc(slashTime);
      hero.body.rotation.x = 0.43 * arc(slashTime);
    }
    if (fx === "equip") hero.g.rotation.y += pi * 2 * ease(f);
    if (fx === "lose") hero.body.rotation.x -= 0.84 * arc((f - 0.65) / 0.32);
    mainShadow.position.x = x;
    mainShadow.position.z = z;
    if (enemy) enemy.g.visible = !!enemyPresent;
    enemyShadow.visible = !!enemyPresent;
    if (enemyPresent) {
      const recoil = arc((f - 0.443) / 0.287);
      const charge = fx === "lose" ? arc((f - 0.48) / 0.34) : 0;
      const scale = kick
        ? ease((f - 0.55) / 0.29)
        : win
          ? 1 - ease((f - 0.59) / 0.22)
          : fx === "summon"
            ? ease(f / 0.52)
            : 1;
      enemy.g.scale.setScalar(
        Math.max(0.001, scale * (fx === "hex" ? 1 + 0.22 * arc(f) : 1)),
      );
      const ex =
        1.29 +
        (battle ? 0.48 * recoil - 1.224 * charge : 0) -
        run * (caught ? 3.91 : 4.62);
      enemy.g.position.set(
        ex,
        (enemy.wings.length ? 0.43 : 0.09) +
          Math.abs(sin(t * (flee ? 11 : 2.8))) * (flee ? 0.32 : 0.14) +
          (battle ? 0.52 * recoil : 0),
        0.094,
      );
      enemy.g.rotation.set(
        0,
        -0.84,
        win ? ease((f - 0.451) / 0.346) * -2.28 : 0.092 * sin(t * 3),
      );
      enemy.wings.forEach(
        (m, i) => (m.rotation.z = (i ? 1 : -1) * sin(t * 8) * 0.5),
      );
      enemyShadow.position.x = ex;
      enemyShadow.visible = scale > 0.14;
    }
    chest.visible =
      active &&
      ((!s.foe && s.phase !== "door" && (!kick || f > 0.61)) ||
        (win && f > 0.79) ||
        (!fx && s.result === "won"));
    chest.rotation.y = -0.52;
    chest.position.y = 0.082 + 0.06 * sin(t * 3);
    for (const { flame, torch } of fire) {
      flame.scale.y = 1 + 0.08 * sin(t * 9) + 0.075 * sin(t * 15);
      torch.intensity = 4.5 + 1.2 * sin(t * 9);
    }
    motes.forEach((m, i) => {
      m.position.set(
        sin(32 * i) * 5 + 0.29 * sin(t * 0.63 + i),
        1.71 + 1.727 * cos(i * 17 + t * 0.245),
        -1.61 + 1.79 * cos(33 * i),
      );
      m.scale.setScalar(0.013 + 0.008 * sin(t * 2 + i));
    });
    const pointX = kick
      ? 0.59
      : fx === "equip"
        ? x
        : battle
          ? 0.627
          : flee
            ? x
            : 1;
    flash.visible = burst > 0;
    flash.material.opacity = burst * 0.9;
    flash.position.x = pointX;
    sparks.forEach((m, i) => {
      m.visible = burst > 0;
      if (!m.visible) return;
      const a = i * 2.4,
        d = impact * (1.7 + 0.52 * sin(i * 139));
      m.position.set(
        pointX + d * cos(a),
        1.064 + d * sin(a) + burst * 0.48,
        1.134 + 0.26 * cos(i),
      );
      m.rotation.z = a + 1.52;
      m.scale.setScalar(burst);
    });
    slash.visible = battle && slashTime > 0 && slashTime < 1;
    slash.rotation.set(0.27, 0.58, pi * 0.25 - slashTime * 2.56);
    slash.position.x = -0.414 + slashTime * 0.818;
    const shake = battle || kick ? burst * 0.084 * sin(f * 132) : 0;
    const cx = -(flee ? (caught ? 1.83 : 4.97) * run : 0) + shake;
    const close = editing && s.zoom;
    const zoom = close
      ? 0.376
      : preview
        ? 0.667
        : flee
          ? 1 + 0.125 * run
          : 1 - (battle || kick ? 0.106 * walk : 0);
    const width = preview ? 4.1 : 5.76;
    const size = Math.max((width * h) / w, preview ? 4.95 : 4.6);
    camera.fov = Math.min(73, (360 / pi) * Math.atan((size * zoom) / 16));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.set(
      cx + 0.255 * sin(t * 0.43),
      preview ? 2.4 : 3.51 + shake,
      7.99,
    );
    camera.lookAt(
      cx,
      close ? 1.64 + (hero.g.scale.y - 1) * 1.52 : preview ? 1.246 : 1.382,
      0,
    );
    r.render(scene, camera);
  }
  function resize() {
    w = root.clientWidth;
    h = root.clientHeight;
    if (w && h) {
      r.setSize(w, h);
      render(performance.now());
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  resize();
  let last = 0;
  function animate(now) {
    if (now - last >= (playing ? 30 : 64) && !reduced.matches) {
      last = now;
      render(now);
    }
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
  r.domElement.onpointermove = (e) => {
    if (preview && e.buttons) {
      spin += e.movementX * 0.016;
      render(performance.now());
    }
  };
  return {
    show,
    portrait() {
      if (!editing || !w || !h) return;
      // Keep portraits accurate across color swaps and edition changes.
      const liveHero = hero;
      liveHero.g.visible = false;
      hero = heroModel(scene, null, "Classless", 0, liveHero.appearance);
      const angle = spin;
      spin = 0;
      const zoom = current.zoom;
      current.zoom = true;
      render(0);
      scene.remove(hero.g);
      hero = liveHero;
      hero.g.visible = true;
      const thumb = document.createElement("canvas"),
        source = r.domElement;
      thumb.width = thumb.height = 80;
      const ctx = thumb.getContext("2d"),
        size = Math.min(source.width, source.height) * 0.82;
      ctx.fillStyle = "#174b43";
      ctx.fillRect(0, 0, 80, 80);
      ctx.drawImage(
        source,
        (source.width - size) / 2,
        (source.height - size) / 2,
        size,
        size,
        0,
        0,
        80,
        80,
      );
      spin = angle;
      current.zoom = zoom;
      return thumb.toDataURL("image/webp", 0.8);
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      geos.forEach((g) => g.dispose());
      textures.forEach((tex) => tex.dispose());
      mats.forEach((m) => {
        if (!textures.includes(m.map)) m.map?.dispose();
        m.dispose();
      });
      r.dispose();
      if (editing) r.forceContextLoss();
    },
  };
}
