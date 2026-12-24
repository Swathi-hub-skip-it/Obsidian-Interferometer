const LEVELS = [
  {
    name: 'Chamber 01',
    playerSpawn: { x: 160, y: 270 },
    walls: [],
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

    game.environment.setWalls(level.walls);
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
