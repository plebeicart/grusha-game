// A preview lives in a separate browsing context. No mutable game state is
// shared with the regular game. Destroying the frame also destroys its jobs.
const requested = new URLSearchParams(location.search).get("debugScene");
const previewFrame = window.frameElement as HTMLIFrameElement | null;
export const debugScene =
  requested && previewFrame?.dataset.previewScene === requested
    ? requested
    : null;
export const isDebugPreview = () => debugScene !== null;
export const previewOverlayActive = () =>
  document.documentElement.hasAttribute("data-debug-overlay");

export const nevaScenes = [
  ["phone", "Переписка и следующий день"],
  ["walk", "Начало прогулки по Мойке"],
  ["arch", "Диалог у арки"],
  ["bridge", "Диалог у Красного моста"],
  ["gps", "Звонок мамы и геолокация"],
  ["guide", "Встреча с экскурсоводом"],
  ["fleet", "Ожидание флота"],
  ["pier", "Спуск к причалу"],
  ["sailor", "Встреча с моряком"],
  ["board", "Посадка"],
  ["deck", "Разговоры на палубе"],
  ["cruise", "Прогулка по рекам и каналам"],
  ["waves", "Волновой апокалипсис"],
  ["stop", "Остановка в заливе"],
  ["weeds", "Водорослевый кризис"],
  ["resume", "Возобновление движения"],
  ["free", "Свободное общение"],
] as const;
export const kitchenStages = [
  "Вступление",
  "Приготовление теста",
  "Выкройка",
  "Духовка",
  "Сборка домика",
  "Украшение",
  "Праздничный вечер",
  "Судьба домика",
  "Домик спасён",
  "Пряничный салют",
  "Финал",
  "Подарок",
  "Письмо",
];

export const validDebugScene = (id: string) =>
  nevaScenes.some(([key]) => key === id) ||
  kitchenStages.some((_, i) => id === "kitchen-" + i);
