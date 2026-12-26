import { paintHouse, type Mark } from "./ginger-house";
import { winterSprite } from "./winter-sprites";

export const finaleWidth = 480;
export const finaleHeight = 320;

const bulbs = Array.from({ length: 28 }, (_, i) => {
  const x = 7 + 17.25 * i;
  const y = 16 + 17 * Math.abs(Math.sin((x * Math.PI) / 244));
  return { x, y, color: ["#ffd484", "#f79573", "#a9e3bb", "#ffedbb"][i % 4] };
});

function brush(c: CanvasRenderingContext2D) {
  function rect(
    color: string | CanvasGradient,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function poly(color: string, ...points: number[]) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function oval(color: string, x: number, y: number, rx: number, ry: number) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function light(color: string, x: number, y: number, radius: number) {
    const glow = c.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "transparent");
    rect(glow, x - radius, y - radius, radius * 2, radius * 2);
  }
  return { rect, poly, oval, light };
}

// A wider view of the workshop: snowy sash window, jar shelves and left hearth.
function roomLayer() {
  const room = document.createElement("canvas");
  room.width = finaleWidth;
  room.height = finaleHeight;
  const c = room.getContext("2d")!;
  const { rect, poly, oval, light } = brush(c);

  const wall = c.createLinearGradient(0, 0, 0, 242);
  wall.addColorStop(0, "#432d26");
  wall.addColorStop(0.52, "#955b42");
  wall.addColorStop(1, "#50322b");
  rect(wall, 0, 0, 480, 244);
  for (let x = 12; x < 480; x += 24) {
    rect("#321f2452", x, 0, 2, 229);
    rect("#f3a66e26", x + 2, 0, 1, 229);
  }
  light("#ffac5c51", 234, 90, 196);
  light("#ffb06446", 47, 166, 145);
  rect("#34231f", 0, 224, 480, 96);
  for (let y = 240; y < 320; y += 14) rect("#4d362d", 0, y, 480, 1);
  rect("#352321", 0, 219, 480, 6);
  rect("#ae6a4b", 0, 219, 480, 2);

  rect("#402821", 125, 44, 230, 129);
  rect("#b7754b", 132, 47, 216, 115);
  rect("#582f26", 138, 52, 204, 106);
  const sky = c.createLinearGradient(0, 55, 0, 158);
  sky.addColorStop(0, "#162a42");
  sky.addColorStop(1, "#627b90");
  rect(sky, 142, 56, 196, 101);
  c.save();
  c.beginPath();
  c.rect(142, 56, 196, 101);
  c.clip();
  light("#d7edff37", 289, 72, 30);
  oval("#e4eeee", 289, 72, 8, 8);
  poly(
    "#92a5ad",
    141,
    145,
    174,
    137,
    200,
    145,
    235,
    138,
    278,
    144,
    310,
    134,
    341,
    144,
    341,
    158,
    141,
    158,
  );
  for (let i = 0; i < 10; i++) {
    const x = 145 + i * 21;
    const top = 122 - ((i * 13) % 39);
    for (let j = 0; j < 3; j++) {
      const y = top + j * 8;
      poly("#304859", x, y, x + 6 + j * 2, y + 15, x - 6 - j * 2, y + 15);
      poly(
        "#8fa7b4",
        x,
        y,
        x + 5 + j * 2,
        y + 11,
        x,
        y + 8,
        x - 5 - j * 2,
        y + 11,
      );
    }
  }
  for (let i = 0; i < 43; i++)
    rect(
      i % 3 ? "#b3c9d4" : "#eef6ef",
      144 + ((i * 43) % 190),
      58 + ((i * 17) % 91),
      i % 4 ? 1 : 2,
      1,
    );
  c.restore();
  rect("#74442e", 235, 52, 10, 106);
  rect("#d29460", 235, 52, 2, 106);
  rect("#74442e", 137, 101, 206, 7);
  rect("#d29460", 137, 101, 206, 2);
  rect("#4d2e25", 120, 163, 240, 10);
  rect("#d79860", 120, 161, 240, 5);

  for (const x of [10, 367]) {
    rect("#402b25", x, 88, 103, 8);
    rect("#b8774b", x, 86, 103, 4);
    for (let i = 0; i < 4; i++) {
      const jar = x + 9 + i * 23;
      const y = 66 - (i % 2) * 7;
      rect(["#9a6547", "#5f684c", "#a24b39", "#c79c63"][i], jar, y, 15, 86 - y);
      rect("#f6c49156", jar + 2, y + 2, 2, 84 - y);
      rect("#dabe92", jar + 5, y + 7, 8, 7);
      rect("#5a392e", jar - 1, y - 3, 17, 4);
      rect("#9e6d4e", jar, y - 3, 15, 1);
    }
  }

  rect("#57352e", 5, 143, 97, 77);
  for (let row = 0; row < 7; row++)
    for (let col = -1; col < 5; col++) {
      const left = col * 21 + 7 + (row % 2) * 10;
      const x = Math.max(left, 5);
      const w = Math.min(left + 18, 102) - x;
      if (w > 0) rect(row % 2 ? "#94604a" : "#a26950", x, 146 + row * 10, w, 7);
    }
  rect("#c18559", 0, 136, 108, 6);
  rect("#61392c", 0, 142, 106, 5);
  oval("#332524", 53, 185, 29, 26);
  rect("#332524", 24, 184, 58, 31);
  oval("#b75132", 53, 207, 23, 4);
  poly(
    "#e07b43",
    31,
    208,
    35,
    198,
    41,
    200,
    42,
    187,
    48,
    179,
    54,
    194,
    59,
    190,
    62,
    182,
    71,
    208,
  );
  poly("#ffd18a", 39, 208, 47, 199, 48, 189, 56, 202, 61, 196, 65, 208);
  light("#ffb45c4a", 52, 193, 44);

  rect("#3f3830", 365, 154, 115, 67);
  rect("#817650", 365, 154, 115, 4);
  rect("#595444", 371, 164, 47, 52);
  rect("#595444", 422, 164, 48, 52);
  rect("#312d26", 372, 168, 43, 2);
  rect("#312d26", 424, 168, 44, 2);
  rect("#cd9f60", 402, 173, 7, 2);
  rect("#cd9f60", 430, 173, 7, 2);
  rect("#d29461", 357, 151, 123, 5);
  rect("#69412f", 357, 156, 123, 4);
  oval("#352a23", 445, 148, 18, 4);
  oval("#85765a", 444, 137, 12, 12);
  rect("#85765a", 432, 138, 24, 11);
  poly("#85765a", 434, 141, 426, 139, 424, 130, 428, 130, 437, 138);
  oval("#927e5e", 456, 137, 7, 7);
  oval("#7e503b", 456, 137, 4, 4);
  rect("#ba9c74", 435, 125, 17, 3);
  rect("#d1ad79", 442, 122, 4, 3);
  for (let i = 0; i < 112; i++) {
    const x = (i * 79) % 480,
      y = 6 + ((i * 47) % 216);
    if (x < 118 || x > 360) rect("#fbb77a16", x, y, 2, 2);
  }

  // Fir branches, hanging wire and empty sockets are baked into the room.
  for (let x = -6; x < 490; x += 6) {
    const y = 16 + 17 * Math.abs(Math.sin((x * Math.PI) / 244));
    poly("#253932", x - 10, y - 7, x + 8, y - 6, x + 12, y + 7, x - 6, y + 4);
    poly(
      x % 4 ? "#38614a" : "#4d6948",
      x - 6,
      y - 4,
      x + 6,
      y - 8,
      x + 3,
      y - 1,
      x + 10,
      y + 3,
      x - 2,
      y + 1,
    );
    rect("#9c5844", x + 1, y + 1, 2, 2);
  }
  for (const { x, y } of bulbs) rect("#433a29", x - 1, y + 3, 3, 5);
  return room;
}

