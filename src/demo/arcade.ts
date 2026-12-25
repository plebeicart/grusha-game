/** The arcade drawing surface is pixel-doubled. Counters and text stay in the
 * surrounding RPGAtlas scene so no UI obscures a crest or a strand. */
import { spray } from "./boat-water";
import { G } from "../engine/state/game-state.js";
import { art, badge, runScene, sound } from "./scene.js";
import {
  WIDTH,
  HEIGHT,
  DURATION,
  HULL_Y,
  crests,
  WaveRun,
  strands,
  pickFrond,
  WeedPull,
  type Frond,
  type Point,
} from "./arcade-model.js";

type Brush = CanvasRenderingContext2D;
const white = "#fff6da";
const { sin, PI } = Math;

function surface(destination: Brush) {
  const tile = document.createElement("canvas");
  tile.width = WIDTH / 2;
  tile.height = HEIGHT / 2;
  const g = tile.getContext("2d")!;
  g.scale(0.5, 0.5);
  g.imageSmoothingEnabled = destination.imageSmoothingEnabled = false;
  return { g, show: () => destination.drawImage(tile, 0, 0, WIDTH, HEIGHT) };
}

function position(canvas: HTMLCanvasElement, e: PointerEvent): Point {
  const box = canvas.getBoundingClientRect();
  return {
    x: (WIDTH * (e.clientX - box.left)) / box.width,
    y: (HEIGHT * (e.clientY - box.top)) / box.height,
  };
}

function dot(g: Brush, x: number, y: number, r: number, color: string, ry = r) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, PI * 2);
  g.fill();
}

function water(g: Brush, t: number) {
  const image = art("wave-water");
  // Overscan and deform the full texture. No repeated tiles or exposed seams.
  const sx = image.width * 0.06 * (1 + sin(t * 0.19)),
    sy = image.height * 0.05 * (1 + sin(t * 0.27));
  for (let y = 0; y < HEIGHT; y += 6) {
    const shift = sin(y * 0.036 + t * 1.6) * image.width * 0.008;
    g.drawImage(
      image,
      sx + image.width * 0.01 + shift,
      sy + (y / HEIGHT) * image.height * 0.88,
      image.width * 0.85,
      (image.height * 0.88 * 6) / HEIGHT,
      0,
      y,
      WIDTH,
      6,
    );
  }
  for (let i = 0; i < 48; i++) {
    const x = (i * 157 + sin(i + t * 0.7) * 12 + WIDTH) % WIDTH;
    const y = (i * 83 + t * 19) % HEIGHT;
    g.globalAlpha = 0.13 + 0.12 * sin(t * 2 + i);
    g.fillStyle = "#e4ecdc";
    g.fillRect(Math.round(x), Math.round(y), 5 + (i % 13), 2);
  }
  g.globalAlpha = 1;
}

