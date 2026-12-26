import { loadGingerArt } from "./ginger-art";
import { installDebugMenu } from "./debug-menu";
import { isDebugPreview } from "./debug-session";
import { installCollection } from "./snowy";
import { ctx } from "../engine/state/engine-context";
import { autosaveNow } from "../engine/state/save";
import { attachQuestGuide } from "../engine/quest-guide";
import { attachAmbientWorld } from "./ambient-world";
import { loadArt, badge } from "./scene";
import * as story from "./story";
import * as voyage from "./voyage";
import { waves, weeds } from "./arcade";
import { attachNeva } from "./world";
import { attachDeck } from "./deck";
async function readJson(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
  return response.json();
}

function attachTouchControls(): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "[data-action]",
  )) {
    const action = button.dataset.action!;
    let pointer: number | null = null;
    const release = () => {
      pointer = null;
      ctx.Input.setTouchAction(action, false);
      button.classList.remove("held");
    };
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || pointer !== null) return;
      event.preventDefault();
      pointer = event.pointerId;
      button.setPointerCapture(pointer);
      button.classList.add("held");
      ctx.Input.setTouchAction(action, true);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, (event) => {
        if ((event as PointerEvent).pointerId === pointer) release();
      });
    }
    button.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      ctx.Input.setTouchAction(action, true);
      ctx.Input.setTouchAction(action, false);
    });
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) release();
    });
  }
}

async function start(): Promise<void> {
  let canOpenDebugMenu = () => false;
  installDebugMenu(() => canOpenDebugMenu());
  if (isDebugPreview()) {
    const { installDebugPreview } = await import("./debug-preview");
    installDebugPreview();
  } else canOpenDebugMenu = installCollection();
  const [project, assets, objectives, ambient] = await Promise.all([
    readJson("demo/project.json"),
    readJson("demo/assets.json"),
    readJson("demo/objectives.json"),
    readJson("demo/ambient.json"),
  ]);
  await Promise.all([loadArt(), loadGingerArt()]);
  Object.assign(window, {
    NevaObjectives: objectives,
    RPGATLAS_PROJECT: project,
    RPGATLAS_ASSETS: assets,
    Neva: {
      ...story,
      ...voyage,
      waves,
      weeds,
      badge,
      finishVoyage: async () => {
        if (isDebugPreview()) return;
        autosaveNow();
        const { toTitle } = await import("../engine/scenes/title");
        await toTitle();
      },
      save: () => autosaveNow(),
    },
  });
  ctx.externalTimerHud = true;
  await import("../engine/main.js");
  Object.assign(window, { RPGATLAS_DEMO_AUTOSAVE: autosaveNow });
  attachTouchControls();
  attachQuestGuide(objectives, 1);
  attachAmbientWorld(ambient);
  attachNeva();
  attachDeck();
  document.getElementById("demo-loading")?.remove();
}

start().catch((error: unknown) => {
  const loading = document.getElementById("demo-loading");
  document.getElementById("snowy")?.remove();
  if (loading)
    loading.textContent = "Не удалось загрузить игру. Обновите страницу.";
  console.error(error);
});
