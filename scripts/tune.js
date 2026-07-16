import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { SeededRNG } from '../src/systems/SeededRNG.js';
import { ResourceManager } from '../src/systems/ResourceManager.js';
import { MapManager } from '../src/systems/MapManager.js';
import { EventManager } from '../src/systems/EventManager.js';
import { MemberAI } from '../src/systems/MemberAI.js';
import { ObjectiveManager } from '../src/systems/ObjectiveManager.js';
import { GameState, PHASES } from '../src/systems/GameState.js';

const d = join(dirname(fileURLToPath(import.meta.url)), '../src/data');
const load = (n) => JSON.parse(readFileSync(join(d, n), 'utf8'));
const base = load('config.json');

function simulate(config) {
  let wins = 0;
  for (let i = 0; i < 20; i++) {
    const seed = 42 + i * 997;
    const rng = new SeededRNG(seed);
    const systems = {
      rng,
      config,
      resourceManager: new ResourceManager(config),
      mapManager: new MapManager(load('tiles.json'), rng, config),
      eventManager: new EventManager(load('events.json')),
      memberAI: new MemberAI(load('roles.json')),
      objectiveManager: new ObjectiveManager(load('objectives.json'), rng),
    };
    const gs = new GameState(systems);
    gs.reset(seed);
    let safety = 0;
    while (gs.phase !== PHASES.GAME_OVER && safety++ < 50) {
      if (gs.phase === PHASES.IDLE) {
        if (!gs.explore()) break;
      } else if (gs.phase === PHASES.ROUTE_CHOICE) {
        gs.chooseRoute(0);
      } else if (gs.phase === PHASES.TIE_OVERRIDE) {
        gs.acceptTie();
      }
    }
    if (gs.result?.success) wins++;
  }
  return (wins / 20) * 100;
}

for (const food of [12, 13, 14]) {
  for (const fpe of [1]) {
    for (const naive of [0, 0.15, 0.25]) {
      for (const tiles of [9, 10, 11, 12]) {
        const config = { ...base, food, foodPerExplore: fpe, naiveVoteRate: naive, tilesToWin: tiles };
        const wr = simulate(config);
        if (wr >= 35 && wr <= 65) {
          console.log(`food=${food} fpe=${fpe} naive=${naive} tiles=${tiles} => ${wr}%`);
        }
      }
    }
  }
}