function waveField(g: Brush, run: WaveRun) {
  const t = run.renderTime;
  water(g, t);
  for (const w of crests) {
    const y = HULL_Y + (t - w.crossing) * w.speed;
    if (y < -40 || y > HEIGHT + 50) continue;
    // Layered irregular water ridges and a thin broken foam crest.
    for (let i = -Math.ceil(w.radius / 3); i <= Math.ceil(w.radius / 3); i++) {
      const u = (i * 3) / w.radius;
      if (Math.abs(u) > 1) continue;
      const depth = Math.sqrt(1 - u * u),
        x = w.x + i * 3;
      const crest = y - 8 * depth + sin(i * 0.28 + t * 3) * 3;
      g.fillStyle = "#254e5b";
      g.fillRect(x, crest + 3, 3, 14 * depth + 3);
      g.fillStyle = "#467d83";
      g.fillRect(x, crest - 5 * depth, 3, 12 * depth);
      g.fillStyle = "#83aaa6";
      g.fillRect(x, crest - 7 * depth, 3, 5 * depth);
      if (sin(i * 0.8 + t * 4) > -0.55) {
        g.fillStyle = "#e1e9d8";
        g.fillRect(x, crest - 8 * depth, 3, 2 + 3 * depth);
      }
      if (i % 5 === 0) {
        g.fillStyle = "#b9d1c8";
        g.fillRect(x, crest - 12 - depth * 4, 2, 2);
      }
    }
  }
  const x = run.renderX,
    elapsed = Math.max(0, t - run.impact),
    recoil = Math.max(0, 1 - elapsed / 0.8);
  const y = HULL_Y + sin(t * 3) * 1.5 - recoil * 12 * sin(PI * (1 - recoil));
  g.save();
  g.translate(x, y - 14);
  g.rotate(
    run.velocity * 0.00017 +
      sin(t * 3) * 0.008 +
      sin(elapsed * 18) * recoil * 0.18,
  );
  g.globalAlpha = 0.24;
  dot(g, 0, 0, 49, "#183b43", 66);
  g.globalAlpha = 1;
  const boat = art("neva-cruiser-overhead"),
    width = 100,
    height = (width * boat.height) / boat.width;
  const top = -height * 0.68;
  spray(g, 0, top + height * 0.84, t, 0.9, 115, true);
  g.save();
  g.beginPath();
  g.rect(-width / 2, top, width, height * 0.91);
  g.clip();
  g.drawImage(boat, -width / 2, top, width, height);
  g.restore();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const age = (i / 12 + t * 1.3) % 1;
      g.globalAlpha = (1 - age) * 0.6;
      g.fillStyle = "#d4e4d7";
      g.fillRect(
        side * (width * 0.43 + age * 12),
        top + height * (0.18 + age * 0.64),
        3 + age * 5,
        2,
      );
    }
  }
  g.globalAlpha = 1;
  g.restore();
  if (recoil > 0)
    for (let i = 0; i < 32; i++) {
      const k = 1 - recoil,
        lift = 45 + 24 * sin(i * 7);
      dot(
        g,
        x + (i % 2 ? 1 : -1) * (26 + k * (40 + i * 2)),
        y - 4 * lift * k * (1 - k),
        recoil * (2 + (i % 4)),
        i % 3 ? white : "#a1c8ca",
      );
    }
}

const drenched = [
  "Маша: Гриша, это прогулка, а не стиральная машина!",
  "Гриша: Бесплатный аквапарк.",
  "Мама: Кто-нибудь салфетки взял?",
  "Папа: Капитан, у нас пассажиры мокрые!",
  "Гриша: Зато освежились.",
];

