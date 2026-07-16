export class SeededRNG {
  constructor(seed = Date.now()) {
    this.seed = seed >>> 0;
  }

  next() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }

  pick(array) {
    if (!array.length) return undefined;
    return array[Math.floor(this.next() * array.length)];
  }

  weightedPick(items, weightKey = 'placementWeight') {
    const total = items.reduce((sum, item) => sum + (item[weightKey] || 0), 0);
    if (total <= 0) return this.pick(items);
    let roll = this.next() * total;
    for (const item of items) {
      roll -= item[weightKey] || 0;
      if (roll <= 0) return item;
    }
    return items[items.length - 1];
  }

  shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}
