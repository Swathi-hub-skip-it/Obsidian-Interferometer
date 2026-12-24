import { GameState } from './game.js';

/**
 * Controls HUD elements and menu/pause overlays.
 */
export class UI {
  constructor({ onStart, onResume }) {
    this.hudEl = document.getElementById('hud');
    this.hudLevelEl = document.getElementById('hud-level');
    this.hudPhaseEl = document.getElementById('hud-phase');
    this.menuScreenEl = document.getElementById('menu-screen');
    this.pauseScreenEl = document.getElementById('pause-screen');

    document.getElementById('start-btn').addEventListener('click', onStart);
    document.getElementById('resume-btn').addEventListener('click', onResume);
  }

  syncState(state) {
    this.menuScreenEl.classList.toggle('hidden', state !== GameState.MENU);
    this.pauseScreenEl.classList.toggle('hidden', state !== GameState.PAUSED);
    this.hudEl.classList.toggle('hidden', state === GameState.MENU);
  }

  updateHUD({ level, phase }) {
    this.hudLevelEl.textContent = `Level ${level}`;
    this.hudPhaseEl.textContent = `Phase: ${Math.round(phase)}°`;
  }
}
