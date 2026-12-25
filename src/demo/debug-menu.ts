import { ctx } from "../engine/state/engine-context";
import {
  isDebugPreview,
  nevaScenes,
  kitchenStages,
  validDebugScene,
} from "./debug-session";

export function installDebugMenu(canOpen: () => boolean) {
  let taps = 0,
    lastTap = 0;
  let overlay: HTMLDivElement | undefined;
  let frame: HTMLIFrameElement | undefined;
  let menu: HTMLElement | undefined;
  let previousPause = false;
  let previousFocus: HTMLElement | null = null;
  const inert = new Set<HTMLElement>();
  function close() {
    overlay?.remove();
    overlay = frame = menu = undefined;
    document.documentElement.removeAttribute("data-debug-overlay");
    for (const element of inert) element.inert = false;
    inert.clear();
    ctx.modalWorldPaused = previousPause;
    window.dispatchEvent(new Event("blur"));
    previousFocus?.focus({ preventScroll: true });
  }
  function launch(id: string) {
    if (!overlay || !menu || !validDebugScene(id)) return;
    frame?.remove();
    frame = document.createElement("iframe");
    frame.title = "Отладочная сцена";
    frame.className = "debug-frame";
    frame.dataset.previewScene = id;
    const url = new URL(location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("debugScene", id);
    frame.src = url.href;
    overlay.append(frame);
    menu.hidden = true;
    overlay.querySelector<HTMLElement>(".debug-name")!.textContent =
      nevaScenes.find(([key]) => key === id)?.[1] ??
      kitchenStages[Number(id.slice(8))];
    frame.focus();
  }
  function toggle() {
    if (isDebugPreview()) {
      if (window.parent !== window)
        window.parent.postMessage("snowy-debug-toggle", location.origin);
      return;
    }
    if (overlay && menu) {
      if (menu.hidden) {
        if (frame) frame.inert = true;
        menu.hidden = false;
        menu.querySelector("button")?.focus();
      } else if (frame) {
        menu.hidden = true;
        frame.inert = false;
        frame.focus();
      } else close();
      return;
    }
    if (!canOpen()) return;
    previousFocus = document.activeElement as HTMLElement | null;
    previousPause = ctx.modalWorldPaused;
    ctx.modalWorldPaused = true;
    window.dispatchEvent(new Event("blur"));
    document.documentElement.setAttribute("data-debug-overlay", "");
    overlay = document.createElement("div");
    overlay.className = "debug-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Выбор отладочной сцены");
    overlay.innerHTML =
      '<div class="debug-toolbar"><b class="debug-name">Snowy Love · Отладка</b><button data-debug-toggle>Сцены · F2</button><button data-debug-close>Выйти</button></div><section class="debug-menu" aria-label="Отладочное меню"><h2>Прогулка по Петербургу</h2><div class="debug-list"></div><h2>Gingerbread House</h2><div class="debug-list"></div></section>';
    const panel = overlay.querySelector<HTMLElement>(".debug-menu")!;
    menu = panel;
    const lists = panel.querySelectorAll(".debug-list");
    for (const [index, scenes] of [
      nevaScenes,
      kitchenStages.map((label, i) => ["kitchen-" + i, label]),
    ].entries()) {
      for (const [id, label] of scenes) {
        const button = document.createElement("button");
        button.dataset.debugScene = id;
        button.textContent = label;
        button.onclick = () => launch(id);
        lists[index].append(button);
      }
    }
    overlay.querySelector<HTMLButtonElement>("[data-debug-toggle]")!.onclick =
      toggle;
    overlay.querySelector<HTMLButtonElement>("[data-debug-close]")!.onclick =
      close;
    for (const element of document.body.children)
      if (element instanceof HTMLElement && !element.inert) {
        inert.add(element);
        element.inert = true;
      }
    document.body.append(overlay);
    panel.querySelector("button")?.focus();
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "F2" && e.code !== "F2") {
        if (overlay) e.stopImmediatePropagation();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) toggle();
    },
    true,
  );
  window.addEventListener(
    "keyup",
    (e) => {
      if (overlay) e.stopImmediatePropagation();
    },
    true,
  );
  window.addEventListener(
    "click",
    (e) => {
      if (
        !(e.target instanceof Element) ||
        !e.target.closest(
          ".brand img, body > header strong, .workshop header b, .scene h2, .debug-name",
        )
      )
        return;
      const now = performance.now();
      taps = now - lastTap < 600 ? taps + 1 : 1;
      lastTap = now;
      if (taps === 5) {
        taps = 0;
        toggle();
      }
    },
    true,
  );
  window.addEventListener("message", (e) => {
    if (
      frame &&
      e.origin === location.origin &&
      e.source === frame.contentWindow &&
      e.data === "snowy-debug-toggle"
    )
      toggle();
  });
}
