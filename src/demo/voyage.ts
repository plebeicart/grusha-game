/* Summer on the Neva · RPGAtlas. GPL-3.0-or-later. */
import { art, MAIN_CRUISER, runScene, sound, type Scene } from "./scene.js";
import { wetBoat } from "./boat-water";
import { G } from "../engine/state/game-state.js";

type Paint = CanvasRenderingContext2D;
type Cue = readonly [
  at: number,
  line: string,
  effect?: Parameters<typeof sound>[0],
];
const { sin, round } = Math;
const ink = "#20354a";
const foam = "#fff4d2";
const waterline = 148;

function ease(x: number) {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
}

// Cues fire once, even if a slow frame crosses a cue boundary.
async function play(
  s: Scene,
  duration: number,
  script: Cue[],
  paint: (g: Paint, t: number) => void,
  interactive = false,
) {
  if (interactive) {
    let clock = 0;
    let advance = false;
    const next = s.button("Дальше", () => {
      advance = true;
    });
    const key = (e: KeyboardEvent) => {
      if (e.code === "Enter" && !e.repeat) {
        e.preventDefault();
        advance = true;
      }
    };
    window.addEventListener("keydown", key, {
      capture: true,
      signal: s.signal,
    });
    for (const [index, [, line, effect]] of script.entries()) {
      advance = false;
      s.caption.textContent = line;
      if (effect) sound(effect);
      await s.animate((dt, elapsed) => {
        clock += dt;
        paint(s.g, clock);
        const hold = (script[index + 1]?.[0] ?? duration) - script[index][0];
        return advance && elapsed >= hold;
      });
    }
    window.removeEventListener("keydown", key, { capture: true });
    next.remove();
    return;
  }
  let index = 0;
  await s.animate((_dt, elapsed) => {
    const t = Math.min(duration, elapsed);
    while (index < script.length && t >= script[index][0]) {
      const [, line, effect] = script[index++];
      s.caption.textContent = line;
      if (effect) sound(effect);
    }
    paint(s.g, t);
    return t >= duration;
  });
}

function person(
  g: Paint,
  who: string,
  x: number,
  feet: number,
  direction = 0,
  frame = 4,
  size = 56,
) {
  g.drawImage(
    art(who),
    (art(who).width / 9) * frame,
    (art(who).height / 4) * direction,
    art(who).width / 9,
    art(who).height / 4,
    round(x - size / 2),
    round(feet - size),
    size,
    size,
  );
}

function gull(g: Paint, x: number, y: number, t: number, size: number) {
  const wing = round(5 * sin(t * 9));
  g.save();
  g.translate(round(x), round(y));
  g.scale(size, size);
  g.fillStyle = ink;
  g.fillRect(-6, 0, 11, 3);
  g.fillStyle = "#fffef3";
  g.fillRect(-6, -1, 11, 3);
  g.fillRect(2, -3, 4, 4);
  for (const dir of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const py = round((wing * k) / 4) - (k > 1 ? 2 : 1);
      g.fillStyle = k === 4 ? ink : "#fffef3";
      g.fillRect(dir * k * 2 - 1, py, 3, 3);
    }
  }
  g.fillStyle = ink;
  g.fillRect(4, -2, 1, 1);
  g.fillRect(-7, 0, 2, 1);
  g.fillStyle = "#f69026";
  g.fillRect(6, -1, 3, 2);
  g.restore();
}

// Bank and its rippled reflection move together. The near water and birds
// have independent speeds so the city still feels deep on the small canvas.
function bankStrip(
  g: Paint,
  bank: HTMLImageElement | HTMLCanvasElement,
  sy: number,
  sh: number,
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
) {
  g.save();
  if (Math.abs(tile) % 2) {
    g.translate(x + w, y);
    g.scale(-1, 1);
    g.drawImage(bank, 0, sy, bank.width, sh, 0, 0, w, h);
  } else g.drawImage(bank, 0, sy, bank.width, sh, x, y, w, h);
  g.restore();
}

