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
    this.instructionsScreenEl = document.getElementById('instructions-screen');
    this.pauseScreenEl = document.getElementById('pause-screen');
    this.soundButtonEl = document.getElementById('sound-btn');
    this.soundLabelEl = document.getElementById('sound-label');
    this.instructionsOpen = false;
    this.audioContext = null;
    this.ambientGain = null;

    document.getElementById('start-btn').addEventListener('click', onStart);
    document.getElementById('resume-btn').addEventListener('click', onResume);
    document.getElementById('instructions-btn').addEventListener('click', () => {
      this.instructionsOpen = true;
      this.syncState(GameState.MENU);
    });
    document.getElementById('back-btn').addEventListener('click', () => {
      this.instructionsOpen = false;
      this.syncState(GameState.MENU);
    });
    this.soundButtonEl.addEventListener('click', () => this.toggleSound());
  }

  syncState(state) {
    const showMenu = state === GameState.MENU && !this.instructionsOpen;
    const showInstructions = state === GameState.MENU && this.instructionsOpen;
    const showPause = state === GameState.PAUSED;

    this.setVisible(this.menuScreenEl, showMenu);
    this.setVisible(this.instructionsScreenEl, showInstructions);
    this.setVisible(this.pauseScreenEl, showPause);
    this.hudEl.classList.toggle('hidden', state === GameState.MENU);
  }

  setVisible(element, visible) {
    element.classList.toggle('is-hidden', !visible);
    element.setAttribute('aria-hidden', String(!visible));
  }

  async toggleSound() {
    const soundEnabled = this.soundButtonEl.getAttribute('aria-pressed') !== 'true';
    this.soundButtonEl.setAttribute('aria-pressed', String(soundEnabled));
    this.soundLabelEl.textContent = soundEnabled ? 'Sound On' : 'Sound Off';

    if (!soundEnabled) {
      if (this.ambientGain && this.audioContext) {
        this.ambientGain.gain.setTargetAtTime(0, this.audioContext.currentTime, 0.12);
      }
      return;
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      this.soundButtonEl.setAttribute('aria-pressed', 'false');
      this.soundLabelEl.textContent = 'Sound Unavailable';
      return;
    }

    if (!this.audioContext) {
      this.audioContext = new AudioContext();
      const oscillator = this.audioContext.createOscillator();
      const filter = this.audioContext.createBiquadFilter();
      this.ambientGain = this.audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 52;
      filter.type = 'lowpass';
      filter.frequency.value = 110;
      this.ambientGain.gain.value = 0;
      oscillator.connect(filter);
      filter.connect(this.ambientGain);
      this.ambientGain.connect(this.audioContext.destination);
      oscillator.start();
    }

    await this.audioContext.resume();
    this.ambientGain.gain.setTargetAtTime(0.018, this.audioContext.currentTime, 0.35);
  }

  updateHUD({ level, phase }) {
    this.hudLevelEl.textContent = `Level ${level}`;
    this.hudPhaseEl.textContent = `Phase: ${Math.round(phase)}°`;
  }
}
