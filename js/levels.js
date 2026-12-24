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
    splitters: [
      { id: 'splitter-north', x: 324, y: 198, angle: 0 },
      { id: 'splitter-south', x: 596, y: 357, angle: 0 },
    ],
    puzzle: {
      sources: [
        { id: 'source-north', x: 72, y: 128, frequency: 0.65, waveSpeed: 260, phase: 0, color: '#78e1d0' },
        { id: 'source-south', x: 72, y: 412, frequency: 0.65, waveSpeed: 260, phase: 0, color: '#f1a16e' },
      ],
      targets: [
        {
          id: 'target-primary',
          x: 886,
          y: 270,
          threshold: 0.94,
          requiredHold: 1.5,
          routes: [
            {
              sourceId: 'source-north',
              splitterId: 'splitter-north',
              anchor: { x: 324, y: 198 },
              requiredAngle: 0,
              angleTolerance: 0.15,
              positionTolerance: 26,
            },
            {
              sourceId: 'source-south',
              splitterId: 'splitter-south',
              anchor: { x: 596, y: 357 },
              requiredAngle: Math.PI / 2,
              angleTolerance: 0.15,
              positionTolerance: 26,
            },
          ],
        },
      ],
    },
    hazards: {
      shadowEnabled: false,
      shadowDelay: 3,
      zones: [],
    },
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
    game.interferometer.setSplitters(level.splitters ?? []);
    game.interferometer.configurePuzzle(level.puzzle);
    game.hazards.reset();
    game.player.x = level.playerSpawn.x;
    game.player.y = level.playerSpawn.y;
    game.player.rotation = 0;
    game.player.vx = 0;
    game.player.vy = 0;
    game.player.isMoving = false;
    game.hazards.configure(level.hazards, game.player);
  }
}
