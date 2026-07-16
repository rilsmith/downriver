const ROLE_ORDER = ['leader', 'pathfinder', 'engineer', 'naturalist'];

export class MemberAI {
  constructor(roles) {
    this.roles = new Map(roles.map((r) => [r.id, r]));
  }

  vote(members, event, resources, naiveRate = 0) {
    const votes = members.map((member) => {
      const role = this.roles.get(member.roleId);
      const scores = event.options.map((option) => ({
        option,
        score: this._scoreOption(option, role, member.objective, resources),
      }));

      scores.sort((a, b) => b.score - a.score);

      let chosen;
      if (naiveRate > 0 && Math.random() < naiveRate) {
        chosen = scores[Math.floor(Math.random() * scores.length)].option;
      } else {
        chosen = scores[0].option;
      }

      const topTag = this._bestTag(chosen.tags, role);

      return {
        member,
        option: chosen,
        score: scores[0].score,
        rationale: role?.rationale?.[topTag] || 'Best course of action',
      };
    });

    return votes;
  }

  _scoreOption(option, role, objective, resources) {
    let score = 0;
    const tags = option.tags || [];

    for (const tag of tags) {
      score += role?.preferences?.[tag] || 0;
      score += objective?.tagWeights?.[tag] || 0;
    }

    score += this._resourceUrgency(option, resources);
    return score;
  }

  _resourceUrgency(option, resources) {
    let bias = 0;
    const c = option.consequences || {};

    if (resources.food <= 4 && (c.food || 0) > 0) bias += 3;
    if (resources.food <= 2 && (c.food || 0) > 0) bias += 2;
    if (resources.food <= 2 && (c.food || 0) < 0) bias -= 3;

    if (resources.boat <= 3 && (c.boat || 0) > 0) bias += 3;
    if (resources.boat <= 2 && (c.boat || 0) < 0) bias -= 3;

    if (resources.health <= 3 && (c.health || 0) > 0) bias += 4;
    if (resources.health <= 2 && (c.health || 0) < 0) bias -= 4;

    if (resources.morale <= 3 && (c.morale || 0) > 0) bias += 2;
    if (resources.morale <= 2 && (c.morale || 0) < 0) bias -= 2;

    return bias;
  }

  _bestTag(tags, role) {
    if (!tags?.length) return 'safe';
    let best = tags[0];
    let bestScore = role?.preferences?.[best] || 0;
    for (const tag of tags) {
      const s = role?.preferences?.[tag] || 0;
      if (s > bestScore) {
        best = tag;
        bestScore = s;
      }
    }
    return best;
  }

  tallyVotes(votes) {
    const counts = new Map();
    for (const vote of votes) {
      const id = vote.option.id;
      counts.set(id, (counts.get(id) || 0) + 1);
    }

    let maxCount = 0;
    let winners = [];

    for (const [optionId, count] of counts) {
      if (count > maxCount) {
        maxCount = count;
        winners = [optionId];
      } else if (count === maxCount) {
        winners.push(optionId);
      }
    }

    const isTie = winners.length > 1;
    const winningOptionId = isTie ? null : winners[0];

    return { counts, isTie, winners, winningOptionId, maxCount };
  }

  resolveTie(votes, winners, overrideOptionId) {
    if (overrideOptionId) {
      return votes.find((v) => v.option.id === overrideOptionId)?.option;
    }

    for (const roleId of ROLE_ORDER) {
      const vote = votes.find((v) => v.member.roleId === roleId);
      if (vote && winners.includes(vote.option.id)) {
        return vote.option;
      }
    }

    return votes[0].option;
  }
}
