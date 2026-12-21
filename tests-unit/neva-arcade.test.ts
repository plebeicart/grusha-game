import { describe, expect, it } from "vitest";
import {
  WaveRun,
  crests,
  strands,
  pickFrond,
  pullComplete,
  WeedPull,
  DURATION,
  WIDTH,
  HEIGHT,
} from "../src/demo/arcade-model";

describe("Волновой апокалипсис", () => {
  function runAt(hz: number) {
    const run = new WaveRun();
    for (let i = 0; i < hz * DURATION; i++) {
      const direction = (Math.floor(i / hz) % 3) - 1;
      const before = run.renderX;
      run.advance(1 / hz, direction, null);
      if (Math.abs(before - run.renderX) > 472 / hz + 0.01)
        throw new Error("Boat jumped");
    }
    return run;
  }

  it("uses the same trajectory, count and finish time on 30–144 Hz screens", () => {
    const normal = runAt(60);
    expect(normal.finished).toBe(true);
    expect(normal.elapsed).toBe(DURATION);
    expect(normal.hits + normal.passed).toBe(crests.length);
    for (const hz of [30, 90, 120, 144]) {
      const other = runAt(hz);
      expect(other.x).toBeCloseTo(normal.x, 6);
      expect(other.hits).toBe(normal.hits);
      expect(other.passed).toBe(normal.passed);
      expect(other.elapsed).toBe(normal.elapsed);
    }
  });

  it("accelerates smoothly toward taps, bounds the boat, ignores stale tab time", () => {
    const run = new WaveRun();
    run.advance(1 / 60, 0, WIDTH);
    expect(run.x - WIDTH / 2).toBeLessThan(2);
    run.advance(12, 0, WIDTH);
    expect(run.elapsed).toBeLessThan(0.12);
    for (let i = 0; i < 80; i++) run.advance(1 / 60, 0, WIDTH + 150);
    expect(run.x).toBe(WIDTH - 64);
    for (let i = 0; i < 120; i++) run.advance(1 / 60, 0, -200);
    expect(run.x).toBe(64);
    run.advance(1 / 60, 1, null);
    expect(run.velocity).toBeGreaterThan(0);
  });

  it("awards a clean finish on a reachable route, while standing still gets wet", () => {
    const still = new WaveRun(),
      dry = new WaveRun();
    for (let i = 0; i < 60 * DURATION; i++) {
      still.advance(1 / 60, 0, null);
      const next = crests[dry.passed + dry.hits];
      dry.advance(1 / 60, 0, next?.x < 360 ? 553 : 169);
    }
    expect(still.hits).toBeGreaterThan(0);
    expect(dry.hits).toBe(0);
    expect(dry.passed).toBe(crests.length);
    expect(dry.finished).toBe(true);
    expect(crests.at(-1)!.speed).toBeGreaterThan(crests[0].speed);
    expect(crests.at(-1)!.crossing - crests.at(-2)!.crossing).toBeLessThan(
      crests[1].crossing - crests[0].crossing,
    );
  });
});

describe("Водорослевый кризис", () => {
  it("picks every leafy tip in drawing order with unique identities", () => {
    const found = new Set<number>();
    for (let layer = 0; layer < 3; layer++) {
      const fronds = strands(layer);
      expect(fronds.length).toBe(6 + layer);
      expect(pickFrond(fronds, { x: 1, y: 1 })).toBeUndefined();
      while (fronds.length) {
        const top = fronds.at(-1)!;
        const tip = top.path.at(-1)!;
        expect(tip.x > 0 && tip.x < WIDTH && tip.y > 0 && tip.y < HEIGHT).toBe(
          true,
        );
        expect(pickFrond(fronds, tip)).toBe(top);
        found.add(fronds.pop()!.id);
      }
    }
    expect(found.size).toBe(21);
  });

  it("requires outward tension, rejecting taps, inward and sideways drags", () => {
    const origin = { x: 360, y: 180 };
    expect(pullComplete(origin, { x: 365, y: 181 })).toBe(false);
    expect(pullComplete(origin, { x: 402, y: 168 })).toBe(false);
    expect(pullComplete(origin, { x: 480, y: 100 })).toBe(true);
    expect(pullComplete({ x: 100, y: 60 }, { x: 50, y: -10 })).toBe(true);
    expect(pullComplete({ x: 550, y: 180 }, { x: 400, y: 180 })).toBe(false);
    expect(pullComplete({ x: 550, y: 180 }, { x: 550, y: 280 })).toBe(false);
  });

  it("unwinds consistently at 30–144Hz, relaxes slack, and limits stale time", () => {
    const origin = { x: 500, y: 180 },
      end = { x: 670, y: 180 };
    const times = [30, 60, 144].map((hz) => {
      const pull = new WeedPull();
      let frames = 0;
      while (!pull.advance(1 / hz, 3, origin, end)) frames++;
      return (frames + 1) / hz;
    });
    expect(Math.max(...times) - Math.min(...times)).toBeLessThan(0.04);
    const pull = new WeedPull();
    pull.advance(20, 0, origin, end);
    expect(pull.progress).toBeLessThan(0.25);
    for (let i = 0; i < 3; i++) pull.advance(0.1, 0, origin, origin);
    expect(pull.progress).toBe(0);
    expect(pull.advance(-1, 0, origin, end)).toBe(false);
    for (let i = 0; i < 145; i++) pull.advance(0.01, 0, origin, origin, true);
    expect(pull.progress).toBeCloseTo(1);
  });
});
