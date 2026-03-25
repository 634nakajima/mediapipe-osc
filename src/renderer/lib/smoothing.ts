export class ExponentialSmoother {
  private prev = new Map<string, number>();
  private factor: number;

  constructor(factor = 0.5) {
    this.factor = factor;
  }

  smooth(key: string, value: number): number {
    const prev = this.prev.get(key);
    if (prev === undefined) {
      this.prev.set(key, value);
      return value;
    }
    const smoothed = prev * this.factor + value * (1 - this.factor);
    this.prev.set(key, smoothed);
    return smoothed;
  }

  setFactor(f: number): void {
    this.factor = Math.max(0, Math.min(0.95, f));
  }

  getFactor(): number {
    return this.factor;
  }

  reset(): void {
    this.prev.clear();
  }
}