function tableLayer() {
  const table = document.createElement("canvas");
  table.width = finaleWidth;
  table.height = finaleHeight;
  const { rect, poly, oval } = brush(table.getContext("2d")!);

  poly("#402b25", 47, 285, 66, 285, 63, 320, 45, 320);
  poly("#402b25", 413, 285, 433, 285, 435, 320, 416, 320);
  rect("#774a33", 53, 291, 5, 29);
  rect("#774a33", 421, 291, 5, 29);
  poly("#583729", 33, 278, 447, 278, 443, 296, 37, 296);
  rect("#3d2c25", 38, 291, 404, 5);
  poly("#ad744c", 86, 203, 394, 203, 447, 278, 33, 278);
  poly("#c59263", 86, 204, 394, 204, 412, 229, 68, 229);
  poly("#b78154", 68, 231, 412, 231, 428, 254, 51, 254);
  rect("#edb27b", 34, 277, 412, 3);
  for (let i = 0; i < 140; i++) {
    const y = 208 + ((i * 37) % 67);
    const edge = 89 - (y - 204) * 0.7;
    const x = edge + (((i * 59) % 100) / 100) * (480 - 2 * edge);
    rect(i % 3 ? "#73442e2e" : "#f8d3a548", x, y, 3 + (i % 6), 1);
  }
  // The runner and serving board follow the tabletop's perspective.
  poly("#6d3b35", 171, 204, 309, 204, 337, 278, 143, 278);
  poly("#925145", 178, 204, 302, 204, 327, 278, 153, 278);
  poly("#694136", 153, 278, 327, 278, 327, 298, 153, 298);
  rect("#b27155", 153, 279, 174, 2);
  for (const x of [156, 162, 312, 318]) {
    const back = 240 + (x - 240) * 0.7;
    poly("#d09872", back, 204, back + 1, 204, x + 2, 278, x, 278);
  }
  oval("#48312965", 240, 245, 114, 24);
  oval("#655246", 240, 238, 110, 22);
  oval("#b99871", 240, 235, 110, 22);
  oval("#e3c697", 240, 233, 103, 19);
  oval("#966d496a", 238, 229, 62, 13);

  for (const [x, y, color] of [
    [99, 245, "#587566"],
    [380, 240, "#994e40"],
  ] as const) {
    oval("#64433375", x + 2, y + 8, 19, 5);
    oval("#e0c49b", x, y + 6, 19, 5);
    oval(color, x + 12, y - 4, 7, 7);
    oval("#be8a5c", x + 12, y - 4, 4, 4);
    poly(color, x - 12, y - 13, x + 12, y - 13, x + 10, y + 4, x - 9, y + 4);
    oval(color, x, y + 2, 10, 5);
    oval("#e1c59c", x, y - 13, 12, 4);
    oval("#57372a", x, y - 13, 9, 2);
    rect("#efd8b5", x - 7, y - 7, 2, 8);
  }
  return table;
}

