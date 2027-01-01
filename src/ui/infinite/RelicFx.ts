import type * as Phaser from 'phaser';
import type { Point } from '../coords';
import { RELIC } from './sprites';

/** Los desatascadores en movimiento: el que suelta un esbirro al caer, y el que se gasta contra el váter. */

const FLY_MS = 750;
const STRIKE_MS = 220;
const BURST_MS = 520;
const SIZE = { width: 44, height: 58 };

interface Flight {
  image: Phaser.GameObjects.Image;
  from: Point;
  ms: number;
}

export class RelicFx {
  private flights: Flight[] = [];
  private strikes: Flight[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    /** Dónde se guardan, y el váter. */
    private readonly home: Point,
    private readonly toilet: Point,
    private readonly landed: () => void,
  ) {}

  /** Los que aún no han llegado: no se cuentan. */
  get flying(): number {
    return this.flights.length;
  }

  private add(from: Point): Flight {
    const image = this.scene.add
      .image(from.x, from.y, RELIC.whole)
      .setDepth(this.depth)
      .setDisplaySize(SIZE.width, SIZE.height);
    return { image, from, ms: 0 };
  }

  /** Lo ha soltado quien estaba ahí. */
  gain(from: Point): void {
    this.flights.push(this.add(from));
  }

  strike(): void {
    this.strikes.push(this.add(this.home));
  }

  update(gameMs: number): void {
    const { home, toilet } = this;
    this.flights = this.flights.filter((flight) => {
      flight.ms += gameMs;
      const t = Math.min(1, flight.ms / FLY_MS);
      const eased = t * t * (3 - 2 * t);
      const size = 1 + 0.7 * Math.sin(t * Math.PI);
      flight.image
        .setPosition(
          flight.from.x + (home.x - flight.from.x) * eased,
          flight.from.y + (home.y - flight.from.y) * eased ** 2,
        )
        .setDisplaySize(SIZE.width * size, SIZE.height * size)
        .setRotation(eased * Math.PI * 2);
      if (t < 1) return true;
      flight.image.destroy();
      this.landed();
      return false;
    });
    this.strikes = this.strikes.filter((strike) => {
      strike.ms += gameMs;
      const down = Math.min(1, strike.ms / STRIKE_MS);
      const burst = (strike.ms - STRIKE_MS) / BURST_MS;
      if (burst < 0) {
        strike.image
          .setPosition(
            home.x + (toilet.x - home.x) * down,
            home.y + (toilet.y - home.y) * down ** 2,
          )
          .setDisplaySize(SIZE.width * (1 + down * 0.5), SIZE.height * (1 + down * 0.5));
        return true;
      }
      if (burst >= 1) {
        strike.image.destroy();
        return false;
      }
      const size = 62 + 110 * burst;
      strike.image
        .setTexture(RELIC.shattered)
        .setPosition(toilet.x, toilet.y)
        .setDisplaySize(size, size * 1.04)
        .setRotation(burst * 0.5)
        .setAlpha(1 - burst);
      return true;
    });
  }

  clear(): void {
    for (const { image } of [...this.flights, ...this.strikes]) image.destroy();
    this.flights = [];
    this.strikes = [];
  }
}
