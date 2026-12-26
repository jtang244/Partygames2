import * as T from "./vendor/three.js?v=4";
import { monsters, bonus, duration } from "./loot.js";
const gold = "#ffc343",
  steel = "#b8d5f5",
  ink = "#151127",
  dark = "#30254c",
  ivory = "#fff3bf";
const paints = [
  "#ee344f",
  "#3496ff",
  "#13c388",
  "#ff8c18",
  "#9b5bff",
  "#ff58ab",
];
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
export function vault(root, { cover = false } = {}) {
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
  function shape(g, key, make, c, x, y, z) {
    if (!geos.has(key)) geos.set(key, make());
    if (!mats.has(c))
      mats.set(
        c,
        c[0] === "!"
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshStandardMaterial({
              color: c,
              metalness: c === gold || c === steel ? 0.35 : 0.04,
              roughness: 0.4,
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
  const sun = new T.DirectionalLight(0xffefe0, 2.15);
  sun.position.set(-4, 8, 5);
  const edge = new T.DirectionalLight(0x9dcaff, 3.25);
  edge.position.set(1, 4, -6);
  scene.add(sun, edge, new T.HemisphereLight(0xfff3ff, 0x9568ff, 1.28));
  function eye(g, x, y, z, shade = "!#ffef74", r = 0.056) {
    orb(g, shade, x, y, z, r, r * 1.86, r * 0.52);
    orb(g, "!#ffffff", x - 0.011, y + 0.035, z + r * 0.47, r * 0.43);
  }
  function knight(parent, seat, worn) {
    const g = group(parent),
      body = group(g, 0, 0.56),
      head = group(body, 0, 0.96),
      legs = [],
      arms = [];
    const [blade, hat, mail] = worn,
      c = paints[seat],
      metal = bonus(mail) === 3 ? gold : bonus(mail) === 2 ? steel : "#665e8d";
    const trim = bonus(hat) === 1 ? steel : gold;
    const robe =
      bonus(mail) === 1 ? c : ["#099681", "#4163d0", "#cd234c"][mail % 3];
    box(body, robe, 0, 0.21, 0, 0.74, 0.72, 0.51, 0.16);
    box(body, c, 0, 0.12, -0.28, 0.78, 0.91, 0.14, 0.055).rotation.x = 0.25;
    box(body, ink, 0, 0.02, 0, 0.77, 0.15, 0.52, 0.05);
    box(body, gold, 0, 0.023, 0.28, 0.2, 0.15, 0.06, 0.016);
    box(body, metal, 0, 0.31, 0.14, 0.58, 0.34, 0.32, 0.1);
    diamond(body, gold, 0, 0.31, 0.315, 0.18);
    diamond(body, c, 0, 0.31, 0.356, 0.098);
    tube(body, c, 0, 0.57, 0.015, 0.45, 0.155, 0.49);
    for (let side of [-1, 1]) {
      const leg = group(g, side * 0.207, 0.49);
      box(leg, dark, 0, -0.168, 0, 0.262, 0.36, 0.28, 0.067);
      box(leg, "#492644", 0, -0.35, 0.067, 0.334, 0.29, 0.455, 0.08);
      box(leg, metal, 0, -0.27, 0.085, 0.341, 0.092, 0.425, 0.035);
      legs.push(leg);
      const arm = group(body, side * 0.45, 0.43);
      box(arm, robe, 0, -0.18, 0, 0.239, 0.4, 0.264, 0.083);
      box(arm, metal, 0, -0.024, 0, 0.34, 0.254, 0.412, 0.1);
      box(arm, gold, 0, -0.122, 0, 0.344, 0.055, 0.4, 0.024);
      if (bonus(mail) > 1) tube(arm, ivory, 0, 0.135, 0, 0.092, 0.19, 0);
      orb(arm, "#562c41", 0, -0.388, 0.07, 0.157);
      arms.push(arm);
    }
    const shield = group(arms[1], 0.054, -0.335, 0.24);
    for (const [depth, r, col] of [
      [0, 0.354, gold],
      [0.064, 0.29, c],
      [0.1, 0.168, metal],
    ]) {
      tube(shield, col, 0, 0, depth, r, 0.105, r, 8).rotation.x = pi / 2;
    }
    diamond(shield, gold, 0, 0, 0.17, 0.157);
    const weapon = group(arms[0], 0, -0.38, 0.11);
    weapon.rotation.x = 1.31;
    tube(weapon, "#60383a", 0, 0.068, 0, 0.045, 0.5);
    orb(weapon, gold, 0, -0.205, 0, 0.082);
    const bladeTint = [steel, "#5cffe4", "#ffdd4c"][bonus(blade) - 1];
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
    box(head, c, 0, 0.117, 0, 1.02, 0.862, 0.838, 0.295);
    box(head, trim, 0, 0.074, 0.227, 0.997, 0.612, 0.515, 0.226);
    box(head, ink, 0, 0.064, 0.289, 0.908, 0.499, 0.461, 0.195);
    for (const k of [-1, 1]) {
      eye(head, 0.183 * k, 0.077, 0.514, "!#ffdc63", 0.061);
      box(head, trim, k * 0.498, 0.11, 0.014, 0.103, 0.26, 0.245, 0.039);
    }
    if (hat % 3 === 0) {
      box(head, trim, 0, 0.414, 0, 1.076, 0.099, 0.889, 0.038);
      tube(head, gold, 0, 0.556, 0, 0.114, 0.14, 0.089);
      orb(head, c, 0, 0.737, -0.164, 0.128, 0.154, 0.367).rotation.x = -0.42;
      orb(head, c, 0, 0.739, -0.49, 0.117, 0.111, 0.238).rotation.x = -0.2;
    } else if (hat % 3 === 1) {
      for (const k of [-1, 1]) {
        tube(head, trim, k * 0.51, 0.38, 0, 0.15, 0.206, 0.122).rotation.z = -k;
        tube(head, ivory, k * 0.64, 0.571, 0, 0.12, 0.34, 0.002).rotation.z =
          -k * 0.36;
      }
      box(head, trim, 0, 0.414, 0, 0.165, 0.293, 0.78, 0.071);
    } else {
      tube(head, dark, 0, 0.45, 0, 0.721, 0.112, 0.674);
      tube(head, c, 0, 0.708, 0, 0.495, 0.55, 0.11).rotation.z = 0.19;
      tube(head, gold, 0, 0.551, 0, 0.481, 0.092, 0.416);
      orb(head, gold, -0.071, 1, 0, 0.081);
    }
    diamond(head, gold, 0, 0.415, 0.451, 0.144);
    if (bonus(hat) > 1) diamond(head, "!#60fffb", 0, 0.415, 0.5, 0.091);
    return { g, body, head, legs, arms, weapon };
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
    const hero = knight(scene, 0, [18, 12, 24]),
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
  const masonry = group(scene),
    stones = ["#423964", "#514579", "#433562", "#544b79", "#322b54"];
  const tile = (x, y) =>
    stones[Math.abs((x * 29 + y * 41 + x * y * 31) % stones.length)];
  for (let i = -8; i < 9; i++) {
    for (let j = -4; j < 6; j++)
      box(masonry, tile(i, j), i, -0.12, j, 0.98, 0.227, 0.98, 0.032);
    for (let j = 0; j < 12; j++)
      box(
        masonry,
        tile(i, j + 7),
        i * 1.21 + (j % 2) * 0.602,
        0.348 + j * 0.69,
        -3.05,
        1.18,
        0.656,
        0.66,
        0.048,
      );
  }
  box(masonry, "#872750", 0, 0.002, 0.8, 3.22, 0.022, 7);
  for (let k of [-1, 1]) {
    box(masonry, "#eb9860", k * 1.48, 0.017, 0.8, 0.037, 0.012, 7);
    for (let j = -2; j < 5; j++)
      box(
        masonry,
        "#b23f58",
        k * 1.26,
        0.019,
        j,
        0.196,
        0.012,
        0.196,
      ).rotation.y = pi / 4;
    for (let i = 1; i <= 3; i++) {
      const x = k * i * 2.76;
      for (let j = 0; j < 10; j++)
        box(
          masonry,
          tile(j, i),
          x,
          0.393 + j * 0.782,
          -2.56,
          0.832,
          0.765,
          1,
          0.056,
        );
      for (let h of [0.28, 2.96, 4.91])
        box(masonry, "#655189", x, h, -2.56, 1.072, 0.33, 1.15, 0.055);
    }
    box(masonry, "#9a294f", k * 1.727, 3.88, -2.64, 0.84, 2.73, 0.13);
    box(masonry, gold, k * 1.727, 5.21, -2.54, 1.191, 0.081, 0.16, 0.033);
    diamond(masonry, gold, k * 1.727, 3.84, -2.53, 0.405);
    diamond(masonry, "#c33856", k * 1.727, 3.84, -2.47, 0.218);
    for (let i = 0; i < 14; i++)
      box(
        masonry,
        tile(i, k),
        k * (2.16 + i * 0.163),
        0.13 + (i % 3) * 0.035,
        -1.4 + sin(i * 1.73) * 0.63,
        0.37,
        0.34,
        0.36,
        0.051,
      ).rotation.y = i;
  }
  for (let j = 0; j < 4; j++)
    box(
      masonry,
      stones[j],
      0,
      j * 0.179,
      -2.35,
      2.13,
      0.23,
      1.52 - j * 0.32,
      0.027,
    );
  box(masonry, ink, 0, 1.76, -2.71, 1.98, 2.87, 0.16, 0.045);
  for (let i = 0; i < 9; i++)
    box(
      masonry,
      stones[i % 3],
      1.158 * cos((pi * i) / 8),
      3.14 + 1.12 * sin((pi * i) / 8),
      -2.59,
      0.517,
      0.43,
      0.64,
      0.025,
    ).rotation.z = (pi * i) / 8;
  orb(masonry, ink, 0, 3.08, -2.713, 0.996, 0.92, 0.086);
  for (let k of [-1, 1])
    for (let i = 0; i < 5; i++)
      box(
        masonry,
        stones[i % 4],
        k * 1.124,
        0.38 + i * 0.57,
        -2.47,
        0.38,
        0.56,
        0.65,
        0.03,
      );
  for (let j = -1; j <= 1; j++)
    box(masonry, "#211934", 0.53 * j, 2.072, -2.485, 0.086, 3.416, 0.145);
  for (let y of [1.28, 2.81])
    box(masonry, "#211934", 0, y, -2.47, 1.86, 0.102, 0.15);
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
  const fire = [];
  for (let k of [-1, 1]) {
    const x = k * 2.65;
    const torch = new T.PointLight(0xff6a19, 9, 5);
    torch.position.set(x, 2.46, -1.41);
    scene.add(torch);
    box(scene, "#413353", x, 1.855, -1.796, 0.125, 1.07, 0.137);
    tube(scene, ink, x, 2.133, -1.79, 0.115, 0.293, 0.286);
    tube(scene, gold, x, 2.252, -1.79, 0.287, 0.068, 0.28);
    const flame = group(scene, x, 2.31, -1.788);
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
    if (i === 0) {
      box(g, "#583046", 0, -0.011, 0.16, 0.469, 0.49, 0.14, 0.044);
      diamond(g, gold, 0, 0.017, 0.245, 0.285);
      ring(g, gold, 0, -0.126, 0.32, 0.225, 0.043);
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
    const nextKey = [seat, skin, ...heroState.worn].join();
    if (nextKey !== key) {
      if (hero) scene.remove(hero.g);
      hero = knight(scene, skin, heroState.worn);
      key = nextKey;
      spin = 0;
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
      torch.intensity = 10 + 1.6 * sin(t * 9);
    }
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
    const zoom = preview
      ? 0.755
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
    camera.lookAt(cx, preview ? 1.246 : 1.382, 0);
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
    dispose() {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      r.dispose();
    },
  };
}
