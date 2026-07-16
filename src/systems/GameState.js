export const PHASES = {
  IDLE: 'idle',
  ROUTE_CHOICE: 'route_choice',
  EVENT_VOTING: 'event_voting',
  TIE_OVERRIDE: 'tie_override',
  RESOLVING: 'resolving',
  CHECK_END: 'check_end',
  GAME_OVER: 'game_over',
};

export class GameState {
  constructor(systems) {
    this.systems = systems;
    this.phase = PHASES.IDLE;
    this.votes = [];
    this.tally = null;
    this.resolvedOption = null;
    this.lastVotes = [];
    this.lastTally = null;
    this.lastResolvedOption = null;
    this.result = null;
    this.messages = [];
    this.overrideOptionId = null;
    this.pendingSlotIndex = 0;
  }

  get resources() {
    return this.systems.resourceManager.getAll();
  }

  reset(seed) {
    const { rng, resourceManager, mapManager, eventManager, objectiveManager } =
      this.systems;

    if (seed !== undefined) rng.seed = seed >>> 0;

    resourceManager.reset();
    mapManager.reset();
    eventManager.reset();
    objectiveManager.reset();

    this.phase = PHASES.IDLE;
    this.votes = [];
    this.tally = null;
    this.resolvedOption = null;
    this.lastVotes = [];
    this.lastTally = null;
    this.lastResolvedOption = null;
    this.result = null;
    this.messages = ['Expedition assembled. Press Explore to begin.'];
    this.overrideOptionId = null;
    this.pendingSlotIndex = 0;
  }

  explore() {
    if (this.phase !== PHASES.IDLE) return false;

    const placement = this.systems.mapManager.prepareExplore();
    if (!placement) {
      this.messages.push('No valid placement — expedition stuck.');
      return false;
    }

    if (placement.needsRouteChoice) {
      this.phase = PHASES.ROUTE_CHOICE;
      this.messages.push(`Route choice: ${placement.tile.name} — pick a path.`);
      return true;
    }

    return this._placeAndResolve(0);
  }

  chooseRoute(slotIndex) {
    if (this.phase !== PHASES.ROUTE_CHOICE) return false;
    return this._placeAndResolve(slotIndex);
  }

  _placeAndResolve(slotIndex) {
    const placed = this.systems.mapManager.placeAtSlot(slotIndex);
    if (!placed) {
      this.messages.push('Failed to place tile.');
      return false;
    }

    this.messages.push(`Reached: ${placed.tile.name}`);

    const exploreCost = this.systems.config.foodPerExplore || 0;
    if (exploreCost > 0) {
      this.systems.resourceManager.apply({ food: -exploreCost });
    }

    this.systems.eventManager.trigger(placed.tile.eventId);
    this._beginVoting();
    return true;
  }

  _beginVoting() {
    const event = this.systems.eventManager.currentEvent;
    const members = this.systems.objectiveManager.getMembers();
    const resources = this.systems.resourceManager.getAll();
    const naiveRate = this.systems.config.naiveVoteRate || 0;

    this.votes = this.systems.memberAI.vote(members, event, resources, naiveRate);
    this.tally = this.systems.memberAI.tallyVotes(this.votes);

    if (this.tally.isTie) {
      this.phase = PHASES.TIE_OVERRIDE;
      this.messages.push('The expedition is divided! Override the tie?');
    } else {
      this._resolveVote();
    }
  }

  overrideTie(optionId) {
    if (this.phase !== PHASES.TIE_OVERRIDE) return false;

    const cost = this.systems.config.moraleOverrideCost;
    if (!this.systems.resourceManager.spendMorale(cost)) {
      this.messages.push('Not enough Morale to override.');
      return false;
    }

    this.overrideOptionId = optionId;
    this.messages.push('Captain overrides the vote.');
    this._resolveVote(optionId);
    return true;
  }

  acceptTie() {
    if (this.phase !== PHASES.TIE_OVERRIDE) return false;
    this.messages.push('The tie stands — leader decides.');
    this._resolveVote();
    return true;
  }

  _resolveVote(overrideOptionId = null) {
    const event = this.systems.eventManager.currentEvent;
    let option;

    if (overrideOptionId) {
      option = event.options.find((o) => o.id === overrideOptionId);
    } else if (this.tally.isTie) {
      option = this.systems.memberAI.resolveTie(
        this.votes,
        this.tally.winners
      );
    } else {
      option = event.options.find((o) => o.id === this.tally.winningOptionId);
    }

    if (!option) option = event.options[0];

    this.resolvedOption = option;
    this.phase = PHASES.RESOLVING;

    this.systems.eventManager.resolve(option);
    this.systems.resourceManager.apply(option.consequences || {});
    this.systems.objectiveManager.trackChoice(option.tags || []);
    this.systems.objectiveManager.trackHealth(
      this.systems.resourceManager.get('health')
    );

    this.messages.push(`Decision: ${option.text}`);

    this.lastVotes = [...this.votes];
    this.lastTally = this.tally ? { ...this.tally, winners: [...(this.tally.winners || [])] } : null;
    this.lastResolvedOption = option;

    this._checkEnd();
  }

  _checkEnd() {
    this.phase = PHASES.CHECK_END;

    const fail = this.systems.resourceManager.checkFail();
    const atEnd = this.systems.mapManager.isAtEnd();

    if (atEnd) {
      this.result = {
        success: true,
        reason: 'Reached the river mouth!',
        scores: this.systems.objectiveManager.scoreEndGame(this),
      };
      this.phase = PHASES.GAME_OVER;
      this.messages.push('EXPEDITION SUCCEEDED — the river is conquered!');
      return;
    }

    if (fail.failed) {
      this.result = {
        success: false,
        reason: fail.reason,
        scores: this.systems.objectiveManager.scoreEndGame(this),
      };
      this.phase = PHASES.GAME_OVER;
      this.messages.push(`EXPEDITION FAILED: ${fail.reason}`);
      return;
    }

    this.phase = PHASES.IDLE;
    this.votes = [];
    this.tally = null;
    this.resolvedOption = null;
    this.overrideOptionId = null;
  }

  getPendingPlacement() {
    return this.systems.mapManager.pendingPlacement;
  }
}
