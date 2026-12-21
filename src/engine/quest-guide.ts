/* RPGAtlas — optional external quest tracker and world guidance. GPL-3.0-or-later. */
import { ctx } from "./state/engine-context.js";
import { G } from "./state/game-state.js";
import { defaultWorld } from "./state/default-world.js";
import { scrollOffsetPx } from "./scenes/presentation-runtime.js";
import { UIStack } from "./ui-stack.js";

import {
  guidePhase,
  routeEntrance,
  transferDestinations,
  markerPosition,
  type QuestGuideEntry,
  type GuidePhase,
  type MapEvent,
  type Edge,
} from "../shared/quest-guidance.js";

export function attachQuestGuide(
  entries: QuestGuideEntry[],
  achievementVar: number,
): void {
  const location = document.querySelector<HTMLElement>("#guide-location")!;
  const badges = document.querySelector<HTMLElement>("#guide-badges")!;
  const chapter = document.querySelector<HTMLElement>("#guide-chapter")!;
  const objective = document.querySelector<HTMLElement>("#guide-objective")!;
  const phase = document.querySelector<HTMLElement>("#guide-phase")!;
  const timer = document.querySelector<HTMLElement>("#guide-timer")!;
  const notifications = document.querySelector<HTMLElement>("#guide-toast")!;
  const marker = document.createElement("div");
  marker.className = "world-marker";
  marker.hidden = true;
  const prompt = document.createElement("div");
  prompt.className = "world-prompt";
  prompt.textContent = "Z / Действие";
  prompt.hidden = true;
  ctx.stage.append(marker, prompt);
  let snapshot: unknown,
    previousId = 0,
    previousAchievements = 0;
  let toastEnd = 0,
    toastReady = 0;
  const pending: string[] = [];
  function set(el: HTMLElement, value: string) {
    if (el.textContent !== value) el.textContent = value;
  }
  function position(x: number, y: number, el: HTMLElement, offscreen: boolean) {
    const zoom = ctx.cameraZoom || 1,
      tile = 48;
    const player = G.player;
    const scroll = scrollOffsetPx();
    const viewW = ctx.SCREEN_W / zoom,
      viewH = ctx.SCREEN_H / zoom;
    const camX = Math.max(
      0,
      Math.min(
        ctx.map.width * tile - viewW,
        player.rx * tile + tile / 2 - viewW / 2 + scroll.x,
      ),
    );
    const camY = Math.max(
      0,
      Math.min(
        ctx.map.height * tile - viewH,
        player.ry * tile + tile / 2 - viewH / 2 + scroll.y,
      ),
    );
    const sx = (x * tile + tile / 2 - camX) * zoom,
      sy = (y * tile - camY) * zoom;
    const point = markerPosition(sx, sy, ctx.SCREEN_W, ctx.SCREEN_H);
    el.style.left = point.x + "px";
    el.style.top = point.y + "px";
    if (offscreen) {
      el.classList.toggle("direction", point.outside);
      el.style.setProperty("--direction", point.angle + "deg");
      el.setAttribute(
        "aria-label",
        point.outside ? "Направление к заданию" : "Цель задания",
      );
    }
  }
  function tick(now: number) {
    requestAnimationFrame(tick);
    const inMap = ctx.scene === "map" && ctx.map && G.player;
    const active = inMap
      ? entries.find((entry) => G.quests?.[entry.id]?.status === "active")
      : undefined;
    const total = inMap ? Number(G.vars?.[achievementVar] || 0) : 0;
    set(location, inMap ? ctx.map.name : "Главное меню");
    set(badges, String(total));
    set(
      chapter,
      active?.chapter ||
        (inMap && entries.every((e) => G.quests?.[e.id]?.status === "completed")
          ? "История завершена"
          : "Приключение"),
    );
    set(
      objective,
      active
        ? ctx.proj.quests.find((q: { id: number }) => q.id === active.id)
            ?.shortDesc || ""
        : "—",
    );
    const states: Record<GuidePhase, string> = {
      unavailable: "Недоступно",
      available: "Доступно",
      received: "Получено",
      "in-progress": "Выполняется",
      fulfilled: "Выполнено",
      completed: "Завершено",
    };
    set(
      phase,
      active
        ? states[
            guidePhase(
              active,
              G.quests[active.id],
              true,
              ctx.proj.quests
                .find((q: { id: number }) => q.id === active.id)
                ?.objectives?.map((o: { count?: number }) => o.count || 1),
            )
          ]
        : "",
    );
    const countdown = defaultWorld.timer;
    const seconds = Math.ceil(countdown.frames / 60);
    set(
      timer,
      inMap && (countdown.running || (active?.timed && countdown.frames === 0))
        ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
        : "—",
    );
    timer.classList.toggle(
      "urgent",
      !!inMap && countdown.running && seconds <= 20,
    );
    const id = active?.id || 0;
    if (snapshot !== G.quests || !inMap) {
      snapshot = G.quests;
      previousId = id;
      previousAchievements = total;
      pending.length = 0;
      toastEnd = 0;
      toastReady = 0;
      notifications.classList.remove("visible");
    } else {
      if (id !== previousId) {
        if (previousId && G.quests[previousId]?.status === "completed")
          pending.push("Задание выполнено!");
        if (id)
          pending.push(previousId ? "Задание обновлено!" : "Новое задание!");
        previousId = id;
      }
      if (total > previousAchievements) pending.push("Получено достижение!");
      previousAchievements = total;
    }
    if (now >= toastEnd && notifications.classList.contains("visible")) {
      notifications.classList.remove("visible");
      toastReady = now + 250;
    }
    if (now >= toastEnd && now >= toastReady && pending.length) {
      set(notifications, pending.shift()!);
      notifications.classList.add("visible");
      toastEnd = now + 1800;
    }
    marker.hidden = prompt.hidden = true;
    if (!inMap || ctx.menuOpen || ctx.blockingRun || UIStack.length) return;
    if (active) {
      let target;
      if (active.mapId === ctx.map.id) {
        target = ctx.evRTs.find(
          (rt: { ev: MapEvent; page: unknown }) =>
            rt.ev.id === active.eventId && rt.page,
        );
        if (target)
          target = { x: target.rx ?? target.ev.x, y: target.ry ?? target.ev.y };
      } else {
        const live: Edge[] = [];
        for (const rt of ctx.evRTs)
          for (const mapId of transferDestinations(rt.page?.commands))
            live.push({ mapId, event: rt.ev });
        target = routeEntrance(
          ctx.proj.maps,
          ctx.map.id,
          active.mapId,
          live,
          G.player.x,
          G.player.y,
        );
      }
      if (target) {
        marker.hidden = false;
        marker.classList.toggle(
          "return",
          active.kind === "return" && active.mapId === ctx.map.id,
        );
        marker.classList.toggle(
          "task",
          active.kind === "task" || active.mapId !== ctx.map.id,
        );
        position(target.x, target.y, marker, true);
      }
    }
    const adjacent = ctx.evRTs.find(
      (rt: {
        x: number;
        y: number;
        page?: { trigger: string; commands: unknown[] };
      }) =>
        rt.page &&
        ["action", "touch"].includes(rt.page.trigger) &&
        rt.page.commands.length &&
        Math.abs(rt.x - G.player.x) + Math.abs(rt.y - G.player.y) <= 1,
    );
    if (adjacent) {
      prompt.hidden = false;
      position(adjacent.x, adjacent.y + 1, prompt, false);
    }
  }
  requestAnimationFrame(tick);
}
