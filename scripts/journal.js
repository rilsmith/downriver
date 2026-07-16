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

function playOne(seed, strategy = 'passive') {
  const config = load('config.json');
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

  const journal = [];
  let ties = 0;
  let overrides = 0;
  let routes = 0;
  let turns = 0;

  let safety = 0;
  while (gs.phase !== PHASES.GAME_OVER && safety++ < 50) {
    if (gs.phase === PHASES.IDLE) {
      gs.explore();
      turns++;
      journal.push({
        turn: turns,
        tile: gs.systems.mapManager.getExpeditionTile()?.tile?.name,
        event: gs.systems.eventManager.currentEvent?.title,
      });
    } else if (gs.phase === PHASES.ROUTE_CHOICE) {
      routes++;
      const slotCount = gs.getPendingPlacement()?.slots?.length || 1;
      gs.chooseRoute(strategy === 'random' ? Math.floor(rng.next() * slotCount) : 0);
    } else if (gs.phase === PHASES.TIE_OVERRIDE) {
      ties++;
      const event = gs.systems.eventManager.currentEvent;
      if (strategy === 'override' && gs.resources.morale > config.moraleOverrideCost) {
        const option = rng.pick(event.options);
        gs.overrideTie(option.id);
        overrides++;
      } else {
        gs.acceptTie();
      }
    }
  }

  const splitVotes = journal.length; // approx
  const lastEntry = journal[journal.length - 1];

  return {
    seed,
    strategy,
    success: gs.result?.success ?? false,
    reason: gs.result?.reason ?? 'incomplete',
    turns,
    ties,
    overrides,
    routes,
    tiles: gs.systems.mapManager.tilesPlaced,
    resources: gs.systems.resourceManager.getAll(),
    scores: gs.result?.scores?.map((s) => ({
      name: s.member.name,
      role: s.member.roleId,
      objective: s.objective.name,
      achieved: s.achieved,
      score: s.score,
    })),
    journal,
  };
}

console.log('=== Full Playthrough Journal (5 runs) ===\n');

const strategies = ['passive', 'passive', 'override', 'passive', 'random'];
const results = [];

for (let i = 0; i < 5; i++) {
  const seed = 1000 + i * 777;
  const r = playOne(seed, strategies[i]);
  results.push(r);

  console.log(`--- Run ${i + 1} (seed ${r.seed}, ${r.strategy}) ---`);
  console.log(`Outcome: ${r.success ? 'WIN' : 'LOSS'} — ${r.reason}`);
  console.log(`Tiles: ${r.tiles}, Turns: ${r.turns}, Ties: ${r.ties}, Overrides: ${r.overrides}, Route choices: ${r.routes}`);
  console.log(`Final: food=${r.resources.food} morale=${r.resources.morale} boat=${r.resources.boat} health=${r.resources.health}`);
  if (r.scores) {
    console.log('Scores:');
    for (const s of r.scores) {
      console.log(`  ${s.name} (${s.role}): ${s.score} pts — ${s.objective} ${s.achieved ? '✓' : '✗'}`);
    }
  }
  console.log('Events:');
  for (const j of r.journal) {
    console.log(`  ${j.turn}. ${j.tile} → ${j.event}`);
  }
  console.log('');
}

const wins = results.filter((r) => r.success).length;
const avgTies = results.reduce((s, r) => s + r.ties, 0) / results.length;
console.log(`Summary: ${wins}/5 wins, avg ${avgTies.toFixed(1)} ties per run`);