export async function waves(): Promise<void> {
  await runScene("waves", "Волновой апокалипсис", async (s) => {
    const { g, show } = surface(s.g);
    const options = { signal: s.signal, capture: true };
    s.canvas.setAttribute(
      "aria-label",
      "Переместите катер влево или вправо, чтобы избежать волн",
    );
    const held = new Set<string>();
    const touch = new Map<number, number>();
    let pointer: number | null = null;
    let playing = false;
    let retry = false;
    const clear = () => {
      held.clear();
      touch.clear();
      pointer = null;
    };
    const keys = ["KeyA", "ArrowLeft", "KeyD", "ArrowRight"];
    window.addEventListener(
      "keydown",
      (e) => {
        if (!playing || !keys.includes(e.code)) return;
        e.preventDefault();
        held.add(e.code);
        pointer = null;
      },
      options,
    );
    window.addEventListener("keyup", (e) => held.delete(e.code), options);
    window.addEventListener("blur", clear, options);
    document.addEventListener("visibilitychange", clear, options);
    s.canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (!playing) return;
        s.canvas.setPointerCapture(e.pointerId);
        pointer = position(s.canvas, e).x;
      },
      options,
    );
    s.canvas.addEventListener(
      "pointermove",
      (e) => {
        if (playing && s.canvas.hasPointerCapture(e.pointerId))
          pointer = position(s.canvas, e).x;
      },
      options,
    );

    const arrows = ["← Влево", "Вправо →"].map((label, i) => {
      const b = s.button(label);
      b.hidden = true;
      b.addEventListener(
        "pointerdown",
        (e) => {
          if (!playing) return;
          b.setPointerCapture(e.pointerId);
          pointer = null;
          touch.set(e.pointerId, i ? 1 : -1);
        },
        options,
      );
      for (const type of [
        "pointerup",
        "pointercancel",
        "lostpointercapture",
      ] as const) {
        b.addEventListener(type, (e) => touch.delete(e.pointerId), options);
      }
      return b;
    });
    let accepted = false;
    const replay = s.button("Повторить", () => {
      retry = true;
    });
    const onward = s.button("Дальше", () => {
      accepted = true;
    });
    replay.hidden = onward.hidden = true;
    window.addEventListener(
      "keydown",
      (e) => {
        if (onward.hidden || e.repeat) return;
        if (e.code === "KeyR") retry = true;
        if (["Enter", "Space", "KeyZ"].includes(e.code)) {
          e.preventDefault();
          if (document.activeElement === replay) retry = true;
          else accepted = true;
        }
      },
      options,
    );

    waveField(g, new WaveRun());
    show();
    s.meter.textContent = "36 секунд  •  Уклоняйтесь от волн";
    s.caption.textContent =
      "Стрелки, A / D или касание воды. Не дайте волне накрыть катер!";
    await s.next("В путь");

    do {
      const run = new WaveRun();
      retry = false;
      clear();
      playing = true;
      arrows.forEach((b) => (b.hidden = false));
      replay.hidden = onward.hidden = true;
      s.caption.textContent = "Маша: Я на всякий случай спрятала телефон.";
      sound("boat");
      await s.animate((dt) => {
        const left = held.has("KeyA") || held.has("ArrowLeft");
        const right = held.has("KeyD") || held.has("ArrowRight");
        const axis =
          Number(right) -
          Number(left) +
          Array.from(touch.values()).reduce((a, b) => a + b, 0);
        const before = run.hits;
        run.advance(dt, axis, pointer);
        if (run.hits !== before) {
          sound("splash");
          s.caption.textContent = drenched[(run.hits - 1) % drenched.length];
          if (run.hits === 1) badge(7);
        }
        const text =
          "Осталось " +
          Math.ceil(DURATION - run.elapsed) +
          " с  •  Пройдено " +
          run.passed +
          "  •  Брызги " +
          run.hits;
        if (s.meter.textContent !== text) s.meter.textContent = text;
        waveField(g, run);
        show();
        return run.finished;
      });
      playing = false;
      arrows.forEach((b) => (b.hidden = true));
      G.vars[3] = run.hits;
      G.vars[4] = run.passed;
      if (!run.hits) badge(6);
      sound("win");
      s.caption.textContent = run.hits
        ? "Папа: К берегу успеем высохнуть!"
        : "Маша: Даже чёлка сухая! Адмирал, снимаю шляпу!";
      replay.hidden = onward.hidden = false;
      await s.animate(() => retry || accepted);
    } while (retry && !accepted);
  });
}

// The motor stays stopped while hands are cleaning it. The metallic blades
// are an illustration, never a face or a rotating obstacle.
function propeller(g: Brush, t: number) {
  const sea = art("gulf");
  g.drawImage(
    sea,
    0,
    sea.height * 0.45,
    sea.width,
    sea.height * 0.55,
    0,
    0,
    WIDTH,
    HEIGHT,
  );
  g.fillStyle = "#143e49bb";
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 14; i++) {
    const x = 36 + ((i * 137) % 650) + 5 * sin(t + i);
    const y = (400 + i * 41 - t * (8 + (i % 4))) % 400;
    g.strokeStyle = "#8eafa77a";
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(x, y, 2 + (i % 3), 3 + (i % 3), 0, 0, 2 * PI);
    g.stroke();
  }
  g.drawImage(art("propeller"), 222, 14, 276, 322);
}

function drawFrond(
  g: Brush,
  f: Frond,
  t: number,
  picked: boolean,
  offset: Point = { x: 0, y: 0 },
  loosen = 0,
) {
  const plant = art("kelp" + (f.id % 3));
  const points = f.path.map((p, index) => {
    const u = index / (f.path.length - 1);
    const follow = loosen + (1 - loosen) * u * u;
    return {
      x: p.x + offset.x * follow,
      y: p.y + offset.y * follow + sin(t * 1.7 + index * 0.3 + f.id) * 1.5 * u,
    };
  });
  g.strokeStyle = picked ? "#d8c68a" : "#344939";
  g.lineWidth = picked ? 5 : 2;
  g.beginPath();
  points.forEach((p) => g.lineTo(p.x, p.y));
  g.stroke();
  // Texture strips follow the actual sampled winding. Each frond retains its
  // tapered leaves and torn edges rather than becoming a string of beads.
  for (let j = 0; j < points.length - 1; j++) {
    const p = points[j],
      q = points[j + 1];
    const slice = plant.height / (points.length - 1);
    const width = 38 + (f.id % 3) * 9;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(Math.atan2(q.y - p.y, q.x - p.x) - PI / 2);
    g.drawImage(
      plant,
      0,
      j * slice,
      plant.width,
      slice,
      -width / 2,
      -1,
      width,
      Math.hypot(q.x - p.x, q.y - p.y) + 2,
    );
    g.restore();
  }
}

