import * as T from "./vendor/three.js?v=3";
import { colors } from "./rules.js?v=3";

// A studio reflection map gives the miniatures a consistent polished finish
// as the camera moves around the four edges, without a real-time cube capture.
function studio() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const ctx = cv.getContext("2d"),
    img = ctx.createImageData(256, 256);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const stops = [
    [0, 62, 26, 4],
    [0.18, 135, 64, 5],
    [0.42, 235, 142, 8],
    [0.63, 255, 196, 42],
    [0.85, 255, 226, 116],
    [1, 255, 250, 208],
  ];
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const u = (x - 127.5) / 124,
        v = (127.5 - y) / 124,
        z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      const rx = 2 * u * z,
        ry = 2 * v * z,
        rz = 2 * z * z - 1;
      const strip = (x, width) => Math.exp(-((x / width) ** 4));
      const light = (a, b, c, w) =>
        Math.exp((rx * a + ry * b + rz * c - 1) / w);
      let lum = 0.38 + 0.18 * ry + 0.12 * rx + 0.15 * rz;
      lum +=
        0.36 * strip(ry - 0.56, 0.36) -
        0.38 * strip(ry + 0.28, 0.11) +
        0.32 * strip(ry + 0.61, 0.19);
      lum +=
        0.72 * light(-0.61, 0.49, 0.62, 0.065) +
        0.68 * light(0.86, 0.32, -0.4, 0.055);
      lum +=
        0.42 * strip(rx - 0.7, 0.145) * strip(ry, 0.5) -
        0.28 * strip(rx + 0.83, 0.12) * strip(ry, 0.6);
      lum = clamp(lum + (1 - z) ** 6 * 0.65);
      const k = Math.max(
          1,
          stops.findIndex((s) => s[0] >= lum),
        ),
        a = stops[k - 1],
        b = stops[k],
        f = (lum - a[0]) / (b[0] - a[0]);
      const offset = (y * 256 + x) * 4;
      for (let c = 0; c < 3; c++)
        img.data[offset + c] = a[c + 1] + f * (b[c + 1] - a[c + 1]);
      img.data[offset + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function collection() {
  const map = studio();
  const gold = new T.MeshMatcapMaterial({ matcap: map }),
    bronze = new T.MeshMatcapMaterial({ matcap: map, color: 0xb87627 }),
    glass = new T.MeshMatcapMaterial({ matcap: map, color: 0x362439 });
  const enamel = colors.map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.28 }),
  );
  const meshes = [];
  function create(index, seat) {
    const root = new T.Group();
    const mesh = (geometry, x, y, z, material = gold) => {
      const m = new T.Mesh(geometry, material);
      m.position.set(x, y, z);
      m.castShadow = true;
      root.add(m);
      meshes.push(m);
      return m;
    };
    const lathe = (profile, mat = gold) =>
      mesh(
        new T.LatheGeometry(
          profile.map((p) => new T.Vector2(...p)),
          48,
        ),
        0,
        0,
        0,
        mat,
      );
    const ring = (r, t, y, mat = gold) => {
      const m = mesh(new T.TorusGeometry(r, t, 12, 48), 0, y, 0, mat);
      m.rotation.x = Math.PI / 2;
      return m;
    };
    const bead = (x, y, z, r, m) =>
      mesh(new T.SphereGeometry(r, 20, 14), x, y, z, m);
    const box = (x, y, z, w, h, d, r = 0.025, m) =>
      mesh(new T.RoundedBoxGeometry(w, h, d, 3, r), x, y, z, m);
    const disc = (x, y, z, r, h, m) => {
      const v = mesh(new T.CylinderGeometry(r, r, h, 40), x, y, z, m);
      v.rotation.x = Math.PI / 2;
      return v;
    };
    function cut(path, d = 0.08, r = 0.016) {
      const s = new T.Shape(path.map((v) => new T.Vector2(...v)));
      return mesh(
        new T.ExtrudeGeometry(s, {
          depth: d,
          bevelThickness: r,
          bevelSize: r,
          bevelSegments: 4,
        }),
        0,
        0,
        -d / 2,
      );
    }
    function wire(points, r) {
      const curve = new T.CatmullRomCurve3(
        points.map((p) => new T.Vector3(...p)),
      );
      return mesh(new T.TubeGeometry(curve, 24, r, 10), 0, 0, 0);
    }
    // Shared plinth, enamel band identifies the seat even from above.
    lathe([
      [0, 0],
      [0.342, 0],
      [0.37, 0.02],
      [0.37, 0.093],
      [0.32, 0.13],
      [0, 0.13],
    ]);
    ring(0.36, 0.031, 0.062, enamel[seat]);
    ring(0.33, 0.017, 0.114);
    if (index === 0) {
      // Circlet with a scalloped, tapered wall between each pair of tips.
      lathe([
        [0.236, 0.13],
        [0.285, 0.13],
        [0.315, 0.305],
        [0.28, 0.31],
        [0.236, 0.13],
      ]);
      ring(0.284, 0.021, 0.155);
      ring(0.302, 0.021, 0.29);
      const count = 7;
      for (let k = 0; k < count; k++) {
        const a = (k * 2 * Math.PI) / count;
        const tooth = cut(
          [
            [-0.147, 0.3],
            [0.147, 0.3],
            [0.073, 0.421],
            [0.012, 0.594],
            [-0.012, 0.594],
            [-0.073, 0.421],
          ],
          0.036,
        );
        tooth.position.set(0.247 * Math.sin(a), 0.027, 0.247 * Math.cos(a));
        tooth.rotation.order = "YXZ";
        tooth.rotation.set(0.223, a, 0);
        bead(0.38 * Math.sin(a), 0.625, 0.38 * Math.cos(a), 0.052);
        const gem = bead(
          0.296 * Math.sin(a),
          0.222,
          0.296 * Math.cos(a),
          0.049,
          bronze,
        );
        gem.scale.y = 1.08;
      }
    } else if (index === 1) {
      lathe([
        [0, 0.13],
        [0.154, 0.13],
        [0.11, 0.255],
        [0.163, 0.34],
        [0.19, 0.51],
        [0.182, 0.61],
        [0.138, 0.75],
        [0.066, 0.85],
        [0, 0.92],
      ]);
      ring(0.119, 0.019, 0.235, bronze);
      ring(0.178, 0.015, 0.615);
      for (const k of [-1, 1])
        cut(
          [
            [0.09 * k, 0.264],
            [0.29 * k, 0.154],
            [0.253 * k, 0.37],
            [0.158 * k, 0.467],
          ],
          0.084,
          0.02,
        );
      disc(0, 0.48, 0.18, 0.107, 0.046);
      disc(0, 0.48, 0.206, 0.077, 0.025, glass);
      bead(-0.025, 0.507, 0.223, 0.02);
      root.rotation.y = -0.16;
    } else if (index === 2) {
      box(0, 0.375, 0, 0.76, 0.49, 0.315, 0.056);
      box(0, 0.4, 0.16, 0.75, 0.255, 0.033, 0.016, bronze);
      box(0, 0.636, 0, 0.298, 0.142, 0.257);
      box(-0.248, 0.641, 0, 0.134, 0.073, 0.156);
      box(0.261, 0.55, 0.161, 0.11, 0.058, 0.03, 0.01, glass);
      disc(0, 0.386, 0.196, 0.223, 0.11);
      disc(0, 0.386, 0.265, 0.207, 0.07, bronze);
      disc(0, 0.386, 0.31, 0.185, 0.054);
      disc(0, 0.386, 0.346, 0.14, 0.032, glass);
      bead(-0.045, 0.423, 0.37, 0.034);
    } else if (index === 3) {
      cut(
        [
          [-0.4, 0.31],
          [-0.286, 0.151],
          [0.235, 0.151],
          [0.408, 0.31],
        ],
        0.23,
        0.023,
      );
      box(-0.024, 0.563, 0, 0.036, 0.536, 0.042);
      cut(
        [
          [-0.071, 0.39],
          [-0.071, 0.789],
          [-0.337, 0.39],
        ],
        0.048,
      );
      cut(
        [
          [0.03, 0.388],
          [0.03, 0.737],
          [0.305, 0.388],
        ],
        0.048,
      );
      cut(
        [
          [-0.01, 0.875],
          [0.157, 0.839],
          [-0.01, 0.792],
        ],
        0.02,
        0.009,
      );
    } else if (index === 4) {
      lathe([
        [0, 0.129],
        [0.208, 0.129],
        [0.207, 0.186],
        [0.106, 0.225],
        [0.06, 0.31],
        [0.087, 0.381],
        [0.176, 0.424],
        [0.242, 0.534],
        [0.263, 0.74],
        [0.227, 0.74],
        [0.19, 0.562],
        [0.124, 0.49],
        [0, 0.468],
      ]);
      for (const k of [-1, 1])
        wire(
          [
            [k * 0.245, 0.686, 0],
            [k * 0.379, 0.685, 0],
            [k * 0.362, 0.545, 0],
            [k * 0.172, 0.443, 0],
          ],
          0.031,
        );
      ring(0.25, 0.025, 0.74);
      ring(0.085, 0.022, 0.357);
      bead(0, 0.574, 0.235, 0.091, bronze).scale.z = 0.32;
    } else {
      cut(
        Array.from({ length: 10 }, (_, k) => {
          const a = (k * Math.PI) / 5,
            r = k % 2 ? 0.198 : 0.369;
          return [r * Math.sin(a), 0.485 + r * Math.cos(a)];
        }),
        0.145,
        0.035,
      );
      bead(0, 0.49, 0.105, 0.112, bronze).scale.z = 0.5;
      bead(0, 0.49, 0.121, 0.086).scale.z = 0.55;
    }
    return root;
  }
  return {
    create,
    dispose() {
      meshes.forEach((m) => m.geometry.dispose());
      [gold, bronze, glass, ...enamel, map].forEach((m) => m.dispose());
    },
  };
}
