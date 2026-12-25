import { art } from "./scene";

type Hero = "masha" | "grisha";
const winter = new Map<Hero, HTMLCanvasElement>();

// Dress only the Neva poses used in the kitchen. Keep the source sheets immutable.
export function winterSprite(name: Hero) {
  const cached = winter.get(name);
  if (cached) return cached;
  const source = art(name);
  if (!source) return;
  const sheet = document.createElement("canvas");
  sheet.width = source.width;
  sheet.height = source.height;
  const ctx = sheet.getContext("2d")!;
  ctx.drawImage(source, 0, 0);
  const girl = name === "masha";
  const knit = girl ? "#c83549" : "#126753";
  const shade = girl ? "#86253c" : "#113f43";
  const trim = girl ? "#ff7780" : "#47ae86";
  const linen = "#fff1cb";
  const ribbon = girl ? "#20735b" : "#c33846";

  function dress(
    frame: number,
    top: number,
    waist: number,
    center: number,
    side = false,
  ) {
    const left = frame * 96;
    const base = side ? 96 : 0;
    const pixels = ctx.getImageData(left, base, 96, 96).data;
    ctx.save();
    ctx.translate(left, base);
    for (let y = top; y < waist + 10; y++) {
      for (let x = 24; x < 72; x++) {
        const i = (96 * y + x) * 4;
        const r = pixels[i],
          g = pixels[i + 1],
          b = pixels[i + 2];
        if (pixels[i + 3] < 220) continue;
        const dx = x - center,
          d = Math.abs(dx),
          v = y - waist;
        // Preserve the original hair, chin, hands and the crossed arms.
        const warm = r > g + 15 && r > b + 11;
        if (
          warm &&
          (y < top + 5 ||
            frame === 5 ||
            (girl && frame === 7) ||
            y >= waist + 1 ||
            side)
        )
          continue;
        if (v >= 0 && d > 10) continue;
        if (v < 0 && d > 19) continue;
        let color = d > 10 ? shade : knit;
        if (v === -3 || v === -4) color = trim;
        if (v === -7 && d > 10) color = linen;
        if (v === -10 && d > 10) color = trim;
        // Straps, bib, apron skirt, tied belt and embroidered fir.
        const bib = side ? dx <= -7 : d <= 6;
        if (
          (side ? dx === -7 : d === 6 || d === 7) ||
          (v >= -8 && bib) ||
          v >= 0
        )
          color = linen;
        if (v === 0 || v === 1) color = ribbon;
        if (v === 8) color = "#dcaa73";
        if (!side && v >= -6 && v <= -2 && d <= Math.floor((v + 6) / 2) * 1.5)
          color = ribbon;
        if (!side && v === -7 && d <= 1) color = "#e8a12c";
        if (v >= 3 && v <= 6 && d <= 4) color = "#ebbb86";
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.restore();
  }
  if (girl) {
    dress(4, 53, 66, 48);
    dress(5, 48, 61, 48);
    dress(7, 51, 63, 51);
  } else {
    dress(4, 51, 67, 48);
    dress(5, 47, 62, 47);
    dress(7, 47, 63, 50);
    for (let frame = 0; frame < 4; frame++) dress(frame, 51, 65, 48, true);
  }
  winter.set(name, sheet);
  return sheet;
}
