import {
  assembleGingerPart,
  drawGingerPart,
  drawGingerTreat,
  drawGingerWindow,
  gingerArtReady,
} from "./ginger-art";
import { winterSprite } from "./winter-sprites";

export const pieces = [
  "Фасад",
  "Задняя стенка",
  "Левая стена",
  "Правая стена",
  "Скат слева",
  "Скат справа",
  "Дверь",
  "Труба",
];
export const treats = [
  "Глазурь",
  "Посыпка",
  "Конфета",
  "Мармелад",
  "Черепица",
  "Драже",
  "Человечек",
  "Звезда",
  "Окно",
  "Шоколад",
  "Ёлка",
  "Снеговик",
  "Сугроб",
  "Забор",
  "Подарок",
  "Фонарь",
  "Карамельная трость",
  "Венок",
  "Почтовый ящик",
  "Снежинка",
  "Печенье",
];
export type Mark = [number, number, number, string, boolean?];
export const targets = [
  [104, 101],
  [146, 92],
  [87, 102],
  [157, 103],
  [87, 69],
  [141, 67],
  [104, 117],
  [157, 46],
];
export function paint(
  canvas: HTMLCanvasElement,
  stage: number,
  n: number,
  shape: number,
  marks: Mark[],
  time: number,
  elapsed: number,
  oven: number,
  age = 1,
) {
  const c = canvas.getContext("2d")!,
    dark = "#472037",
    cream = "#fff4d8",
    gold = "#ffbf51",
    red = "#d84149",
    green = "#217064",
    brown = "#ba592e";
  c.imageSmoothingEnabled = false;
  function r(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function p(color: string, ...a: number[]) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
    c.closePath();
    c.fill();
  }
  function dot(x: number, y: number, size: number, color: string) {
    for (let i = -size; i <= size; i++) {
      const w = Math.round(Math.sqrt(size * size - i * i));
      r(x - w, y + i, 2 * w + 1, 1, color);
    }
  }
  function glow(x: number, y: number, color: string) {
    c.shadowColor = color;
    c.shadowBlur = 8;
    dot(x, y, 2, color);
    r(x, y, 1, 1, cream);
    c.shadowBlur = 0;
  }
  function tree(x: number, y: number) {
    r(x - 4, y - 15, 8, 15, brown);
    for (let i = 0; i < 4; i++) {
      const w = 36 - i * 6,
        b = y - 9 - i * 18;
      p(i % 2 ? green : "#154e48", x - w, b, x, b - 36, x + w, b);
      for (let j = -2; j <= 2; j++)
        glow(
          x + (j * w) / 3,
          b - 4 - j * j,
          [gold, red, "#83ffff"][(j + i + 3) % 3],
        );
    }
    glow(x, y - 99, gold);
  }
  r(0, 0, 240, 160, "#834139");
  for (let x = 0; x < 240; x += 12) {
    r(x, 0, 1, 115, "#622840");
    r(x + 1, 0, 1, 115, "#aa5541");
  }
  r(58, 4, 124, 94, dark);
  r(62, 8, 116, 85, "#263967");
  for (let i = 0; i < 9; i++)
    p(
      "#496193",
      62 + i * 13,
      90,
      68 + i * 13,
      42 + (i % 3) * 9,
      75 + i * 13,
      90,
    );
  for (let i = 0; i < 76; i++)
    r(
      63 + ((i * 37) % 112),
      9 + ((i * 29 + time * (7 + (i % 5))) % 80),
      1,
      2,
      cream,
    );
  r(118, 7, 4, 86, brown);
  r(61, 44, 117, 4, brown);
  r(54, 91, 132, 5, gold);
  for (const x of [0, 184]) {
    r(x, 35, 56, 5, dark);
    r(x, 34, 56, 2, gold);
    for (let i = 0; i < 4; i++) {
      r(
        x + 4 + i * 13,
        23 + (i % 2) * 3,
        9,
        11 - (i % 2) * 3,
        [cream, green, red, gold][i],
      );
      r(x + 5 + i * 13, 21 + (i % 2) * 3, 7, 2, dark);
    }
  }
  r(3, 60, 49, 56, dark);
  r(0, 55, 55, 6, brown);
  for (let i = 0; i < 7; i++) {
    const x = 9 + i * 6;
    p(
      i % 2 ? gold : "#f65b29",
      x - 6,
      109,
      x,
      76 + 10 * Math.sin(i + time * 6),
      x + 8,
      109,
    );
    glow(x, 102, gold);
  }
  for (let i = 0; i < 41; i++) {
    const y = 5 + 7 * Math.abs(Math.sin((i * Math.PI) / 20));
    dot(i * 6, y, 4, green);
    if (i % 2) glow(i * 6, y + 4, Math.sin(time * 2 + i) > 0 ? gold : cream);
  }
  const gift = stage >= 11;
  r(0, 111, 240, 49, gift ? "#642439" : "#dc8951");
  for (let y = 112; y < 160; y += 12) {
    r(0, y, 240, 1, brown);
    r(0, y + 1, 240, 1, "#ffb967");
  }
  if (gift) {
    tree(86, 132);
    const y = stage === 11 ? 114 + 2 * Math.sin(time * 4) : 114;
    r(94, y, 52, 30, red);
    r(115, y, 9, 30, gold);
    if (stage === 11) {
      r(90, y - 6, 60, 9, "#ff6271");
      for (const d of [-1, 1])
        p(gold, 120, y, 120 + d * 16, y - 14, 120 + d * 17, y - 5);
    } else {
      const lid = Math.min(1, elapsed * 2.5);
      r(
        90 + 60 * lid,
        108 + 25 * lid - 40 * Math.sin(lid * Math.PI),
        60,
        9,
        red,
      );
      r(
        115 + 60 * lid,
        108 + 25 * lid - 40 * Math.sin(lid * Math.PI),
        9,
        9,
        gold,
      );
      r(99, 119, 42, 19, cream);
      p("#f3c985", 99, 119, 141, 119, 120, 132);
      dot(120, 131, 3, red);
      c.save();
      c.translate(120, 116);
      const scale = Math.min(1, elapsed * 2);
      c.scale(scale, scale);
      for (let i = -2; i <= 2; i++) {
        const x = i * 18,
          y = -72 + Math.abs(i) * 16;
        p(green, -2, 0, x, y, 3, 0);
        c.save();
        c.translate(x, y);
        for (let j = 0; j < 6; j++) {
          c.rotate(Math.PI / 3);
          c.shadowBlur = 9;
          c.shadowColor = "#ff60fa";
          p(i % 2 ? "#ff84ed" : "#85ffff", 0, 0, -5, -9, 0, -21, 5, -9);
          p(cream, 0, 0, -2, -10, 0, -17, 2, -9);
        }
        glow(0, 0, gold);
        c.restore();
      }
      c.restore();
    }
    return;
  }
  const smash = stage === 9,
    broken = smash && elapsed >= 2,
    end = stage === 8 || smash;
  // Neva's 9×4 sheets: idle, folded arms / laugh, and happy interaction.
  const strike = smash && elapsed >= 1.1 && elapsed < 2.18;
  function actor(
    name: "masha" | "grisha",
    x: number,
    frame: number,
    row = 0,
    feet = 121,
  ) {
    const sheet = winterSprite(name);
    if (!sheet) return;
    c.save();
    c.imageSmoothingEnabled = false;
    if (strike && name === "grisha") {
      // Exclude the hanging arms before drawing the moving pair.
      c.beginPath();
      c.rect(Math.round(x) - 32, Math.round(feet) - 64, 64, 34);
      c.rect(Math.round(x) - 7, Math.round(feet) - 30, 14, 30);
      c.clip();
    }
    c.drawImage(
      sheet,
      frame * 96,
      row * 96,
      96,
      96,
      Math.round(x) - 32,
      Math.round(feet) - 64,
      64,
      64,
    );
    c.restore();
  }
  const bob = Math.round(Math.sin(time * 3));
  actor(
    "masha",
    end && elapsed > 2 ? 19 : 23,
    stage === 6 || stage === 8 ? 7 : stage === 7 || broken ? 5 : 4,
    0,
    121 + bob,
  );
  if (smash && elapsed >= 0.7 && elapsed < 1.1) {
    const walk = (elapsed - 0.7) / 0.4;
    actor(
      "grisha",
      216 - 85 * walk,
      Math.floor(walk * 8) % 4,
      1,
      121 - 56 * walk,
    );
  } else if (strike) {
    actor("grisha", 131, 4, 0, 65 + Math.max(0, elapsed - 1.78) * 60);
  } else {
    const together = end && elapsed > 2;
    const shy =
      (stage === 8 && elapsed < 1.5) ||
      (smash && !broken) ||
      (stage === 3 && oven > 12);
    const happy =
      stage === 6 ||
      together ||
      (stage === 4 && n > 0) ||
      (stage === 5 && marks.length > 0);
    const nod = stage === 4 && elapsed < 1 ? 4 * Math.sin(elapsed * 10) : 0;
    const jump = stage === 1 && n >= 14 ? 6 * Math.abs(Math.sin(time * 6)) : 0;
    actor(
      "grisha",
      together ? 53 : stage === 7 ? 216 - 17 * Math.min(1, elapsed * 2) : 216,
      shy ? 5 : happy ? 7 : 4,
      0,
      121 + bob + nod - jump,
    );
  }
  function windowAt(x: number, y: number, size = 18) {
    drawGingerWindow(c, shape, x, y, size);
  }
  function decor([i, x, y, color]: Mark) {
    if (i === 0) dot(x, y, 3, color);
    else if (i === 8) windowAt(x, y);
    else if (i === 6) {
      // The original gingerbread person has no counterpart on either sheet.
      for (const d of [-1, 1]) {
        dot(x + d * 5, y, 3, brown);
        dot(x + d * 3, y + 6, 3, brown);
      }
      dot(x, y, 4, brown);
      dot(x, y - 6, 5, brown);
      r(x - 2, y - 7, 1, 2, cream);
      r(x + 2, y - 7, 1, 2, cream);
      dot(x, y, 1, red);
    } else if (treats[i]) drawGingerTreat(c, i, x, y, color);
  }
  if (stage <= 1) {
    if (n > 0 && n <= 5 && age < 0.5) {
      const t = age * 2;
      for (let j = 0; j < 7; j++)
        dot(
          65 + (n - 1) * 27 + (120 - 65 - (n - 1) * 27) * t + Math.sin(j) * 4,
          143 - 45 * t - 57 * Math.sin(t * Math.PI) + j,
          2,
          [cream, "white", "#ffd7b5", gold, brown][n - 1],
        );
    }
    const y = n >= 14 ? 92 - 18 * Math.abs(Math.sin(time * 6)) : 103;
    dot(120, y, 22, n >= 5 ? brown : cream);
    if (n >= 5) {
      const x = 120 + 18 * Math.sin(n * 2 + Math.min(1, age * 3) * 2);
      p(dark, x - 3, 107, x + 7, 53, x + 12, 53, x + 3, 107);
      dot(x + 10, 53, 4, brown);
      for (let j = 0; j < 7; j++)
        dot(120 + Math.cos(j + n) * 14, y - 6 + Math.sin(j + n) * 6, 2, gold);
    }
    p("#65b8bc", 81, 102, 159, 102, 144, 136, 96, 136);
    r(79, 101, 82, 6, cream);
    r(95, 130, 50, 5, green);
    for (let i = stage ? n : 0; i < 5; i++) {
      const x = 65 + i * 27;
      dot(x, 151, 8, "#a95338");
      if (i === 0) {
        r(x - 9, 131, 18, 21, cream);
        r(x - 10, 130, 20, 3, brown);
        r(x - 9, 137, 18, 11, red);
        r(x, 138, 1, 9, gold);
        for (let j = 0; j < 3; j++) {
          r(x - 3, 139 + j * 2, 3, 1, gold);
          r(x + 1, 139 + j * 2, 3, 1, gold);
        }
      } else if (i === 1) {
        for (const offset of [-6, 0, 6])
          r(x + offset - 3, offset === 0 ? 135 : 139, 7, 9, "white");
        p(green, x - 11, 143, x + 11, 143, x + 7, 152, x - 7, 152);
      } else if (i === 2) {
        for (const d of [-1, 1]) {
          dot(x + d * 5, 145, 5, cream);
          dot(x + d * 5, 142, 4, cream);
        }
        r(x - 11, 149, 22, 4, "#659dba");
      } else if (i === 3) {
        r(x - 7, 136, 15, 16, brown);
        r(x - 6, 138, 13, 12, gold);
        r(x - 6, 133, 13, 4, red);
        r(x - 5, 139, 2, 7, cream);
        dot(x + 2, 144, 3, brown);
      } else {
        for (let j = 0; j < 3; j++) {
          r(x - 8 + j * 6, 134 + j * 3, 5, 17 - j * 3, "#79312b");
          r(x - 7 + j * 6, 135 + j * 3, 1, 15 - j * 3, brown);
        }
        r(x - 9, 143, 18, 3, cream);
      }
      if (stage === 1 && i === n) r(x - 10, 155, 20, 2, cream);
    }
    return;
  }
  if (stage <= 3) {
    if (oven > 0) {
      r(40, 36, 160, 113, "#362234");
      r(44, 40, 152, 11, "#875064");
      for (let j = 0; j < 3; j++) dot(53 + j * 12, 45, 4, cream);
      r(110, 43, 78, 5, dark);
      r(110, 43, Math.round(78 * Math.min(1, oven / 9)), 5, gold);
      r(41, 52, 158, 94, oven > 12 && Math.sin(time * 8) > 0 ? red : gold);
    }
    r(43, 54, 154, 90, stage === 2 ? "#e79b54" : dark);
    for (let i = 0; i < 8; i++) {
      const x = 64 + (i % 4) * 37,
        y = 78 + Math.floor(i / 4) * 42;
      c.save();
      c.globalAlpha = i < n ? 1 : i === n ? 0.62 : 0.32;
      drawGingerPart(c, i, x, y, 29);
      if (shape !== 0 && (i === 0 || i === 1)) windowAt(x, y - 1, 8);
      c.restore();
      if (i === n) r(x - 12, y + 16, 24, 2, cream);
    }
    return;
  }
  const count = stage === 4 ? n : 8;
  if (stage === 4)
    for (let i = n; i < 8; i++) {
      const x = 55 + i * 19;
      drawGingerPart(c, i, x, 146, 16);
      if (i === n) r(x - 7, 154, 14, 2, gold);
    }

  function scatter(i: number, center = targets[i % 8]) {
    c.save();
    if (broken) {
      const t = Math.min(1, elapsed - 2),
        [x, y] = center;
      c.translate(
        x + (120 - x + Math.sin(i * 17 + 2) * 50) * t,
        y + (139 - y) * t - 45 * Math.sin(t * Math.PI),
      );
      c.rotate(i * t);
      c.scale(1 - 0.55 * t, 1 - 0.55 * t);
      c.translate(-x, -y);
    }
  }
  for (const i of [1, 2, 3, 0, 4, 5, 6, 7]) {
    if (i > count) continue;
    scatter(i);
    c.globalAlpha = i === count ? 0.42 : 1;
    assembleGingerPart(c, i);
    if (shape !== 0 && i === 0) windowAt(104, 92, 22);
    if (shape !== 0 && i === 3) windowAt(159, 105, 22);
    c.restore();
  }
  if (count < 8) glow(...(targets[count] as [number, number]), gold);
  marks.forEach((m, i) => {
    scatter(i + 8, [m[1], m[2]]);
    if (stage === 5 && !m[4] && i === marks.length - 1 && age < 0.35)
      c.translate(0, -12 * (1 - age / 0.35) ** 2);

    if (m[4] && i && !broken) {
      const prev = marks[i - 1];
      c.strokeStyle = m[3];
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(prev[1], prev[2]);
      c.lineTo(m[1], m[2]);
      c.stroke();
    }
    decor(m);
    c.restore();
  });
  if (strike && winterSprite("grisha")) {
    // Rotate the original idle sleeves and hands around the shoulders.
    const swing = Math.min(1, Math.max(0, (elapsed - 1.78) / 0.22));
    const lift = Math.min(1, (elapsed - 1.1) / 0.32);
    for (const side of [-1, 1]) {
      c.save();
      c.imageSmoothingEnabled = false;
      c.translate(131 + side * 10, 36 + Math.max(0, elapsed - 1.78) * 60);
      c.rotate(-side * lift * (1 - swing) * 2.65);
      c.drawImage(
        winterSprite("grisha")!,
        384 + (side < 0 ? 25 : 58),
        51,
        12,
        22,
        -4,
        0,
        8,
        15,
      );
      c.restore();
    }
  }
  if (broken && elapsed < 3)
    for (let j = 0; j < 40; j++) {
      const t = elapsed - 2;
      dot(
        124 + t * (((j * 71) % 200) - 100),
        85 + 55 * t - (25 + (j % 6) * 10) * Math.sin(t * Math.PI),
        1,
        j % 2 ? cream : brown,
      );
    }
  if (end)
    for (let i = 0; i < 58; i++)
      r((i * 71) % 240, (time * 15 + i * 39) % 160, 1, 1, cream);
}
export function cover(image: HTMLImageElement) {
  if (!image.isConnected) return;
  if (!gingerArtReady() || !winterSprite("grisha") || !winterSprite("masha")) {
    requestAnimationFrame(() => cover(image));
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 160;
  paint(
    canvas,
    6,
    8,
    2,
    [
      [10, 60, 128, ""],
      [11, 187, 126, ""],
      [14, 80, 140, ""],
      [7, 104, 63, ""],
      [2, 144, 68, ""],
    ],
    1,
    1,
    0,
  );
  image.src = canvas.toDataURL();
}
