/* Summer promenade: companion spacing and short patrols. */
import { ctx } from "../engine/state/engine-context.js";
import { G } from "../engine/state/game-state.js";
import { Plugins } from "../engine/plugin-runtime.js";
import {
  canEntityPass,
  startMove,
  dirTo,
  tilePassable,
} from "../engine/scenes/map-runtime.js";

interface AmbientEntry {
  mapId: number;
  eventId: number;
  waypoints: [number, number][];
  pose?: string;
}

export function attachAmbientWorld(entries: AmbientEntry[]): void {
  const byMap = new Map<number, AmbientEntry[]>();
  for (const entry of entries) {
    const list = byMap.get(entry.mapId) || [];
    list.push(entry);
    byMap.set(entry.mapId, list);
  }
  const patrols = new WeakMap<object, { index: number; next: number }>();
  Plugins.hooks.update.push(() => {
    if (ctx.menuOpen || !ctx.map || !G.player) return;
    const player = G.player,
      follower = G.followers?.[0];
    if (
      follower &&
      !G.followerTrail?.length &&
      !player.moving &&
      follower.x === player.x &&
      follower.y === player.y
    ) {
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = player.x + dx,
          y = player.y + dy;
        if (
          !tilePassable(x, y) ||
          ctx.evRTs.some(
            (rt: { page: unknown; x: number; y: number }) =>
              rt.page && rt.x === x && rt.y === y,
          )
        )
          continue;
        follower.x = follower.tx = follower.rx = follower.prx = x;
        follower.y = follower.ty = follower.ry = follower.pry = y;
        break;
      }
    }
    if (ctx.blockingRun) return;
    for (const entry of byMap.get(ctx.map.id) || []) {
      const rt = ctx.evRTs.find(
        (event: { ev: { id: number } }) => event.ev.id === entry.eventId,
      );
      if (!rt || rt.locked || rt.erased || !rt.page || rt.moving) continue;
      if (entry.pose) rt.pose = entry.pose;
      if (entry.waypoints.length < 2) continue;
      let state = patrols.get(rt);
      if (!state) {
        state = { index: 0, next: ctx.globalT + 35 + (entry.eventId % 70) };
        patrols.set(rt, state);
      }
      if (ctx.globalT < state.next) continue;
      const targetIndex = (state.index + 1) % entry.waypoints.length;
      const [x, y] = entry.waypoints[targetIndex];
      if (rt.x === x && rt.y === y) {
        state.index = targetIndex;
        state.next = ctx.globalT + 30;
        continue;
      }
      // These short routes are authored cell by cell. Occupied cells are
      // retried instead of skipped so a loop cannot drift into another queue.
      const dir = dirTo(rt.x, rt.y, x, y);
      if (Math.abs(x - rt.x) + Math.abs(y - rt.y) !== 1) continue;
      const occupied = [G.player, ...(G.followers || []), ...ctx.evRTs].some(
        (other) =>
          other &&
          other !== rt &&
          !other.erased &&
          ((other.x === x && other.y === y) ||
            (other.moving && other.tx === x && other.ty === y)),
      );
      if (occupied || !canEntityPass(rt, x, y)) {
        state.next = ctx.globalT + 30;
        continue;
      }
      startMove(rt, dir);
      state.index = targetIndex;
      state.next = ctx.globalT + 38 + ((ctx.globalT + entry.eventId * 17) % 90);
    }
  });
}
