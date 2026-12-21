/** Deterministic models for the two river arcades. All distances in logical pixels. */
import { STEP } from "../engine/minigames/catcher-model.js";

export const WIDTH = 720;
export const HEIGHT = 360;
export const HULL_Y = 276;
export const DURATION = 36;

const course = [
  360, 146, 558, 316, 626, 92, 443, 220, 508, 110, 343, 582, 182, 409, 615, 254,
  117, 379, 525, 193, 312, 600, 114, 455, 268,
];

const clamp = (n: number, bound: number) =>
  Math.min(bound, Math.max(-bound, n));

/** Schedule by crossing time so two crests can never reach the hull together.
 * Each later crest travels faster, is a little wider, and leaves less recovery time. */
export const crests = course.map((x, i) => {
  const u = i / (course.length - 1);
  const crossing = 2.8 + 32 * (1.35 * u - 0.35 * u * u);
  return { x, crossing, radius: 64 + 36 * u, speed: 136 + 123 * u };
});

export class WaveRun {
  x = WIDTH / 2;
  velocity = 0;
  elapsed = 0;
  passed = 0;
  hits = 0;
  impact = -1;
  private previous = this.x;
  private remaining = 0;

  get finished() {
    return this.elapsed >= DURATION;
  }
  get renderX() {
    return this.previous + (this.x - this.previous) * (this.remaining / STEP);
  }
  get renderTime() {
    return Math.max(0, this.elapsed + this.remaining - STEP);
  }

  advance(seconds: number, axis: number, pointer: number | null): void {
    if (this.finished) return;
    this.remaining += Math.max(0, Math.min(seconds, 0.1));
    while (this.remaining + 1e-10 >= STEP && !this.finished) {
      this.remaining -= STEP;
      this.elapsed += STEP;
      if (this.elapsed > DURATION - 1e-8) {
        this.elapsed = DURATION;
        this.remaining = 0;
      }
      this.previous = this.x;
      // Either approach a target position, or accelerate in a held direction.
      const speed = 472;
      const target = axis
        ? clamp(axis, 1) * speed
        : pointer === null
          ? 0
          : clamp((pointer - this.x) * 11, speed);
      this.velocity += clamp(target - this.velocity, STEP * 3420);
      this.x += this.velocity * STEP;
      if (this.x < 64 || this.x > WIDTH - 64) {
        this.x = Math.max(64, Math.min(WIDTH - 64, this.x));
        this.velocity = 0;
      }
      const wave = crests[this.hits + this.passed];
      if (!wave || this.elapsed < wave.crossing) continue;
      if (Math.abs(wave.x - this.x) < wave.radius + 53) {
        this.hits++;
        this.impact = this.elapsed;
      } else {
        this.passed++;
      }
    }
  }
}

export interface Point {
  x: number;
  y: number;
}
export interface Frond {
  id: number;
  path: Point[];
}

/** A parametric strand winds around the centre and ends in a loose leafy tip.
 * Renderer and hit testing use the very same sampled curve. */
export function strands(layer: number): Frond[] {
  return Array.from({ length: 6 + layer }, (_, i) => {
    const theta = (2 * Math.PI * i) / (6 + layer) + 0.38 + layer;
    const winding = (i % 2 ? 1 : -1) * (1.8 + layer * 0.66);
    const path = Array.from({ length: 33 }, (_, j) => {
      const t = j / 32;
      const a = theta + winding * (1 - t);
      const r = 0.16 + 0.82 * t + 0.065 * Math.sin(t * 15 + i);
      return { x: 360 + Math.cos(a) * r * 223, y: 180 + Math.sin(a) * r * 141 };
    });
    return { id: i + layer * 8, path };
  });
}

export function pickFrond(fronds: Frond[], p: Point): Frond | undefined {
  for (let i = fronds.length - 1; i >= 0; i--) {
    if (
      fronds[i].path.some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 27 ** 2)
    )
      return fronds[i];
  }
}

export function pullComplete(origin: Point, end: Point): boolean {
  const distance = Math.hypot(origin.x - end.x, origin.y - end.y);
  const outward =
    Math.hypot(end.x - 360, end.y - 180) -
    Math.hypot(origin.x - 360, origin.y - 180);
  const edge =
    end.x <= 14 || end.x >= WIDTH - 14 || end.y <= 14 || end.y >= HEIGHT - 14;
  return distance >= (edge ? 40 : 90) && outward >= (edge ? 25 : 55);
}

/** A short sustained outward pull unwinds a strand. A click cannot clean it;
 * moving back toward the hub relaxes tension. No wall-clock/frame dependence. */
export class WeedPull {
  progress = 0;
  advance(dt: number, id: number, origin: Point, end: Point, assisted = false) {
    const seconds = Math.max(0, Math.min(0.1, dt));
    const tension = assisted || pullComplete(origin, end);
    this.progress = Math.max(
      0,
      Math.min(
        1,
        this.progress +
          (tension ? seconds / (0.42 + (id % 4) * 0.06) : -seconds * 0.8),
      ),
    );
    return this.progress >= 1;
  }
}