function river(g: Paint, t: number, scroll: number) {
  const bank = art("panorama");
  const width = bank.width / 2;
  const offset = ((round(scroll) % width) + width) % width;
  for (let x = -offset; x < 720; x += width) {
    bankStrip(
      g,
      bank,
      0,
      492,
      x,
      0,
      width,
      waterline,
      Math.floor(scroll / width) + Math.round((x + offset) / width),
    );
  }
  for (let y = waterline; y < 360; y += 4) {
    const depth = (y - waterline) / (360 - waterline);
    const shift = round(
      8 * sin(39 * depth + t * 2.4) + 4 * sin(92 * depth - t * 3.2),
    );
    const dx = (((offset + shift) % width) + width) % width;
    const sy = 492 + Math.min(80, round(80 * Math.sqrt(depth)));
    for (let x = -dx; x < 720; x += width) {
      bankStrip(
        g,
        bank,
        sy,
        4,
        x,
        y,
        width,
        4,
        Math.floor((scroll + shift) / width) + Math.round((x + dx) / width),
      );
    }
  }
  g.fillStyle = "#fa95412b";
  g.fillRect(0, 0, 720, waterline);
  g.fillStyle = "#21375b52";
  g.fillRect(0, waterline, 720, 360 - waterline);
  for (let i = 0; i < 138; i++) {
    const d = ((i * 43) % 139) / 139;
    const x = 498 + sin(i * 17 + t * 1.6) * (12 + 95 * d);
    g.fillStyle = sin(i + t * 3) > 0.5 ? "#fff1c597" : "#ffc37250";
    g.fillRect(round(x), round(149 + d * 207), round(3 + d * 22), 2);
  }
  for (let i = 0; i < 80; i++) {
    const depth = ((i * 43) % 106) / 106;
    const phase = sin(t * 3.2 + i * 7);
    const x = (((i * 131 - scroll * (1 + depth) - t * 6) % 740) + 740) % 740;
    g.fillStyle = phase > 0.72 ? "#fff3c9" : "#b0c2ba";
    g.fillRect(
      round(x) - 16,
      round(152 + depth * 200 + phase * 3),
      round(7 + phase * 5),
      2,
    );
  }
  for (let i = 0; i < 3; i++) {
    gull(
      g,
      ((t * 35 + 42 * i + 25) % 780) - 20,
      32 + 11 * sin(t + i) + 7 * i,
      t + i,
      1,
    );
  }
}

const woodenSeats = [
  [0.61, 0.53],
  [0.43, 0.64],
  [0.24, 0.73],
];
function seatedPassengers(crew: readonly string[]) {
  return (g: Paint, w: number, h: number) => {
    crew.forEach((who, i) => {
      const [x, y] = woodenSeats[i];
      const sprite = art(who);
      const fw = sprite.width / 9;
      const fh = sprite.height / 4;
      const size = w * 0.27;
      const top = who === "friend" || who === "guest" ? 0.06 : 0.26;
      // The side pose starts below the source sheet's top padding.
      // The gunwale covers the bottom of the seat.
      g.drawImage(
        sprite,
        fw * 8,
        fh * (2 + top),
        fw,
        fh * (1 - top),
        x * w - size / 2,
        y * h - size * (1 - top),
        size,
        size * (1 - top),
      );
    });
  };
}
const tourCrew = seatedPassengers(["guide", "student", "local"]);
const friendsCrew = seatedPassengers(["friend", "guest"]);
const rearSeats = [
  {
    who: "grisha",
    x: 0.183,
    y: 0.598,
    pose: [169, 181, 157, 201],
  },
  {
    who: "masha",
    x: 0.255,
    y: 0.714,
    pose: [246, 263, 168, 209],
  },
] as const;
const rearPassengerSize = (w: number) => w * 0.17;
function rearPassenger(
  g: Paint,
  seat: (typeof rearSeats)[number],
  w: number,
  h: number,
) {
  // The inside seam of the bench backrest runs from (169,270) to
  // (311,450) in the source artwork. Only clip once the rider sits down.
  g.save();
  g.scale(w / 1280, h / 640);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(1280, 0);
  g.lineTo(1280, 640);
  g.lineTo(461, 640);
  g.lineTo(169, 270);
  g.lineTo(0, 270);
  g.closePath();
  g.clip();
  const [x, y, width, height] = seat.pose;
  g.drawImage(art("neva-seated-" + seat.who), x, y, width, height);
  g.restore();
}
function familyPassengers(g: Paint, w: number, h: number) {
  for (const seat of rearSeats) rearPassenger(g, seat, w, h);
}

