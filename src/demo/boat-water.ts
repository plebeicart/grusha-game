/** Shared water contact for the side-view craft. Coordinates are local to the hull. */
import { art } from "./scene";

type Paint = CanvasRenderingContext2D;
export function spray(
  g: Paint,
  x: number,
  y: number,
  t: number,
  speed: number,
  width: number,
  overhead = false,
) {
  g.save();
  g.translate(x, y);
  if (overhead) g.rotate(-Math.PI / 2);
  for (let i = 0; i < 32; i++) {
    const age = (t * (0.65 + speed) + i * 0.317) % 1;
    const dx = -age * width * (0.15 + 0.55 * speed);
    const dy = Math.sin(i * 2.4) * width * (0.025 + age * 0.12);
    g.globalAlpha = (1 - age) * (0.22 + speed * 0.55);
    g.fillStyle = i % 3 ? "#c1d9d4" : "#eff3e1";
    g.fillRect(
      Math.round(dx),
      Math.round(dy),
      Math.max(2, width * (0.015 + age * 0.025)),
      2,
    );
  }
  g.restore();
}

/** A curved clipping boundary hides the lower unit and immersed hull. */
export function wetBoat(
  g: Paint,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  speed: number,
) {
  const img = art(name);
  // The unoccupied wooden hull has transparent padding below its keel.
  const line =
    name === "boat1" || name === "boat3"
      ? [
          [0, 0.66],
          [0.1, 0.69],
          [0.2, 0.81],
          [0.43, 0.74],
          [0.65, 0.63],
          [0.82, 0.52],
          [0.94, 0.34],
          [1, 0.22],
        ]
      : [
          [0, 0.76],
          [0.09, 0.79],
          [0.23, 0.88],
          [0.42, 0.86],
          [0.65, 0.77],
          [0.83, 0.63],
          [0.93, 0.44],
          [1, 0.27],
        ];
  g.save();
  g.translate(x, y);
  g.translate(w * 0.5, h * 0.78);
  g.rotate(Math.sin(t * 2.2) * (0.003 + speed * 0.004));
  g.translate(-w * 0.5, -h * 0.78);
  // Diverging, broken stern trails stay in the boat's local direction.
  if (speed > 0.03) {
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 24; i++) {
        const u = (i / 24 + t * 0.15) % 1;
        const px = -w * u * (0.25 + speed * 0.65);
        const py = h * line[1][1] + side * h * (0.015 + u * 0.16);
        g.globalAlpha = (1 - u) * speed * 0.55;
        g.fillStyle = i % 3 ? "#b5d1c8" : "#e4e9d8";
        g.fillRect(
          Math.round(px),
          Math.round(py + Math.sin(i + t * 3) * 2),
          Math.max(2, w * (0.012 + u * 0.025)),
          Math.max(1, h * 0.009),
        );
      }
    }
  }
  g.globalAlpha = 1;
  g.globalAlpha = 0.23;
  g.fillStyle = "#203b41";
  g.beginPath();
  g.ellipse(w * 0.48, h * 0.75, w * 0.48, h * 0.13, -0.13, 0, Math.PI * 2);
  g.fill();
  // Reflect a narrow band of hull at the local contact line. Each strip
  // follows the sloping waterline and fades into the moving surface.
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i],
      [bx, by] = line[i + 1];
    const columns = 12;
    for (let k = 0; k < columns; k++) {
      const u = (k + 0.5) / columns,
        px = ax + (bx - ax) * u,
        py = ay + (by - ay) * u;
      const strip = (bx - ax) / columns,
        depth = 0.1;
      g.save();
      g.translate(px * w, h * py + Math.sin(t * 3 + k) * 1.5);
      g.scale(1, -1);
      g.globalAlpha = 0.13;
      g.drawImage(
        img,
        (px - strip / 2) * img.width,
        (py - depth) * img.height,
        strip * img.width,
        depth * img.height,
        (-strip * w) / 2,
        -h * 0.075,
        strip * w,
        h * 0.075,
      );
      g.restore();
    }
  }
  g.globalAlpha = 1;
  if (speed > 0.03) spray(g, w * 0.06, h * line[1][1], t, speed, w);
  g.save();
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  for (const [px, py] of [...line].reverse()) g.lineTo(px * w, py * h);
  g.closePath();
  g.clip();
  g.drawImage(img, 0, 0, w, h);
  g.restore();
  // Broken foam highlights follow the contact curve, never a rectangular strip.
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i],
      [bx, by] = line[i + 1];
    for (let k = 0; k < 8; k++) {
      const u = (k + 0.5) / 8;
      if (Math.sin(k * 2.7 + i + t * 4) < -0.3) continue;
      g.globalAlpha = 0.3 + speed * 0.28;
      g.fillStyle = k % 3 ? "#a9c5be" : "#e0e8da";
      g.fillRect(
        Math.round(w * (ax + (bx - ax) * u)),
        Math.round(h * (ay + (by - ay) * u) + Math.sin(t * 3 + k) * 1.5),
        Math.max(2, w * 0.022),
        Math.max(1, w * 0.004),
      );
    }
  }
  g.globalAlpha = 1;
  if (speed > 0.03) spray(g, w * 0.96, h * 0.43, t + 2, speed * 0.3, w * 0.28);
  g.restore();
}

/** Place a side view by its stern contact, keeping even the bow in the water. */
export function mooredHull(
  g: Paint,
  name: string,
  x: number,
  stern: number,
  width: number,
  horizon: number,
  t: number,
  speed = 0,
) {
  const sprite = art(name);
  const h = (width * sprite.height) / sprite.width;
  const anchor = name === "boat1" || name === "boat3" ? 0.69 : 0.79;
  const top = Math.max(
    horizon + 4,
    stern - anchor * h + 1.4 * Math.sin(t * 2.4 + x * 0.03),
  );
  wetBoat(g, name, x, top, width, h, t, speed);
}
