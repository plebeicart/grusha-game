import {
  assembleGingerPart,
  drawGingerTreat,
  drawGingerWindow,
} from "./ginger-art";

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
// Keep the house and player marks in the workshop's 240 × 160 coordinate space.
export function paintHouse(
  c: CanvasRenderingContext2D,
  shape: number,
  marks: Mark[],
  {
    count = 8,
    breakTime = 0,
    dropAge = 1,
  }: {
    count?: number;
    breakTime?: number;
    dropAge?: number;
  } = {},
  highlight?: (x: number, y: number) => void,
) {
  function dot(x: number, y: number, size: number, color: string) {
    c.fillStyle = color;
    for (let i = -size; i <= size; i++) {
      const w = Math.round(Math.sqrt(size * size - i * i));
      c.fillRect(Math.round(x - w), Math.round(y + i), 2 * w + 1, 1);
    }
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
        dot(x + d * 5, y, 3, "#ba592e");
        dot(x + d * 3, y + 6, 3, "#ba592e");
      }
      dot(x, y, 4, "#ba592e");
      dot(x, y - 6, 5, "#ba592e");
      c.fillStyle = "#fff4d8";
      c.fillRect(x - 2, y - 7, 1, 2);
      c.fillRect(x + 2, y - 7, 1, 2);
      dot(x, y, 1, "#d84149");
    } else if (treats[i]) drawGingerTreat(c, i, x, y, color);
  }
  function scatter(i: number, center = targets[i % 8]) {
    c.save();
    if (breakTime > 0) {
      const t = Math.min(1, breakTime),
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
  if (count < 8) highlight?.(...(targets[count] as [number, number]));
  marks.forEach((m, i) => {
    scatter(i + 8, [m[1], m[2]]);
    if (!m[4] && i === marks.length - 1 && dropAge < 0.35)
      c.translate(0, -12 * (1 - dropAge / 0.35) ** 2);

    if (m[4] && i && breakTime <= 0) {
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
}
