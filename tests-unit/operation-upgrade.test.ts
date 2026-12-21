import { describe, it, expect } from "vitest";
import {
  guidePhase,
  routeEntrance,
  markerPosition,
  type QuestGuideEntry,
} from "../src/shared/quest-guidance.js";

describe("quest guidance", () => {
  const entry: QuestGuideEntry = {
    id: 1,
    chapter: "Chapter",
    mapId: 3,
    eventId: 12,
    kind: "task",
  };
  it("distinguishes all six stages without prematurely fulfilling a count objective", () => {
    expect(guidePhase(entry, undefined, false)).toBe("unavailable");
    expect(guidePhase(entry, undefined, true)).toBe("available");
    expect(
      guidePhase({ ...entry, kind: "offer" }, { status: "active" }, true),
    ).toBe("received");
    expect(
      guidePhase(
        entry,
        { status: "active", objectives: [{ current: 1 }] },
        true,
        [3],
      ),
    ).toBe("in-progress");
    expect(
      guidePhase(
        entry,
        { status: "active", objectives: [{ current: 3 }] },
        true,
        [3],
      ),
    ).toBe("fulfilled");
    expect(guidePhase(entry, { status: "completed" }, true)).toBe("completed");
  });
  it("finds the entrance on a multi-map route and clamps an offscreen arrow", () => {
    const event = (id: number, x: number, mapId: number) => ({
      id,
      x,
      y: 0,
      pages: [{ commands: [{ t: "transfer", mapId }] }],
    });
    const near = event(1, 2, 2),
      far = event(2, 9, 2),
      next = event(3, 0, 3);
    const maps = [
      { id: 1, name: "City", events: [near, far] },
      { id: 2, name: "Mall", events: [next] },
      { id: 3, name: "Upstairs", events: [] },
    ];
    expect(
      routeEntrance(
        maps,
        1,
        3,
        [
          { mapId: 2, event: far },
          { mapId: 2, event: near },
        ],
        1,
        0,
      ),
    ).toEqual(near);
    expect(markerPosition(900, 200, 600, 340)).toMatchObject({
      x: 581,
      outside: true,
    });
    expect(markerPosition(100, 100, 600, 340)).toMatchObject({
      x: 100,
      y: 100,
      outside: false,
    });
  });
});
