import { read, write } from "./collection";

const gifts = [
  {
    id: "top-shelf",
    key: "gift:1.jpg",
    photo: "demo/art/memories/gift1.jpg",
    x: 176,
    y: 100,
    caption: "Люблю наши прогулки больше всех мест, в которых бываю",
  },
  {
    id: "books",
    key: "gift:2.jpg",
    photo: "demo/art/memories/gift2.jpg",
    x: 185,
    y: 413,
    caption: "Мне неважно, сколько ехать, главное — увидеть тебя",
  },
  {
    id: "tree",
    key: "gift:3.jpg",
    photo: "demo/art/memories/gift3.jpg",
    x: 377,
    y: 692,
    caption: "Иногда хочется снова пережить те самые первые встречи",
  },
  {
    id: "mantel",
    key: "gift:4.jpg",
    photo: "demo/art/memories/gift4.jpg",
    x: 1000,
    y: 226,
    caption: "С тобой я чувствую себя по-настоящему ЖИВЫМ",
  },
  {
    id: "armchair",
    key: "gift:5.jpg",
    photo: "demo/art/memories/gift5.jpg",
    x: 1461,
    y: 737,
    caption:
      "Ты даже не замечаешь, как часто становишься причиной моей улыбки, пока я просто любуюсь тобой",
  },
];

export function giftProgress() {
  const keys = gifts.filter(({ key }) => read(key) === "1").map(({ key }) => key);
  return { keys, found: keys.length, total: gifts.length };
}

export function giftRoom(view: HTMLElement) {
  view.innerHTML = `<section class="hunt"><header>Поиск подарков <output aria-live="polite"></output></header>
  <div class="giftRoom"></div><div class="wish" role="status" hidden><h2>Все пять подарков найдены</h2><p>Снежинка получена</p></div>
  <button data-id="home">В меню</button></section>
  <dialog class="memory" aria-label="Воспоминание"><form method="dialog"><h2></h2><img alt=""><p></p><button>Закрыть</button></form></dialog>`;
  const room = view.querySelector<HTMLElement>(".giftRoom")!;
  const card = view.querySelector("dialog")!;
  const wish = view.querySelector<HTMLElement>(".wish")!;
  // Earlier saves only recorded which gifts had been found.
  const { keys } = giftProgress();
  const saved = (read("gift:order") ?? "").split(",");
  const order = [
    ...new Set([...saved.filter((key) => keys.includes(key)), ...keys]),
  ];
  const found = (key: string) => order.includes(key);
  function update() {
    const n = giftProgress().found;
    view.querySelector("output")!.textContent = n + "/" + gifts.length;
    wish.hidden = card.open || n !== gifts.length;
  }
  card.onclose = update;
  function showCard(
    { id, photo, caption }: (typeof gifts)[number],
    index: number,
  ) {
    card.id = "memory-" + id;
    card.querySelector("h2")!.textContent =
      "Воспоминание " + (index + 1) + " из " + gifts.length;
    const image = card.querySelector("img")!;
    image.src = photo;
    image.alt = "Воспоминание " + (index + 1);
    card.querySelector("p")!.textContent = caption;
    card.showModal();
  }
  gifts.forEach((gift, i) => {
    const { id, key, x, y } = gift;
    const button = document.createElement("button");
    button.className = "parcel";
    button.dataset.gift = id;
    button.style.left = (100 * x) / 1672 + "%";
    button.style.top = (100 * y) / 941 + "%";
    const mark = () => {
      button.classList.toggle("found", found(key));
      button.setAttribute(
        "aria-label",
        found(key)
          ? "Посмотреть фото " + (order.indexOf(key) + 1)
          : "Подарок " + (i + 1),
      );
    };
    mark();
    button.onclick = () => {
      if (!found(key)) {
        order.push(key);
        write(key, "1");
        write("gift:order", order.join(","));
      }
      mark();
      showCard(gift, order.indexOf(key));
      update();
    };
    room.append(button);
  });
  update();
}