export function giftBackdrop() {
  const room = roomLayer();
  const c = room.getContext("2d")!;
  const { light, oval } = brush(c);
  for (const { x, y, color } of bulbs) {
    light(color + "68", x, y + 8, 15);
    oval(color, x, y + 8, 2.4, 3.4);
  }
  c.drawImage(tableLayer(), 0, 0);
  return room;
}

export function createGingerFinale() {
  const room = roomLayer();
  const table = tableLayer();
  return function paintFinale(
    canvas: HTMLCanvasElement,
    stage: number,
    shape: number,
    marks: Mark[],
    time: number,
    elapsed: number,
  ) {
    const c = canvas.getContext("2d")!;
    const { light, oval, rect } = brush(c);
    c.drawImage(room, 0, 0);
    for (const [i, { x, y, color }] of bulbs.entries()) {
      const pulse = 0.78 + 0.18 * Math.sin(time * 1.8 + i * 1.7);
      c.globalAlpha = pulse;
      light(color + "68", x, y + 8, 15);
      oval(color, x, y + 8, 2.4, 3.4);
      rect("#fff2d6", Math.round(x) - 1, Math.round(y) + 6, 1, 2);
    }
    c.globalAlpha = 1;

    const smash = stage === 9;
    const broken = smash && elapsed >= 2;
    const reach =
      smash && elapsed >= 0.7 && elapsed < 2.35
        ? Math.min(1, (elapsed - 0.7) / 0.43, (2.35 - elapsed) / 0.25)
        : 0;
    const strike = smash && elapsed >= 1.1 && elapsed < 2.2;
    const grishaX =
      330 - (stage === 7 ? 8 * Math.min(elapsed, 1) : 0) - 58 * reach;
    function actor(
      name: "masha" | "grisha",
      x: number,
      frame: number,
      lean = 0,
    ) {
      const sheet = winterSprite(name);
      if (!sheet) return;
      c.save();
      c.imageSmoothingEnabled = false;
      c.translate(Math.round(x), 203);
      c.rotate(lean);
      if (name === "grisha" && strike) {
        const lift = Math.min(1, (elapsed - 1.1) / 0.32);
        const swing = Math.min(1, Math.max(0, (elapsed - 1.78) / 0.22));
        c.translate(0, -22 * lift * (1 - swing));
        const bob = Math.round(Math.sin(time * 2.1));
        const top = -90 + bob;
        // Repose the sleeves from the original front-facing idle frame.
        c.save();
        c.beginPath();
        c.rect(-67, top, 134, 71);
        c.rect(-15, top + 71, 30, 63);
        c.clip();
        c.drawImage(sheet, 384, 0, 96, 96, -67, top, 134, 134);
        c.restore();
        for (const side of [-1, 1]) {
          c.save();
          c.translate(side * 20, top + 71);
          c.rotate(-side * lift * (1 - swing) * 2.52);
          c.drawImage(
            sheet,
            384 + (side < 0 ? 25 : 58),
            51,
            12,
            22,
            -6,
            0,
            16,
            29,
          );
          c.restore();
        }
        c.restore();
        return;
      }
      if (name === "masha") c.scale(-1, 1);
      const bob = Math.round(Math.sin(time * 2.1 + (name === "masha" ? 1 : 0)));
      c.drawImage(sheet, frame * 96, 0, 96, 96, -67, -90 + bob, 134, 134);
      c.restore();
    }
    actor("masha", 149, stage === 7 || broken ? 5 : 7);
    actor(
      "grisha",
      grishaX,
      stage === 7 || (stage === 8 && elapsed < 1.5) ? 5 : 7,
      -0.3 * reach,
    );

    // The worktop covers the lower bodies. The board and house sit in front of them.
    c.drawImage(table, 0, 0);
    c.save();
    c.translate(240 - 120 * 0.87, 119);
    c.scale(0.87, 0.87);
    c.imageSmoothingEnabled = true;
    paintHouse(c, shape, marks, {
      breakTime: broken ? Math.max(0.001, elapsed - 2) : 0,
    });
    if (broken && elapsed < 3) {
      const t = elapsed - 2;
      for (let i = 0; i < 36; i++)
        rect(
          i % 2 ? "#f8d8a8" : "#9f5132",
          120 + t * (((i * 71) % 196) - 98),
          90 + 50 * t - (26 + (i % 6) * 10) * Math.sin(t * Math.PI),
          2,
          2,
        );
    }
    c.restore();
  };
}
