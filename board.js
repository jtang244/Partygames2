import { collection } from "./pieces.js?v=4";
import { walkTime } from "./motion.js?v=3";
import * as T from "./vendor/three.js?v=4";
import { names, price, colors, district, group, range } from "./rules.js?v=3";
const grid = (i) =>
  i < 8
    ? [4 - i, 4]
    : i < 16
      ? [-4, 12 - i]
      : i < 24
        ? [i - 20, -4]
        : [4, i - 28];
const pitch = 1.6,
  depth = 2.4,
  edge = (7 * pitch + depth) / 2,
  side = 7 * pitch + 2 * depth;
const tileCenter = (i) =>
  grid(i).map((v) => (Math.abs(v) === 4 ? Math.sign(v) * edge : v * pitch));
const outward = (i) =>
  grid(i).map((v) => (Math.abs(v) === 4 ? Math.sign(v) : 0));
const point = (i) => tileCenter(i).map((v, j) => v - outward(i)[j] * 0.18);
const ink = "#163967",
  cream = "#fff8de";
export function board(root, inspect, pieces) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    root.className = "flat";
    return {
      update(s) {
        root.innerHTML =
          names
            .map((n, i) => {
              const [x, y] = grid(i);
              return `<button data-a="lot:${i}" style="grid-area:${y + 5}/${x + 5};border-top:6px solid ${colors[s.own[i]] || district[group(i)]}">${n}<br>${s.pos.map((v, p) => (v === i ? "P" + (p + 1) : "")).join(" ")}</button>`;
            })
            .join("") +
          `<div class="flatPlayers">${s.pos.map((v, p) => `<button data-a="portfolio:${p}">P${p + 1} · ${names[v]}</button>`).join("")}</div>`;
      },
      overview() {},
      dispose() {},
    };
  }
  const canvas = renderer.domElement,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.1, 90);
  root.append(canvas);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const sun = new T.DirectionalLight(0xfff1da, 2.6);
  sun.position.set(-4, 10, 4);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.016;
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 13,
    bottom: -13,
    near: 0.1,
    far: 25,
  });
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(new T.HemisphereLight(0xffffff, 0xcfddff, 1.36), sun);
  const materials = new Map(),
    geos = new Map();
  function shape(parent, geo, color, x, y, z) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.49 }),
      );
    let m = new T.Mesh(geo, color.isMaterial ? color : materials.get(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function geo(key, create) {
    if (!geos.has(key)) geos.set(key, create());
    return geos.get(key);
  }
  function box(x, y, z, w, h, d, c, r = 0, parent = scene) {
    return shape(
      parent,
      geo([w, h, d, r].join(), () =>
        r
          ? new T.RoundedBoxGeometry(w, h, d, 2, r)
          : new T.BoxGeometry(w, h, d),
      ),
      c,
      x,
      y,
      z,
    );
  }
  function ball(x, y, z, r, c, parent = scene) {
    return shape(
      parent,
      geo("s" + r, () => new T.SphereGeometry(r, 24, 16)),
      c,
      x,
      y,
      z,
    );
  }
  function cylinder(x, y, z, r, h, c, parent = scene, t = r) {
    return shape(
      parent,
      geo("c" + [r, t, h], () => new T.CylinderGeometry(t, r, h, 32)),
      c,
      x,
      y,
      z,
    );
  }
  let frame,
    targets = [],
    labels = [],
    buildings = [],
    tokens = [],
    last,
    disposed = false;
  function label(i) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 192;
    const ctx = cv.getContext("2d");
    ctx.textAlign = "center";
    ctx.fillStyle = ink;
    ctx.font = "52px Fun";
    ctx.fillText(names[i], 96, 82);
    ctx.font = "42px N";
    ctx.fillText(
      price(i)
        ? "$" + price(i)
        : i === 0
          ? "+200"
          : i === 24
            ? "−100"
            : i % 8 === 0
              ? "+100"
              : i % 4 === 0
                ? "−30"
                : "?",
      96,
      138,
    );
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mat = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    });
    const [x, z] = tileCenter(i),
      [nx, nz] = outward(i),
      m = new T.Mesh(
        geo("label", () => new T.PlaneGeometry(0.96, 0.96)),
        mat,
      );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x + nx * 0.722, 0.137, z + nz * 0.722);
    m.scale.set(1.29, 1.02, 1);
    scene.add(m);
    labels.push(m);
  }
  // Wide corner squares and a deep track separate buildings, tokens and text.
  box(0, -0.37, 0, side + 0.5, 0.6, side + 0.5, ink, 0.22);
  box(0, -0.18, 0, side + 0.47, 0.09, side + 0.47, "#ffbc38", 0.04);
  box(0, -0.085, 0, side + 0.43, 0.17, side + 0.43, "#2275bb", 0.075);
  box(0, 0, 0, 7 * pitch, 0.19, 7 * pitch, "#76d45e", 0.1);
  names.forEach((n, i) => {
    const [x, z] = tileCenter(i),
      [nx, nz] = outward(i);
    const w = (nx ? depth : pitch) - 0.038,
      h = (nz ? depth : pitch) - 0.038;
    const tile = box(
      x,
      0.03,
      z,
      w,
      0.18,
      h,
      price(i)
        ? cream
        : n === "News"
          ? "#ffe073"
          : i % 8
            ? "#a3e6ff"
            : "#ffb593",
      0.068,
    );
    targets.push(tile);
    tile.userData.id = i;
    if (price(i)) {
      box(
        x - nx * 0.982,
        0.124,
        z - nz * 0.982,
        nx ? 0.34 : 1.48,
        0.018,
        nz ? 0.34 : 1.48,
        district[group(i)],
        0.009,
      );
    }
    label(i);
  });
  const scenicStart = scene.children.length;
  for (let k of [-1, 1]) {
    box(0, 0.1, k * 2.72, 6.15, 0.03, 0.7, "#485b78");
    box(k * 2.72, 0.1, 0, 0.7, 0.03, 6.15, "#485b78");
    for (let j = -5; j <= 5; j++) {
      box(0.48 * j, 0.12, k * 2.72, 0.27, 0.012, 0.04, cream);
      box(k * 2.72, 0.12, 0.48 * j, 0.04, 0.012, 0.27, cream);
    }
  }
  function tower(x, z, h, c) {
    box(x, 0.11 + h / 2, z, 1.08, h, 1.04, c, 0.046);
    box(x, h + 0.14, z, 1.13, 0.11, 1.1, cream, 0.03);
    box(x, h + 0.25, z, 0.65, 0.17, 0.62, c, 0.02);
    for (let i = 0.42; i < h; i += 0.45) {
      box(x, i, z, 1.096, 0.22, 1.056, "#255785");
      for (let a of [-1, 0, 1])
        for (let b of [-1, 1]) {
          box(x + a * 0.31, i, z + b * 0.533, 0.2, 0.18, 0.02, "#8ceaff");
          box(x + b * 0.553, i, z + a * 0.31, 0.02, 0.18, 0.2, "#8ceaff");
        }
    }
  }
  tower(0, -0.64, 2.65, "#1989ec");
  tower(-1.33, -0.36, 1.69, "#ffa51c");
  tower(1.33, -0.5, 1.98, "#ff7265");
  tower(0.12, 0.61, 1.17, "#1cc6b2");
  cylinder(0, 3.2, -0.64, 0.035, 0.69, cream);
  ball(0, 3.55, -0.64, 0.092, colors[0]);
  for (let k of [-1, 1]) {
    box(k * 1.39, 0.52, 1.13, 1, 0.82, 0.88, cream, 0.035);
    for (let d of [-1, 1])
      box(
        k * 1.39 + d * 0.27,
        1.03,
        1.13,
        0.69,
        0.15,
        1.08,
        "#ff4045",
        0.03,
      ).rotation.z = -d * 0.5;
    box(k * 1.39, 0.4, 1.58, 0.31, 0.57, 0.035, ink);
    for (let j of [-2, -1, 0, 1, 2]) {
      let x = j * 0.96,
        z = k * 1.98;
      cylinder(x, 0.36, z, 0.066, 0.54, "#784229");
      ball(x, 0.72, z, 0.279, j % 2 ? "#14aa65" : "#98df24").scale.y = 1.4;
    }
    box(
      k,
      0.28,
      k * 2.77,
      0.69,
      0.27,
      0.38,
      k === 1 ? "#ffb800" : "#fa3944",
      0.07,
    );
    box(k, 0.46, k * 2.77, 0.38, 0.2, 0.33, ink, 0.05);
    for (let d of [-1, 1])
      cylinder(k + 0.21 * d, 0.22, k * 2.77, 0.11, 0.42, ink).rotation.x =
        Math.PI / 2;
  }
  // Add crosswalks, park lights and a planted promenade.
  for (let k of [-1, 1])
    for (let j of [-1, 1]) {
      for (let n = -2; n <= 2; n++) {
        box(2.14 * k, 0.126, 2.72 * j + n * 0.125, 0.23, 0.015, 0.076, cream);
        box(2.72 * k + n * 0.125, 0.126, 2.14 * j, 0.076, 0.015, 0.23, cream);
      }
      for (let t of [-1.65, 0, 1.65]) {
        const x = 3.28 * k,
          z = t + j * 0.28;
        cylinder(x, 0.33, z, 0.034, 0.44, ink);
        ball(x, 0.58, z, 0.085, "#ffed86");
        cylinder(t + j * 0.28, 0.33, 3.28 * k, 0.034, 0.44, ink);
        ball(t + j * 0.28, 0.58, 3.28 * k, 0.085, "#ffed86");
      }
      for (let n = 0; n < 3; n++) {
        ball(
          (2.86 + n * 0.18) * k,
          0.21,
          3.31 * j,
          0.15,
          n % 2 ? "#48bb52" : "#9cde42",
        );
        ball(
          3.31 * k,
          0.21,
          (2.86 + n * 0.18) * j,
          0.15,
          n % 2 ? "#48bb52" : "#9cde42",
        );
      }
    }
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      for (const h of [0.62, 0.89])
        box(k * 1.39 + j * 0.304, h, 1.58, 0.18, 0.18, 0.033, "#61bcfd", 0.013);
      cylinder(
        k * 1.39 + j * 0.354,
        0.28,
        k * 2.77,
        0.04,
        0.02,
        "#ffe69c",
      ).rotation.z = Math.PI / 2;
    }
    box(1.39 * k, 0.34, 1.605, 0.19, 0.32, 0.036, "#ff9733");
  }
  // Store fixed scenery in a batch per material to keep draw calls low on phones.
  function batchScenery() {
    const batches = new Map();
    for (const mesh of [...scene.children]) {
      if (!mesh.isMesh || mesh.material.transparent) continue;
      mesh.updateMatrix();
      const source = mesh.geometry;
      mesh.updateMatrixWorld(true);
      const geometry = (
        source.index ? source.toNonIndexed() : source.clone()
      ).applyMatrix4(mesh.matrix);
      if (!batches.has(mesh.material)) batches.set(mesh.material, []);
      batches.get(mesh.material).push(geometry);
      scene.remove(mesh);
    }
    for (const [mat, parts] of batches) {
      const merged = T.mergeGeometries(parts);
      const mesh = new T.Mesh(merged, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      geos.set(mat, merged);
      for (const part of parts) part.dispose();
      scene.add(mesh);
    }
  }
  // Make each direction around the city a view of the storefronts.
  for (const k of [-1, 1]) {
    for (const side of [-1, 1]) {
      for (const j of [-1, 1]) {
        box(
          k * 1.39 + side * 0.504,
          0.59,
          1.13 + j * 0.182,
          0.03,
          0.31,
          0.195,
          "#2184c3",
          0.01,
        );
        box(
          k * 1.39 + side * 0.524,
          0.76,
          1.13 + j * 0.182,
          0.052,
          0.038,
          0.242,
          "#ffc42a",
        );
      }
    }
    box(k * 1.39, 0.54, 0.69, 0.43, 0.47, 0.035, "#256594");
    box(k * 1.39, 0.83, 0.65, 0.7, 0.06, 0.24, "#ff6242");
    box(k * 1.39 + 0.27, 1.26, 1.04, 0.127, 0.34, 0.14, "#da6742", 0.018);
  }
  // Decorative awnings and rooftop signs
  for (const x of [-1.33, 0, 1.33]) {
    const z = x < 0 ? -0.36 : x > 0 ? -0.5 : -0.64;
    for (let j = -2; j <= 2; j++)
      box(
        x + j * 0.19,
        0.58,
        z - 0.62,
        0.19,
        0.095,
        0.26,
        j % 2 ? "#ffffff" : "#f34d63",
        0.018,
      );
  }
  // Spread the inner city across the new footprint while keeping towers out of the sight lines.
  for (const m of scene.children.slice(scenicStart)) {
    m.position.x *= pitch;
    m.position.z *= pitch;
    m.position.y = 0.1 + (m.position.y - 0.1) * 1.29;
    const sideways = Math.abs(m.rotation.x) > 1 || Math.abs(m.rotation.z) > 1;
    m.scale.multiply(new T.Vector3(pitch, sideways ? pitch : 1.29, pitch));
  }
  batchScenery();
  const models = collection();
  const ring = shape(
    scene,
    geo("halo", () => new T.TorusGeometry(0.457, 0.021, 10, 48)),
    "#fff6b2",
    0,
    0.16,
    0,
  );
  ring.rotation.x = Math.PI / 2;
  const markers = document.createElement("div");
  markers.className = "markers";
  const countdown = document.createElement("div");
  countdown.className = "countdown";
  countdown.hidden = true;
  root.append(markers, countdown);
  let state,
    overview = false,
    screenW = 1,
    screenH = 1,
    availableWidth = 1;
  function addMarker(p, x, y, used) {
    // Search concentric rings so even six pawns sharing a corner have distinct targets.

    const bound = (v, limit) => Math.min(limit - 23, Math.max(23, v));
    let px, py;
    search: for (let r = 40; r < 440; r += 16)
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        px = bound(x + Math.sin(a) * r, availableWidth);
        py = Math.max(80, bound(y - Math.cos(a) * r, screenH));
        if (
          Math.hypot(px - x, py - y) > 33 &&
          !used.some(([u, v]) => Math.hypot(u - px, v - py) < 43)
        )
          break search;
      }
    used.push([px, py]);
    const angle = Math.atan2(y - py, x - px);
    markers.insertAdjacentHTML(
      "beforeend",
      `<i class="stem" style="left:${px}px;top:${py}px;--color:${colors[p]};--angle:${angle}rad;--length:${Math.hypot(y - py, x - px)}px"></i><button class="pin" aria-label="Player ${p + 1} at ${names[state.pos[p]]}" data-a="portfolio:${p}" style="left:${px}px;top:${py}px;--color:${colors[p]}"><b>${p + 1}</b></button>`,
    );
  }
  function markersForBoard() {
    markers.replaceChildren();
    if (!overview || !state) return;
    const used = [];
    tokens.forEach((g, p) => {
      if (!g.visible) return;
      const v = g.position.clone().project(camera);
      addMarker(p, ((v.x + 1) * screenW) / 2, ((1 - v.y) * screenH) / 2, used);
    });
  }
  // A shot stores its look target, orbit and size. Blend the shortest
  // arc between shots, lifting the camera to clear the skyline in transit.
  let current,
    source,
    startTime = 0,
    flyTime = 0,
    travel,
    active;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function blend(from, to, t) {
    return from + (to - from) * t;
  }
  function desired() {
    const pos = tokens[state.t].position;
    if (overview)
      return {
        x: 0,
        y: 0,
        z: 0,
        angle: 0,
        tilt: 0.25,
        distance: 57,
        span: 17.62,
      };
    const lead = travel?.ahead || pos;
    return {
      x: blend(pos.x, lead.x, 0.35),
      z: blend(pos.z, lead.z, 0.35),
      y: 0.42,
      angle: Math.atan2(pos.x, pos.z) + 0.12,
      tilt: 0.915 - 0.21 * (travel?.pull || 0),
      distance: 6.75 + 4.2 * (travel?.pull || 0),
      span: 4.64 + 2.45 * (travel?.pull || 0),
    };
  }
  function view(now = performance.now()) {
    if (!state || disposed || !screenW || !screenH) return;
    const pos = tokens[state.t].position;
    let shot = desired();
    if (source) {
      const f = Math.min(1, Math.max(0, (now - startTime) / flyTime)),
        ease = f * f * (3 - 2 * f);
      const da = shot.angle - source.angle;
      shot.angle = source.angle + Math.atan2(Math.sin(da), Math.cos(da));
      const arc =
        Math.sin(ease * Math.PI) *
        Math.min(1, Math.hypot(shot.x - source.x, shot.z - source.z) / 6);
      for (const k in shot) shot[k] = blend(source[k], shot[k], ease);
      shot.distance += 5 * arc;
      shot.span += 3.8 * arc;
      shot.tilt -= 0.47 * arc;
      if (f === 1) source = null;
    }
    current = shot;
    const { angle: a, tilt: b, distance: d } = shot;
    const side = root.closest(".table").querySelector("aside");
    const w =
        getComputedStyle(side).position === "absolute"
          ? Math.max(220, side.getBoundingClientRect().left - 16)
          : screenW,
      h = screenH;
    availableWidth = w;
    const units = Math.min(w / shot.span, h / (shot.span * 1.12));
    camera.aspect = screenW / h;
    camera.fov = (360 / Math.PI) * Math.atan(h / (2 * units * d));
    camera.setViewOffset(screenW, h, (screenW - w) / 2, 0, screenW, h);
    camera.updateProjectionMatrix();
    camera.position.set(
      d * Math.sin(b) * Math.sin(a) + shot.x,
      d * Math.cos(b) + shot.y,
      d * Math.sin(b) * Math.cos(a) + shot.z,
    );
    camera.lookAt(shot.x, shot.y, shot.z);
    labels.forEach((m, i) => {
      m.rotation.z = a;
      const [x, z] = tileCenter(i),
        [nx, nz] = outward(i);
      const vacant = !state.pos.some((v, p) => v === i && !state.out[p]);
      const offset = overview && vacant ? 0.06 : 0.74;
      m.position.set(x + nx * offset, 0.137, z + nz * offset);
      m.scale.set(overview ? 1.48 : 1.29, overview ? 1.48 : 1.02, 1);
    });
    tokens.forEach((g) => (g.rotation.y = a));
    ring.visible = !state.out[state.t];
    ring.position.set(pos.x, 0.16, pos.z);
    ring.scale.setScalar(tokens[state.t].scale.x);
    renderer.render(scene, camera);
    countdown.hidden = !travel || overview;
    if (!countdown.hidden) {
      const loc = pos.clone();
      loc.y += 1.22;
      loc.project(camera);
      countdown.textContent = travel.remaining;
      countdown.style.left = ((1 + loc.x) * screenW) / 2 + "px";
      countdown.style.top = ((1 - loc.y) * screenH) / 2 + "px";
    }
    if (!source) markersForBoard();
  }
  function transition(ms) {
    markers.replaceChildren();
    if (reduced.matches) {
      source = null;
      return;
    }
    source = current || {
      ...desired(),
      x: 0,
      z: 0,
      angle: 0.23,
      distance: 39,
      span: 19.6,
      tilt: 0.58,
    };
    startTime = performance.now();
    flyTime = ms;
  }
  function setOverview(value) {
    if (overview === value) return;
    overview = value;
    transition(530);
    cancelAnimationFrame(frame);
    tick(performance.now());
  }
  // Keep the camera on a steady track while the piece jumps independently.
  function tick(now) {
    if (travel) {
      const { g, from, n, target, start, duration, origin, scale, endScale } =
        travel;
      const f = Math.min(1, Math.max(0, (now - start) / duration));
      const v = n * f,
        j = Math.floor(v),
        a = v - j;
      const [x, z] = j === 0 ? [origin.x, origin.z] : point((from + j) % 32);
      const [u, w] =
        j === n - 1 ? [target[0], target[2]] : point((from + j + 1) % 32);
      g.scale.setScalar(blend(scale, endScale, f));
      g.position.set(
        blend(x, u, a),
        0.146 + 0.46 * 4 * a * (1 - a),
        blend(z, w, a),
      );
      travel.remaining = n - j;
      travel.pull = Math.sin(f * Math.PI);
      travel.ahead = {
        x: blend(g.position.x, u, travel.pull),
        z: blend(g.position.z, w, travel.pull),
      };
      if (f === 1) {
        g.position.set(...target);
        travel = null;
      }
    }
    view(now);
    if (travel || source) frame = requestAnimationFrame(tick);
  }
  const obs = new ResizeObserver(() => {
    screenW = root.clientWidth;
    screenH = root.clientHeight;
    if (!screenW || !screenH) return;
    renderer.setSize(screenW, screenH);
    view();
  });
  obs.observe(root);
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2,
      ),
      camera,
    );
    let hit = ray.intersectObjects(targets, false)[0];
    if (hit) inspect(hit.object.userData.id);
  };
  function token(p) {
    const g = new T.Group();
    g.add(models.create(pieces[p], p));
    scene.add(g);
    return g;
  }
  function update(s, all = false) {
    cancelAnimationFrame(frame);
    state = s;
    overview = all;
    travel = null;
    buildings.forEach((m) => scene.remove(m));
    buildings = [];
    s.own.forEach((p, i) => {
      if (p < 0) return;
      let [x, z] = tileCenter(i);
      const [dx, dz] = outward(i).map((v) => -v * 0.968);
      x += dx;
      z += dz;
      const plot = new T.Group();
      plot.position.set(x, 0.139, z);
      plot.scale.setScalar(1.6);
      scene.add(plot);
      buildings.push(plot);
      if (dx) plot.rotation.y = Math.PI / 2;
      box(0, 0.035, 0, 0.79, 0.068, 0.23, colors[p], 0.026, plot);
      for (let n = 0; n < s.level[i]; n++) {
        const xx = (n - (s.level[i] - 1) / 2) * 0.25;
        box(xx, 0.15, 0, 0.193, 0.18, 0.18, cream, 0.013, plot);
        for (const d of [-1, 1]) {
          box(
            xx + d * 0.053,
            0.27,
            0,
            0.143,
            0.052,
            0.23,
            colors[p],
            0.01,
            plot,
          ).rotation.z = -d * 0.6;
          box(xx, 0.133, 0.092 * d, 0.059, 0.104, 0.014, ink, 0, plot);
        }
      }
    });

    s.pos.forEach((v, p) => {
      const g = (tokens[p] ??= token(p));
      const same = range(s.n).filter((q) => s.pos[q] === v && !s.out[q]),
        k = same.indexOf(p);
      g.visible = !s.out[p];
      if (!g.visible) {
        const [x, z] = point(v);
        g.position.set(x, 0.146, z);
        return;
      }
      const [x, z] = point(v),
        corner = v % 8 === 0,
        size =
          same.length > 4
            ? corner
              ? 0.78
              : 0.57
            : same.length > 2
              ? 0.86
              : same.length === 2
                ? corner
                  ? 1.13
                  : 0.86
                : 1.23;
      const scale = g.scale.x;
      g.scale.setScalar(size);
      const cols = same.length >= 5 ? 3 : Math.min(2, same.length);
      const rows = Math.ceil(same.length / cols);
      const row = Math.floor(k / cols);
      const offset =
        ((k % cols) - (Math.min(cols, same.length - row * cols) - 1) / 2) *
        0.88 *
        size;
      const other = (row - (rows - 1) / 2) * 0.87 * size;
      const radial = Math.abs(x) > Math.abs(z);
      const target = [
        x + (radial ? other : offset),
        0.146,
        z + (radial ? offset : other),
      ];
      if (last && s.rolls > 0 && last[p] !== v && !reduced.matches) {
        const n = (v - last[p] + 32) % 32;
        travel = {
          g,
          origin: g.position.clone(),
          scale,
          endScale: size,
          from: last[p],
          n,
          target,
          start: performance.now(),
          duration: walkTime(n),
        };
      } else g.position.set(...target);
    });
    last = s.pos.slice();
    if (active !== s.t || !s.rev) transition(active == null ? 1150 : 900);
    active = s.t;
    tick(performance.now());
  }
  return {
    update,
    overview: setOverview,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      obs.disconnect();
      labels.forEach((m) => {
        m.material.map.dispose();
        m.material.dispose();
      });
      materials.forEach((m) => m.dispose());
      geos.forEach((g) => g.dispose());
      models.dispose();
      renderer.dispose();
    },
  };
}
