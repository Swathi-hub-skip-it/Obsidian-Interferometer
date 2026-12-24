import { Player } from './player.js';
import { Environment } from './environment.js';
import { Interferometer } from './interferometer.js';
import { HazardManager } from './hazards.js';
import { LevelManager } from './levels.js';
import { UI } from './ui.js';

export const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
};

/**
 * Core game engine coordinating the loop, state, input, and subsystems.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Unable to create a 2D canvas context.');
    }
    this.logicalWidth = 960;
    this.logicalHeight = 540;
    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.state = GameState.MENU;
    this.lastTimestamp = 0;
    this.keys = new Set();
    this.onResize = () => this.resize();
    this.resizeObserver = null;

    // Subsystems
    this.environment = new Environment(this.logicalWidth, this.logicalHeight);
    this.player = new Player(this.logicalWidth * 0.2, this.logicalHeight * 0.5);
    this.interferometer = new Interferometer();
    this.hazards = new HazardManager();
    this.levels = new LevelManager();
    this.ui = new UI({
      onStart: () => this.start(),
      onResume: () => this.resume(),
    });
  }

  init() {
    this.resize();
    window.addEventListener('resize', this.onResize);
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(this.onResize);
      this.resizeObserver.observe(this.canvas);
    }
    this.bindInput();
    this.levels.loadLevel(0, this);
    this.ui.syncState(this.state);
    this.lastTimestamp = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  /**
   * Scales the canvas backing store for devicePixelRatio while keeping
   * a fixed logical coordinate space (960x540).
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    const displayWidth = Math.max(1, Math.round(rect.width * this.dpr));
    const displayHeight = Math.max(1, Math.round(rect.height * this.dpr));

    if (this.canvas.width !== displayWidth || this.canvas.height !== displayHeight) {
      this.canvas.width = displayWidth;
      this.canvas.height = displayHeight;
    }

    this.scale = Math.min(
      displayWidth / this.logicalWidth,
      displayHeight / this.logicalHeight
    );
    this.offsetX = (displayWidth - this.logicalWidth * this.scale) / 2;
    this.offsetY = (displayHeight - this.logicalHeight * this.scale) / 2;
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'Escape') {
        this.togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  start() {
    this.state = GameState.PLAYING;
    this.ui.syncState(this.state);
  }

  resume() {
    if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      this.ui.syncState(this.state);
    }
  }

  togglePause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
    }
    this.ui.syncState(this.state);
  }

  loop(timestamp) {
    const dt = Math.min(Math.max((timestamp - this.lastTimestamp) / 1000, 0), 0.1);
    this.lastTimestamp = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame((ts) => this.loop(ts));
  }

  update(dt) {
    this.environment.update(dt, this.player.x);
    if (this.state !== GameState.PLAYING) {
      return;
    }

    this.player.update(dt, this.keys, {
      width: this.logicalWidth,
      height: this.logicalHeight,
    });
    this.interferometer.update(dt);
    this.hazards.update(dt);
    this.ui.updateHUD({
      level: this.levels.currentIndex + 1,
      phase: this.interferometer.phaseDegrees,
    });
  }

  render() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.setTransform(this.scale, 0, 0, this.scale, this.offsetX, this.offsetY);

    this.environment.render(this.ctx);
    this.interferometer.render(this.ctx);
    this.hazards.render(this.ctx);
    if (this.state !== GameState.MENU) {
      this.player.render(this.ctx);
    }
  }
}
