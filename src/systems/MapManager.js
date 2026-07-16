import { SeededRNG } from './SeededRNG.js';

const DIRECTION_OFFSETS = {
  south: { dx: 0, dy: 1 },
  southeast: { dx: 1, dy: 1 },
  southwest: { dx: -1, dy: 1 },
  east: { dx: 1, dy: 0 },
  west: { dx: -1, dy: 0 },
  north: { dx: 0, dy: -1 },
};

const OPPOSITE = {
  south: 'north',
  north: 'south',
  east: 'west',
  west: 'east',
  southeast: 'northwest',
  southwest: 'northeast',
};

export class TileGenerator {
  constructor(tiles, rng) {
    this.allTiles = tiles;
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.pool = this.allTiles.filter((t) => !t.isStart && !t.isEnd);
    this.drawnCount = 0;
    this.mouthAvailable = false;
  }

  draw(tilesPlaced, tilesToWin, hasLateralFrontier) {
    const remaining = tilesToWin - tilesPlaced;
    if (remaining <= 1) {
      return this.allTiles.find((t) => t.isEnd);
    }

    if (remaining <= 3) {
      const mouth = this.allTiles.find((t) => t.isEnd);
      if (this.rng.next() < 0.35 + (3 - remaining) * 0.25) {
        return mouth;
      }
    }

    let available = this.pool.filter((t) => !t.isEnd);
    if (!hasLateralFrontier) {
      available = available.filter((t) => !t.isSide);
    }

    return this.rng.weightedPick(available);
  }
}

export class MapManager {
  constructor(tiles, rng, config) {
    this.allTiles = tiles;
    this.rng = rng;
    this.config = config;
    this.generator = new TileGenerator(tiles, rng);
    this.reset();
  }

  reset() {
    this.grid = new Map();
    this.frontier = [];
    this.expeditionPos = { x: 0, y: 0 };
    this.tilesPlaced = 0;
    this.visitedTypes = new Set();
    this.pendingPlacement = null;
    this.generator.reset();

    const startTile = this.allTiles.find((t) => t.isStart);
    this._placeTile(0, 0, startTile, null);
    this.visitedTypes.add(startTile.type);
    this._addFrontier(0, 0, 'south');
  }

  _key(x, y) {
    return `${x},${y}`;
  }

  _placeTile(x, y, tileDef, fromDirection) {
    const key = this._key(x, y);
    this.grid.set(key, {
      x,
      y,
      tile: tileDef,
      fromDirection,
    });
    this.tilesPlaced++;
  }

  _addFrontier(x, y, direction) {
    const offset = DIRECTION_OFFSETS[direction];
    if (!offset) return;
    const nx = x + offset.dx;
    const ny = y + offset.dy;

    if (Math.abs(nx) > 3) return;

    const key = this._key(nx, ny);
    if (this.grid.has(key)) return;

    const exists = this.frontier.some((f) => f.x === nx && f.y === ny);
    if (!exists) {
      this.frontier.push({
        x: nx,
        y: ny,
        fromDirection: OPPOSITE[direction] || 'north',
        parentX: x,
        parentY: y,
      });
    }
  }

  getPlacedTiles() {
    return Array.from(this.grid.values());
  }

  getExpeditionTile() {
    return this.grid.get(this._key(this.expeditionPos.x, this.expeditionPos.y));
  }

  prepareExplore() {
    if (this.pendingPlacement) return this.pendingPlacement;

    const hasLateral = this.frontier.some(
      (f) => f.x !== this.expeditionPos.x && f.y >= this.expeditionPos.y
    );

    const drawnTile = this.generator.draw(
      this.tilesPlaced,
      this.config.tilesToWin,
      hasLateral
    );

    const validSlots = this._getValidSlots(drawnTile);

    if (validSlots.length === 0) {
      const fallback = this.frontier
        .filter((f) => f.y > this.expeditionPos.y || f.y === this.expeditionPos.y)
        .sort((a, b) => a.y - b.y || Math.abs(a.x) - Math.abs(b.x));
      if (fallback.length > 0) {
        validSlots.push(fallback[0]);
      } else if (this.frontier.length > 0) {
        validSlots.push(this.frontier[0]);
      }
    }

    this.pendingPlacement = {
      tile: drawnTile,
      slots: validSlots,
      needsRouteChoice: validSlots.length > 1,
    };

    return this.pendingPlacement;
  }

  _getValidSlots(tileDef) {
    if (tileDef.isEnd) {
      return this.frontier
        .filter((f) => f.y >= this.expeditionPos.y)
        .sort((a, b) => b.y - a.y || Math.abs(a.x) - Math.abs(b.x))
        .slice(0, 1);
    }

    const downstream = this.frontier.filter((f) => {
      if (Math.abs(f.x) > 3) return false;
      if (f.y < this.expeditionPos.y) return false;
      return true;
    });

    downstream.sort((a, b) => {
      const aScore = a.y * 10 - Math.abs(a.x);
      const bScore = b.y * 10 - Math.abs(b.x);
      return bScore - aScore;
    });

    if (tileDef.isSide) {
      const sideSlots = downstream.filter((f) => f.x !== this.expeditionPos.x);
      if (sideSlots.length > 0) return sideSlots.slice(0, 1);
    }

    if (tileDef.isFork) {
      const forkSlots = downstream.filter(
        (f) => Math.abs(f.x - this.expeditionPos.x) <= 1
      );
      return forkSlots.slice(0, 2);
    }

    const primary = downstream.filter((f) => f.x === this.expeditionPos.x);
    if (primary.length > 0) return primary.slice(0, 1);

    return downstream.slice(0, 1);
  }

  placeAtSlot(slotIndex = 0) {
    if (!this.pendingPlacement) return null;

    const { tile, slots } = this.pendingPlacement;
    const slot = slots[slotIndex] || slots[0];
    if (!slot) return null;

    this._placeTile(slot.x, slot.y, tile, slot.fromDirection);
    this.visitedTypes.add(tile.type);

    this.frontier = this.frontier.filter(
      (f) => !(f.x === slot.x && f.y === slot.y)
    );

    const onMainSpine = slot.x === this.expeditionPos.x || !tile.isSide;
    if (onMainSpine && !tile.isEnd) {
      this._addFrontier(slot.x, slot.y, 'south');
      if (tile.isFork) {
        this._addFrontier(slot.x, slot.y, 'southeast');
        this._addFrontier(slot.x, slot.y, 'southwest');
      }
    }

    this.expeditionPos = { x: slot.x, y: slot.y };
    this.pendingPlacement = null;

    return this.getExpeditionTile();
  }

  isAtEnd() {
    const current = this.getExpeditionTile();
    return current?.tile?.isEnd === true;
  }

  getUniqueTypesVisited() {
    return this.visitedTypes.size;
  }
}
