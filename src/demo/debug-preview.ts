import { ctx } from "../engine/state/engine-context";
import { G } from "../engine/state/game-state";
import { refreshAllPages } from "../engine/scenes/map-runtime";
import { runEventBlocking } from "../engine/scenes/map";
import { newGame } from "../engine/scenes/title";
import { render } from "../engine/render-glue";
import { fadeTo } from "../engine/message";
import { kitchen } from "./kitchen";
import { stories } from "./collection";
import { debugScene, validDebugScene } from "./debug-session";
import * as voyage from "./voyage";
import { waves, weeds } from "./arcade";

type Entry = {
  map: number;
  x: number;
  y: number;
  quest: number;
  event?: number;
  scene?: () => Promise<void>;
};
const entries: Record<string, Entry> = {
  phone: { map: 1, x: 7, y: 8, quest: 0, event: 1 },
  walk: { map: 1, x: 7, y: 8, quest: 1 },
  arch: { map: 1, x: 7, y: 8, quest: 1, event: 2 },
  bridge: { map: 1, x: 7, y: 8, quest: 1, event: 3 },
  gps: { map: 1, x: 7, y: 8, quest: 1, event: 4 },
  guide: { map: 1, x: 23, y: 15, quest: 2, event: 5 },
  fleet: { map: 1, x: 23, y: 15, quest: 2, scene: voyage.fleet },
  pier: { map: 2, x: 7, y: 2, quest: 4 },
  sailor: { map: 2, x: 8, y: 8, quest: 4, event: 1 },
  board: { map: 2, x: 8, y: 8, quest: 4, scene: voyage.board },
  deck: { map: 3, x: 7, y: 10, quest: 5 },
  cruise: { map: 3, x: 7, y: 10, quest: 5, scene: voyage.cruise },
  waves: { map: 3, x: 7, y: 10, quest: 5, scene: waves },
  stop: { map: 3, x: 7, y: 10, quest: 5, scene: voyage.stop },
  weeds: { map: 3, x: 7, y: 10, quest: 6, scene: weeds },
  resume: { map: 3, x: 7, y: 10, quest: 6, scene: voyage.resume },
  free: { map: 3, x: 7, y: 10, quest: 7 },
};

export function installDebugPreview() {
  const root = document.querySelector<HTMLElement>("#snowy")!;
  root.innerHTML =
    '<div class="view"><div class="panel">Загрузка отладочной сцены…</div></div>';
  let launched = false;
  let cleanup: (() => void) | undefined;
  async function launch() {
    const id = debugScene!;
    if (!validDebugScene(id)) throw new Error("Неизвестная сцена: " + id);
    cleanup?.();
    cleanup = undefined;
    if (id.startsWith("kitchen-")) {
      const stage = Number(id.slice(8));
      const view = root.querySelector<HTMLElement>(".view")!;
      root.hidden = false;
      view.className = "view kitchen";
      cleanup = kitchen(
        view,
        false,
        stage >= 11,
        () => {
          cleanup?.();
          cleanup = undefined;
          view.textContent = "Предпросмотр завершён. Выберите «Сцены · F2».";
        },
        stage,
      );
      return;
    }
    const entry = entries[id];
    ctx.modalWorldPaused = true;
    await newGame({ mapId: entry.map, x: entry.x, y: entry.y });
    G.saveDisabled = true;
    for (let q = 1; q <= entry.quest; q++) {
      G.quests[q] = {
        status: q === entry.quest ? "active" : "completed",
        objectives: [{ current: q === entry.quest ? 0 : 1 }],
        rewardsApplied: q < entry.quest,
      };
    }
    for (let i = 1; i <= 4; i++) {
      if (
        entry.quest > 1 ||
        (entry.quest === 1 && i === 1) ||
        (entry.event && entry.map === 1 && i < entry.event)
      )
        G.selfSw["1:" + i + ":A"] = true;
    }
    if (entry.map === 1 && entry.event && entry.event >= 2 && entry.event <= 4)
      for (let i = 1; i < entry.event; i++) G.switches[i] = true;
    if (entry.quest > 1) G.vars[2] = 1;
    refreshAllPages();
    root.hidden = true;
    await render();
    await fadeTo(0, 0);
    ctx.modalWorldPaused = false;
    if (entry.event) {
      const target = ctx.evRTs.find(
        (rt: { ev: { id: number } }) => rt.ev.id === entry.event,
      );
      if (!target?.page) throw new Error("Событие недоступно");
      await runEventBlocking(target);
    } else if (entry.scene) await entry.scene();
  }
  Object.assign(window, {
    RPGATLAS_GAME_ID: stories[0].id,
    RPGATLAS_READ_ONLY_SAVE: true,
    RPGATLAS_TITLE: () => {
      if (!launched) {
        launched = true;
        void launch().catch((error: unknown) => {
          root.hidden = false;
          root.textContent = String(error);
          console.error(error);
        });
      }
      return new Promise<number | null>(() => {});
    },
  });
  window.addEventListener("pagehide", () => cleanup?.(), { once: true });
}