// A small pixel hand is drawn in the same logical coordinates as the plants.
function drawHand(g: Brush, p: Point, gripping: boolean) {
  g.save();
  g.translate(Math.round(p.x), Math.round(p.y));
  g.scale(2, 2);
  const outline = gripping
    ? [
        [-5, 0],
        [-5, -5],
        [-3, -7],
        [3, -7],
        [6, -4],
        [6, 2],
        [3, 5],
        [3, 9],
        [-3, 9],
        [-3, 4],
        [-7, 1],
        [-7, -2],
        [-5, -3],
      ]
    : [
        [-5, 1],
        [-5, -5],
        [-3, -5],
        [-3, -11],
        [0, -11],
        [0, -5],
        [2, -7],
        [4, -6],
        [4, -4],
        [6, -5],
        [8, -3],
        [7, 2],
        [3, 6],
        [3, 10],
        [-3, 10],
        [-3, 5],
        [-8, 1],
        [-9, -2],
        [-7, -3],
      ];
  g.beginPath();
  outline.forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  g.fillStyle = "#e9ab79";
  g.strokeStyle = "#614337";
  g.lineWidth = 1.5;
  g.fill();
  g.stroke();
  g.fillStyle = "#f8c99a";
  g.fillRect(-2, gripping ? -5 : -9, 2, gripping ? 4 : 7);
  g.fillStyle = "#c17c58";
  g.fillRect(-2, 4, 5, 2);
  g.restore();
}

const layerRemarks = [
  "Гриша: Тут целый салат намотался.",
  "Маша: Может, в ресторан его сдадим?",
  "Папа: Главное, чтобы мы сегодня домой вернулись.",
];

