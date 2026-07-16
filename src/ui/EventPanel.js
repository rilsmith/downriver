export class EventPanel {
  constructor(scene, x, y, width, height) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

    this.bg = scene.add
      .rectangle(x, y, width, height, 0x2a2a3e, 0.9)
      .setOrigin(0, 0);

    this.title = scene.add
      .text(x + 12, y + 8, '', { fontSize: '16px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0, 0);

    this.description = scene.add
      .text(x + 12, y + 32, '', {
        fontSize: '13px',
        color: '#cccccc',
        wordWrap: { width: width - 24 },
      })
      .setOrigin(0, 0);

    this.resolved = scene.add
      .text(x + 12, y + height - 28, '', { fontSize: '12px', color: '#88ff88' })
      .setOrigin(0, 0);
  }

  update(event, resolvedOption, phase, isIdleStart = false) {
    if (isIdleStart) {
      this.title.setText('River Source');
      this.description.setText('The expedition waits at the headwaters. Press Explore to descend.');
      this.resolved.setText('');
      return;
    }

    if (!event) {
      this.title.setText('');
      this.description.setText('');
      this.resolved.setText('');
      return;
    }

    this.title.setText(event.title);
    this.description.setText(event.description);

    if (resolvedOption && phase !== 'event_voting' && phase !== 'tie_override') {
      const c = resolvedOption.consequences || {};
      const parts = Object.entries(c)
        .filter(([k]) => k !== 'time')
        .map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`);
      this.resolved.setText(
        `Resolved: ${resolvedOption.text}${parts.length ? ' (' + parts.join(', ') + ')' : ''}`
      );
    } else {
      this.resolved.setText('');
    }
  }
}
