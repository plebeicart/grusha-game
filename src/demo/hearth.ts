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
  function actor(x: number, girl: boolean) {
    c.save();
    c.translate(
      Math.round(x),
      Math.round(
        1.3 * Math.sin(time * 3) +
          (stage === 4 && !girl && elapsed < 1
            ? 4 * Math.sin(elapsed * 10)
            : 0),
      ),
    );
    const hair = girl ? "#582135" : "#50222a",
      skin = "#ffbd90",
      coat = girl ? red : green;
    r(-13, 70, 26, girl ? 42 : 25, hair);
    r(-10, 65, 21, 6, hair);
    r(-11, 96, 23, 26, coat);
    r(-5, 100, 10, 22, girl ? cream : "#155452");
    r(-10, 76, 21, 19, skin);
    r(-12, 72, 16, 8, hair);
    r(4, 73, 7, 4, hair);
    const look = girl ? 2 : (stage === 7 || end) && elapsed > 1 ? 0 : -2;
    for (const d of [-1, 1]) {
      r(d * 5 + look, 83, 2, time % 4 < 0.13 ? 1 : 4, dark);
      r(d * 7 - 1, 88, 4, 2, "#ff8577");
      const lift = !girl && smash && elapsed > 1 && elapsed < 2;
      r(d * 13 - 3, lift ? 78 : 99, 6, 20, coat);
      dot(d * 13, lift ? 76 : 114, 4, skin);
    }
    r(-2, 91, 5, 1, dark);
    if (
      !girl &&
      ((stage === 8 && elapsed < 1) ||
        (smash && elapsed < 0.7) ||
        (stage === 1 && n >= 14))
    )
      r(-1, 89, 3, 4, dark);
    else r(-1, 92, 3, 1, dark);
    r(-12, 95, 24, 5, girl ? green : red);
    r(4, 99, 5, 10, girl ? green : red);
    if (girl) {
      dot(-10, 71, 5, red);
      dot(-4, 71, 4, red);
      dot(-7, 71, 2, gold);
    }
    c.restore();
  }
  actor(23, true);
  if (smash && elapsed >= 0.7 && elapsed < 2.35)
    actor(216 - 85 * Math.min(1, (elapsed - 0.7) * 2), false);
  else
    actor(
      end && elapsed > 2
        ? 52
        : stage === 7
          ? 216 - 17 * Math.min(1, elapsed * 2)
          : 216,
      false,
    );
  function windowAt(x: number, y: number) {
    if (shape === 0) {
      dot(x, y, 9, cream);
      dot(x, y, 7, gold);
    }
    if (shape === 1) {
      r(x - 9, y - 9, 18, 18, cream);
      r(x - 7, y - 7, 14, 14, gold);
    }
    if (shape === 2) {
      dot(x - 4, y - 3, 5, red);
      dot(x + 4, y - 3, 5, red);
      p(red, x - 9, y, x + 9, y, x, y + 10);
      return;
    }
    r(x - 1, y - 7, 2, 15, brown);
    r(x - 7, y - 1, 15, 2, brown);
  }
  function decor([i, x, y, color]: Mark) {
    switch (i) {
      case 0:
        dot(x, y, 3, color);
        break;
      case 1:
        for (let j = 0; j < 9; j++)
          r(
            x - 6 + ((j * 5) % 13),
            y - 5 + ((j * 7) % 11),
            2,
            3,
            [red, green, gold][j % 3],
          );
        break;
      case 2:
        p(red, x - 9, y - 5, x + 9, y + 5, x + 9, y - 5, x - 9, y + 5);
        dot(x, y, 4, cream);
        dot(x, y, 3, red);
        break;
      case 3:
        dot(x, y, 5, "#88cc57");
        r(x - 5, y, 11, 5, "#65ac49");
        r(x - 2, y - 3, 4, 2, cream);
        break;
      case 4:
        r(x - 7, y - 5, 15, 10, dark);
        r(x - 6, y - 4, 12, 7, "#864036");
        break;
      case 5:
        dot(x, y, 4, color);
        r(x - 2, y - 2, 2, 2, cream);
        break;
      case 6:
        for (const d of [-1, 1]) {
          dot(x + d * 5, y, 3, brown);
          dot(x + d * 3, y + 6, 3, brown);
        }
        dot(x, y, 4, brown);
        dot(x, y - 6, 5, brown);
        r(x - 2, y - 7, 1, 2, cream);
        r(x + 2, y - 7, 1, 2, cream);
        dot(x, y, 1, red);
        break;
      case 7:
        p(
          gold,
          x,
          y - 9,
          x + 5,
          y + 7,
          x - 8,
          y - 3,
          x + 8,
          y - 3,
          x - 5,
          y + 7,
        );
        break;
      case 8:
        windowAt(x, y);
        break;
      case 9:
        for (let j = -10; j <= 10; j++)
          dot(x + j, y + 3 * Math.sin(j / 2), 1, dark);
        break;
      case 10:
        c.save();
        c.translate(x, y + 15);
        c.scale(0.32, 0.32);
        tree(0, 0);
        c.restore();
        break;
      case 11:
        dot(x, y + 4, 8, cream);
        dot(x, y - 7, 6, cream);
        r(x - 4, y - 15, 9, 4, dark);
        r(x, y - 7, 6, 2, gold);
        r(x - 6, y - 2, 13, 2, red);
        break;
      case 12:
        for (let j = -1; j <= 1; j++)
          dot(x + j * 7, y, 7 - Math.abs(j) * 3, cream);
        break;
      case 13:
        r(x - 10, y, 22, 3, cream);
        for (let j = -9; j <= 9; j += 9) {
          r(x + j, y - 8, 4, 16, red);
          for (let k = -7; k < 8; k += 5) r(x + j, y + k, 4, 2, cream);
        }
        break;
      case 14:
        r(x - 7, y - 6, 15, 13, red);
        r(x - 1, y - 6, 3, 13, gold);
        r(x - 7, y - 3, 15, 2, gold);
        break;
      case 15:
        r(x - 5, y - 7, 11, 14, dark);
        glow(x, y, gold);
    }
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
      const color =
        i < n
          ? stage === 3 && oven > 6
            ? brown
            : "#ffcb80"
          : stage === 2
            ? "#ce753c"
            : "#694454";
      if (i < 2) {
        p(color, x - 15, y, x, y - 17, x + 15, y);
        r(x - 15, y, 30, 14, color);
        windowAt(x, y);
      } else {
        const w = i >= 6 ? 8 : 15;
        r(x - w, y - 13, w * 2, 27, color);
      }
      if (i === n) r(x - 12, y + 16, 24, 2, cream);
    }
    return;
  }
  const count = stage === 4 ? n : 8;
  if (stage === 4)
    for (let i = n; i < 8; i++) {
      const x = 55 + i * 19;
      r(x - 7, 140, 14, 13, brown);
      if (i < 2) p(brown, x - 7, 140, x, 133, x + 7, 140);
      r(x - 6, 141, 12, 1, cream);
      if (i === n) r(x - 7, 154, 14, 2, gold);
    }

  const parts = [
    [72, 130, 72, 84, 104, 53, 136, 84, 136, 130],
    [114, 119, 114, 74, 146, 43, 178, 74, 178, 119],
    [72, 130, 114, 119, 114, 74, 72, 84],
    [136, 130, 178, 119, 178, 74, 136, 84],
    [64, 88, 104, 46, 146, 36, 106, 78],
    [104, 46, 146, 36, 186, 78, 144, 88],
    [95, 130, 95, 104, 113, 104, 113, 130],
    [150, 57, 150, 33, 164, 33, 164, 58],
  ];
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
    p(
      i === count
        ? cream
        : [brown, brown, brown, "#a04929", cream, "#96352c", "#793132", brown][
            i
          ],
      ...parts[i],
    );
    c.strokeStyle = cream;
    c.lineWidth = 2;
    c.stroke();
    if (i === 0) windowAt(104, 87);
    if (i === 3) windowAt(157, 103);
    if (i === 5)
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 6; k++)
          dot(111 + j * 9 + k * 7, 51 + j * 10 - k * 1.6, 2, cream);
    if (i === 6) dot(109, 118, 1, gold);
    if (i === 7) r(147, 31, 20, 5, cream);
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
  if (smash && elapsed > 1.1 && elapsed < 2.18) {
    const phase = Math.min(1, Math.max(0, (elapsed - 1.78) * 4.5));
    for (const d of [-1, 1]) {
      const x = 131 + d * 15,
        y = 35 + 55 * phase;
      r(x - 4, Math.min(93, y), 9, Math.abs(93 - y) + 5, green);
      dot(x, y, 7, "#ffbd90");
      r(x - 5, y + 1, 11, 2, "#e68961");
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
export function cover() {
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
  return canvas.toDataURL();
}
