import { Player } from './player.js';
import { Environment } from './environment.js';
import { Interferometer } from './interferometer.js';
import { HazardManager } from './hazards.js';
import { LevelManager } from './levels.js';
import { UI } from './ui.js';
import { AudioSystem } from './audio.js';

export const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  COMPLETE: 'COMPLETE',
  FAILED: 'FAILED',
  VICTORY: 'VICTORY',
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
    this.aimPoint = null;
    this.pointerDrive = false;
    this.hazardCollision = null;
    this.onResize = () => this.resize();
    this.resizeObserver = null;

    // Subsystems
    this.environment = new Environment(this.logicalWidth, this.logicalHeight);
    this.player = new Player(this.logicalWidth * 0.2, this.logicalHeight * 0.5);
    this.interferometer = new Interferometer();
    this.hazards = new HazardManager();
    this.levels = new LevelManager();
    this.audio = new AudioSystem();
    this.ui = new UI({
      audio: this.audio,
      onStart: () => this.start(),
      onResume: () => this.resume(),
      onRestart: () => this.restartLevel(),
      onContinue: () => this.continueLevel(),
      onMainMenu: () => this.returnToMenu(),
      onPauseMainMenu: () => this.returnToMenu(),
      onCheckpointContinue: () => this.continueFromCheckpoint(),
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
    this.saveCheckpoint();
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
      if (e.code === 'Escape') {
        this.togglePause();
        this.keys.clear();
        return;
      }
      if (this.state === GameState.PLAYING && ['KeyE', 'KeyQ', 'KeyR'].includes(e.code)) {
        e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'KeyE') {
          const result = this.interferometer.interact(this.player, this.environment.track.solids);
          if (result === 'picked-up' || result === 'placed') this.audio.play('splitter');
        } else {
          if (this.interferometer.rotateSelected(e.code === 'KeyQ' ? -1 : 1)) {
            this.audio.play('splitter');
          }
        }
        return;
      }
      if (this.state === GameState.PLAYING && this.isMovementKey(e.code)) {
        e.preventDefault();
        this.keys.add(e.code);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      this.aimPoint = this.toLogicalPoint(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state !== GameState.PLAYING || e.button !== 0) return;
      e.preventDefault();
      this.aimPoint = this.toLogicalPoint(e.clientX, e.clientY);
      this.pointerDrive = true;
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointerup', () => {
      this.pointerDrive = false;
    });
    this.canvas.addEventListener('pointercancel', () => {
      this.pointerDrive = false;
    });
    this.canvas.addEventListener('lostpointercapture', () => {
      this.pointerDrive = false;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerDrive = false;
    });
  }

  isMovementKey(code) {
    return [
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    ].includes(code);
  }

  toLogicalPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const backingX = (clientX - rect.left) * (this.canvas.width / rect.width);
    const backingY = (clientY - rect.top) * (this.canvas.height / rect.height);
    return {
      x: Math.max(0, Math.min(this.logicalWidth, (backingX - this.offsetX) / this.scale)),
      y: Math.max(0, Math.min(this.logicalHeight, (backingY - this.offsetY) / this.scale)),
    };
  }

  start() {
    this.levels.loadLevel(0, this);
    this.state = GameState.PLAYING;
    this.audio.setPaused(false);
    this.ui.syncState(this.state);
  }

  resume() {
    if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      this.audio.setPaused(false);
      this.ui.syncState(this.state);
    }
  }

  togglePause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
      this.keys.clear();
      this.pointerDrive = false;
      this.audio.setPaused(true);
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      this.audio.setPaused(false);
    }
    this.ui.syncState(this.state);
  }

  completeLevel() {
    this.audio.play('completion');
    this.audio.setPaused(true);
    const hasNextLevel = this.levels.currentIndex < this.levels.levels.length - 1;
    if (hasNextLevel) this.levels.unlockNext();
    this.state = hasNextLevel ? GameState.COMPLETE : GameState.VICTORY;
    this.keys.clear();
    this.pointerDrive = false;
    this.ui.syncState(this.state);
  }

  continueLevel() {
    const nextIndex = this.levels.currentIndex + 1;
    if (this.levels.loadLevel(nextIndex, this)) {
      this.state = GameState.PLAYING;
      this.audio.setPaused(false);
    } else {
      this.returnToMenu();
      return;
    }
    this.ui.syncState(this.state);
  }

  restartLevel() {
    this.levels.loadLevel(this.levels.currentIndex, this);
    this.hazardCollision = null;
    this.state = GameState.PLAYING;
    this.saveCheckpoint();
    this.audio.setEngineSpeed(0, this.player.speed);
    this.audio.setPaused(false);
    this.ui.syncState(this.state);
  }

  returnToMenu() {
    this.state = GameState.MENU;
    this.keys.clear();
    this.pointerDrive = false;
    this.audio.setEngineSpeed(0, this.player.speed);
    this.audio.setPaused(false);
    this.ui.syncState(this.state);
  }

  saveCheckpoint() {
    this.checkpoint = {
      x: this.player.x,
      y: this.player.y,
      rotation: this.player.rotation,
    };
  }

  continueFromCheckpoint() {
    if (!this.checkpoint) {
      this.restartLevel();
      return;
    }
    this.player.x = this.checkpoint.x;
    this.player.y = this.checkpoint.y;
    this.player.rotation = this.checkpoint.rotation;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.isMoving = false;
    const level = this.levels.levels[this.levels.currentIndex];
    this.hazards.configure(level.hazards, this.player);
    this.hazardCollision = null;
    this.state = GameState.PLAYING;
    this.audio.setPaused(false);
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
    if ([GameState.PAUSED, GameState.COMPLETE, GameState.FAILED].includes(this.state)) {
      return;
    }
    this.environment.update(dt, this.player.x);
    if (this.state !== GameState.PLAYING) {
      return;
    }

    this.player.update(dt, this.keys, {
      width: this.logicalWidth,
      height: this.logicalHeight,
    }, this.aimPoint, this.pointerDrive, this.environment.track.solids,
    (obstacle, impactSpeed) => {
      const broken = this.environment.breakObstacle(obstacle, impactSpeed);
      if (broken) this.audio.play('glass');
      return broken;
    });
    this.audio.setEngineSpeed(Math.hypot(this.player.vx, this.player.vy), this.player.speed);
    this.interferometer.update(dt, this.player, this.environment.track.solids);
    for (const target of this.interferometer.targets) {
      if (target.justAligned) this.audio.play('wave');
      if (target.justCompleted) this.audio.play('wave');
    }
    this.hazards.update(dt, this.player);
    this.hazardCollision = this.hazards.checkCollision(this.player);
    if (this.hazardCollision) {
      this.failLevel();
      return;
    }
    if (!this.hazards.warning) this.saveCheckpoint();
    const currentLevel = this.levels.levels[this.levels.currentIndex];
    const objectivesComplete = this.interferometer.targets.length > 0 &&
      this.interferometer.targets.every((target) => target.completed);
    if (currentLevel?.exit) {
      currentLevel.exit.unlocked = objectivesComplete;
      if (objectivesComplete && Math.hypot(
        this.player.x - currentLevel.exit.x,
        this.player.y - currentLevel.exit.y
      ) <= currentLevel.exit.radius) {
        this.completeLevel();
      }
    }
    this.ui.updateHUD({
      level: this.levels.currentIndex + 1,
      levelName: this.levels.levels[this.levels.currentIndex]?.name,
      targets: this.interferometer.targets,
      splitters: this.interferometer.splitters,
      selectedSplitterId: this.interferometer.selectedSplitterId,
      hazard: {
        shadowEnabled: this.hazards.shadowEnabled,
        shadowStarted: this.hazards.shadowStarted,
        shadowStartTime: this.hazards.shadowStartTime,
        shadowActive: this.hazards.shadow.active,
        shadowDelay: this.hazards.shadowDelay,
        elapsed: this.hazards.elapsed,
        warning: this.hazards.warning,
      },
      collision: this.hazardCollision,
    });
  }

  failLevel() {
    this.audio.play('failure');
    this.audio.setPaused(true);
    this.keys.clear();
    this.pointerDrive = false;
    this.state = GameState.FAILED;
    this.ui.setFailureReason(this.hazardCollision);
    this.ui.syncState(this.state);
  }

  render() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.setTransform(this.scale, 0, 0, this.scale, this.offsetX, this.offsetY);

    this.environment.render(this.ctx);
    this.interferometer.render(
      this.ctx,
      this.state === GameState.PLAYING ? this.player : null
    );
    this.hazards.render(this.ctx, this.player);
    if (this.state !== GameState.MENU) {
      this.player.render(this.ctx);
    }
  }
}
