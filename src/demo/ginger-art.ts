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

// Back and side walls share the corresponding cutters. The near side
// is sheared into the same perspective as the roof and the front panel.
const placements = [
  [69, 52, 70, 81],
  [111, 42, 67, 81],
  [69, 89, 46, 44],
  [137, 89, 44, 44],
  [59, 43, 48, 47],
  [103, 42, 84, 49],
  [91, 103, 26, 30],
  [148, 27, 24, 28],
];

export function assembleGingerPart(g: CanvasRenderingContext2D, id: number) {
  g.save();
  const [x, y, w, h] = placements[id];
  g.translate(x, y);
  if (id === 2 || id === 3) g.transform(1, -0.22, 0, 1, 0, 0);
  g.drawImage(images.get(partNames[id])!, 0, 0, w, h);
  g.restore();
}

export const gingerArtReady = () => loaded;
