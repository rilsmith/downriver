const TILE_SIZE = 48;
const TILE_GAP = 4;

export class MapView {
  constructor(scene, x, y, width, height) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.tileGraphics = new Map();
    this.marker = null;
    this.container = scene.add.container(x, y);
  }

  render(mapManager) {
    this.container.removeAll(true);
    this.tileGraphics.clear();

    const tiles = mapManager.getPlacedTiles();
    if (tiles.length === 0) return;

    const xs = tiles.map((t) => t.x);
    const ys = tiles.map((t) => t.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const gridW = (maxX - minX + 1) * (TILE_SIZE + TILE_GAP);
    const gridH = (maxY - minY + 1) * (TILE_SIZE + TILE_GAP);
    const offsetX = (this.width - gridW) / 2;
    const offsetY = (this.height - gridH) / 2;

    const expPos = mapManager.expeditionPos;

    for (const placed of tiles) {
      const px = offsetX + (placed.x - minX) * (TILE_SIZE + TILE_GAP);
      const py = offsetY + (placed.y - minY) * (TILE_SIZE + TILE_GAP);
      const color = placed.tile.color || 0x4488aa;
      const isCurrent = placed.x === expPos.x && placed.y === expPos.y;
      const isEnd = placed.tile.isEnd;

      const rect = this.scene.add
        .rectangle(px, py, TILE_SIZE, TILE_SIZE, color)
        .setOrigin(0, 0)
        .setStrokeStyle(isCurrent ? 3 : 2, isCurrent ? 0xffdd00 : isEnd ? 0xffaa00 : 0x222222);

      const label = this.scene.add
        .text(px + TILE_SIZE / 2, py + TILE_SIZE / 2, this._shortName(placed.tile.name), {
          fontSize: '7px',
          color: '#ffffff',
          align: 'center',
          wordWrap: { width: TILE_SIZE - 4 },
        })
        .setOrigin(0.5, 0.5);

      this.container.add([rect, label]);
    }

    const expX = offsetX + (expPos.x - minX) * (TILE_SIZE + TILE_GAP);
    const expY = offsetY + (expPos.y - minY) * (TILE_SIZE + TILE_GAP);

    const marker = this.scene.add
      .triangle(
        expX + TILE_SIZE / 2,
        expY + TILE_SIZE / 2,
        0,
        -12,
        -10,
        8,
        10,
        8,
        0xffdd00
      )
      .setStrokeStyle(2, 0x000000);

    this.container.add(marker);

    const frontier = mapManager.frontier || [];
    for (const slot of frontier) {
      const fx = offsetX + (slot.x - minX) * (TILE_SIZE + TILE_GAP);
      const fy = offsetY + (slot.y - minY) * (TILE_SIZE + TILE_GAP);

      const ghost = this.scene.add
        .rectangle(fx, fy, TILE_SIZE, TILE_SIZE, 0x444444, 0.4)
        .setOrigin(0, 0)
        .setStrokeStyle(1, 0x888888, 0.6);

      const q = this.scene.add
        .text(fx + TILE_SIZE / 2, fy + TILE_SIZE / 2, '?', {
          fontSize: '16px',
          color: '#888888',
        })
        .setOrigin(0.5, 0.5);

      this.container.add([ghost, q]);
    }
  }

  _shortName(name) {
    if (name.length <= 8) return name;
    const words = name.split(' ');
    if (words.length >= 2) return words[0];
    return name.slice(0, 7);
  }
}
