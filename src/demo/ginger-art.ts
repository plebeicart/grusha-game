/** Transparent raster cuts from the two supplied Gingerbread House sheets. */
const partNames = [
  "part-facade",
  "part-facade",
  "part-side-wall",
  "part-side-wall",
  "part-left-roof",
  "part-right-roof",
  "part-door",
  "part-chimney",
];
const treatArt: Record<number, readonly [string, number]> = {
  2: ["treat-mint", 15],
  3: ["treat-gumdrop", 12],
  4: ["treat-tile", 17],
  5: ["treat-dragee", 9],
  7: ["treat-star", 14],
  9: ["treat-chocolate", 13],
  10: ["treat-tree", 38],
  11: ["treat-snowman", 34],
  12: ["treat-snow", 30],
  13: ["treat-fence", 32],
  14: ["treat-gift", 22],
  15: ["treat-lantern", 25],
  16: ["treat-cane", 25],
  17: ["treat-wreath", 22],
  18: ["treat-mailbox", 27],
  19: ["treat-snowflake", 16],
  20: ["treat-cookie", 16],
};
const windows = ["window-round", "window-square", "window-heart"];
const sprinkles = ["sprinkle-red", "treat-dragee", "sprinkle-yellow"];
const images = new Map<string, HTMLImageElement>();
let roof: HTMLCanvasElement;
let facadeWithoutWindow: HTMLCanvasElement;
let sideWithoutWindow: HTMLCanvasElement;
let loaded = false;

export async function loadGingerArt() {
  const names = new Set([
    ...partNames,
    ...windows,
    ...sprinkles,
    ...Object.values(treatArt).map(([name]) => name),
  ]);
  await Promise.all(
    [...names].map(async (name) => {
      const image = new Image();
      image.src = "demo/art/gingerbread/" + name + ".png";
      await image.decode();
      images.set(name, image);
    }),
  );
  roof = prepareRoof(images.get("part-right-roof")!);
  facadeWithoutWindow = coverRoundWindow(
    images.get("part-facade")!,
    117,
    115,
    32,
    75,
    110,
  );
  sideWithoutWindow = coverRoundWindow(
    images.get("part-side-wall")!,
    117,
    121,
    55,
    53,
    123,
  );
  loaded = true;
}

function fit(
  g: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  size: number,
) {
  const sprite = images.get(name)!;
  const scale = size / Math.max(sprite.width, sprite.height);
  const w = Math.round(sprite.width * scale);
  const h = Math.round(sprite.height * scale);
  g.drawImage(sprite, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}

export function drawGingerWindow(
  g: CanvasRenderingContext2D,
  shape: number,
  x: number,
  y: number,
  size: number,
) {
  fit(g, windows[shape] ?? windows[0], x, y, size);
}

export function drawGingerPart(
  g: CanvasRenderingContext2D,
  id: number,
  x: number,
  y: number,
  size: number,
) {
  fit(g, partNames[id], x, y, size);
}

export function drawGingerTreat(
  g: CanvasRenderingContext2D,
  id: number,
  x: number,
  y: number,
  color: string,
) {
  if (id === 1) {
    for (let j = 0; j < 9; j++)
      fit(
        g,
        sprinkles[j % 3],
        x - 6 + ((j * 5) % 13),
        y - 5 + ((j * 7) % 11),
        3,
      );
    return;
  }
  const [name, size] = treatArt[id];
  fit(g, name, x, y, size);
  if (id === 5 && color !== "#fff9ea") {
    // The chosen icing colour fills the centre. Retain the sprite's rim and highlight.
    g.fillStyle = color;
    g.fillRect(x - 2, y - 1, 4, 3);
  }
}

// Copy cookie crumb from the same cutout into the round opening before
// placing a different window. The cutter artwork keeps its original window.
function coverRoundWindow(
  sprite: HTMLImageElement,
  cx: number,
  cy: number,
  radius: number,
  sampleX: number,
  sampleY: number,
) {
  const panel = document.createElement("canvas");
  panel.width = sprite.width;
  panel.height = sprite.height;
  const c = panel.getContext("2d")!;
  c.drawImage(sprite, 0, 0);
  const crumb = document.createElement("canvas");
  crumb.width = crumb.height = 8;
  crumb.getContext("2d")!.drawImage(sprite, sampleX, sampleY, 8, 8, 0, 0, 8, 8);
  c.beginPath();
  c.arc(cx, cy, radius, 0, Math.PI * 2);
  c.fillStyle = c.createPattern(crumb, "repeat")!;
  c.fill();
  return panel;
}

// The roof shares the walls' depth vector, about 44 px right and 9 px up.
// Reshape the cutout once so its ridge and eave have the same depth.
function prepareRoof(sprite: HTMLImageElement) {
  const tile = document.createElement("canvas");
  tile.width = 80;
  tile.height = 46;
  const c = tile.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  for (let y = 0; y < tile.height; y++) {
    const t = y / (tile.height - 1);
    const sourceY = Math.round(t * (sprite.height - 1));
    const sourceWidth = Math.min(sprite.width, 163 + 81 * t);
    c.drawImage(
      sprite,
      0,
      sourceY,
      sourceWidth,
      1,
      Math.round(34 * t),
      y,
      46,
      1,
    );
  }
  return tile;
}

const placements = [
  [69, 52, 70, 81],
  [109, 44, 70, 81],
  [69, 89, 46, 44],
  [132, 84, 46, 49],
  [64, 49, 45, 45],
  [102, 52, 80, 46],
  [90, 102, 28, 31],
  [145, 30, 24, 28],
];

export function assembleGingerPart(
  g: CanvasRenderingContext2D,
  id: number,
  shape: number,
) {
  g.save();
  const [x, y, w, h] = placements[id];
  g.translate(x, y);
  if (id === 2 || id === 3 || id === 5) g.transform(1, -0.2, 0, 1, 0, 0);
  let panel: CanvasImageSource = id === 5 ? roof : images.get(partNames[id])!;
  if (shape !== 0 && id === 0) panel = facadeWithoutWindow;
  if (shape !== 0 && id === 3) panel = sideWithoutWindow;
  g.drawImage(panel, 0, 0, w, h);
  if (shape !== 0 && id === 0) drawGingerWindow(g, shape, 35, 39, 20);
  if (shape !== 0 && id === 3) drawGingerWindow(g, shape, 23, 25, 21);
  g.restore();
}

export const gingerArtReady = () => loaded;
