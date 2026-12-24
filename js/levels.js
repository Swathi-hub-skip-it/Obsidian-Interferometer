const LEVELS = [
  {
    name: 'The Split Vein',
    playerSpawn: { x: 112, y: 414 },
    solids: [
      { x: 0, y: 72, width: 22, height: 396, type: 'wall' },
      { x: 938, y: 72, width: 22, height: 396, type: 'wall' },
      { x: 22, y: 72, width: 916, height: 14, type: 'wall' },
      { x: 22, y: 454, width: 916, height: 14, type: 'wall' },
      { x: 36, y: 180, width: 252, height: 34, type: 'lava' },
      { x: 360, y: 180, width: 250, height: 34, type: 'lava' },
      { x: 682, y: 180, width: 242, height: 34, type: 'lava' },
      { x: 36, y: 340, width: 184, height: 34, type: 'lava' },
      { x: 292, y: 340, width: 268, height: 34, type: 'lava' },
      { x: 632, y: 340, width: 292, height: 34, type: 'lava' },
      { x: 180, y: 244, width: 46, height: 42, type: 'rock' },
      { x: 410, y: 244, width: 48, height: 42, type: 'rock' },
      { x: 744, y: 242, width: 44, height: 54, type: 'rock' },
      { x: 108, y: 238, width: 24, height: 36, type: 'crystal' },
      { x: 854, y: 238, width: 28, height: 42, type: 'crystal' },
    ],
    bridges: [
      { x: 288, y: 166, width: 72, height: 62 },
      { x: 610, y: 166, width: 72, height: 62 },
      { x: 220, y: 326, width: 72, height: 62 },
      { x: 560, y: 326, width: 72, height: 62 },
    ],
    hazards: [],
  },
];

/**
 * Loads and manages level definitions.
 */
export class LevelManager {
  constructor() {
    this.currentIndex = 0;
    this.levels = LEVELS;
  }

  loadLevel(index, game) {
    const level = this.levels[index] ?? this.levels[0];
    this.currentIndex = index;

    game.environment.setTrack(level);
    game.interferometer.reset();
    game.hazards.reset();
    game.player.x = level.playerSpawn.x;
    game.player.y = level.playerSpawn.y;
    game.player.rotation = 0;
    game.player.vx = 0;
    game.player.vy = 0;
    game.player.isMoving = false;
  }
}
