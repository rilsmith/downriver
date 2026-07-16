/**
 * Headless playtest runner for Downriver POC.
 * Simulates AI voting automatically to measure win rate.
 */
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

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '../src/data');

function loadJson(name) {
  return JSON.parse(readFileSync(join(dataDir, name), 'utf8'));
}

const tilesData = loadJson('tiles.json');
const eventsData = loadJson('events.json');
const rolesData = loadJson('roles.json');
const objectivesData = loadJson('objectives.json');
const configData = loadJson('config.json');

function createGameState(seed, configOverrides = {}) {
  const config = { ...configData, ...configOverrides };
  const rng = new SeededRNG(seed);
  const systems = {
    rng,
    config,
    resourceManager: new ResourceManager(config),
    mapManager: new MapManager(tilesData, rng, config),
    eventManager: new EventManager(eventsData),
    memberAI: new MemberAI(rolesData),
    objectiveManager: new ObjectiveManager(objectivesData, rng),
  };
  const gs = new GameState(systems);
  gs.reset(seed);
  return gs;
}

function runSingleGame(seed, configOverrides = {}) {
  const gs = createGameState(seed, configOverrides);
  const rng = new SeededRNG(seed);

  let safety = 0;
  while (gs.phase !== PHASES.GAME_OVER && safety < 50) {
    if (gs.phase === PHASES.IDLE) {
      if (!gs.explore()) break;
    } else if (gs.phase === PHASES.ROUTE_CHOICE) {
      const placement = gs.getPendingPlacement();
      const slotCount = placement?.slots?.length || 1;
      gs.chooseRoute(Math.floor(rng.next() * slotCount));
    } else if (gs.phase === PHASES.TIE_OVERRIDE) {
      if (rng.next() < 0.25 && gs.resources.morale > configData.moraleOverrideCost) {
        const event = gs.systems.eventManager.currentEvent;
        const option = rng.pick(event.options);
        gs.overrideTie(option.id);
      } else {
        gs.acceptTie();
      }
    }
    safety++;
  }

  return {
    seed,
    success: gs.result?.success ?? false,
    reason: gs.result?.reason ?? 'incomplete',
    tiles: gs.systems.mapManager.tilesPlaced,
    resources: gs.systems.resourceManager.getAll(),
    ties: gs.messages.filter((m) => m.includes('divided')).length,
  };
}

function runPlaytests(count = 20, configOverrides = {}) {
  const results = [];
  const baseSeed = 42;

  for (let i = 0; i < count; i++) {
    const seed = baseSeed + i * 997;
    results.push(runSingleGame(seed, configOverrides));
  }

  const wins = results.filter((r) => r.success).length;
  const winRate = (wins / results.length) * 100;
  const avgTiles = results.reduce((s, r) => s + r.tiles, 0) / results.length;
  const avgTies = results.reduce((s, r) => s + r.ties, 0) / results.length;

  const label = configOverrides.naiveVoteRate
    ? `naiveVote=${configOverrides.naiveVoteRate}`
    : 'optimal AI';

  console.log(`=== Downriver Playtest (${label}) ===`);
  console.log(`Runs: ${results.length}`);
  console.log(`Win rate: ${winRate.toFixed(1)}% (${wins}/${results.length})`);
  console.log(`Avg tiles placed: ${avgTiles.toFixed(1)}`);
  console.log(`Avg tie events: ${avgTies.toFixed(1)}`);
  console.log('');
  console.log('Per-run:');
  for (const r of results) {
    const icon = r.success ? '✓' : '✗';
    console.log(
      `  ${icon} seed=${r.seed} tiles=${r.tiles} ties=${r.ties} food=${r.resources.food} morale=${r.resources.morale} boat=${r.resources.boat} health=${r.resources.health} — ${r.reason}`
    );
  }

  if (winRate < 40) {
    console.log('\n⚠ Win rate below 40% — consider easing resource costs.');
  } else if (winRate > 60) {
    console.log('\n⚠ Win rate above 60% — consider increasing pressure.');
  } else {
    console.log('\n✓ Win rate in target range (40-60%).');
  }

  return { winRate, results };
}

console.log('--- Optimal AI (baseline) ---\n');
runPlaytests(20);

console.log('\n--- Imperfect decisions (naiveVote=0.35) ---\n');
runPlaytests(20, { naiveVoteRate: 0.35 });
