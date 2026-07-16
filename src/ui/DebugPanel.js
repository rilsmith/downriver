export class DebugPanel {
  constructor(scene, x, y, width, height) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.visible = false;
    this.container = scene.add.container(x, y).setVisible(false);

    this.bg = scene.add
      .rectangle(0, 0, width, height, 0x111122, 0.95)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x666699);
    this.container.add(this.bg);

    this.text = scene.add
      .text(10, 10, '', {
        fontSize: '11px',
        color: '#aaaacc',
        wordWrap: { width: width - 20 },
        lineSpacing: 4,
      })
      .setOrigin(0, 0);
    this.container.add(this.text);
  }

  toggle() {
    this.visible = !this.visible;
    this.container.setVisible(this.visible);
    return this.visible;
  }

  update(gameState, seed) {
    const members = gameState.systems.objectiveManager.getMembers();
    const resources = gameState.resources;
    const history = gameState.systems.eventManager.getHistory();

    let lines = [`Seed: ${seed}`, `Phase: ${gameState.phase}`, `Tiles: ${gameState.systems.mapManager.tilesPlaced}`, ''];
    lines.push('--- Resources ---');
    for (const [k, v] of Object.entries(resources)) {
      lines.push(`  ${k}: ${v}`);
    }
    lines.push('');
    lines.push('--- Members & Objectives ---');
    for (const m of members) {
      lines.push(`  ${m.name} (${m.roleId})`);
      lines.push(`    Objective: ${m.objective.name}`);
      lines.push(`    ${m.objective.description}`);
    }
    lines.push('');
    lines.push('--- Event History ---');
    for (const h of history.slice(-5)) {
      lines.push(`  ${h.eventId}: ${h.optionId} [${h.tags.join(',')}]`);
    }

    if (gameState.result) {
      lines.push('');
      lines.push(`--- Result: ${gameState.result.success ? 'SUCCESS' : 'FAIL'} ---`);
      lines.push(`  ${gameState.result.reason}`);
      for (const s of gameState.result.scores) {
        lines.push(
          `  ${s.member.name}: ${s.score} pts (${s.objective.name} ${s.achieved ? '✓' : '✗'})`
        );
      }
    }

    this.text.setText(lines.join('\n'));
  }
}
