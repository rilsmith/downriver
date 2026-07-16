export class ResourceManager {
  constructor(config) {
    this.config = config;
    this.reset();
  }

  reset() {
    this.resources = {
      food: this.config.food,
      morale: this.config.morale,
      boat: this.config.boat,
      health: this.config.health,
    };
    this.healthCriticalRounds = 0;
  }

  get(key) {
    return this.resources[key];
  }

  getAll() {
    return { ...this.resources };
  }

  getMax(key) {
    return this.config[`max${key.charAt(0).toUpperCase()}${key.slice(1)}`] || 10;
  }

  apply(consequences) {
    for (const [key, delta] of Object.entries(consequences)) {
      if (key === 'time') continue;
      if (!(key in this.resources)) continue;
      const max = this.getMax(key);
      this.resources[key] = Math.max(0, Math.min(max, this.resources[key] + delta));
    }
    this._updateHealthCritical();
  }

  spendMorale(amount) {
    if (this.resources.morale < amount) return false;
    this.resources.morale -= amount;
    return true;
  }

  _updateHealthCritical() {
    if (this.resources.health <= this.config.healthCriticalThreshold) {
      this.healthCriticalRounds++;
    } else {
      this.healthCriticalRounds = 0;
    }
  }

  checkFail() {
    if (this.resources.food <= 0) return { failed: true, reason: 'Food exhausted — starvation' };
    if (this.resources.morale <= 0) return { failed: true, reason: 'Morale collapsed — expedition dissolved' };
    if (this.resources.boat <= 0) return { failed: true, reason: 'Boats destroyed — stranded' };
    if (this.healthCriticalRounds >= this.config.healthCriticalRounds) {
      return { failed: true, reason: 'Too many incapacitated — expedition cannot continue' };
    }
    return { failed: false };
  }
}
