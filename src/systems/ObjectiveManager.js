import { SeededRNG } from './SeededRNG.js';

const ROLE_IDS = ['leader', 'pathfinder', 'engineer', 'naturalist'];

export class ObjectiveManager {
  constructor(objectives, rng) {
    this.allObjectives = objectives;
    this.rng = rng;
    this.members = [];
    this.healthMinReached = 10;
  }

  reset() {
    const shuffledRoles = this.rng.shuffle([...ROLE_IDS]);
    const shuffledObjectives = this.rng.shuffle([...this.allObjectives]);

    this.members = shuffledRoles.map((roleId, i) => ({
      id: `member_${i}`,
      name: ['Roosevelt', 'Rondon', 'Kermit', 'Cherrie'][i],
      roleId,
      objective: shuffledObjectives[i],
    }));

    this.healthMinReached = 10;
    this.discoveriesChosen = 0;
    this.riskyChosen = 0;
    this.safeChosen = 0;
  }

  trackHealth(health) {
    if (health < this.healthMinReached) {
      this.healthMinReached = health;
    }
  }

  trackChoice(tags) {
    if (tags.includes('discover')) this.discoveriesChosen++;
    if (tags.includes('risk')) this.riskyChosen++;
    if (tags.includes('safe')) this.safeChosen++;
  }

  getMembers() {
    return [...this.members];
  }

  scoreEndGame(gameState) {
    const { systems } = gameState;
    const resources = systems.resourceManager.getAll();
    const tilesPlaced = systems.mapManager.tilesPlaced;
    const uniqueTypes = systems.mapManager.getUniqueTypesVisited();

    return this.members.map((member) => {
      const obj = member.objective;
      let achieved = false;
      let score = 0;

      switch (obj.check.type) {
        case 'tilesMax':
          achieved = tilesPlaced <= obj.check.value;
          break;
        case 'resourceMin':
          achieved = resources[obj.check.resource] >= obj.check.value;
          break;
        case 'uniqueTiles':
          achieved = uniqueTypes >= obj.check.value;
          break;
        case 'healthNeverBelow':
          achieved = this.healthMinReached >= obj.check.value;
          break;
        case 'tagCount':
          if (obj.check.tag === 'discover') {
            achieved = this.discoveriesChosen >= obj.check.value;
          } else if (obj.check.tag === 'risk') {
            achieved = this.riskyChosen >= obj.check.value;
          } else if (obj.check.tag === 'safe') {
            achieved = this.safeChosen >= obj.check.value;
          }
          break;
        default:
          achieved = false;
      }

      if (achieved) score += obj.scoreBonus;
      score += Math.floor(tilesPlaced / 3);

      return {
        member,
        objective: obj,
        achieved,
        score,
      };
    });
  }
}
