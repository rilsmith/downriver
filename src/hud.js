import { PHASES } from './systems/GameState.js';

const statusBar = document.getElementById('status-bar');
const progressEl = document.getElementById('progress');
const phaseBadge = document.getElementById('phase-badge');
const recapEl = document.getElementById('recap');
const endgameEl = document.getElementById('endgame');
const btnExplore = document.getElementById('btn-explore');
const btnRestart = document.getElementById('btn-restart');
const btnDebug = document.getElementById('btn-debug');
const dynamicActions = document.getElementById('dynamic-actions');

const ROLE_COLORS = {
  leader: '#ffcc00',
  pathfinder: '#88cc88',
  engineer: '#88aaff',
  naturalist: '#cc88cc',
};

const PHASE_LABELS = {
  [PHASES.IDLE]: { text: 'Ready', color: '#4a8e4a' },
  [PHASES.ROUTE_CHOICE]: { text: 'Choose Route', color: '#cc8844' },
  [PHASES.TIE_OVERRIDE]: { text: 'TIE — Decide!', color: '#cc4444' },
  [PHASES.GAME_OVER]: { text: 'Game Over', color: '#888899' },
};

function waitForGame() {
  return new Promise((resolve) => {
    const check = () => {
      if (window.downriver?.gameState) resolve(window.downriver);
      else requestAnimationFrame(check);
    };
    check();
  });
}

function formatConsequences(c) {
  return Object.entries(c || {})
    .filter(([k]) => k !== 'time')
    .map(([k, v]) => {
      const sign = v > 0 ? '+' : '';
      const cls = v > 0 ? 'delta-pos' : v < 0 ? 'delta-neg' : '';
      return `<span class="${cls}">${k} ${sign}${v}</span>`;
    })
    .join(' ');
}

function resourceWarnings(resources) {
  const warnings = [];
  if (resources.food <= 2) warnings.push('⚠ Food critical');
  if (resources.morale <= 2) warnings.push('⚠ Morale critical');
  if (resources.boat <= 2) warnings.push('⚠ Boats failing');
  if (resources.health <= 2) warnings.push('⚠ Health critical');
  return warnings;
}

function renderVotes(votes, tally, event, active) {
  if (!votes?.length || !event) return '';

  let html = `<div class="vote-block ${active ? 'vote-active' : ''}">`;
  html += `<div class="vote-header">${active ? 'Crew Votes' : 'Last Vote'}</div>`;

  for (const v of votes) {
    const role = v.member.roleId;
    const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
    const color = ROLE_COLORS[role] || '#fff';
    html += `<div class="vote-line" style="border-left: 3px solid ${color}">`;
    html += `<span class="vote-role" style="color:${color}">${roleLabel}</span> `;
    html += `<span class="vote-name">(${v.member.name})</span>: `;
    html += `<strong>${v.option.text}</strong>`;
    if (active) html += ` <span class="vote-rationale">"${v.rationale}"</span>`;
    html += `</div>`;
  }

  if (tally?.isTie && active) {
    html += `<div class="tie-banner">⚡ CREW DIVIDED — your call!</div>`;
  } else if (tally?.winningOptionId) {
    const winner = event.options.find((o) => o.id === tally.winningOptionId);
    if (winner) html += `<div class="majority">Majority: <strong>${winner.text}</strong></div>`;
  }

  html += '</div>';
  return html;
}

