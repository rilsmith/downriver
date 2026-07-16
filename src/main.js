import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import { SeededRNG } from './systems/SeededRNG.js';
import { ResourceManager } from './systems/ResourceManager.js';
import { MapManager } from './systems/MapManager.js';
import { EventManager } from './systems/EventManager.js';
import { MemberAI } from './systems/MemberAI.js';
import { ObjectiveManager } from './systems/ObjectiveManager.js';
import { GameState } from './systems/GameState.js';

import tilesData from './data/tiles.json';
import eventsData from './data/events.json';
import rolesData from './data/roles.json';
import objectivesData from './data/objectives.json';
import configData from './data/config.json';

const seed = Date.now();
const rng = new SeededRNG(seed);

const systems = {
  rng,
  config: configData,
  resourceManager: new ResourceManager(configData),
  mapManager: new MapManager(tilesData, rng, configData),
  eventManager: new EventManager(eventsData),
  memberAI: new MemberAI(rolesData),
  objectiveManager: new ObjectiveManager(objectivesData, rng),
};

const gameState = new GameState(systems);
gameState.reset(seed);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: 900,
  height: 620,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 900,
    height: 480,
  },
  scene: [GameScene],
});

game.scene.start('GameScene', { gameState, seed });

window.downriver = {
  get gameState() {
    return gameState;
  },
  explore() {
    game.scene.getScene('GameScene')?.onExplore();
  },
  restart() {
    game.scene.getScene('GameScene')?.onRestart();
  },
  debug() {
    game.scene.getScene('GameScene')?.onDebug();
  },
  chooseRoute(i) {
    const scene = game.scene.getScene('GameScene');
    if (scene) {
      scene.gameState.chooseRoute(i);
      scene.refresh();
    }
  },
  overrideTie(id) {
    const scene = game.scene.getScene('GameScene');
    if (scene) {
      scene.gameState.overrideTie(id);
      scene.refresh();
    }
  },
  acceptTie() {
    const scene = game.scene.getScene('GameScene');
    if (scene) {
      scene.gameState.acceptTie();
      scene.refresh();
    }
  },
};

export { gameState, systems, seed, game };
