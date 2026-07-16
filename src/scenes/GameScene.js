import Phaser from 'phaser';
import { GameState, PHASES } from '../systems/GameState.js';
import { ResourceBar } from '../ui/ResourceBar.js';
import { MapView } from '../ui/MapView.js';
import { DebugPanel } from '../ui/DebugPanel.js';

const W = 900;
const H = 480;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.gameState = data.gameState;
    this.seed = data.seed;
  }

  create() {
    this.cameras.main.setBackgroundColor('#1a1a2e');

    this.add
      .text(W / 2, 10, 'DOWNRIVER', {
        fontSize: '22px',
        color: '#e0e0e0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0);

    this.resourceBar = new ResourceBar(this, 20, 42, W - 40);
    this.mapView = new MapView(this, 20, 85, W - 40, H - 110);
    this.debugPanel = new DebugPanel(this, W - 310, 85, 290, H - 110);

    this.progressText = this.add
      .text(W - 20, 42, '', { fontSize: '12px', color: '#888899' })
      .setOrigin(1, 0);

    this.resultText = this.add
      .text(W / 2, H - 30, '', {
        fontSize: '14px',
        color: '#ffdd88',
        align: 'center',
        wordWrap: { width: W - 80 },
      })
      .setOrigin(0.5, 0.5);

    this.input.keyboard?.on('keydown-SPACE', () => this.onExplore());
    this.refresh();
  }

  onExplore() {
    const gs = this.gameState;
    if (gs.phase === PHASES.GAME_OVER) return;
    if (gs.phase !== PHASES.IDLE) return;
    gs.explore();
    this.refresh();
  }

  onRestart() {
    this.seed = Date.now();
    this.gameState.reset(this.seed);
    this.refresh();
  }

  onDebug() {
    this.debugPanel.toggle();
    this.refresh();
  }

  refresh() {
    const gs = this.gameState;
    const rm = gs.systems.resourceManager;
    const resources = rm.getAll();
    const config = gs.systems.config;

    const maxValues = {
      food: rm.getMax('food'),
      morale: rm.getMax('morale'),
      boat: rm.getMax('boat'),
      health: rm.getMax('health'),
    };

    this.resourceBar.update(resources, maxValues);
    this.mapView.render(gs.systems.mapManager);

    const tiles = gs.systems.mapManager.tilesPlaced;
    this.progressText.setText(`${tiles} / ~${config.tilesToWin} tiles`);

    this.debugPanel.update(gs, this.seed);
    this._updateResult();
  }

  _updateResult() {
    const gs = this.gameState;
    if (gs.phase !== PHASES.GAME_OVER || !gs.result) {
      this.resultText.setText('');
      return;
    }

    const lines = [
      gs.result.success ? '★ SUCCEEDED ★' : '✗ FAILED ✗',
      gs.result.reason,
    ];

    this.resultText.setText(lines.join('  '));
  }
}