function launch(
  g: Paint,
  name: string,
  x: number,
  y: number,
  scale: number,
  t: number,
  speed = 0,
  passengers?: ReturnType<typeof seatedPassengers>,
) {
  const hull = art(name);
  const h = (200 * hull.height) / hull.width;
  g.save();
  g.translate(
    round(x),
    round(
      Math.max(y, waterline + h * 0.8 * Math.abs(scale) + 5) +
        1.5 * sin(3 * t + x * 0.01),
    ),
  );
  g.scale(scale, Math.abs(scale));
  wetBoat(g, name, -100, -h * 0.8, 200, h, t, speed, passengers);
  g.restore();
}

function granite(
  g: Paint,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  g.save();
  g.beginPath();
  g.rect(x, y, width, height);
  g.clip();
  const stones = ["#a49d92", "#b3aca0", "#c2b9a7", "#928e85"];
  for (let j = 0; j < height; j += 16) {
    for (let i = j % 32 ? -34 : 0; i < width; i += 68) {
      g.fillStyle = "#777b77";
      g.fillRect(x + i, y + j, 68, 16);
      g.fillStyle = stones[Math.abs(i / 34 + j / 16) % stones.length];
      g.fillRect(x + i, y + j, 66, 14);
      g.fillStyle = "#cbc6b5";
      g.fillRect(x + i + 3, y + j, 26, 2);
    }
  }
  g.restore();
}

function lamp(g: Paint, x: number, y: number) {
  g.save();
  g.translate(x, y);
  g.fillStyle = ink;
  g.fillRect(-10, -10, 20, 10);
  g.fillRect(-6, -18, 12, 10);
  g.fillRect(-3, -95, 6, 80);
  g.fillRect(-11, -109, 22, 26);
  for (let i = 0; i < 8; i++) g.fillRect(-i * 2, -125 + i * 2, i * 4 + 2, 2);
  g.fillStyle = foam;
  g.fillRect(-8, -107, 6, 20);
  g.fillRect(2, -107, 6, 20);
  g.fillStyle = "#efb948";
  g.fillRect(-6, -81, 12, 4);
  g.fillRect(-2, -130, 4, 6);
  g.restore();
}

const streetJokes = {
  boat: "Маша: У этого катера экскурсия. А у нас пока вид на экскурсию.",
  gull: "Прохожий: Гражданка чайка, у вас свой обед!",
  photo: "Турист: Чуть левее… Фонарь, пожалуйста, не двигайтесь!",
  route: "Прохожий: До Невского далеко? Гриша: Вот туда… Или туда.",
};

