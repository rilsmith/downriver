# Downriver — Phaser 3 Proof of Concept

A digital prototype testing whether procedural river exploration with resource pressure and AI-member objective conflict is fun.

## Quick Start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Playtest (headless)

```bash
npm run playtest
```

Runs 20 seeded simulations and reports win rate.

## How to Play

You are the **observer-captain**. Four AI expedition members vote on every event:

1. Click **Explore** to reveal and place the next river tile
2. Watch members vote — they often disagree based on role and hidden objectives
3. On a **tie**, spend Morale to override or accept the leader's tie-break
4. Keep shared resources above zero until you reach the river mouth
5. Use **Debug** to see hidden objectives and rebalance data

## Rebalancing

Edit JSON in `src/data/`:

- `config.json` — starting resources, win distance, fail thresholds
- `events.json` — event choices and consequences
- `tiles.json` — tile pool weights
- `roles.json` — AI preference weights
- `objectives.json` — hidden objective scoring

Target: **40–60% expedition success rate**.

## Architecture

```
src/systems/   — pure game logic (no Phaser)
src/ui/        — Phaser rendering components
src/data/      — JSON game content
src/scenes/    — Phaser scene wiring
```

## Core Question

> Is exploring a procedurally generated river while balancing cooperation and individual goals actually fun?

This prototype is designed to answer that — not to be a finished game.
# downriver
