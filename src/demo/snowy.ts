import { crystal as flake, openPostcard } from "./postcard";
import { giftRoom, giftProgress } from "./gifts";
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
  earned,
  read,
  write,
} from "./collection";

const button = (id: string, label: string, disabled = false) =>
  `<button data-id="${id}" ${disabled ? "disabled" : ""}>${label}</button>`;
const back = button("home", "В главное меню");
export function installCollection() {
  const root = document.querySelector<HTMLElement>("#snowy")!;
  const story =
    stories.find((s) => location.pathname.endsWith("/" + s.entry)) ??
    stories[0];
  const house = stories.find((s) => s.id === ginger)!;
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
  let closeScene: (() => void) | undefined;
  function bake(resume: boolean) {
    show("kitchen", "");
    closeScene = kitchen(view, resume, false, home);
    view.querySelector("button")?.focus({ preventScroll: true });
  }
  function show(name: string, html: string) {
    closeScene?.();
    closeScene = undefined;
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
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(pin),
    );
    unlocked =
      Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("") ===
      "c4a5d86b0c3e93cc866bc1a488feaecdc639cad7ef8bda2bec0f692685b4db21";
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
  function rewards() {
    const { found, total } = giftProgress();
    return [earned(story), earned(house), found === total];
  }
  function home() {
    const [boatSave, houseSave] = [latest(story), latest(house)];
    const gifts = giftProgress();
    const names = [
      "Прогулка на катерах",
      "Gingerbread House — пряничный домик",
      "Поиск подарков в комнате",
    ];
    const flags = rewards();
    const count = flags.filter(Boolean).length;
    const open = flags.every(Boolean);
    const tag = (i: number, available: string) =>
      flags[i]
        ? `<p class="card-status">${flake} Снежинка получена</p>`
        : `<p class="card-status">${available}</p>`;
    show(
      "home",
      `<div class="game-menu">
        <header class="menu-header">
          <div class="brand"><img src="demo/art/love.webp" alt="Snowy Love"></div>
          <div class="menu-actions">${button("resume", "Продолжить", !boatSave && !houseSave)}${button("settings", "Настройки")}</div>
        </header>
        <div class="game-cards" aria-label="Выбор игры">
          <article class="game-card">
            <img class="game-cover" src="demo/art/${story.cover}" alt="">
            <h2>${names[0]}</h2>${tag(0, "Путешествие по Неве")}
            ${button("play0", "Начать игру")}${boatSave ? button("load0", "Продолжить прогулку") : ""}
          </article>
          <article class="game-card">
            <img class="game-cover" data-kitchen-cover alt="">
            <h2>${names[1]}</h2>${tag(1, "Испеки, собери и укрась домик")}
            ${button("play1", "Войти на кухню")}${houseSave ? button("load1", "Продолжить сборку") : ""}
          </article>
          <article class="game-card">
            <img class="game-cover gift-cover" src="demo/art/references/secret-room.png" alt="">
            <h2>${names[2]}</h2>${tag(2, `Найдено ${gifts.found} из ${gifts.total}`)}
            ${button("gifts", "Войти в комнату")}
          </article>
          <article class="game-card final-card ${open ? "unlocked" : ""}">
            <div class="game-cover final-cover" aria-hidden="true">${open ? "" : '<span class="padlock"></span>'}</div>
            <h2>Секретный новогодний финал</h2>
            <div class="snowflake-slots" aria-label="Снежинки ${count} / ${flags.length}">
              ${flags.map((done, i) => `<span class="snowflake-slot ${done ? "filled" : ""}" role="img" aria-label="${names[i]} · ${done ? "получена" : "ещё не получена"}" title="${names[i]}">${flake}</span>`).join("")}
            </div>
            <p class="card-status">Снежинки · ${count} / ${flags.length}</p>
            ${button("secret", open ? "Открыть финал" : "Собери 3 снежинки", !open)}
          </article>
        </div>
      </div>`,
    );
    illustration(view.querySelector<HTMLImageElement>("[data-kitchen-cover]")!);
  }
  function openGifts() {
    show("secretPage", "");
    giftRoom(view);
    view
      .querySelector<HTMLButtonElement>("[data-id=home]")
      ?.focus({ preventScroll: true });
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
    if (input.dataset.channel)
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
    if (id === "gifts") openGifts();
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
    if (id === "secret" && unlocked && rewards().every(Boolean)) {
      show("postcard", "");
      closeScene = openPostcard(view, reduced());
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
      if (e.target instanceof HTMLElement && e.target.closest(".letter-body"))
        return;
      if (
        e.target instanceof HTMLInputElement &&
        ["ArrowRight", "ArrowLeft"].includes(e.key)
      )
        return;
      e.preventDefault();
      const items = Array.from(
        view.querySelectorAll<HTMLElement>(
          "button:enabled:not([hidden]),input",
        ),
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
    award(story);
  }, 300);
  return () => unlocked && !busy;
}
