/* RPGAtlas — shared falling-item UI, controls and lifecycle. GPL-3.0-or-later. */
import { ctx } from "../state/engine-context.js";
import { pushUI, removeUI } from "../ui-stack.js";
import { Sfx } from "../../shared/deps.js";
import {
  CatcherModel,
  CATCH_Y,
  FIELD_WIDTH,
  BASKET_HALF,
  type CatcherConfig,
} from "./catcher-model.js";

export interface CatcherPresentation extends CatcherConfig {
  title: string;
  instructions: string;
  names: Record<string, string>;
  images: Record<string, string>;
  basket: string;
  palette: [string, string, string];
  comments: string[];
  winText: string;
  stack: boolean;
}
export interface CatcherResult {
  success: boolean;
  missed: number;
}

export async function playCatcher(
  config: CatcherPresentation,
): Promise<CatcherResult> {
  const sources = await Promise.all(
    Object.entries(config.images).map(async ([name, src]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [name, img] as const;
    }),
  );
  const images = Object.fromEntries(sources);
  return new Promise((resolve) => {
    const previousMenu = ctx.menuOpen;
    const previousPause = ctx.modalWorldPaused;
    ctx.menuOpen = true;
    ctx.modalWorldPaused = true;
    const win = document.createElement("section");
    win.className = "win catcher-game";
    win.innerHTML =
      '<header><h2></h2><p></p></header><div class="catcher-target"><img alt=""><strong></strong><span></span></div><canvas width="600" height="340" aria-label="Игровое поле"></canvas><div class="catcher-comment" role="status"></div><div class="catcher-result" hidden><h3></h3><button type="button" class="catcher-primary"></button><button type="button" class="catcher-back">Назад</button></div>';
    win.querySelector("h2")!.textContent = config.title;
    win.querySelector("p")!.textContent = config.instructions;
    const canvas = win.querySelector("canvas")!;
    const g = canvas.getContext("2d")!;
    g.imageSmoothingEnabled = false;
    const targetImage = win.querySelector<HTMLImageElement>(
      ".catcher-target img",
    )!;
    const needed = win.querySelector(".catcher-target strong")!;
    const score = win.querySelector(".catcher-target span")!;
    const comment = win.querySelector(".catcher-comment")!;
    const result = win.querySelector<HTMLElement>(".catcher-result")!;
    const primary =
      result.querySelector<HTMLButtonElement>(".catcher-primary")!;
    const abort = new AbortController();
    const opts = { signal: abort.signal };
    let model = new CatcherModel(config);
    let elapsedMisses = 0,
      pointer: number | null = null,
      last = 0,
      frame = 0,
      closed = false;
    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
    }[] = [];
    function close(success: boolean) {
      if (closed) return;
      closed = true;
      abort.abort();
      cancelAnimationFrame(frame);
      ctx.menuOpen = previousMenu;
      ctx.modalWorldPaused = previousPause;
      removeUI(ui);
      resolve({ success, missed: elapsedMisses + model.mistakes });
    }
    function retry() {
      elapsedMisses += model.mistakes;
      model = new CatcherModel(config);
      pointer = null;
      particles.length = 0;
      result.hidden = true;
      comment.textContent = "";
      last = 0;
    }
    function accept() {
      if (model.outcome === "won") close(true);
      else if (model.outcome === "lost") retry();
    }
    const ui = {
      el: win,
      onClose: () => close(false),
      onKey(action: string) {
        if (action === "ok" && model.outcome !== "playing") accept();
        if (action === "cancel") close(false);
      },
    };
    primary.addEventListener("click", accept, opts);
    result
      .querySelector(".catcher-back")!
      .addEventListener("click", () => close(false), opts);
    function point(event: PointerEvent) {
      const r = canvas.getBoundingClientRect();
      pointer = Math.max(
        BASKET_HALF,
        Math.min(
          FIELD_WIDTH - BASKET_HALF,
          ((event.clientX - r.left) * FIELD_WIDTH) / r.width,
        ),
      );
    }
    canvas.addEventListener(
      "pointerdown",
      (event) => {
        event.preventDefault();
        canvas.setPointerCapture(event.pointerId);
        point(event);
      },
      opts,
    );
    canvas.addEventListener(
      "pointermove",
      (event) => {
        if (canvas.hasPointerCapture(event.pointerId)) point(event);
      },
      opts,
    );
    canvas.addEventListener(
      "pointercancel",
      () => {
        pointer = null;
      },
      opts,
    );
    window.addEventListener(
      "blur",
      () => {
        pointer = null;
        model.velocity = 0;
        last = 0;
      },
      opts,
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) {
          pointer = null;
          model.velocity = 0;
          last = 0;
        }
      },
      opts,
    );
    function paint(dt: number) {
      const [bg, accent, floor] = config.palette;
      g.fillStyle = bg;
      g.fillRect(0, 0, 600, 340);
      g.fillStyle = accent;
      for (let x = 20; x < 600; x += 80)
        for (let y = 16; y < 270; y += 52) g.fillRect(x, y, 4, 4);
      g.fillStyle = floor;
      g.fillRect(0, 310, 600, 30);
      g.fillStyle = accent;
      g.fillRect(0, 309, 600, 2);
      for (const drop of model.drops)
        g.drawImage(
          images[drop.kind],
          Math.round(drop.x - 22),
          Math.round(
            drop.previousY + (drop.y - drop.previousY) * model.alpha - 22,
          ),
          44,
          44,
        );
      g.drawImage(
        images[config.basket],
        Math.round(model.renderX - 40),
        CATCH_Y - 10,
        80,
        64,
      );
      const caught = config.target.slice(0, model.caught);
      caught.forEach((kind, i) => {
        const x = config.stack
          ? model.renderX - 25
          : model.renderX - 30 + (i % 3) * 19;
        const y = config.stack
          ? CATCH_Y + 18 - i * 12
          : CATCH_Y + 10 - Math.floor(i / 3) * 10;
        g.drawImage(
          images[kind],
          Math.round(x),
          y,
          config.stack ? 50 : 25,
          config.stack ? 35 : 25,
        );
      });
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 100 * dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        g.fillStyle = "#ffde8a";
        g.fillRect(Math.round(p.x), Math.round(p.y), 4, 4);
      }
    }
    function tick(now: number) {
      if (closed) return;
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      if (
        !document.hidden &&
        document.hasFocus() &&
        model.outcome === "playing"
      ) {
        const direction =
          Number(ctx.Input.pressed("right")) -
          Number(ctx.Input.pressed("left"));
        if (direction) pointer = null;
        model.advance(dt, direction, pointer, (drop, correct) => {
          Sfx.play(correct ? "cursor" : "buzzer");
          comment.textContent = correct
            ? "Отлично!"
            : config.comments[(model.mistakes - 1) % config.comments.length];
          if (correct)
            for (let i = 0; i < 9; i++)
              particles.push({
                x: drop.x,
                y: CATCH_Y,
                vx: (i - 4) * 25,
                vy: -60 - i * 6,
                life: 0.45,
              });
        });
      }
      const next = model.needed;
      if (next) {
        if (targetImage.getAttribute("src") !== config.images[next])
          targetImage.src = config.images[next];
        targetImage.alt = config.names[next];
        needed.textContent = config.names[next];
      } else {
        targetImage.removeAttribute("src");
        targetImage.alt = "";
        needed.textContent = "Заказ готов";
      }
      const scoreText = `${model.caught}/${config.target.length} · Ошибки: ${model.mistakes}/${config.maxMistakes}`;
      if (score.textContent !== scoreText) score.textContent = scoreText;
      paint(Math.min(dt, 0.05));
      if (model.outcome !== "playing" && result.hidden) {
        result.hidden = false;
        result.querySelector("h3")!.textContent =
          model.outcome === "won" ? config.winText : "Попробуем ещё раз?";
        primary.textContent =
          model.outcome === "won" ? "Продолжить" : "Повторить";
        Sfx.play(model.outcome === "won" ? "levelup" : "buzzer");
      }
      frame = requestAnimationFrame(tick);
    }
    ctx.uiLayer.appendChild(win);
    pushUI(ui);
    frame = requestAnimationFrame(tick);
  });
}
