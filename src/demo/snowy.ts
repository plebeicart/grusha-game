import { giftRoom } from "./gifts";
import { kitchen } from "./kitchen";
import { cover as illustration } from "./hearth";
import { ginger } from "./collection";
import { ctx } from "../engine/state/engine-context";
import {
  audioVol,
  loadOptions,
  setOptAudio,
} from "../engine/state/player-options";
import {
  type Story,
  mostRecent,
  stories,
  latest,
  award,
  total,
  progress,
  earned,
  collected,
  read,
  write,
} from "./collection";

const flake =
  '<svg class="crystal" viewBox="0 0 17 17" aria-hidden="true"><path stroke="currentColor" fill="none" d="M8.5 0v17M0 8.5h17M2 2l13 13M2 15L15 2M5 1l3.5 3.5L12 1M5 16l3.5-3.5L12 16M1 5l3.5 3.5L1 12M16 5l-3.5 3.5L16 12"/></svg>';
const button = (id: string, label: string, disabled = false) =>
  `<button data-id="${id}" ${disabled ? "disabled" : ""}>${label}</button>`;
const back = button("home", "В главное меню");
const meter = (n: number, max: number) =>
  `<progress value="${n}" max="${max || 1}"></progress>`;
export function installCollection() {
  const root = document.querySelector<HTMLElement>("#snowy")!;
  const story =
    stories.find((s) => location.pathname.endsWith("/" + s.entry)) ??
    stories[0];
  const inert = new Set<HTMLElement>();
  let pin = "",
    unlocked = false,
    busy = false,
    page = "passcode";
  let launch: ((slot: number | null) => void) | undefined;
  let pending: number | null | undefined;
  let active = false;
  const reduced = () => read("motion") === "off";
  root.classList.toggle("still", reduced());
  root.innerHTML = '<div class="snow"></div><div class="view"></div>';
  const view = root.querySelector<HTMLElement>(".view")!;
  const snow = root.querySelector<HTMLElement>(".snow")!;
  snow.innerHTML = Array.from(
    { length: 72 },
    (_, i) =>
      `<i style="left:${Math.random() * 100}%;width:${(i % 3) + 1}px;animation-duration:${6 + (i % 10)}s;animation-delay:-${Math.random() * 16}s"></i>`,
  ).join("");
  let closeKitchen: (() => void) | undefined;
  function bake(resume: boolean) {
    show("kitchen", "");
    closeKitchen = kitchen(view, resume, false, home);
  }
  function show(name: string, html: string) {
    closeKitchen?.();
    closeKitchen = undefined;
    root.scrollTop = 0;
    page = name;
    view.className = "view " + name;
    view.innerHTML = html;
    view
      .querySelector<HTMLButtonElement>("button:enabled")
      ?.focus({ preventScroll: true });
  }
  function lock() {
    show(
      "passcode",
      `<div class="panel"><div class="padlock"></div><h2>Чтобы открыть игру, введите пароль</h2><div class="digits"></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "C", 0, "←"].map((x) => button(String(x), String(x))).join("")}</div></div>`,
    );
    digits();
  }
  function digits() {
    view.querySelector(".digits")!.innerHTML = Array.from(
      { length: 8 },
      (_, i) => `<b>${pin[i] || ""}</b>`,
    ).join("");
  }
  async function enter(id: string) {
    if (busy) return;
    if (id === "C") pin = "";
    else if (id === "←") pin = pin.slice(0, -1);
    else if (/^\d$/.test(id)) pin += id;
    digits();
    if (pin.length !== 8) return;
    busy = true;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pin));
    unlocked = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("") === "c4a5d86b0c3e93cc866bc1a488feaecdc639cad7ef8bda2bec0f692685b4db21";
    if (unlocked && read("full") === "yes") void fullscreen(true);
    const panel = view.firstElementChild!;
    panel.classList.add(unlocked ? "success" : "wrong");
    await panel.animate(
      unlocked
        ? [{ opacity: 1 }, { opacity: 0, transform: "scale(1.13)" }]
        : [0, -10, 10, -8, 8, 0].map((x) => ({
            transform: `translateX(${x}px)`,
          })),
      reduced() ? 0 : unlocked ? 750 : 430,
    ).finished;
    pin = "";
    busy = false;
    if (!unlocked) {
      lock();
      return;
    }
    const url = new URL(location.href);
    const request = url.searchParams.get("launch");
    if (request !== null) {
      url.searchParams.delete("launch");
      history.replaceState(null, "", url);
      if (request === "new") return play(null);
      if (latest(story)?.slot === Number(request)) return play(Number(request));
    }
    home();
  }
  function home() {
    const save = mostRecent();
    const n = collected(),
      open = total > 0 && n === total;
    const breaking = open && !read("opened:stories:" + total);
    show(
      "home",
      `<div class="brand"><img src="demo/art/love.webp" alt="Snowy Love"><div>SMS and g6g</div>
 ${button("stories", "Начать игру")}${button("resume", "Продолжить", !save)}${button("settings", "Настройки")}</div>
 <button class="secret ${open ? "open" : ""} ${breaking ? "breaking" : ""}" data-id="secret" ${!open || breaking ? "disabled" : ""}>
 <span class="painting">${!open || breaking ? '<span class="padlock"></span>' : ""}<strong>${open ? "Новогодний подарок" : "???"}</strong></span>
 <span>${flake} ${n} / ${total}</span>${meter(n, total)}
 <small>${open ? "Все снежинки собраны" : "Собери все снежинки, чтобы открыть подарок"}</small></button>`,
    );
    if (breaking) {
      const cover = view.querySelector<HTMLButtonElement>(".secret")!;
      const ice = cover.querySelector(".padlock")!;
      if (!reduced())
        for (let i = 0; i < 18; i++) {
          const chip = document.createElement("i");
          ice.append(chip);
          chip.animate(
            [
              { transform: "scale(1)" },
              { transform: `rotate(${i * 20}deg) translateY(110px) scale(0)` },
            ],
            { duration: 850, delay: 350, fill: "both" },
          );
        }
      setTimeout(
        () => {
          ice.remove();
          cover.disabled = false;
          write("opened:stories:" + total, "1");
        },
        reduced() ? 0 : 1250,
      );
    }
  }
  function shelf() {
    show(
      "stories",
      `<div class="panel"><h2>Выбор истории</h2>${stories
        .map((s, i) => {
          const save = latest(s),
            n = progress(s);
          const done = earned(s);
          const reward = `<span role="img" aria-label="Снежинка ${done ? "" : "не "}получена" class="${done ? "earned" : "empty"}">
            <svg class="crystal" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke="currentColor" fill="${done ? "currentColor" : "none"}" d="M11 1h2v3l3-2 1 2-4 3v3l3-2 1-4 2 1-1 3 3-2 1 2-3 2 3 1-1 2-5-2-2 1 2 1 5-2 1 2-3 1 3 2-1 2-3-2 1 3-2 1-1-4-3-2v3l4 3-1 2-3-2v3h-2v-3l-3 2-1-2 4-3v-3l-3 2-1 4-2-1 1-3-3 2-1-2 3-2-3-1 1-2 5 2 2-1-2-1-5 2-1-2 3-1-3-2 1-2 3 2-1-3 2-1 1 4 3 2V7L7 4l1-2 3 2Z"/>
            </svg></span>`;
          return `<section><img class="cover" ${s.id === ginger ? "data-kitchen-cover" : `src="demo/art/${s.cover}"`} alt=""><h3>${s.name}</h3>${done ? "Завершено" : "Пройдено"} ${Math.round((100 * n) / (s.levels.length || 1))}% ${reward}${meter(n, s.levels.length || 1)}${button("play" + i, "Начать сначала")}${save ? button("load" + i, "Продолжить") : ""}</section>`;
        })
        .join("")}${back}</div>`,
    );
    illustration(view.querySelector<HTMLImageElement>("[data-kitchen-cover]")!);
  }
  async function fullscreen(on: boolean) {
    try {
      if (on) await document.documentElement.requestFullscreen();
      else if (document.fullscreenElement) await document.exitFullscreen();
      write("full", on ? "yes" : "no");
    } catch {
      write("full", "no");
    }
    if (page === "settings") settings();
  }
  function settings() {
    show(
      "settings",
      `<div class="panel"><h2>Настройки</h2>${["bgm", "se"].map((ch, i) => `<label>${i ? "Звуковые эффекты" : "Музыка"}<input type="range" min="0" max="100" data-channel="${ch}" value="${Math.round(audioVol(ch) * 100)}"></label>`).join("")}
 ${button("full", document.fullscreenEnabled ? "Полный экран " + (document.fullscreenElement ? "Вкл" : "Выкл") : "Полный экран недоступен", !document.fullscreenEnabled)}
 ${button("motion", "Анимации " + (reduced() ? "Выкл" : "Вкл"))}${back}</div>`,
    );
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) write("full", "no");
    if (page === "settings") settings();
  });
  root.oninput = (e) => {
    const input = e.target as HTMLInputElement;
    setOptAudio(input.dataset.channel, input.valueAsNumber / 100);
  };
  function select(s: Story, slot: number | null) {
    if (s.id === ginger) return bake(slot !== null);
    if (s.id === story.id) {
      play(slot);
      return;
    }
    // Another adapter has its own HTML entry and engine lifetime.
    const target = new URL(s.entry, location.href);
    target.searchParams.set("launch", slot === null ? "new" : String(slot));
    location.assign(target);
  }
  function play(slot: number | null) {
    if (!launch) {
      pending = slot;
      show("loading", "Загрузка…");
      return;
    }
    active = true;
    root.hidden = true;
    for (const child of inert) child.inert = false;
    inert.clear();
    launch(slot);
    launch = undefined;
  }
  root.onclick = (e) => {
    const id = (e.target as Element).closest("button")?.dataset.id;
    if (!id) return;
    if (page === "passcode") return void enter(id);
    if (id === "home") home();
    if (id === "stories") shelf();
    if (id === "settings") settings();
    if (id === "motion") {
      write("motion", reduced() ? "on" : "off");
      root.classList.toggle("still", reduced());
      settings();
    }
    if (id === "full") void fullscreen(!document.fullscreenElement);
    if (id === "resume") {
      const recent = mostRecent();
      if (recent) select(recent.story, recent.save.slot);
      else home();
    }
    const action = /^(play|load)(\d+)$/.exec(id);
    if (action) {
      const selected = stories[Number(action[2])];
      select(
        selected,
        action[1] === "play" ? null : (latest(selected)?.slot ?? null),
      );
    }
    if (id === "secret" && unlocked && collected() === total) {
      show("secretPage", "");
      giftRoom(view);
    }
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (root.hidden) return;
      e.stopImmediatePropagation();
      if (view.querySelector("dialog[open]")) return;
      if (e.key === "Escape" && unlocked && page !== "loading") {
        home();
        return;
      }
      if (
        page === "passcode" &&
        (/^\d$/.test(e.key) || ["Backspace", "Delete"].includes(e.key))
      ) {
        e.preventDefault();
        if (!e.repeat)
          void enter(
            e.key === "Backspace" ? "←" : e.key === "Delete" ? "C" : e.key,
          );
        return;
      }
      if (!e.key.startsWith("Arrow")) return;
      if (
        e.target instanceof HTMLInputElement &&
        ["ArrowRight", "ArrowLeft"].includes(e.key)
      )
        return;
      e.preventDefault();
      const items = Array.from(
        view.querySelectorAll<HTMLElement>("button:enabled,input"),
      );
      const delta =
        (e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1) *
        (page === "passcode" && ["ArrowUp", "ArrowDown"].includes(e.key)
          ? 3
          : 1);
      items[
        (items.indexOf(document.activeElement as HTMLElement) +
          items.length +
          delta) %
          items.length
      ]?.focus();
    },
    true,
  );
  function isolate() {
    for (const child of document.body.children)
      if (child instanceof HTMLElement && child !== root && !child.inert) {
        inert.add(child);
        child.inert = true;
      }
  }
  isolate();
  lock();
  Object.assign(window, {
    RPGATLAS_GAME_ID: story.id,
    RPGATLAS_TITLE: () =>
      new Promise<number | null>((resolve) => {
        launch = resolve;
        document.title = "Snowy Love";
        if (active) {
          award(story);
          active = false;
          root.hidden = false;
          isolate();
          home();
        }
        if (pending !== undefined) {
          const slot = pending;
          pending = undefined;
          play(slot);
        }
      }),
  });
  // The menu can open before the engine finishes loading project assets.
  ctx.playerOptions = loadOptions();
  setInterval(() => {
    if (!active || ctx.scene !== "map") return;
    const n = award(story);
    if (!n) return;
    const toast = document.createElement("div");
    toast.className = "reward" + (reduced() ? " still" : "");
    toast.innerHTML = `${flake} +${n}  ${collected()} / ${total}`;
    document.body.append(toast);
    setTimeout(() => toast.remove(), 2600);
  }, 300);
  return () => unlocked && !busy;
}
