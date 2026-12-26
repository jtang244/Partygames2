import * as T from "./vendor/three.js?v=4";
const pi = Math.PI;
const layouts = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
// Rotate any numbered face up, keeping opposite faces seven apart.
const faces = [
  [],
  [0, 0],
  [pi / 2, 0],
  [0, -pi / 2],
  [0, pi / 2],
  [-pi / 2, 0],
  [pi, 0],
];
export function dice(root, throwDice) {
  const trigger = root.querySelector(".toss");
  let down,
    frame,
    ctx,
    values = [5, 3],
    lift = 0,
    drift = 0,
    busy = false,
    speed = 0;
  let draw = () => {
    trigger.textContent = values.map((v) => "⚀⚁⚂⚃⚄⚅"[v - 1]).join("");
  };
  const scene = new T.Scene();
  try {
    ctx = new T.WebGLRenderer({ alpha: true, antialias: true });
  } catch {}
  if (ctx) {
    const cam = new T.OrthographicCamera(-2.45, 2.45, 1.25, -1.25, 0.1, 20);
    cam.position.set(0, 9, 4);
    cam.lookAt(0, 0, 0);
    ctx.setSize(530, 270, false);
    trigger.append(ctx.domElement);
    const light = new T.DirectionalLight(0xfff6ed, 2.5);
    light.position.set(-5, 8, 2);
    scene.add(light, new T.HemisphereLight(0xffffff, 0xb8cbff, 1.65));
    const block = new T.RoundedBoxGeometry(1.45, 1.45, 1.45, 5, 0.24),
      dot = new T.CylinderGeometry(0.114, 0.112, 0.014, 24);
    const cubes = ["#fff9df", "#ff273c"].map((c, j) => {
      const g = new T.Group(),
        body = new T.Group();
      g.add(body);
      scene.add(g);
      body.add(
        new T.Mesh(
          block,
          new T.MeshStandardMaterial({ color: c, roughness: 0.29 }),
        ),
      );
      const pip = new T.MeshStandardMaterial({
        color: j ? "#fff7de" : "#192643",
      });
      for (let f = 1; f <= 6; f++) {
        const side = new T.Group();
        side.rotation.set(-faces[f][0], 0, -faces[f][1]);
        body.add(side);
        for (let k of layouts[f]) {
          const m = new T.Mesh(dot, pip);
          m.position.set(
            ((k % 3) - 1) * 0.37,
            0.725,
            (Math.floor(k / 3) - 1) * 0.37,
          );
          side.add(m);
        }
      }
      g.position.x = j ? 1.06 : -1.06;
      return g;
    });
    draw = (progress = 1) => {
      cubes.forEach((g, j) => {
        const [x, z] = faces[values[j]],
          spin = (1 - progress) ** 1.55 * pi * 2;
        const hop = Math.sin(progress * pi);
        g.position.set(
          (j ? 1 : -1) * (1.06 + 0.15 * hop),
          0,
          (j ? -1 : 1) * 0.24 * hop,
        );
        g.scale.setScalar(1 - 0.18 * hop);
        g.rotation.y = (j ? 0.36 : -0.29) + spin * (j ? 1 : -1);
        g.children[0].rotation.set(x + spin * (j ? -2 : 2), 0, z + spin);
      });
      ctx.render(scene, cam);
    };
  }
  const position = (x, y, rot = 0) =>
    (trigger.style.transform =
      "translate(" + x + "px," + y + "px) rotate(" + rot + "deg)");
  function reset() {
    down = null;
    position(0, 0);
    speed = lift = drift = 0;
  }
  trigger.onpointerdown = (e) => {
    if (busy || trigger.disabled) return;
    trigger.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  trigger.onpointermove = (e) => {
    if (!down || busy) return;
    lift = Math.min(root.clientHeight * 0.36, Math.max(0, down.y - e.clientY));
    drift = Math.max(-60, Math.min(60, e.clientX - down.x));
    position(drift, -lift, drift * 0.2);
  };
  trigger.onpointercancel = reset;
  trigger.onpointerup = (e) => {
    if (!down || busy) return;
    speed = Math.min(1, lift / Math.max(1, performance.now() - down.t));
    down = null;
    throwDice();
    if (!busy) reset();
  };
  trigger.onclick = (e) => {
    if (e.detail === 0 && !busy) throwDice();
  };
  draw();
  return {
    set(active, roll) {
      cancelAnimationFrame(frame);
      busy = false;
      trigger.disabled = !active;
      root.hidden = !active && !roll;
      if (roll) {
        busy = true;
        values = roll;
        const h = root.clientHeight,
          from = lift,
          x = drift,
          launch = Math.min(
            h * 0.52,
            Math.max(h * (0.33 + speed * 0.19), from + 40),
          );
        const start = performance.now();
        function animate(now) {
          const t = Math.min(1, (now - start) / 940);
          const t1 = Math.min(1, t / 0.65);
          const y =
            from * (1 - t1) +
            launch * 4 * t1 * (1 - t1) +
            Math.max(0, t - 0.65) * (1 - t) * h * 2.3;
          position(
            x * (1 - t) + Math.sin(t * pi) * 14,
            -y,
            12 * Math.sin(2 * pi * t),
          );
          draw(t);
          if (t < 1) frame = requestAnimationFrame(animate);
          else {
            busy = false;
            reset();
          }
        }
        frame = requestAnimationFrame(animate);
      } else {
        reset();
        draw();
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
      ctx?.dispose();
    },
  };
}