function updateHud() {
  const api = window.downriver;
  if (!api?.gameState) return;

  const gs = api.gameState;
  const config = gs.systems.config;
  const tiles = gs.systems.mapManager.tilesPlaced;
  const target = config.tilesToWin;
  const resources = gs.resources;
  const event = gs.systems.eventManager.currentEvent;
  const phase = gs.phase;
  const turn = Math.max(0, tiles - 1);

  const members = gs.systems.objectiveManager.getMembers();
  const roster = members
    .map((m) => `<span style="color:${ROLE_COLORS[m.roleId] || '#aaa'}">${m.name}</span>`)
    .join(' · ');

  const warnings = resourceWarnings(resources);
  progressEl.innerHTML = `Turn ${turn} · Tile ${tiles}/~${target} · Food ${resources.food} · Morale ${resources.morale} · Boat ${resources.boat} · Health ${resources.health}${warnings.length ? ' · <span class="warn">' + warnings.join(' · ') + '</span>' : ''}<br>Crew: ${roster}`;

  const phaseInfo = PHASE_LABELS[phase];
  if (phaseBadge) {
    phaseBadge.textContent = phaseInfo?.text || '';
    phaseBadge.style.background = phaseInfo?.color || '#444';
    phaseBadge.style.display = phaseInfo ? 'inline-block' : 'none';
  }

  // End game panel
  if (phase === PHASES.GAME_OVER && gs.result && endgameEl) {
    endgameEl && (endgameEl.style.display = 'block');
    let html = gs.result.success
      ? '<div class="endgame-win">★ Expedition Survived ★</div>'
      : '<div class="endgame-loss">✗ Expedition Failed ✗</div>';
    html += `<div class="endgame-reason">${gs.result.reason}</div>`;
    if (gs.result.scores) {
      html += '<div class="endgame-scores"><strong>Individual Legacy:</strong><br>';
      for (const s of gs.result.scores) {
        const color = ROLE_COLORS[s.member.roleId] || '#aaa';
        html += `<div style="color:${color}">${s.member.name} (${s.member.roleId}): ${s.score} pts — ${s.objective.name} ${s.achieved ? '✓' : '✗'}</div>`;
      }
      html += '</div>';
    }
    endgameEl.innerHTML = html;
    statusBar.innerHTML = '';
    recapEl && (recapEl.innerHTML = '');
    btnExplore.disabled = true;
    dynamicActions.innerHTML = '';
    return;
  }

  endgameEl && (endgameEl.style.display = 'none');

  // Current event
  let status = '';
  if (tiles === 1 && phase === PHASES.IDLE && !gs.lastResolvedOption) {
    status = '<strong>River Source</strong> — The expedition is assembled. The River of Doubt awaits.';
  } else if (event) {
    status = `<strong>${event.title}</strong><br><span class="event-desc">${event.description}</span>`;
  }

  if (phase === PHASES.IDLE) {
    status += '<br><em class="hint">Press Explore or Space to advance.</em>';
  } else if (phase === PHASES.ROUTE_CHOICE) {
    status += '<br><em class="hint">Choose which branch to follow.</em>';
  } else if (phase === PHASES.TIE_OVERRIDE) {
    status += '<br><em class="hint">Override costs 1 Morale. Accepting lets the Leader break the tie.</em>';
  }

  statusBar.innerHTML = status;

  // Vote recap
  const activeVotes = phase !== PHASES.IDLE && gs.votes?.length;
  const displayVotes = activeVotes ? gs.votes : gs.lastVotes;
  const displayTally = activeVotes ? gs.tally : gs.lastTally;
  const resolved = gs.lastResolvedOption;

  let recap = '';
  if (displayVotes?.length && event) {
    recap += renderVotes(displayVotes, displayTally, event, !!activeVotes);
  }
  if (resolved && phase === PHASES.IDLE) {
    const fx = formatConsequences(resolved.consequences);
    recap += `<div class="decision-recap">Decision: <strong>${resolved.text}</strong>${fx ? `<br>Effects: ${fx}` : ''}</div>`;
  }
  recapEl && (recapEl.innerHTML = recap);

  btnExplore.disabled = phase !== PHASES.IDLE;
  btnExplore.classList.toggle('btn-primary', phase === PHASES.IDLE);
  btnExplore.classList.toggle('btn-pulse', phase === PHASES.IDLE && tiles < target);

  dynamicActions.innerHTML = '';

  if (phase === PHASES.ROUTE_CHOICE) {
    const placement = gs.getPendingPlacement();
    placement?.slots?.forEach((slot, i) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = `Take branch ${i + 1}`;
      btn.onclick = () => api.chooseRoute(i);
      dynamicActions.appendChild(btn);
    });
  }

  if (phase === PHASES.TIE_OVERRIDE && event) {
    const tieLabel = document.createElement('span');
    tieLabel.className = 'tie-label';
    tieLabel.textContent = `Override (−1 Morale):`;
    dynamicActions.appendChild(tieLabel);

    for (const option of event.options) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-danger';
      btn.textContent = option.text.length > 30 ? option.text.slice(0, 28) + '…' : option.text;
      btn.title = option.text;
      btn.onclick = () => api.overrideTie(option.id);
      dynamicActions.appendChild(btn);
    }
    const accept = document.createElement('button');
    accept.className = 'btn';
    accept.textContent = 'Accept Tie';
    accept.onclick = () => api.acceptTie();
    dynamicActions.appendChild(accept);
  }
}

btnExplore.onclick = () => window.downriver?.explore();
btnRestart.onclick = () => window.downriver?.restart();
btnDebug.onclick = () => window.downriver?.debug();

document.addEventListener('keydown', (e) => {
  const api = window.downriver;
  if (!api?.gameState) return;
  const phase = api.gameState.phase;

  if (e.code === 'Space' && phase === PHASES.IDLE) {
    e.preventDefault();
    api.explore();
  }
});

waitForGame().then(() => {
  const poll = () => {
    updateHud();
    requestAnimationFrame(poll);
  };
  poll();
});

export { updateHud };
