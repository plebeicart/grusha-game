/* RPGAtlas — data-only staged quest guidance. GPL-3.0-or-later. */
export interface QuestGuideEntry {
  id: number;
  chapter: string;
  mapId: number;
  eventId: number | null;
  kind: "offer" | "task" | "return";
  timed?: boolean;
}
export type GuidePhase =
  | "unavailable"
  | "available"
  | "received"
  | "in-progress"
  | "fulfilled"
  | "completed";
export function guidePhase(
  entry: QuestGuideEntry,
  state: { status?: string; objectives?: { current?: number }[] } | undefined,
  previousComplete: boolean,
  requiredCounts: number[] = [],
): GuidePhase {
  if (state?.status === "completed") return "completed";
  if (
    state?.status === "locked" ||
    state?.status === "failed" ||
    state?.status === "abandoned"
  )
    return "unavailable";
  if (state?.status === "active") {
    if (
      entry.kind === "return" ||
      (state.objectives?.length &&
        state.objectives.every(
          (o, index) => (o.current || 0) >= (requiredCounts[index] ?? 1),
        ))
    )
      return "fulfilled";
    return entry.kind === "offer" ? "received" : "in-progress";
  }
  return previousComplete ? "available" : "unavailable";
}
export function markerPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  margin = 19,
) {
  return {
    x: Math.max(margin, Math.min(width - margin, x)),
    y: Math.max(margin, Math.min(height - margin, y)),
    outside:
      x < margin || y < margin || x > width - margin || y > height - margin,
    angle: (Math.atan2(y - height / 2, x - width / 2) * 180) / Math.PI,
  };
}
export interface MapEvent {
  id: number;
  x: number;
  y: number;
  pages: { commands: { t: string; mapId?: number }[] }[];
}
export interface GuideMap {
  id: number;
  name: string;
  events: MapEvent[];
}
export interface Edge {
  mapId: number;
  event: MapEvent;
}

/** Include transitions inside choices and conditional event branches. */
export function transferDestinations(commands: unknown): number[] {
  if (!commands || typeof commands !== "object") return [];
  const command = commands as { t?: string; mapId?: number };
  if (command.t === "transfer" && command.mapId) return [command.mapId];
  return Object.values(commands).flatMap(transferDestinations);
}

/** Find the first accessible transition on the shortest route to another map.
 * Live pages are used for the current map; other maps supply their authored connections. */
export function routeEntrance(
  maps: GuideMap[],
  current: number,
  destination: number,
  liveEdges: Edge[],
  px: number,
  py: number,
): MapEvent | undefined {
  const edges = liveEdges
    .slice()
    .sort(
      (a, b) =>
        Math.abs(a.event.x - px) +
        Math.abs(a.event.y - py) -
        Math.abs(b.event.x - px) -
        Math.abs(b.event.y - py),
    );
  const queue = edges.map((edge) => ({ id: edge.mapId, first: edge.event }));
  const visited = new Set([current]);
  while (queue.length) {
    const node = queue.shift()!;
    if (visited.has(node.id)) continue;
    if (node.id === destination) return node.first;
    visited.add(node.id);
    for (const event of maps.find((map) => map.id === node.id)?.events || []) {
      for (const page of event.pages)
        for (const mapId of transferDestinations(page.commands))
          if (!visited.has(mapId)) queue.push({ id: mapId, first: node.first });
    }
  }
}