export async function fleet() {
  await runScene("fleet", "Ожидание флота", async (s) => {
    const order = Object.keys(streetJokes) as (keyof typeof streetJokes)[];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const cues: Cue[] = [];
    for (const [i, event] of order.entries()) {
      const at = i * 3.4;
      cues.push([
        at,
        streetJokes[event],
        event === "boat" ? "boat" : undefined,
      ]);
      if (event === "gull") cues.push([at + 1.4, streetJokes.gull, "gull"]);
      if (event === "photo") cues.push([at + 1.6, streetJokes.photo, "pop"]);
      if (event === "route")
        cues.push([at + 1.95, "Маша: Отлично. Теперь нас трое."]);
    }
    cues.push(
      [13.6, "Маша: Гриша, вон они! Смотри, сразу два катера!", "boat"],
      [16.5, "Папа: Экипаж, привет! Наш катер с синим бортом!", "splash"],
    );
    await play(s, 19.5, cues, (g, t) => {
      river(g, t, 80);
      const event = order[Math.floor(t / 3.4)];
      const localTime = t % 3.4;
      const progress = localTime / 3.4;
      const action = sin(progress * Math.PI);
      if (event === "boat") {
        const x = -135 + 990 * progress;
        const across = ease((x - 250) / 115);
        launch(
          g,
          "boat3",
          x,
          203 + 22 * across,
          0.68 + 0.34 * across,
          t,
          1,
          tourCrew,
        );
      }
      if (t >= 13.6) {
        // The excursion has cleared the river. Give each arriving boat
        // its own berth. The sailor and tender first appear on map 2.
        const arrival = (t - 13.6) / 5.15;
        const friends = ease(arrival);
        const parents = Math.sin(Math.PI * 0.5 * Math.min(1, arrival));
        const familyX = -120 + 460 * parents;
        const berth = ease(arrival);
        launch(
          g,
          "boat1",
          831 - 256 * friends,
          190 + 45 * friends,
          -(0.46 + 0.52 * friends),
          t,
          1 - friends,
          friendsCrew,
        );
        launch(
          g,
          MAIN_CRUISER,
          familyX,
          193 + 65 * berth,
          0.62 + 0.52 * berth,
          t,
          1 - parents,
        );
      }
      granite(g, 0, 273, 720, 87);
      g.fillStyle = ink;
      g.fillRect(0, 251, 720, 4);
      for (let i = 0; i < 720; i += 32) g.fillRect(i, 252, 5, 23);
      lamp(g, 45, 312);
      person(g, "tourist", 208, 322, 1, event === "photo" ? 7 : 4, 68);
      if (event === "photo" && localTime >= 1.6 && localTime < 1.85) {
        g.fillStyle = "#fff6be";
        g.fillRect(158, 287, 60, 6);
        g.fillRect(185, 263, 6, 53);
      }
      const route = event === "route";
      if (route) {
        const approach = ease(progress * 3.5) - ease(progress * 3.5 - 2.5);
        person(
          g,
          "local",
          -30 + 295 * approach,
          337,
          progress < 0.7 ? 2 : 1,
          approach === 1 ? 4 : Math.floor(t * 10) % 4,
          62,
        );
      }
      person(
        g,
        "grisha",
        330,
        330,
        route ? (progress < 0.48 ? 1 : 2) : t > 13.6 ? 3 : 0,
        route ? 7 : 4,
        68,
      );
      person(
        g,
        "masha",
        396,
        331,
        route ? 1 : t > 13.6 ? 3 : 0,
        route && progress > 0.6 ? 7 : 4,
        68,
      );
      person(g, "barista", 585, 330, 1, 7, 64);
      const bun = event === "gull" ? round(16 * action) : 0;
      g.fillStyle = "#ae5729";
      g.fillRect(548, 292 + bun, 24, 11);
      g.fillStyle = "#ffd263";
      g.fillRect(551, 289 + bun, 18, 9);
      if (event === "gull")
        gull(g, 300 + 466 * progress, 74 + 212 * action, t * 1.9, 3);
    });
  });
}

