const RESOURCE_COLORS = {
  food: 0x4caf50,
  morale: 0xffc107,
  boat: 0x2196f3,
  health: 0xf44336,
};

const RESOURCE_LABELS = {
  food: 'Food',
  morale: 'Morale',
  boat: 'Boat',
  health: 'Health',
};

export class ResourceBar {
  constructor(scene, x, y, width) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.bars = {};
    this._create();
  }

  _create() {
    const resources = ['food', 'morale', 'boat', 'health'];
    const barWidth = (this.width - 60) / resources.length;

    resources.forEach((key, i) => {
      const bx = this.x + i * (barWidth + 15);
      const label = this.scene.add
        .text(bx, this.y, RESOURCE_LABELS[key], {
          fontSize: '12px',
          color: '#cccccc',
        })
        .setOrigin(0, 0);

      const bg = this.scene.add
        .rectangle(bx, this.y + 18, barWidth, 14, 0x333333)
        .setOrigin(0, 0);

      const fill = this.scene.add
        .rectangle(bx, this.y + 18, barWidth, 14, RESOURCE_COLORS[key])
        .setOrigin(0, 0);

      const valueText = this.scene.add
        .text(bx + barWidth / 2, this.y + 25, '0', {
          fontSize: '11px',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5);

      this.bars[key] = { label, bg, fill, valueText, barWidth };
    });
  }

  update(resources, maxValues) {
    for (const [key, bar] of Object.entries(this.bars)) {
      const val = resources[key] || 0;
      const max = maxValues[key] || 10;
      const ratio = Math.max(0, Math.min(1, val / max));
      bar.fill.width = bar.barWidth * ratio;
      bar.valueText.setText(`${val}/${max}`);
    }
  }
}
