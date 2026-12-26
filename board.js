import * as T from "./vendor/three.js";
import { names, price, colors, district, group, range } from "./rules.js";
const point = (i) =>
  i < 8
    ? [4 - i, 4]
    : i < 16
      ? [-4, 12 - i]
      : i < 24
        ? [i - 20, -4]
        : [4, i - 28];
const ink = "#163967",
  cream = "#fff8de";
export function board(root, inspect) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    root.className = "flat";
    return {
      update(s) {
        root.innerHTML = names
          .map((n, i) => {
            const [x, y] = point(i);
            return `<button data-a="lot:${i}" style="grid-area:${y + 5}/${x + 5};border-top:6px solid ${colors[s.own[i]] || district[group(i)]}">${n}<br>${s.pos.map((v, p) => (v === i ? "P" + (p + 1) : "")).join(" ")}</button>`;
          })
          .join("");
      },
      rotate() {},
      top() {},
      dispose() {},
    };
  }
  const canvas = renderer.domElement,
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80);
  root.append(canvas);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const sun = new T.DirectionalLight(0xfff1da, 2.6);
  sun.position.set(-4, 10, 4);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.016;
  Object.assign(sun.shadow.camera, {
    left: -7,
    right: 7,
    top: 7,
    bottom: -7,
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
  let angle = 0,
    top = false,
    frame,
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
    ctx.font = "52px N";
    ctx.fillText(names[i], 96, 98);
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
      152,
    );
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    });
    const [x, z] = point(i),
      m = new T.Mesh(
        geo("label", () => new T.PlaneGeometry(0.96, 0.96)),
        mat,
      );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.127, z);
    scene.add(m);
    labels.push(m);
  }
  box(0, -0.31, 0, 9.45, 0.52, 9.45, ink, 0.17);
  box(0, -0.13, 0, 9.38, 0.28, 9.38, "#42aaff", 0.13);
  box(0, 0, 0, 7.09, 0.19, 7.09, "#76d45e", 0.1);
  names.forEach((n, i) => {
    const [x, z] = point(i);
    const tile = box(
      x,
      0.03,
      z,
      0.976,
      0.18,
      0.976,
      price(i)
        ? cream
        : n === "News"
          ? "#ffe073"
          : i % 8
            ? "#a3e6ff"
            : "#ffb593",
      0.065,
    );
    targets.push(tile);
    tile.userData.id = i;
    if (price(i))
      box(x, 0.121, z - 0.367, 0.89, 0.012, 0.18, district[group(i)], 0.005);
    label(i);
  });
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
  function render() {
    if (!disposed) renderer.render(scene, camera);
  }
  function view() {
    const a = (angle * Math.PI) / 4,
      b = top ? 0.001 : 0.65;
    const size = angle % 2 ? 6.86 : 5;
    Object.assign(camera, {
      left: -size,
      right: size,
      bottom: -size,
      top: size,
    });
    camera.updateProjectionMatrix();
    camera.position.set(
      20 * Math.sin(b) * Math.sin(a),
      20 * Math.cos(b),
      20 * Math.sin(b) * Math.cos(a),
    );
    camera.lookAt(0, 0, 0);
    labels.forEach((m) => (m.rotation.z = a));
    render();
  }
  const obs = new ResizeObserver(() => {
    let w = root.clientWidth;
    renderer.setSize(w, w);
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
  function update(s) {
    cancelAnimationFrame(frame);
    buildings.forEach((m) => scene.remove(m));
    buildings = [];
    s.own.forEach((p, i) => {
      if (p < 0) return;
      let [x, z] = point(i);
      const dx = x === 4 ? -0.32 : x === -4 ? 0.32 : 0,
        dz = dx ? 0 : z > 0 ? -0.32 : 0.32;
      const h = 0.13 + s.level[i] * 0.21;
      buildings.push(
        box(
          x + dx,
          0.13 + h / 2,
          z + dz,
          dx ? 0.2 : 0.64,
          h,
          dz ? 0.2 : 0.64,
          colors[p],
          0.04,
        ),
      );
    });
    const anim = [];
    s.pos.forEach((v, p) => {
      const c = colors[p];
      if (!tokens[p]) {
        const g = new T.Group();
        tokens[p] = g;
        scene.add(g);
        cylinder(0, 0.068, 0, 0.28, 0.136, c, g);
        cylinder(0, 0.263, 0, 0.218, 0.29, c, g, 0.11);
        ball(0, 0.52, 0, 0.197, c, g);
        cylinder(0, 0.385, 0, 0.15, 0.05, "#ffeb96", g);
      }
      const g = tokens[p],
        same = range(s.n).filter((q) => s.pos[q] === v && !s.out[q]),
        k = same.indexOf(p);
      g.visible = !s.out[p];
      const [x, z] = point(v),
        size = same.length > 2 ? 0.54 : same.length === 2 ? 0.8 : 1;
      g.scale.setScalar(size);
      const target = [
        x + (same.length > 1 ? ((k % 2) - 0.5) * 0.43 : 0),
        0.135,
        z + (same.length > 2 ? (Math.floor(k / 2) - 1) * 0.29 : 0),
      ];
      if (
        last &&
        last[p] !== v &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        anim.push({ g, from: last[p], n: (v - last[p] + 32) % 32, target });
      else g.position.set(...target);
    });
    last = s.pos.slice();
    let begin = performance.now();
    function tick(now) {
      const f = Math.min(1, (now - begin) / 710);
      for (let { g, from, n, target } of anim) {
        const v = f * n,
          j = Math.floor(v),
          a = v - j,
          [x, z] = point((from + j) % 32),
          [u, w] = point((from + j + 1) % 32);
        g.position.set(
          x + (u - x) * a,
          0.135 + Math.sin(a * Math.PI) * 0.39,
          z + (w - z) * a,
        );
        if (f === 1) g.position.set(...target);
      }
      render();
      if (f < 1 && anim.length) frame = requestAnimationFrame(tick);
    }
    tick(begin);
  }
  view();
  return {
    update,
    rotate() {
      angle = (angle + 1) % 8;
      view();
    },
    top() {
      top = !top;
      view();
    },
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
      renderer.dispose();
    },
  };
}