// Board directly from the pier. Both children use the same scale from the
// approach to the bench, and their seated positions move in boat-local space.
export async function board() {
  await runScene("board", "Посадка у причала", async (s) => {
    await play(
      s,
      13,
      [
        [0, "Маша: Вот и причал. Катер уже ждёт."],
        [1.4, "Моряк: Маша, давай руку. Сначала ты."],
        [5, "Моряк: Теперь ты, Гриша. Держу!"],
        [8.8, "Папа: Садитесь сзади, места хватит!"],
        [11, "Гриша: Все на борту! Отдаём швартовы!", "boat"],
      ],
      (g, t) => {
        river(g, t, 172);
        launch(g, "boat1", 101, 236, -0.83, t);
        granite(g, -28, 240, 280, 120);
        const moving = ease((t - 11) / 2);
        const x = 208 + 202 * moving;
        const y = 131 + 1.4 * sin(t * 2.4);
        const width = 450;
        const hull = art(MAIN_CRUISER);
        const height = (width * hull.height) / hull.width;
        const children = rearSeats.map((seat) => {
          const { who, x: seatX, y: seatY } = seat;
          const start = who === "masha" ? 0.2 : 4.5;
          const from = who === "masha" ? 133 : 86;
          const age = t - start;
          const approach = ease(age / 1.6);
          const step = ease((age - 1.6) / 1);
          const walk = ease((age - 2.6) / 1.15);
          const onBoard = age >= 1.85;
          const seated = age >= 3.85;
          const walking = age > 0 && age < 3.75;
          const entryX = 0.157 * width;
          const entryY = 0.51 * height;
          const px = seated
            ? x + seatX * width
            : from +
              (248 - from) * approach +
              (x + entryX - 248) * step +
              (seatX * width - entryX) * walk;
          const py = seated
            ? y + seatY * height
            : 268 +
              (y + entryY - 268) * step +
              (seatY * height - entryY) * walk -
              7 * sin(Math.PI * step);
          const frame = walking ? Math.floor(t * 10) % 4 : 4;
          return { seat, who, px, py, frame, seated, onBoard };
        });
        wetBoat(g, MAIN_CRUISER, x, y, width, height, t, moving, (brush) => {
          for (const child of children) {
            if (child.seated) rearPassenger(brush, child.seat, width, height);
            else if (child.onBoard)
              person(
                brush,
                child.who,
                child.px - x,
                child.py - y,
                2,
                child.frame,
                rearPassengerSize(width),
              );
          }
        });
        const help = (start: number) =>
          ease((t - start) / 0.25) - ease((t - start - 1) / 0.4);
        const reach = help(1.22) + help(5.52);
        // The right-facing sailor's boots are below the 96px row boundary.
        // Keep the forearm anchored to this frame's wrist throughout the step.
        const sailor = art("sailor");
        g.drawImage(sailor, 408, 216, 48, 68, 186, 193, 42, 60);
        g.drawImage(sailor, 408, 293, 48, 15, 186, 252, 42, 13);
        if (reach > 0) {
          g.save();
          g.strokeStyle = "#b98364";
          g.lineWidth = 6;
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(215, 241);
          g.lineTo(215 + 17 * reach, 241 - 6 * reach);
          g.stroke();
          g.strokeStyle = "#efba91";
          g.lineWidth = 4;
          g.stroke();
          g.restore();
        }
        for (const child of children)
          if (!child.onBoard)
            person(
              g,
              child.who,
              child.px,
              child.py,
              2,
              child.frame,
              rearPassengerSize(width),
            );
      },
    );
  });
}

// Looking aft from the cockpit. Project both foam ridges from one horizon.
function sternView(g: Paint, t: number) {
  const bob = round(2 * sin(t * 3));
  g.save();
  g.translate(0, bob - 2);
  g.scale(1, 1.012);
  const zoom = 2.26 - 0.26 * ease(t / 2.8);
  g.save();
  g.translate(354, waterline);
  g.scale(zoom, 1 + (zoom - 1) * 0.63);
  g.translate(-354, -waterline);
  river(g, t, 374 + 3 * sin(t));
  g.restore();
  for (let i = 0; i < 580; i++) {
    const u = (i * 0.618034 + t * 0.46) % 1;
    const depth = u * u;
    const side = i % 2 ? 1 : -1;
    const spread = sin(i * 53) * 0.21;
    const x =
      354 +
      side * (4 + depth * (171 + spread * 260)) +
      depth * 12 * sin(t * 2 - u * 4);
    const y = 149 + depth * 224;
    g.fillStyle = i % 4 < 2 ? "#f9f5dcba" : "#bccfdab0";
    g.fillRect(round(x), round(y), round(2 + depth * 14), round(1 + depth * 4));
  }
  g.restore();
  // Frame the aft view with the supplied blue-and-white rail, reflected
  // for the opposite side and turned inward in the perspective.
  const rail = art("neva-cruiser-aft-rail");
  for (const side of [0, 1]) {
    g.save();
    if (side) {
      g.translate(720, 0);
      g.scale(-1, 1);
    }
    g.translate(163, bob * 0.5);
    g.scale(-1, 1);
    g.drawImage(rail, 0, 251, 325, 142);
    g.restore();
  }
}

