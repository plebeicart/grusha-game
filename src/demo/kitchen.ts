import { gingerArtReady } from "./ginger-art";
import { isDebugPreview, previewOverlayActive } from "./debug-session";
import { audioVol } from "../engine/state/player-options";
import { read, write, ginger, completeStory } from "./collection";
import { paint, pieces } from "./hearth";
import { targets, treats, type Mark } from "./ginger-house";
import { createGingerFinale, finaleWidth, finaleHeight } from "./ginger-finale";
import { letter } from "./letter";

export function kitchen(
  view: HTMLElement,
  resume: boolean,
  gift: boolean,
  home: () => void,
  debugStage?: number,
) {
  const key = ginger + ":run";
  let state = {
    stage: gift ? 11 : 0,
    n: 0,
    shape: 0,
    marks: [] as Mark[],
    start: 0,
  };
  if (debugStage !== undefined && isDebugPreview()) {
    state.stage = debugStage;
    if (debugStage >= 6 && debugStage <= 10)
      state.marks = [
        [12, 86, 132, "#fff9ea"],
        [12, 153, 130, "#fff9ea"],
        [16, 68, 120, "#fff9ea"],
        [16, 174, 118, "#fff9ea"],
        [3, 83, 129, "#fff9ea"],
        [3, 164, 129, "#fff9ea"],
        [14, 62, 132, "#fff9ea"],
        [20, 119, 124, "#fff9ea"],
      ];
  } else if (resume && !gift) {
    try {
      const data = JSON.parse(read(key) || "null");
      if (
        data &&
        Array.isArray(data.marks) &&
        Number.isInteger(data.stage) &&
        data.stage >= 0 &&
        data.stage <= 9
      )
        state = data;
    } catch {
      /* Start fresh on unreadable data. */
    }
  }
  let { stage, n, shape, marks, start } = state;
  let since = performance.now(),
    tool = 0,
    color = "#fff9ea",
    line = "",
    fresh = false,
    frame = 0,
    last = 0,
    late = false;
  const still = read("motion") === "off";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finale = () => stage >= 6 && stage <= 10;
  const ac = window.AudioContext ? new AudioContext() : null;
  function bell(hz: number, ch = "se") {
    if (!ac || !audioVol(ch) || previewOverlayActive()) return;
    const osc = ac.createOscillator(),
      gain = ac.createGain(),
      t = ac.currentTime;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.052 * audioVol(ch), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(t + 1.7);
  }
  let beat = 0;
  const music = setInterval(() => {
    const chord = [
      [196, 294, 370, 494],
      [165, 247, 392, 494],
      [131, 196, 330, 440],
      [147, 220, 294, 370],
    ][Math.floor(beat / 8) % 4];
    bell(chord[[0, 1, 2, 3, 1, 2, 3, 2][beat % 8]], "bgm");
    if (beat % 8 === 0) bell(chord[0] / 2, "bgm");
    beat++;
  }, 460);
  view.innerHTML =
    '<section class="workshop"><header><b></b><button data-id="home">В меню</button></header><canvas width="240" height="160"></canvas><div class="recipe"></div></section>';
  const workshop = view.querySelector<HTMLElement>(".workshop")!;
  const canvas = view.querySelector("canvas")!,
    box = view.querySelector<HTMLElement>(".recipe")!;
  const names = [
    "Gingerbread House",
    "Тесто",
    "Выкройка",
    "Духовка",
    "Сборка",
    "Украшение",
    "Праздничный вечер",
    "Судьба домика",
    "Домик спасён",
    "Пряничный салют",
    "Gingerbread House",
    "Новогодний подарок",
    "С Новым годом!",
  ];
  const ingredients = ["Мука", "Сахар", "Разбить яйца", "Мёд", "Корица"];
  const windows = ["Круглые", "Квадратные", "Сердечки"];
  const elapsed = () => (performance.now() - since) / 1000;
  const oven = () => (start ? (Date.now() - start) / 1000 : 0);
  function save() {
    if (gift || isDebugPreview()) return;
    write(key, JSON.stringify({ stage, n, shape, marks, start }));
    write(ginger + ":time", String(stage === 10 ? 0 : Date.now()));
  }
  function go(next = stage + 1) {
    stage = next;
    impact = false;
    n = 0;
    start = 0;
    since = performance.now();
    line = "";
    if (stage === 10) {
      fresh = !!completeStory(ginger);
    }
    canvas.animate(
      [{ opacity: 0.55 }, { opacity: 1 }],
      still || (finale() && reducedMotion.matches) ? 0 : 360,
    );
    save();
    render();
  }
  const btn = (label: string, id = "next", selected = false) =>
    `<button data-act="${id}" aria-pressed="${selected}">${label}</button>`;
  const talk = (s: string) => `<p>Гриша · ${s}</p>`;
  let previous = "";
  function render() {
    const t = elapsed(),
      b = oven();
    let html = "";
    switch (stage) {
      case 0:
        html =
          talk("Ну что, сегодня будем создавать что-то невероятное?") +
          "Сегодня нам предстоит построить пряничный домик!" +
          talk(
            "Я, конечно, буду главным экспертом по красоте. А ты пока готовь!",
          ) +
          btn("Начать");
        break;
      case 1:
        html =
          (n < 5
            ? "Маша, " +
              (n === 2
                ? "разбей яйца нажатием"
                : "перетащи в миску или нажми") +
              " · " +
              (n + 1) +
              "/5<br>" +
              btn(ingredients[n], "add")
            : btn("Перемешать · " + Math.min(6, n - 5) + "/6", "mix") +
              (n >= 11 ? "<p>Тесто готово!</p>" + btn("Раскатать") : "")) +
          (n >= 14 ? talk("Ой! Оно живое!") : line);
        break;
      case 2:
        html =
          n === 8
            ? btn("Достать противень")
            : "Нажми на контур или вырежи кнопкой · " +
              btn(pieces[n], "cut") +
              "<br>Окна " +
              windows.map((w, i) => btn(w, "w" + i, i === shape)).join("");
        break;
      case 3:
        html =
          n < 8
            ? "Положи на противень в подсвеченное место<br>" +
              btn(pieces[n], "tray")
            : !start
              ? btn("В духовку", "oven")
              : talk(
                  b < 3
                    ? "Там скоро будет готово?"
                    : b < 6
                      ? "Кажется, я начинаю чувствовать запах счастья"
                      : "Я надеюсь, ты не спалишь наш первый дом!",
                ) +
                (b < 9
                  ? "До готовности " + Math.ceil(9 - b) + " с"
                  : (b > 12
                      ? "<strong>Скорее! Уже румяные!</strong>"
                      : "Готово!") + btn("Достать"));
        break;
      case 4:
        html =
          (n === 8
            ? btn("Украсить")
            : "Перетащи деталь к огоньку или коснись цели<br>" +
              btn(pieces[n], "part")) +
          talk(
            n >= 6
              ? "Крыша получается просто великолепной!"
              : n >= 3
                ? "Уже похоже на настоящий дом!"
                : "Я бы жил с тобой в таком домике",
          );
        break;
      case 5:
        html =
          (tool === 0
            ? "Рисуй глазурью на домике"
            : "Перетащи декор или выбери и коснись домика") +
          "<br>" +
          treats.map((w, i) => btn(w, "d" + i, i === tool)).join("") +
          '<br>Глазурь и драже <input type="color" aria-label="Цвет глазури" value="' +
          color +
          '">' +
          (marks.length ? btn("Отменить", "undo") + btn("Готово") : "") +
          line;
        break;
      case 6:
        html =
          '<p class="speaker">Гриша</p><p class="dialogue">Ничего себе! Вот это красота! Мы действительно сделали настоящий шедевр!</p>' +
          '<p class="completion">Поздравляем! Пряничный домик готов!</p>' +
          btn("Продолжить");
        break;
      case 7:
        html =
          talk("Слушай... А он ведь из настоящих пряников?") +
          (t > 1.6
            ? talk("А можно я его попробую?") +
              btn("Нет, Гриша! Даже не думай!", "keep") +
              btn("Ладно, Гриша, можешь сломать домик!", "break")
            : "");
        break;
      case 8:
        html =
          talk("Ну лааадно... Просто он слишком аппетитно выглядит") +
          (t > 1.5
            ? talk("Зато мы можем просто любоваться нашим шедевром!")
            : "");
        break;
      case 9:
        html = t > 2.6 ? talk("Кажется, мы немного перестарались") : "…";
        break;
      case 10:
        html =
          (stateEnding === 8
            ? "Домик спасён! Настоящая красота должна жить вечно!"
            : "Домик пал, но его вкус останется в наших сердцах!") +
          "<p>❄ " +
          (isDebugPreview()
            ? "Отладочный просмотр"
            : fresh
              ? "Снежинка получена!"
              : "Снежинка уже в коллекции") +
          "</p>" +
          btn("В главное меню", "exit") +
          btn("Сыграть ещё", "again");
        break;
      case 11:
        html = btn("Открыть подарок");
        break;
      case 12:
        html = "<article></article>";
        break;
    }
    if (previous === html) return;
    previous = html;
    view.querySelector("b")!.textContent = names[stage];
    workshop.classList.toggle("workshop--finale", finale());
    const width = finale() ? finaleWidth : 240;
    if (finale()) {
      canvas.setAttribute("role", "img");
      canvas.setAttribute(
        "aria-label",
        stage === 9 || (stage === 10 && stateEnding === 9)
          ? "Гриша и Маша за праздничным столом с пряниками"
          : "Гриша и Маша за праздничным столом с украшенным домиком",
      );
    } else {
      canvas.removeAttribute("role");
      canvas.removeAttribute("aria-label");
    }
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = finale() ? finaleHeight : 160;
    }
    const focus = box.contains(document.activeElement);
    box.innerHTML = html;
    if (focus) box.querySelector("button")?.focus({ preventScroll: true });
    if (stage === 12) box.querySelector("article")!.textContent = letter;
  }
  let stateEnding = 8,
    changed = 0,
    impact = false;
  let previousTick = performance.now();
  let paintFinale: ReturnType<typeof createGingerFinale> | undefined;
  function tick(now: number) {
    if (previewOverlayActive()) {
      const delta = now - previousTick;
      since += delta;
      if (start) start += delta;
      previousTick = now;
      frame = requestAnimationFrame(tick);
      return;
    }
    previousTick = now;
    if (now - last > 32) {
      last = now;
      if ((stage === 8 || stage === 9) && elapsed() > 5) {
        stateEnding = stage;
        go(10);
      }
      if (stage === 3 && oven() >= 9 && !late) {
        late = true;
        bell(990);
      }
      if (start || (stage >= 7 && stage <= 9)) render();
      if (stage === 9 && elapsed() >= 2 && !impact) {
        impact = true;
        bell(110);
        bell(165);
        bell(880);
      }
      if (gingerArtReady() && finale()) {
        paintFinale ??= createGingerFinale();
        paintFinale(
          canvas,
          stage === 10 ? stateEnding : stage,
          shape,
          marks,
          still || reducedMotion.matches ? 0 : now / 1000,
          stage === 10 ? 8 : elapsed(),
        );
      } else if (gingerArtReady())
        paint(
          canvas,
          stage === 10 ? stateEnding : stage,
          n,
          shape,
          marks,
          still ? 0 : now / 1000,
          stage === 10 ? 8 : elapsed(),
          oven(),
          still ? 1 : (now - changed) / 1000,
        );
    }
    frame = requestAnimationFrame(tick);
  }
  function update() {
    changed = performance.now();
    bell(520 + n * 36);
    save();
    render();
  }
  function action(id: string) {
    if (id === "exit") return home();
    if (id === "again") {
      marks = [];
      shape = 0;
      late = false;
      go(0);
    }
    if (id === "next") go();
    if (id === "keep" || id === "break") go(id === "keep" ? 8 : 9);
    if (id === "cut" || id === "tray" || id === "part") n++;
    if (id === "oven") start = Date.now();
    if (id === "add" || id === "mix") {
      n++;
      line = n === 4 ? talk("Вот теперь пахнет праздником!") : "";
    }
    if (id.startsWith("w")) shape = Number(id.slice(1));
    if (id.startsWith("d")) tool = Number(id.slice(1));
    if (id === "undo") {
      while (marks.at(-1)?.[4]) marks.pop();
      marks.pop();
      line = "";
    }
    update();
  }
  const events = new AbortController(),
    options = { signal: events.signal };
  view.querySelector("header button")!.addEventListener(
    "click",
    (event) => {
      event.stopPropagation();
      home();
    },
    options,
  );
  box.onchange = (e) => {
    color = (e.target as HTMLInputElement).value;
  };
  function coords(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return [
      Math.round(((e.clientX - rect.left) * 240) / rect.width),
      Math.round(((e.clientY - rect.top) * 160) / rect.height),
    ];
  }
  const inside = (x: number, y: number) =>
    x >= 10 && x <= 230 && y >= 16 && y <= 151;
  let stroke: number | undefined;
  canvas.onpointerdown = (e) => {
    if (stage !== 5 || tool !== 0 || !e.isPrimary) return;
    const [x, y] = coords(e);
    if (!inside(x, y)) return;
    canvas.setPointerCapture(e.pointerId);
    stroke = e.pointerId;
    marks.push([0, x, y, color]);
  };
  canvas.onpointermove = (e) => {
    if (stroke !== e.pointerId) return;
    const [x, y] = coords(e),
      prev = marks[marks.length - 1];
    if (inside(x, y) && prev && Math.hypot(x - prev[1], y - prev[2]) >= 2)
      marks.push([0, x, y, color, true]);
  };
  canvas.onpointercancel = () => {
    if (stroke !== undefined) {
      stroke = undefined;
      update();
    }
  };
  let resetSkip = 0;
  let drag = "",
    ghost: HTMLElement | undefined,
    origin = [0, 0],
    skip = false;
  const act = (e: Event) =>
    (e.target as Element).closest("button")?.dataset.act || "";
  box.onclick = (e) => {
    if (!skip && act(e)) action(act(e));
  };
  box.onpointerdown = (e) => {
    skip = false;
    if (!/^(add|part|tray|d\d+)$/.test(act(e))) return;
    drag = act(e);
    origin = [e.clientX, e.clientY];
  };
  window.addEventListener(
    "pointermove",
    (e) => {
      if (
        !drag ||
        (Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) < 5 && !ghost)
      )
        return;
      if (!ghost) {
        ghost = document.createElement("span");
        ghost.className = "parcel";
        ghost.textContent =
          box.querySelector('[data-act="' + drag + '"]')?.textContent || "";
        view.append(ghost);
      }
      ghost.style.left = e.clientX + "px";
      ghost.style.top = e.clientY + "px";
    },
    options,
  );
  function cancel() {
    ghost?.remove();
    ghost = undefined;
    drag = "";
  }
  window.addEventListener("pointercancel", cancel, options);
  window.addEventListener(
    "pointerup",
    (e) => {
      const id = drag,
        moved = !!ghost;
      cancel();
      skip = moved;
      clearTimeout(resetSkip);
      if (moved) resetSkip = window.setTimeout(() => (skip = false), 350);
      if (!moved && e.target !== canvas) return;
      if (stroke === e.pointerId) {
        stroke = undefined;
        line = "";
        update();
        return;
      }
      const [x, y] = coords(e);
      if (x < 0 || x > 240 || y < 0 || y > 160) return;
      if (stage === 11) {
        if (x > 82 && x < 158 && y > 90) action("next");
        return;
      }
      if (stage === 1 && id === "add" && Math.hypot(x - 120, y - 108) < 48)
        return action(id);
      if (stage === 1 && n >= 5 && Math.hypot(x - 120, y - 108) < 43)
        return action("mix");
      if (stage === 2 || stage === 3 || stage === 4) {
        if (n >= 8) return;
        const [a, b] =
          stage === 4
            ? targets[n]
            : [64 + (n % 4) * 37, 78 + Math.floor(n / 4) * 42];
        if (Math.hypot(x - a, y - b) < (stage === 4 ? 32 : 25)) {
          n++;
          update();
        }
      }
      if (stage === 5 && inside(x, y)) {
        if (id.startsWith("d")) tool = Number(id.slice(1));
        marks.push([tool, x, y, color]);
        line = tool === 2 ? talk("Мне особенно нравится эта конфетка") : "";
        update();
      }
    },
    options,
  );
  save();
  render();
  tick(performance.now());
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
    clearInterval(music);
    clearTimeout(resetSkip);
    cancel();
    canvas.getAnimations().forEach((animation) => animation.cancel());
    void ac?.close();
  };
}