export async function weeds(): Promise<void> {
  await runScene("weeds", "Водорослевый кризис", async (s) => {
    const { g, show } = surface(s.g);
    s.canvas.style.cursor = "none";
    const options = { signal: s.signal, capture: true };
    let layer = 0;
    const layers = [0, 1, 2].map(strands);
    let fronds = layers[layer];
    let collected = 0;
    let selected = fronds.length - 1;
    s.canvas.setAttribute(
      "aria-label",
      "Захватите водоросль, потяните от центра и удерживайте натяжение. Или удерживайте Снять / пробел.",
    );
    let cursor: Point | null = null;
    let drag: { id: number; origin: Point; current: Point } | null = null;
    let pull = new WeedPull();
    let assisted = false;
    let time = 0;
    let lastPick = -1;
    const faded: { frond: Frond; until: number }[] = [];
    const caption = () => {
      s.caption.textContent =
        layerRemarks[layer] + " Тяните от винта и удерживайте натяжение.";
    };
    const progress = () => {
      const percent = Math.floor(((collected + pull.progress) / 21) * 100);
      s.meter.textContent = `Очищено ${percent}%  •  Осталось ${21 - collected}  •  ${Math.floor(time)} с`;
    };
    caption();
    progress();
    const extract = () => {
      if (!fronds.length) return;
      const [frond] = fronds.splice(selected, 1);
      faded.push({ frond, until: time + 0.4 });
      drag = null;
      // Keep pulling until keyup or pointer release.
      pull = new WeedPull();
      selected = fronds.length - 1;
      lastPick = time;
      collected++;
      progress();
      sound("pop");
      if (collected === 21) badge(11);
    };
    const choose = (dir: number) => {
      if (!drag && fronds.length) {
        selected = (selected + dir + fronds.length) % fronds.length;
        pull = new WeedPull();
      }
    };
    s.button("←", () => choose(-1));
    const remove = s.button("Снять");
    remove.title = "Удерживайте, чтобы плавно стянуть выбранную водоросль";
    remove.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        remove.setPointerCapture(e.pointerId);
        assisted = true;
      },
      options,
    );
    for (const event of [
      "pointerup",
      "pointercancel",
      "lostpointercapture",
    ] as const)
      remove.addEventListener(
        event,
        () => {
          assisted = false;
        },
        options,
      );
    s.button("→", () => choose(1));
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.repeat || !fronds.length) return;
        if (["KeyZ", "Enter", "Space"].includes(e.code)) assisted = true;
        else if (e.code === "ArrowLeft") choose(-1);
        else if (e.code === "ArrowRight") choose(1);
        else return;
        e.preventDefault();
      },
      options,
    );
    window.addEventListener(
      "keyup",
      (e) => {
        if (["KeyZ", "Enter", "Space"].includes(e.code)) assisted = false;
      },
      options,
    );
    s.canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (drag || e.button > 0) return;
        e.preventDefault();
        const origin = position(s.canvas, e);
        cursor = origin;
        const target = pickFrond(fronds, origin);
        if (!target) return;
        s.canvas.setPointerCapture(e.pointerId);
        selected = fronds.indexOf(target);
        pull = new WeedPull();
        assisted = false;
        drag = { id: e.pointerId, origin, current: origin };
      },
      options,
    );
    s.canvas.addEventListener(
      "pointermove",
      (e) => {
        cursor = position(s.canvas, e);
        if (drag?.id === e.pointerId) drag.current = cursor;
      },
      options,
    );
    s.canvas.addEventListener(
      "pointerup",
      (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        drag = null;
        pull = new WeedPull();
      },
      options,
    );
    s.canvas.addEventListener(
      "pointerleave",
      () => {
        if (!drag) cursor = null;
      },
      options,
    );
    for (const event of ["pointercancel", "lostpointercapture"] as const) {
      s.canvas.addEventListener(
        event,
        (e) => {
          if (drag?.id === e.pointerId) {
            drag = null;
            pull = new WeedPull();
          }
        },
        options,
      );
    }
    window.addEventListener(
      "blur",
      () => {
        drag = null;
        assisted = false;
        pull = new WeedPull();
      },
      options,
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) {
          drag = null;
          assisted = false;
          pull = new WeedPull();
        }
      },
      options,
    );
    await s.animate((dt, t) => {
      time = t;
      if (fronds.length && (drag || assisted)) {
        const tip = fronds[selected].path.at(-1)!;
        if (
          pull.advance(
            dt,
            fronds[selected].id,
            drag?.origin ?? tip,
            drag?.current ?? tip,
            assisted,
          )
        )
          extract();
      }
      progress();
      const age = t - lastPick;
      propeller(g, t);
      for (let n = 2; n > layer; n--)
        for (const plant of layers[n]) drawFrond(g, plant, t, false);
      if (!fronds.length && age > 0.44 && layer < 2) {
        fronds = layers[++layer];
        selected = fronds.length - 1;
        caption();
        progress();
      }
      for (let i = 0; i < fronds.length; i++) {
        if (drag && i === selected) continue;
        const tip = fronds[i].path.at(-1)!;
        const length = Math.hypot(tip.x - 360, tip.y - 180) || 1;
        const distance = assisted && i === selected ? pull.progress * 110 : 0;
        drawFrond(
          g,
          fronds[i],
          t,
          i === selected,
          {
            x: ((tip.x - 360) / length) * distance,
            y: ((tip.y - 180) / length) * distance,
          },
          pull.progress * 0.75,
        );
      }
      if (drag) {
        drawFrond(
          g,
          fronds[selected],
          t,
          true,
          {
            x: drag.current.x - drag.origin.x,
            y: drag.current.y - drag.origin.y,
          },
          pull.progress * 0.75,
        );
      }
      while (faded.length && faded[0].until < t) faded.shift();
      for (const { frond, until } of faded) {
        const k = (until - t) / 0.4;
        g.save();
        g.globalAlpha = k;
        g.translate(360, 180 - (1 - k) * 96);
        g.scale(k, k);
        g.translate(-360, -180);
        drawFrond(g, frond, t, false);
        g.restore();
      }
      if (cursor) drawHand(g, cursor, Boolean(drag || assisted));
      show();
      return collected === 21 && age > 1.3;
    });
    sound("win");
    s.caption.textContent = "Маша: Теперь винт чистый!";
    s.buttons.replaceChildren();
    await s.next("Дальше");
  });
}