function travelling(
  g: Paint,
  t: number,
  distance: number,
  speed: number,
  tilt = 0,
) {
  river(g, t, distance);
  launch(
    g,
    "boat1",
    629 + sin(t * 0.6) * 8,
    210,
    0.84,
    t,
    speed * 0.85,
    friendsCrew,
  );
  g.save();
  g.translate(279 + 13 * sin(t * 0.55), 315 + 1.5 * sin(t * 2.5));
  g.rotate(tilt + 0.005 * sin(t * 2));
  wetBoat(
    g,
    MAIN_CRUISER,
    -199,
    -159,
    398,
    (398 * art(MAIN_CRUISER).height) / art(MAIN_CRUISER).width,
    t,
    speed,
    familyPassengers,
  );
  g.restore();
}

// The shoal follows the shoreline before curving back toward open water.
// Route distance and the camera use the same world coordinates in both scenes.
function gulf(g: Paint, t: number, d: number, cruiseDistance = 0) {
  const bank = art("gulf");
  const camera = Math.abs(d - 900) * 0.62;
  const pan = round(camera * 0.075);
  // Horizon at y=138. The far skyline lags behind the surface.
  g.drawImage(bank, -pan, 0, 764, 382);
  for (let y = 142; y < 360; y += 2) {
    const depth = (y - 142) / 218;
    const drift = round(
      depth * (4 * sin(y * 1.7 + t * 2) + 7 * sin(y * 0.13 + t)),
    );
    g.drawImage(
      bank,
      0,
      (y * bank.height) / 382,
      bank.width,
      (2 * bank.height) / 382,
      -pan - 8 + drift,
      y,
      780,
      2,
    );
  }
  g.fillStyle = "#ffae6e32";
  g.fillRect(0, 0, 720, 142);
  g.fillStyle = "#2c34445c";
  g.fillRect(0, 142, 720, 218);
  for (let i = 0; i < 320; i++) {
    const y = 144 + ((i * 83) % 216);
    const offset = (((camera + cruiseDistance) * (y - 120)) / 240) % 760;
    const x = ((2500 + i * 317 - offset) % 760) - 20;
    g.fillStyle = sin(i * 14 + t * 3) > 0.72 ? "#faffff99" : "#87c8cc55";
    g.fillRect(round(x), y, 2 + (i % 10), 1 + (i % 2));
  }
  const cx = 187 - camera - cruiseDistance;
  if (cx > -260 && cx < 980) {
    g.save();
    g.translate(round(cx), 245);
    g.scale(1, 0.34);
    for (let r = 255; r > 15; r -= 10) {
      g.fillStyle = r > 160 ? "#5fc9ae12" : "#b9cc5e16";
      g.beginPath();
      g.ellipse(0, 0, r, r, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    for (let i = 0; i < 210; i++) {
      const r = 205 * Math.sqrt(i / 210);
      const x = cx + r * Math.cos(i * 2.4);
      const y = 240 + r * 0.31 * sin(i * 2.4);
      g.globalAlpha = 0.35 + (i % 5) * 0.09;
      g.drawImage(
        art("kelp" + (i % 3)),
        round(x + sin(i + t) * 2),
        round(y),
        9 + (i % 9),
        8 + (i % 17),
      );
    }
    g.globalAlpha = 1;
  }
}

// East entrance, sweep south of the pier, northwest into the shoal.
// The return leg bows south into deep water before heading east.
function passage(
  g: Paint,
  t: number,
  u: number,
  outbound: boolean,
  speed: number,
) {
  const d = 900 + (outbound ? 590 : -900) * (outbound ? u : 1 - u);
  gulf(g, t, d);
  const phase = Math.PI * u;
  const x = outbound ? 150 + 470 * u * u * (2 - u) : 740 - 590 * u;
  // Keep the near hull in the lower lane until it clears the escort.
  const approach = (v: number) =>
    319 + 13 * sin(Math.PI * v) - 84 * ease((v - 0.44) / 0.56);
  const y = outbound ? 235 + 85 * sin(phase * 0.66) : approach(u);
  const slope = outbound
    ? 0.46 * Math.cos(phase * 0.66)
    : (approach(u - 0.001) - approach(u + 0.001)) / 1.18;
  for (const friend of [true, false]) {
    const name = friend ? "boat1" : MAIN_CRUISER;
    const w = friend ? 149 : 224;
    const h = (w * art(name).height) / art(name).width;
    g.save();
    const escortX = outbound ? 448 + 231 * u * u : 632 - 72 * u - 112 * u * u;
    g.translate(
      friend ? escortX : x,
      (friend ? 199 + (outbound ? 8 * u : 4 * sin(2 * phase)) : y) +
        1.2 * sin(2 * t + Number(friend)),
    );
    g.scale(outbound ? 1 : -1, 1);
    g.rotate(
      0.2 +
        (friend ? 0.06 * sin(phase * 2) : (outbound ? slope : -slope) * 0.55),
    );
    // Two widening lines of foam dissipate as the engines slow.
    if (speed > 0) {
      g.fillStyle = "#d6ffff";
      for (let j = 0; j < 52; j++) {
        const age = (j / 52 + t * 1.1) % 1;
        g.globalAlpha = speed * (1 - age) * 0.78;
        const dx = -w * (0.44 + age * 0.84 * speed);
        const spread = w * (0.025 + age * 0.095);
        for (const side of [-1, 1])
          g.fillRect(
            round(dx),
            round(spread * side + sin(j * 3.1 + t * 4) * 3),
            3 + (j % 9),
            1 + (j % 2),
          );
      }
      g.globalAlpha = 1;
    }
    wetBoat(
      g,
      name,
      -w / 2,
      -0.78 * h,
      w,
      h,
      t,
      speed,
      friend ? friendsCrew : familyPassengers,
    );
    g.restore();
  }
}

let deckFrame: HTMLCanvasElement | undefined;
function dissolve(g: Paint, t: number, stopped: boolean, amount: number) {
  if (amount <= 0) return;
  g.save();
  if (!deckFrame) {
    const frame = document.createElement("canvas");
    frame.width = 768;
    frame.height = 576;
    deckFrame = frame;
    frame.getContext("2d")!.imageSmoothingEnabled = false;
  }
  paintDeck(deckFrame.getContext("2d")!, t, stopped);
  g.globalAlpha = ease(amount);
  g.drawImage(deckFrame, 0, 0, 720, 360);
  g.restore();
}

export const deckSeats: {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}[] = [];
export function paintDeck(g: Paint, t: number, bayStop?: boolean) {
  const stopped = bayStop ?? G.quests[6]?.status === "active";
  const bay =
    bayStop !== undefined || stopped || G.quests[6]?.status === "completed";
  const speed = stopped ? 0 : 0.45;
  g.save();
  g.scale(768 / 720, 576 / 360);
  if (bay) {
    gulf(g, t, stopped ? 900 : 1490, stopped ? 0 : 100 + t * 85);
  } else {
    river(g, t, 70 * t);
  }
  g.restore();
  const ships = [
    {
      name: "boat1",
      passengers: friendsCrew,
      x: 539 + (stopped ? 0 : 7 * sin(t * 0.6)),
      y: (bay ? 239 : 249) + 1.5 * sin(t * 2),
      w: 220,
      seats: [
        [3, woodenSeats[0][0], 0.07],
        [4, woodenSeats[1][0], 0.18],
      ],
    },
    {
      name: MAIN_CRUISER,
      passengers: familyPassengers,
      x: bay ? 39 : 30 + 8 * sin(t * 0.55),
      y: (bay ? 306 : 325) + 2 * sin(t * 2.5),
      w: bay ? 482 : 485,
      seats: [
        [1, 0.506, 0.277],
        [2, 0.598, 0.465],
      ],
    },
  ];
  deckSeats.length = 0;
  for (const ship of ships) {
    const im = art(ship.name),
      h = (ship.w * im.height) / im.width;
    g.save();
    if (stopped) {
      g.translate(2 * ship.x + ship.w, 0);
      g.scale(-1, 1);
    }
    wetBoat(g, ship.name, ship.x, ship.y, ship.w, h, t, speed, ship.passengers);
    g.restore();
    for (const [id, u, v] of ship.seats)
      deckSeats.push({
        id,
        x: ship.x + ship.w * (stopped ? 1 - u : u),
        y: ship.y + h * v,
        w: id < 3 ? 60 : 55,
        h: id < 3 ? 94 : 70,
      });
  }
}

// A close cast-iron arch slides past much faster than the opposite bank.
// Its stone footings only cross the very edge of the frame for a moment.
function passUnderBridge(g: Paint, t: number) {
  const center = round(360 - (t - 7.35) * 389);
  if (center < -565 || center > 1285) return;
  g.save();
  g.translate(center, 0);
  g.fillStyle = "rgba(25, 56, 83, 0.21)";
  g.fillRect(-520, 0, 1040, 360);
  for (let x = -490; x < 490; x += 10) {
    const height = 22 + round(124 * (x / 490) ** 4);
    g.fillStyle = ink;
    g.fillRect(x, 0, 10, height);
    g.fillStyle = "#2c6265";
    g.fillRect(x, 0, 10, height - 7);
    g.fillStyle = "#579079";
    g.fillRect(x, height - 15, 10, 4);
    if (x % 30 === 0) {
      g.fillStyle = "#ba9d5d";
      g.fillRect(x, height - 12, 4, 4);
    }
  }
  for (const x of [-546, 478]) {
    g.fillStyle = "#95756a";
    g.fillRect(x, 0, 68, 360);
    for (let j = 0; j < 360; j += 31) {
      g.fillStyle = "#705b59";
      g.fillRect(x + 2, j, 64, 28);
      g.fillStyle = "#80675e";
      g.fillRect(x + 6, j + 4, 60, 24);
    }
    g.fillStyle = "#3e454b";
    g.fillRect(x - 9, 124, 86, 20);
    g.fillRect(x - 9, 316, 86, 44);
    g.fillStyle = "#b59882";
    g.fillRect(x - 9, 124, 86, 5);
    g.fillRect(x - 9, 316, 86, 6);
  }
  g.restore();
}

export async function cruise() {
  await runScene("cruise", "Капитан Гриша", async (s) => {
    await play(
      s,
      11,
      [
        [0, "Папа: На Мойке сегодня солнечная дорожка до самой Невы!", "boat"],
        [2.8, "Друг Вити: Улыбнитесь! Сейчас вас сниму на фоне моста."],
        [5.4, "Мама: А где же мы на фотографии?", "gull"],
        [8.1, "Витя: Вон там, за чайкой. Видите четыре макушки?", "splash"],
      ],
      (g, t) => {
        if (t < 2.8) {
          sternView(g, t);
          return;
        }
        travelling(g, t, 70 * t, 1);
        const flight = (t - 3) / 3;
        if (flight >= 0 && flight < 1) {
          gull(g, 830 * flight - 55, 82 + 140 * sin(Math.PI * flight), t, 6);
        }
        passUnderBridge(g, t);
      },
      true,
    );
  });
}

export async function stop() {
  await runScene("stop", "Приплыли", async (s) => {
    await play(
      s,
      10,
      [
        [0, "Папа: Я снова за рулём. Видите шпиль Лахта Центра?", "boat"],
        [3, "Маша: А вода впереди совсем зелёная!"],
        [6, "Папа: Мелко! Глушу мотор."],
        [8, "Гриша: На винт намоталась трава!", "buzz"],
      ],
      (g, t) => {
        const u = Math.min(1, t / 8);
        passage(
          g,
          t,
          u * (1.25 - 0.25 * u) + 0.75 * u * u * (1 - u),
          false,
          1 - ease((u - 0.66) / 0.34),
        );
        dissolve(g, t, true, t - 9);
      },
      true,
    );
  });
}

export async function resume() {
  await runScene("resume", "Снова на ходу", async (s) => {
    await play(
      s,
      6,
      [
        [0, "Папа: Винт свободен. Выходим на глубину!", "boat"],
        [3, "Маша: Смотрите, за кормой снова пенная дорожка!", "splash"],
      ],
      (g, t) => {
        const u = Math.max(0, (t - 0.6) / 5.4);
        passage(g, t, u, true, ease(u * 4));
        dissolve(g, t, true, 1 - t / 0.6);
        dissolve(g, t, false, t - 5);
      },
      false,
    );
  });
}
