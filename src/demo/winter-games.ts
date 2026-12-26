import { completeWinterGame, winterEarned } from "./collection";

type Game = "pairs" | "lights";
const ornaments = [
  ["treat-star", "Звезда"],
  ["treat-wreath", "Венок"],
  ["treat-lantern", "Фонарь"],
  ["treat-snowflake", "Снежинка"],
] as const;

export function playWinterGame(view: HTMLElement, game: Game) {
  const pairs = game === "pairs";
  view.innerHTML = `<section class="panel winter-game">
    <h2>${pairs ? "Ёлочные пары" : "Огни гирлянды"}</h2>
    <p>${pairs ? "Открывай по две карточки и запоминай, где спрятаны одинаковые украшения." : "Нажатие переключает выбранную лампочку и её соседей сверху, снизу, слева и справа. Зажги все девять."}</p>
    <div class="winter-board ${game}" aria-label="${pairs ? "Карточки" : "Гирлянда"}"></div>
    <p class="winter-status" role="status"></p>
    <div class="winter-actions"><button data-restart>Начать заново</button><button data-id="winter">К мини-играм</button></div>
  </section>`;
  const board = view.querySelector<HTMLElement>(".winter-board")!;
  const status = view.querySelector<HTMLElement>(".winter-status")!;
  const restart = view.querySelector<HTMLButtonElement>("[data-restart]")!;
  let timer: number | undefined;
  let won = false;
  function report(progress: string) {
    status.textContent =
      progress + (winterEarned(game) ? " · Снежинка уже получена" : "");
  }
  function win() {
    won = true;
    status.textContent = completeWinterGame(game)
      ? "Победа! Снежинка получена."
      : "Победа! Снежинка уже в коллекции.";
    restart.textContent = "Сыграть ещё";
    restart.focus();
  }
  function cells(count: number, click: (i: number) => void) {
    return Array.from({ length: count }, (_, i) => {
      const cell = document.createElement("button");
      cell.onclick = () => {
        if (!won) click(i);
      };
      board.append(cell);
      return cell;
    });
  }
  function startPairs() {
    const deck = [0, 0, 1, 1, 2, 2, 3, 3];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const matched = new Set<number>();
    let open: number[] = [];
    function render() {
      cards.forEach((card, i) => {
        const [art, label] = ornaments[deck[i]];
        const revealed = matched.has(i) || open.includes(i);
        card.classList.toggle("revealed", revealed);
        card.classList.toggle("matched", matched.has(i));
        card.setAttribute(
          "aria-label",
          `Карточка ${i + 1}${revealed ? ", " + label : ", закрыта"}${matched.has(i) ? ", пара найдена" : ""}`,
        );
        card.innerHTML = revealed
          ? `<img alt="" src="demo/art/gingerbread/${art}.png">`
          : "<span aria-hidden='true'>✦</span>";
      });
    }
    const cards = cells(deck.length, (i) => {
      if (open.length === 2 || open.includes(i) || matched.has(i)) return;
      open.push(i);
      if (open.length === 2) {
        const [a, b] = open;
        if (deck[a] === deck[b]) {
          matched.add(a);
          matched.add(b);
          open = [];
          if (matched.size === deck.length) win();
          else report(`Пары ${matched.size / 2} / 4`);
        } else {
          report(`Разные украшения · пары ${matched.size / 2} / 4`);
          timer = window.setTimeout(() => {
            open = [];
            render();
            report(`Пары ${matched.size / 2} / 4`);
          }, 950);
        }
      }
      render();
    });
    render();
    report("Пары 0 / 4");
  }
  function startLights() {
    const lit = Array<boolean>(9).fill(true);
    function toggle(i: number) {
      lit.forEach((_, j) => {
        if (
          Math.abs((i % 3) - (j % 3)) +
            Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <=
          1
        )
          lit[j] = !lit[j];
      });
    }
    [0, 4, 8].forEach(toggle);
    function render() {
      bulbs.forEach((bulb, i) => {
        bulb.setAttribute("aria-label", `Лампочка ${i + 1}`);
        bulb.setAttribute("aria-pressed", String(lit[i]));
        bulb.innerHTML = `<span aria-hidden="true">${lit[i] ? "✦" : "·"}</span>`;
      });
    }
    const bulbs = cells(lit.length, (i) => {
      toggle(i);
      render();
      if (lit.every(Boolean)) win();
      else report(`Горят ${lit.filter(Boolean).length} / 9`);
    });
    render();
    report(`Горят ${lit.filter(Boolean).length} / 9`);
  }
  function start() {
    window.clearTimeout(timer);
    won = false;
    board.replaceChildren();
    restart.textContent = "Начать заново";
    if (pairs) startPairs();
    else startLights();
    board.querySelector("button")?.focus({ preventScroll: true });
  }
  restart.onclick = start;
  start();
  return () => window.clearTimeout(timer);
}
