import { isDebugPreview, previewOverlayActive } from "./debug-session";
import { ctx } from "../engine/state/engine-context";
import { G } from "../engine/state/game-state";
import { Sfx } from "../shared/deps";
const images = new Map<string, HTMLImageElement | HTMLCanvasElement>();
export const art = (name: string) => images.get(name)!;
export const MAIN_CRUISER = "neva-cruiser-ready";
export async function loadArt() {
  await Promise.all(
    [
      "panorama",
      "gulf",
      "gps",
      "neva-cruiser",
      "neva-cruiser-seats",
      "neva-cruiser-near-seat",
      "neva-cruiser-foreground",
      "neva-seated-father",
      "neva-seated-mother",
      "neva-seated-grisha",
      "neva-seated-masha",
      "neva-cruiser-aft-rail",
      "neva-cruiser-overhead",
      "propeller",
      "kelp0",
      "kelp1",
      "kelp2",
      "town-map",
      "pier-map",
      "cabin-map",
      "wave-water",
      "boat-top1",
      "boat1",
      "boat3",
      "grisha",
      "masha",
      "sailor",
      "mother",
      "father",
      "friend",
      "guest",
      "local",
      "tourist",
      "barista",
      "guide",
      "student",
      "artist",
    ].map(async (n) => {
      const i = new Image();
      i.src = "demo/art/" + n + ".png";
      await i.decode();
      // Authored side views face left. Decode a canonical right-facing view
      // once; signed scene scale mirrors hull, occupants and wake together.
      if (/^boat[13]$/.test(n)) {
        const c = document.createElement("canvas");
        c.width = i.width;
        c.height = i.height;
        const g = c.getContext("2d")!;
        g.translate(c.width, 0);
        g.scale(-1, 1);
        g.drawImage(i, 0, 0);
        images.set(n, c);
        return;
      }
      images.set(n, i);
    }),
  );
  // Match the driver's two grips to the rim in the 1280 × 640 hull artwork.
  // The near chair sits in front of the driver's legs, behind its passenger.
  // The rear bench stays clear until boarding.
  const hull = art("neva-cruiser");
  const ready = document.createElement("canvas");
  ready.width = hull.width;
  ready.height = hull.height;
  const g = ready.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.drawImage(hull, 0, 0);
  g.drawImage(art("neva-cruiser-seats"), 0, 0);
  g.drawImage(art("neva-seated-father"), 592, 113, 222, 206);
  // Reuse the actual backrests as occluders, leaving the cushions behind.
  g.drawImage(art("neva-cruiser-seats"), 559, 175, 95, 155, 559, 175, 95, 155);
  const chair = art("neva-cruiser-near-seat");
  g.drawImage(chair, 681, 301);
  g.drawImage(art("neva-seated-mother"), 695, 247, 185, 210);
  g.drawImage(chair, 0, 0, 95, 155, 681, 301, 95, 155);
  g.drawImage(art("neva-cruiser-foreground"), 0, 0);
  images.set(MAIN_CRUISER, ready);
}
let muted = false;
export function muteAudio(value: boolean) {
  muted = value;
}
export function sound(name: string) {
  if (muted) return;
  if (name === "splash" || name === "boat") Sfx.noise(0.5, 0.04, 600);
  else
    Sfx.tone(
      name === "gull" ? 1100 : name === "buzz" ? 190 : 740,
      0.14,
      "sine",
      0.04,
      name === "gull" ? 650 : 980,
    );
}
export function badge(id: number) {
  if (isDebugPreview() || G.inv.item[id]) return;
  G.inv.item[id] = 1;
  G.vars[1] = (G.vars[1] || 0) + 1;
  document.querySelector("#award")!.textContent =
    "★ " + ctx.proj.items.find((i: { id: number }) => i.id === id).name;
  sound("win");
}
export interface Scene {
  g: CanvasRenderingContext2D;
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  meter: HTMLElement;
  caption: HTMLElement;
  buttons: HTMLDivElement;
  button: (text: string, cb?: () => void) => HTMLButtonElement;
  animate: (fn: (dt: number, t: number) => boolean) => Promise<void>;
  wait: (seconds: number) => Promise<void>;
  next: (label?: string) => Promise<void>;
}
export async function runScene(
  id: string,
  title: string,
  body: (s: Scene) => Promise<void>,
) {
  const prior = ctx.modalWorldPaused;
  ctx.modalWorldPaused = true;
  const abort = new AbortController(),
    el = document.createElement("section");
  el.className = "scene";
  el.dataset.scene = id;
  el.innerHTML =
    '<h2></h2><div class="meter"></div><canvas width="720" height="360"></canvas><div class="caption" aria-live="polite"></div><div class="buttons"></div>';
  el.querySelector("h2")!.textContent = title;
  ctx.stage.append(el);
  // Capture on document so scene listeners on window receive keys first.
  const block = (e: Event) => {
    e.stopImmediatePropagation();
  };
  document.addEventListener("keydown", block, {
    capture: true,
    signal: abort.signal,
  });
  document.addEventListener("keyup", block, {
    capture: true,
    signal: abort.signal,
  });
  const canvas = el.querySelector("canvas")!,
    g = canvas.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const s: Scene = {
    g,
    canvas,
    signal: abort.signal,
    meter: el.querySelector(".meter")!,
    caption: el.querySelector(".caption")!,
    buttons: el.querySelector(".buttons")!,
    button(text, cb) {
      const b = document.createElement("button");
      b.textContent = text;
      b.addEventListener("click", () => cb?.(), { signal: abort.signal });
      s.buttons.append(b);
      return b;
    },
    animate(fn) {
      return new Promise((resolve) => {
        let last = 0,
          t = 0,
          note = -1;
        function frame(now: number) {
          if (abort.signal.aborted) return resolve();
          const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
          last = now;
          if (previewOverlayActive()) {
            requestAnimationFrame(frame);
            return;
          }
          if (!document.hidden) t += dt;
          const beat = Math.floor(t * 5);
          if (
            !muted &&
            !document.hidden &&
            ["waves", "weeds"].includes(id) &&
            beat !== note
          ) {
            note = beat;
            Sfx.tone(
              [330, 392, 494, 659, 494, 392, 440, 587][beat % 8],
              0.15,
              "triangle",
              0.025,
            );
          }
          if (fn(document.hidden ? 0 : dt, t)) resolve();
          else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
    },
    wait(seconds) {
      return s.animate((_d, t) => t >= seconds);
    },
    next(label = "Дальше") {
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          b.remove();
          window.removeEventListener("keydown", key, { capture: true });
          resolve();
        };
        const b = s.button(label, finish);
        const key = (e: KeyboardEvent) => {
          if (e.code === "Enter" && !e.repeat) {
            e.preventDefault();
            finish();
          }
        };
        window.addEventListener("keydown", key, {
          capture: true,
          signal: abort.signal,
        });
      });
    },
  };
  try {
    await body(s);
  } finally {
    abort.abort();
    document.removeEventListener("keydown", block, { capture: true });
    document.removeEventListener("keyup", block, { capture: true });
    el.remove();
    ctx.modalWorldPaused = prior;
    window.dispatchEvent(new Event("blur"));
  }
}
