/** Conversation controls for the voyage. Authored event commands still own
 * quests, dialogue, minigames and autosaves; no second story state machine. */
import { ctx } from "../engine/state/engine-context";
import { G } from "../engine/state/game-state";
import { Plugins } from "../engine/plugin-runtime";
import { deckSeats } from "./voyage";
import { runEventBlocking } from "../engine/scenes/map";

export function attachDeck() {
  const panel = document.createElement("div");
  panel.className = "deck-passengers";
  panel.setAttribute("aria-label", "Разговоры на катере");
  panel.hidden = true;
  ctx.stage.append(panel);
  const aboard = () => ctx.scene === "map" && ctx.map?.id === 3;
  const direction = ctx.Input.dir.bind(ctx.Input);
  ctx.Input.dir = (eightWay?: boolean) =>
    aboard() && !ctx.menuOpen ? -1 : direction(eightWay);
  const ready = () =>
    aboard() && !ctx.blockingRun && !ctx.menuOpen && !ctx.modalWorldPaused;
  const speak = (id: number) => {
    if (!ready()) return;
    const rt = ctx.evRTs.find((r: { ev: { id: number } }) => r.ev.id === id);
    if (rt?.page) void runEventBlocking(rt);
  };
  const speakers: HTMLButtonElement[] = [];
  for (const [index, name] of [
    "Папа",
    "Мама",
    "Дядя Лёша",
    "Тётя Ира",
  ].entries()) {
    const button = document.createElement("button");
    button.className = "deck-passenger";
    button.setAttribute("aria-label", name);
    button.title = name;
    button.dataset.nevaSpeaker = String(index + 1);
    button.addEventListener("click", () => speak(index + 1));
    panel.append(button);
    speakers.push(button);
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (!ready()) return;
      if (/^Digit[1-4]$/.test(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) speak(Number(e.code.slice(-1)));
      } else if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "Enter",
          "Space",
          "KeyZ",
        ].includes(e.code)
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat && ["Enter", "Space", "KeyZ"].includes(e.code)) {
          const focused = document.activeElement as HTMLElement | null;
          speak(
            Number(focused?.dataset.nevaSpeaker) ||
              (G.quests[6]?.status === "active" ? 2 : 1),
          );
        }
      }
    },
    { capture: true },
  );
  // Taps select conversations through real DOM buttons, never map paths.
  document.querySelector("#gamecanvas")!.addEventListener(
    "pointerdown",
    (e) => {
      if (aboard()) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
  Plugins.hooks.render.push(() => {
    if (!aboard()) return;
    for (const seat of deckSeats) {
      const button = speakers[seat.id - 1];
      button.style.left = `${Math.round(seat.x - seat.w / 2)}px`;
      button.style.top = `${Math.round(seat.y - seat.h / 2)}px`;
      button.style.width = `${seat.w}px`;
      button.style.height = `${seat.h}px`;
    }
  });
  Plugins.hooks.update.push(() => {
    panel.hidden = !ready();
    document.documentElement.classList.toggle("aboard", aboard());
    document.documentElement.classList.toggle(
      "at-pier",
      ctx.scene === "map" && ctx.map?.id === 2,
    );
    const target =
      G.quests[5]?.status === "active"
        ? 1
        : G.quests[6]?.status === "active"
          ? 2
          : 0;
    speakers.forEach((button, index) => {
      button.classList.toggle("current", index + 1 === target);
      button.setAttribute(
        "aria-current",
        index + 1 === target ? "step" : "false",
      );
    });
    if (!aboard() || ctx.menuOpen) return;
    // Discard any path/held touch carried across a transfer or loaded save.
    G.player.route = null;
    for (const action of ["left", "right", "up", "down", "ok"])
      ctx.Input.setTouchAction(action, false);
  });
}
