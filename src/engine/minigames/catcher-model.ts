/* RPGAtlas — reusable falling-item simulation. GPL-3.0-or-later. */
export interface Drop {
  kind: string;
  x: number;
  y: number;
  previousY: number;
  required: boolean;
  speed: number;
}
export interface CatcherConfig {
  target: string[];
  distractors: string[];
  patterns: number[];
  maxMistakes: number;
  attempts: number;
  baseSpeed: number;
}
export const FIELD_WIDTH = 600;
export const CATCH_Y = 282;
export const BASKET_HALF = 36;
export const STEP = 1 / 120;

export class CatcherModel {
  x = FIELD_WIDTH / 2;
  velocity = 0;
  previousX = FIELD_WIDTH / 2;
  caught = 0;
  mistakes = 0;
  waves = 0;
  drops: Drop[] = [];
  outcome: "playing" | "won" | "lost" = "playing";
  private acc = 0;
  constructor(readonly config: CatcherConfig) {
    this.spawn();
  }
  get alpha() {
    return Math.max(0, Math.min(1, this.acc / STEP));
  }
  get renderX() {
    return this.previousX + (this.x - this.previousX) * this.alpha;
  }
  get needed() {
    return this.config.target[this.caught];
  }
  private spawn() {
    const { patterns, distractors, baseSpeed } = this.config;
    const x = patterns[this.waves % patterns.length];
    const speed = baseSpeed + Math.min(this.caught * 10 + this.waves * 2, 70);
    this.drops = [
      { kind: this.needed, required: true, x, y: -16, previousY: -16, speed },
    ];
    if (distractors.length) {
      const other = x < 300 ? x + 170 : x - 170;
      this.drops.push({
        kind: distractors[this.waves % distractors.length],
        required: false,
        x: other,
        y: -16,
        previousY: -16,
        speed,
      });
      if (this.caught >= 3) {
        this.drops.push({
          kind: distractors[(this.waves + 1) % distractors.length],
          required: false,
          x: x < 300 ? 540 : 60,
          y: -45,
          previousY: -45,
          speed,
        });
      }
    }
  }
  advance(
    elapsed: number,
    direction: number,
    pointer: number | null,
    onCatch: (drop: Drop, correct: boolean) => void,
  ) {
    this.acc += Math.max(0, Math.min(elapsed, 0.1));
    while (this.acc + 1e-10 >= STEP && this.outcome === "playing") {
      this.acc -= STEP;
      this.tick(direction, pointer, onCatch);
    }
  }
  private tick(
    direction: number,
    pointer: number | null,
    onCatch: (drop: Drop, correct: boolean) => void,
  ) {
    this.previousX = this.x;
    const targetSpeed = direction
      ? direction * 510
      : pointer === null
        ? 0
        : Math.max(-510, Math.min(510, (pointer - this.x) * 11));
    const maxChange = 4100 * STEP;
    this.velocity += Math.max(
      -maxChange,
      Math.min(maxChange, targetSpeed - this.velocity),
    );
    this.x = Math.max(
      BASKET_HALF,
      Math.min(FIELD_WIDTH - BASKET_HALF, this.x + this.velocity * STEP),
    );
    if (this.x === BASKET_HALF || this.x === FIELD_WIDTH - BASKET_HALF)
      this.velocity = 0;
    for (const drop of this.drops.slice()) {
      drop.previousY = drop.y;
      drop.y += drop.speed * STEP;
      if (drop.y < CATCH_Y) continue;
      const hit = Math.abs(drop.x - this.x) <= BASKET_HALF + 9;
      if (hit && drop.required) {
        this.caught++;
        onCatch(drop, true);
      } else if (hit || drop.required) {
        this.mistakes++;
        onCatch(drop, false);
      }
      this.drops.splice(this.drops.indexOf(drop), 1);
    }
    if (this.caught >= this.config.target.length) this.outcome = "won";
    if (
      this.outcome === "playing" &&
      (this.mistakes >= this.config.maxMistakes ||
        (!this.drops.length && this.waves + 1 >= this.config.attempts))
    )
      this.outcome = "lost";
    if (!this.drops.length && this.outcome === "playing") {
      this.waves++;
      this.spawn();
    }
  }
}
