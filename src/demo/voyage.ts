/* Summer on the Neva · RPGAtlas. GPL-3.0-or-later. */
import { art, runScene, sound, type Scene } from "./scene.js";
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

// Integral of the eased throttle. The shore neither jumps nor changes speed
// abruptly at the beginning or end of a stop.
function ramp(t: number, duration: number) {
  const u = Math.min(1, Math.max(0, t / duration));
  return duration * u ** 3 * (1 - 0.5 * u) + Math.max(0, t - duration);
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

function launch(
  g: Paint,
  id: number,
  x: number,
  y: number,
  scale: number,
  t: number,
  crew: string[],
  speed = 0,
  tilt = 0,
) {
  const name = id === 1 && crew.length ? "voyage-friends" : "boat" + id;
  const hull = art(name);
  const h = (200 * hull.height) / hull.width;
  g.save();
  g.translate(round(x), round(y + 1.5 * sin(3 * t + id)));
  g.scale(scale, Math.abs(scale));
  g.rotate(tilt + 0.006 * sin(t * 2.5 + id));
  wetBoat(g, name, -100, -h * 0.8, 200, h, t, speed);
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
      [16.5, "Папа: Экипаж, привет! Наш катер с красной крышей!", "splash"],
    );
    await play(s, 19.5, cues, (g, t) => {
      river(g, t, 80);
      const event = order[Math.floor(t / 3.4)];
      const localTime = t % 3.4;
      const progress = localTime / 3.4;
      const action = sin(progress * Math.PI);
      if (event === "boat") {
        launch(
          g,
          3,
          -140 + 1000 * progress,
          235,
          1.25,
          t,
          ["guide", "student", "local"],
          1,
        );
      }
      const friends = ease((t - 13.7) / 5.4);
      const parents = ease((t - 12.9) / 5.5);
      launch(
        g,
        1,
        760 - 198 * friends,
        166 + 68 * friends,
        -(0.32 + 0.92 * friends),
        t,
        ["friend", "guest"],
        1 - friends,
      );
      launch(
        g,
        0,
        -42 + 258 * parents,
        170 + 80 * parents,
        0.42 + 1.04 * parents,
        t,
        ["mother", "father"],
        1 - parents,
      );
      granite(g, 0, 273, 720, 87);
      g.fillStyle = ink;
      g.fillRect(0, 251, 720, 4);
      for (let i = 0; i < 720; i += 32) g.fillRect(i, 252, 5, 23);
      lamp(g, 78, 312);
      person(g, "tourist", 148, 322, 1, event === "photo" ? 7 : 4, 68);
      if (event === "photo" && localTime >= 1.6 && localTime < 1.85) {
        g.fillStyle = "#fff6be";
        g.fillRect(98, 287, 60, 6);
        g.fillRect(125, 263, 6, 53);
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

// Two edited shots replace walking game sprites across the cockpit. Boarding
// remains the same story transition; seated characters are one authored unit.
export async function board() {
  await runScene("board", "Морской таможенный контроль", async (s) => {
    await play(
      s,
      8.3,
      [
        [0, "Моряк: Дамы вперёд! Маша, я рядом."],
        [3.3, "Моряк: Теперь наш путешественник через Атлантику!", "pop"],
        [6.45, "Гриша: Первая экспедиция завершена. Все на борту!", "boat"],
      ],
      (g, t) => {
        river(g, t, 172);
        const sail = 210 * ease((t - 6.5) / 2.4);
        launch(g, 1, 540 + sail, 201, 0.8, t, ["friend", "guest"], sail / 210);
        if (t < 3.3) {
          granite(g, 0, 230, 235, 130);
          person(g, "sailor", 65, 295, 2, 7, 72);
          person(g, "masha", 139, 313, 2, 4, 76);
          person(g, "grisha", 199, 329, 2, 4, 76);
          launch(g, 0, 470, 320, 1.65, t, []);
        } else {
          granite(g, 0, 280, 114, 80);
          person(g, "sailor", 58, 324, 2, 7, 76);
          const crew = art("voyage-crew");
          wetBoat(
            g,
            "voyage-crew",
            132 + sail,
            105,
            475,
            (475 * crew.height) / crew.width,
            t,
            sail / 210,
          );
        }
      },
    );
  });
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
    1,
    570 + sin(t * 0.6) * 9,
    210,
    1.02,
    t,
    ["friend", "guest"],
    speed * 0.85,
  );
  g.save();
  g.translate(250 + 5 * sin(t * 0.55), 285 + 1.5 * sin(t * 2.5));
  g.rotate(tilt + 0.005 * sin(t * 2));
  wetBoat(
    g,
    "voyage-crew",
    -215,
    -160,
    430,
    (430 * art("voyage-crew").height) / art("voyage-crew").width,
    t,
    speed,
  );
  g.restore();
}

// The shoal follows the shoreline before curving back toward open water.
function lahta(
  g: Paint,
  t: number,
  x: number,
  waterY: number,
  facing: number,
  speed: number,
  shallow: number,
) {
  const bank = art("lahta-waterfront");
  g.drawImage(bank, 0, 0, 720, 360);
  for (let y = 221; y < 360; y += 3) {
    const shift = Math.round((sin(y * 0.21 + t * 2) * (y - 220)) / 22);
    const sy = (y * bank.height) / 360;
    g.drawImage(
      bank,
      12 + Math.max(0, shift),
      sy,
      bank.width - 24,
      (3 * bank.height) / 360,
      0,
      y,
      720,
      3,
    );
  }
  // Olive shallows and submerged plant tips follow the shore.
  g.save();
  g.globalAlpha = shallow * 0.22;
  g.fillStyle = "#81934b";
  g.beginPath();
  g.ellipse(145, 260, 145, 28, -0.12, 0, Math.PI * 2);
  g.fill();
  g.restore();
  for (let i = 0; i < 32; i++) {
    const px = 32 + ((i * 47) % 247);
    const py = 246 + ((i * 19) % 37);
    g.fillStyle = i % 2 ? "#526d3e" : "#809350";
    for (let j = 0; j < 3; j++) {
      g.fillRect(
        Math.round(px + j * 2 + sin(t * 2 + i + j) * 2),
        py - 3 - j * 2,
        2,
        4 + j * 2,
      );
    }
  }
  g.save();
  g.translate(x, waterY + sin(t * 2.4) * 1.2);
  g.scale(facing, 1);
  g.rotate(sin(t * 2.1) * 0.006);
  const boat = art("voyage-crew");
  const w = 225,
    h = (w * boat.height) / boat.width;
  wetBoat(g, "voyage-crew", -w / 2, -h * 0.77, w, h, t, speed);
  g.restore();
}

export const deckSeats: {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}[] = [];
export function paintDeck(g: Paint, t: number) {
  const stopped = G.quests[6]?.status === "active";
  const speed = stopped ? 0 : 0.45;
  g.save();
  g.scale(768 / 720, 576 / 360);
  river(g, t, stopped ? 906.5 : 70 * t);
  g.restore();
  const ships = [
    {
      name: "voyage-friends",
      x: 353 + 5 * sin(t * 0.6),
      y: 135 + 1.5 * sin(t * 2),
      w: 385,
      seats: [
        [3, 0.58, 0.25],
        [4, 0.36, 0.3],
      ],
    },
    {
      name: "voyage-crew",
      x: 35 + 5 * sin(t * 0.55),
      y: 255 + 2 * sin(t * 2.5),
      w: 650,
      seats: [
        [1, 0.37, 0.35],
        [2, 0.43, 0.18],
      ],
    },
  ];
  deckSeats.length = 0;
  for (const ship of ships) {
    const im = art(ship.name),
      h = (ship.w * im.height) / im.width;
    wetBoat(g, ship.name, ship.x, ship.y, ship.w, h, t, speed);
    for (const [id, u, v] of ship.seats)
      deckSeats.push({
        id,
        x: ship.x + ship.w * u,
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
        [2.8, "Тётя Ира: Улыбнитесь! Сейчас вас сниму на фоне моста."],
        [5.4, "Мама: А где же мы на фотографии?", "gull"],
        [
          8.1,
          "Дядя Лёша: Вон там, за чайкой. Видите четыре макушки?",
          "splash",
        ],
      ],
      (g, t) => {
        travelling(g, t, 70 * t, 1);
        const transition = ease((t - 9) / 2);
        if (transition > 0) {
          g.save();
          g.globalAlpha = transition;
          lahta(g, t, 565, 274, -1, 1, 0);
          g.restore();
        }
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
      5,
      [
        [0, "Папа: Ветер стих. Слышите, как тихо?"],
        [2.1, "Гриша: А почему вон тот дом нас догнал?", "buzz"],
      ],
      (g, t) => {
        const u = ease(t / 3.5);
        const bump = Math.max(0, t - 3.1);
        lahta(
          g,
          t,
          565 - 365 * u,
          274 -
            30 * Math.sin(Math.PI * u) -
            25 * u +
            3 * sin(bump * 12) * Math.exp(-3 * bump),
          -1,
          1 - u,
          ease(t / 3),
        );
      },
      true,
    );
  });
}

export async function resume() {
  await runScene("resume", "Снова на ходу", async (s) => {
    await play(
      s,
      6.5,
      [
        [0, "Мама: Ну что, все на месте?", "boat"],
        [2.3, "Маша: Даже уточка. Ей досталось место у окна!"],
        [4.5, "Гриша: Полный вперёд, Петербург!", "splash"],
      ],
      (g, t) => {
        const speed = ease(t / 3);
        const u = ease(t / 5);
        lahta(g, t, 200 + 365 * u, 249 + 42 * u, 1, speed, 1 - u);
        const transition = ease((t - 5) / 1.5);
        if (transition > 0) {
          g.save();
          g.globalAlpha = transition;
          travelling(g, t + 16, 906.5 + 76 * ramp(t, 3), speed);
          g.restore();
        }
        const x = round(250 + 5 * sin((t + 16) * 0.55) - 65);
        const y = round(251 + 2 * sin(t * 3));
        g.fillStyle = "#ffcf4d";
        g.fillRect(x - 2, y - 11, 5, 6);
        g.fillRect(x, y - 9, 20, 9);
        g.fillRect(x + 3, y, 15, 2);
        g.fillRect(x + 11, y - 21, 9, 13);
        g.fillRect(x + 9, y - 19, 13, 9);
        g.fillStyle = "#fff4aa";
        g.fillRect(x + 11, y - 19, 5, 2);
        g.fillStyle = "#ec8036";
        g.fillRect(x + 21, y - 16, 7, 4);
        g.fillRect(x + 3, y - 7, 9, 3);
        g.fillStyle = ink;
        g.fillRect(x + 17, y - 18, 3, 3);
      },
      true,
    );
  });
}
