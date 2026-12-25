/** Shared water contact for the side-view craft. Coordinates are local to the hull. */
import { art, MAIN_CRUISER } from "./scene";

type Paint = CanvasRenderingContext2D;
type PassengerLayer = (g: Paint, width: number, height: number) => void;

const woodenRail = [
  [0, 0.72],
  [0.15, 0.75],
  [0.29, 0.69],
  [0.44, 0.64],
  [0.6, 0.56],
  [0.76, 0.46],
  [0.9, 0.33],
  [1, 0.22],
];
const woodenHull = (name: string) => /^boat[13](?:-|$)/.test(name);

/** Repaint the side nearest the camera from the original hull raster. */
function coverBoatSeats(g: Paint, name: string, w: number, h: number) {
  if (name === MAIN_CRUISER) {
    g.drawImage(art("neva-cruiser-foreground"), 0, 0, w, h);
    return;
  }
  g.save();
  g.beginPath();
  g.moveTo(0, woodenRail[0][1] * h);
  for (const [x, y] of woodenRail) g.lineTo(x * w, y * h);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.closePath();
  g.clip();
  g.drawImage(art(name), 0, 0, w, h);
  g.restore();
}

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
  passengers?: PassengerLayer,
) {
  const img = art(name);
  // The unoccupied wooden hull has transparent padding below its keel.
  const line = woodenHull(name)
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
        [0, 0.77],
        [0.09, 0.87],
        [0.17, 0.925],
        [0.34, 0.895],
        [0.52, 0.84],
        [0.69, 0.75],
        [0.82, 0.625],
        [0.93, 0.43],
        [1, 0.23],
      ];
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(x, y);
  g.translate(w * 0.5, h * 0.78);
  g.rotate(Math.sin(t * 2.2) * (0.003 + speed * 0.004));
  g.translate(-w * 0.5, -h * 0.78);
  // Diverging, broken stern trails stay in the boat's local direction.
  if (speed > 0.03) {
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 60; i++) {
        const u = (i / 60 + t * (0.25 + speed * 0.48)) % 1;
        const px = w * 0.055 - w * u * (0.25 + speed * 0.65);
        const py =
          h * line[1][1] +
          side * h * (0.015 + u * (0.23 + 0.06 * Math.sin(i * 15)));
        g.globalAlpha = (1 - u) * speed * 0.84;
        g.fillStyle = i % 3 ? "#b5d1c8" : "#e4e9d8";
        g.fillRect(
          Math.round(px),
          Math.round(py + Math.sin(i + t * 3) * 2),
          Math.max(2, w * (0.012 + u * 0.025)),
          Math.max(1, h * (0.012 + u * 0.022)),
        );
      }
    }
  }
  g.globalAlpha = 0.33;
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
  g.moveTo(0, -h);
  g.lineTo(w, -h);
  for (const [px, py] of [...line].reverse()) g.lineTo(px * w, py * h);
  g.closePath();
  g.clip();
  g.drawImage(img, 0, 0, w, h);
  if (passengers) {
    passengers(g, w, h);
    coverBoatSeats(g, name, w, h);
  }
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
  const anchor = woodenHull(name) ? 0.69 : 0.87;
  const top = Math.max(
    horizon + 4,
    stern - anchor * h + 1.4 * Math.sin(t * 2.4 + x * 0.03),
  );
  wetBoat(g, name, x, top, width, h, t, speed);
}
