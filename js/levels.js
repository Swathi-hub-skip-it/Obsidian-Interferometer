const LEVELS = [
  {
    id: 'level-1',
    name: 'Glass Run',
    subtitle: 'A quiet crossing through the quarry',
    playerSpawn: { x: 88, y: 410 },
    exit: { x: 880, y: 214, radius: 25 },
    solids: [
      { x: 0, y: 72, width: 22, height: 396, type: 'wall' },
      { x: 938, y: 72, width: 22, height: 396, type: 'wall' },
      { x: 22, y: 72, width: 916, height: 14, type: 'wall' },
      { x: 22, y: 454, width: 916, height: 14, type: 'wall' },
      { x: 36, y: 252, width: 334, height: 38, type: 'lava' },
      { x: 450, y: 252, width: 180, height: 38, type: 'lava' },
      { x: 710, y: 252, width: 214, height: 38, type: 'lava' },
      { x: 256, y: 148, width: 42, height: 42, type: 'rock' },
      { x: 766, y: 350, width: 46, height: 48, type: 'rock' },
      { id: 'cleavage-plane-1', x: 502, y: 378, width: 76, height: 16, type: 'glass', breakable: true },
    ],
    bridges: [
      { x: 370, y: 236, width: 80, height: 70 },
      { x: 630, y: 236, width: 80, height: 70 },
    ],
    splitters: [
      { id: 'splitter-north', x: 410, y: 192, angle: 0 },
      { id: 'splitter-south', x: 670, y: 330, angle: 0 },
    ],
    puzzle: {
      sources: [
        { id: 'source-north', x: 76, y: 130, frequency: 0.65, waveSpeed: 260, phase: 0, color: '#78e1d0' },
        { id: 'source-south', x: 76, y: 410, frequency: 0.65, waveSpeed: 260, phase: 0, color: '#f1a16e' },
      ],
      targets: [
        {
          id: 'target-primary',
          x: 880,
          y: 270,
          threshold: 0.94,
          requiredHold: 1.5,
          routes: [
            {
              sourceId: 'source-north',
              splitterId: 'splitter-north',
              anchor: { x: 410, y: 192 },
              requiredAngle: 0,
              angleTolerance: 0.15,
              positionTolerance: 30,
            },
            {
              sourceId: 'source-south',
              splitterId: 'splitter-south',
              anchor: { x: 670, y: 330 },
              requiredAngle: Math.PI / 2,
              angleTolerance: 0.15,
              positionTolerance: 30,
            },
          ],
        },
      ],
    },
    hazards: {
      shadowEnabled: true,
      shadowDelay: 3,
      zones: [],
    },
  },
  {
    id: 'level-2',
    name: 'Cinder Lattice',
    subtitle: 'A fractured route beneath the caldera',
    playerSpawn: { x: 82, y: 416 },
    exit: { x: 888, y: 414, radius: 25 },
    solids: [
      { x: 0, y: 72, width: 22, height: 396, type: 'wall' },
      { x: 938, y: 72, width: 22, height: 396, type: 'wall' },
      { x: 22, y: 72, width: 916, height: 14, type: 'wall' },
      { x: 22, y: 454, width: 916, height: 14, type: 'wall' },
      { x: 36, y: 176, width: 264, height: 34, type: 'lava' },
      { x: 380, y: 176, width: 218, height: 34, type: 'lava' },
      { x: 678, y: 176, width: 246, height: 34, type: 'lava' },
      { x: 36, y: 334, width: 184, height: 34, type: 'lava' },
      { x: 300, y: 334, width: 260, height: 34, type: 'lava' },
      { x: 640, y: 334, width: 284, height: 34, type: 'lava' },
      { x: 456, y: 236, width: 46, height: 48, type: 'rock' },
      { x: 754, y: 250, width: 48, height: 42, type: 'rock' },
      { x: 238, y: 390, width: 58, height: 18, type: 'glass', breakable: true },
      { x: 856, y: 242, width: 24, height: 42, type: 'crystal' },
    ],
    bridges: [
      { x: 300, y: 160, width: 80, height: 66 },
      { x: 598, y: 160, width: 80, height: 66 },
      { x: 220, y: 318, width: 80, height: 66 },
      { x: 560, y: 318, width: 80, height: 66 },
    ],
    splitters: [
      { id: 'lattice-north', x: 340, y: 138, angle: Math.PI / 2 },
      { id: 'lattice-south', x: 600, y: 292, angle: Math.PI / 2 },
      { id: 'lattice-east-north', x: 340, y: 292, angle: Math.PI / 2 },
      { id: 'lattice-east-south', x: 620, y: 412, angle: 0 },
    ],
    puzzle: {
      sources: [
        { id: 'lattice-source-north', x: 68, y: 122, frequency: 0.72, waveSpeed: 250, phase: 0, color: '#78e1d0' },
        { id: 'lattice-source-south', x: 68, y: 414, frequency: 0.72, waveSpeed: 250, phase: 0, color: '#f1a16e' },
        { id: 'lattice-source-east-a', x: 68, y: 270, frequency: 0.68, waveSpeed: 250, phase: 0, color: '#83c7f0' },
        { id: 'lattice-source-east-b', x: 68, y: 430, frequency: 0.68, waveSpeed: 250, phase: 0, color: '#e6a8dc' },
      ],
      targets: [
        {
          id: 'lattice-target-primary',
          x: 886,
          y: 128,
          threshold: 0.96,
          requiredHold: 2,
          routes: [
            {
              sourceId: 'lattice-source-north',
              splitterId: 'lattice-north',
              anchor: { x: 340, y: 138 },
              requiredAngle: 0,
              angleTolerance: 0.12,
              positionTolerance: 24,
            },
            {
              sourceId: 'lattice-source-south',
              splitterId: 'lattice-south',
              anchor: { x: 600, y: 292 },
              requiredAngle: Math.PI / 2,
              angleTolerance: 0.12,
              positionTolerance: 24,
            },
          ],
        },
        {
          id: 'lattice-target-secondary',
          x: 854,
          y: 394,
          threshold: 0.97,
          requiredHold: 2.4,
          routes: [
            {
              sourceId: 'lattice-source-east-a',
              splitterId: 'lattice-east-north',
              anchor: { x: 340, y: 292 },
              requiredAngle: 0,
              angleTolerance: 0.1,
              positionTolerance: 21,
            },
            {
              sourceId: 'lattice-source-east-b',
              splitterId: 'lattice-east-south',
              anchor: { x: 620, y: 412 },
              requiredAngle: Math.PI / 2,
              angleTolerance: 0.1,
              positionTolerance: 21,
            },
          ],
        },
      ],
    },
    hazards: {
      shadowEnabled: true,
      shadowDelay: 3,
      zones: [{ id: 'cinder-field', x: 412, y: 392, width: 90, height: 38, warningRadius: 100 }],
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
    this.unlockedIndex = 0;
    try {
      const savedIndex = Number.parseInt(localStorage.getItem('obsidian-interferometer-unlocked') ?? '0', 10);
      if (Number.isFinite(savedIndex)) this.unlockedIndex = Math.max(0, savedIndex);
    } catch {
      this.unlockedIndex = 0;
    }
  }

  unlockNext() {
    this.unlockedIndex = Math.max(this.unlockedIndex, this.currentIndex + 1);
    try {
      localStorage.setItem('obsidian-interferometer-unlocked', String(this.unlockedIndex));
    } catch {
      return this.unlockedIndex;
    }
    return this.unlockedIndex;
  }

  loadLevel(index, game) {
    const level = this.levels[index];
    if (!level || index > this.unlockedIndex) return false;
    this.currentIndex = index;
    if (level.exit) level.exit.unlocked = false;
    for (const solid of level.solids) {
      if (solid.breakable) solid.broken = false;
    }
    game.environment.shards.length = 0;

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
    game.player.animationTime = 0;
    game.hazards.configure(level.hazards, game.player);
    return true;
  }
}
