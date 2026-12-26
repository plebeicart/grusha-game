import { isDebugPreview, previewOverlayActive } from "./debug-session";
import { G } from "../engine/state/game-state";
import { browserSaveRepository } from "../platform/browser/save-repository";

export interface Story {
  id: string;
  name: string;
  cover: string;
  levels: number[];
  entry: string;
}
export const ginger = "gingerbread-house-v1";
export const stories: Story[] = [
  {
    entry: "demo.html",
    id: "neva-grisha-masha-v1",
    name: "Приключение на Неве",
    cover: "neva-sunset.webp",
    levels: [1, 3, 4, 5, 6],
  },
  {
    id: ginger,
    name: "Gingerbread House",
    entry: "demo.html#kitchen",
    levels: [],
    cover: "",
  },
];
export const key = "snowy-love-v1:";
const fallback = new Map<string, string>();
export function read(name: string) {
  if (fallback.has(name)) return fallback.get(name)!;
  try {
    return localStorage.getItem(key + name);
  } catch {
    return null;
  }
}
export function write(name: string, value: string) {
  if (isDebugPreview() || previewOverlayActive()) return;
  try {
    localStorage.setItem(key + name, value);
    fallback.delete(name);
  } catch {
    fallback.set(name, value);
    console.warn("Не удалось сохранить прогресс Snowy Love");
  }
}

type Quests = Record<number, { status: string }>;
// The catalogue contains main stories only. Chapter flags track progress,
// including flags written by the previous version of the menu.
export const progress = (s: Story) =>
  s.id === ginger
    ? Number(earned(s))
    : s.levels.filter((id) => read(s.id + ":" + id) === "1").length;
export const earned = (s: Story) => read("story:" + s.id) === "1";

export const winterGames = [
  {
    id: ginger,
    name: "Пряничный домик",
    description: "Испеки, собери и укрась домик.",
    icon: "⌂",
  },
  {
    id: "pairs",
    name: "Ёлочные пары",
    description: "Найди четыре пары украшений.",
    icon: "✦",
  },
  {
    id: "lights",
    name: "Огни гирлянды",
    description: "Зажги все девять лампочек.",
    icon: "☼",
  },
] as const;
export type WinterGame = (typeof winterGames)[number]["id"];
const winterKey = (id: WinterGame) =>
  id === ginger ? "story:" + ginger : "winter:" + id;
export const winterEarned = (id: WinterGame) => read(winterKey(id)) === "1";
export const winterTotal = winterGames.length;
export const winterCount = () =>
  winterGames.filter(({ id }) => winterEarned(id)).length;

export function completeWinterGame(id: WinterGame) {
  if (isDebugPreview() || previewOverlayActive() || winterEarned(id))
    return false;
  write(winterKey(id), "1");
  return true;
}

export function completeStory(id: string) {
  if (isDebugPreview() || previewOverlayActive()) return 0;
  if (!stories.some((s) => s.id === id) || read("story:" + id) === "1")
    return 0;
  write("story:" + id, "1");
  return 1;
}

export function award(s: Story, quests: Quests = G.quests) {
  if (
    isDebugPreview() ||
    previewOverlayActive() ||
    !s.levels.length ||
    earned(s)
  )
    return 0;
  let completed = 0;
  for (const id of s.levels) {
    if (quests?.[id]?.status !== "completed") continue;
    completed++;
    const token = s.id + ":" + id;
    if (!read(token)) write(token, "1");
  }
  // Require a complete run, never a union of incomplete saves.
  if (completed !== s.levels.length) return 0;
  return completeStory(s.id);
}

export function latest(s: Story) {
  if (s.id === ginger) {
    const ts = Number(read(ginger + ":time"));
    return ts ? { ts, slot: 0 } : undefined;
  }
  return [0, 1, 2, 3]
    .map((slot) => {
      const save = browserSaveRepository.readSlot(slot, s.id);
      if (save?.data?.quests) award(s, save.data.quests);
      if (save?.data?.quests?.[6]?.status === "completed") return { slot, ts: 0 };
      return { slot, ts: save?.data ? Number(save.ts) : 0 };
    })
    .filter((x) => x.ts > 0)
    .sort((a, b) => b.ts - a.ts)[0];
}
export function mostRecent() {
  return stories
    .map((story) => ({ story, save: latest(story) }))
    .filter(
      (item): item is { story: Story; save: { ts: number; slot: number } } =>
        !!item.save,
    )
    .sort((a, b) => b.save.ts - a.save.ts)[0];
}
