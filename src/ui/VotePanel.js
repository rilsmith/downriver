const ROLE_COLORS = {
  leader: '#ffcc00',
  pathfinder: '#88cc88',
  engineer: '#88aaff',
  naturalist: '#cc88cc',
};

export class VotePanel {
  constructor(scene, x, y, width, height) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.lines = [];
  }

  clear() {
    for (const line of this.lines) {
      line.destroy();
    }
    this.lines = [];
  }

  update(votes, tally, members, event, phase) {
    this.clear();

    if (!votes?.length || !event) {
      if (phase === 'idle') {
        const hint = this.scene.add
          .text(this.x, this.y, 'Press Explore to reveal the next river segment.', {
            fontSize: '11px',
            color: '#666677',
            fontStyle: 'italic',
          })
          .setOrigin(0, 0);
        this.lines.push(hint);
      }
      return;
    }

    const isPast = phase === 'idle';
    let yOff = 0;
    const header = this.scene.add
      .text(this.x, this.y + yOff, isPast ? 'Last Vote:' : 'Expedition Votes:', {
        fontSize: '13px',
        color: '#aaaaaa',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0);
    this.lines.push(header);
    yOff += 20;

    const roleNames = {};
    for (const m of members) {
      roleNames[m.roleId] = m.name;
    }

    for (const vote of votes) {
      const color = ROLE_COLORS[vote.member.roleId] || '#ffffff';
      const roleName = vote.member.roleId.charAt(0).toUpperCase() + vote.member.roleId.slice(1);
      const text = this.scene.add
        .text(
          this.x,
          this.y + yOff,
          `${roleName} (${roleNames[vote.member.roleId]}): ${vote.option.text} — "${vote.rationale}"`,
          { fontSize: '11px', color, wordWrap: { width: this.width } }
        )
        .setOrigin(0, 0);
      this.lines.push(text);
      yOff += 18;
    }

    if (tally) {
      let tallyText = '';
      if (tally.isTie && (phase === 'tie_override' || phase === 'event_voting')) {
        tallyText = 'TIE — expedition divided!';
      } else if (tally.winningOptionId) {
        const winner = event.options.find((o) => o.id === tally.winningOptionId);
        tallyText = `Majority: ${winner?.text || 'unknown'}`;
      }
      if (tallyText) {
        const t = this.scene.add
          .text(this.x, this.y + yOff + 4, tallyText, {
            fontSize: '12px',
            color: tally.isTie ? '#ff6666' : '#66ff66',
            fontStyle: 'bold',
          })
          .setOrigin(0, 0);
        this.lines.push(t);
      }
    }
  }
}
