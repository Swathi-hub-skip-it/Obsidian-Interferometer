import { GameState } from './game.js';

/**
 * Controls HUD elements and menu/pause overlays.
 */
export class UI {
  constructor({ audio, onStart, onResume, onRestart, onContinue, onMainMenu, onPauseMainMenu, onCheckpointContinue }) {
    this.hudEl = document.getElementById('hud');
    this.hudLevelEl = document.getElementById('hud-level');
    this.hudPhaseEl = document.getElementById('hud-phase');
    this.hudObjectiveEl = document.getElementById('hud-objective');
    this.hudProgressLabelEl = document.getElementById('hud-progress-label');
    this.hudProgressFillEl = document.getElementById('hud-progress-fill');
    this.hudSplitterStatusEl = document.getElementById('hud-splitter-status');
    this.hudShadowWarningEl = document.getElementById('hud-shadow-warning');
    this.menuScreenEl = document.getElementById('menu-screen');
    this.instructionsScreenEl = document.getElementById('instructions-screen');
    this.pauseScreenEl = document.getElementById('pause-screen');
    this.completeScreenEl = document.getElementById('complete-screen');
    this.failureScreenEl = document.getElementById('failure-screen');
    this.completeTitleEl = document.getElementById('complete-title');
    this.completeCopyEl = document.getElementById('complete-copy');
    this.continueButtonEl = document.getElementById('continue-btn');
    this.failureTitleEl = document.getElementById('failure-title');
    this.failureCopyEl = document.getElementById('failure-copy');
    this.soundButtonEl = document.getElementById('sound-btn');
    this.soundLabelEl = document.getElementById('sound-label');
    this.audio = audio;
    this.instructionsOpen = false;

    document.getElementById('start-btn').addEventListener('click', onStart);
    document.getElementById('resume-btn').addEventListener('click', onResume);
    document.getElementById('restart-btn').addEventListener('click', onRestart);
    document.getElementById('pause-menu-btn').addEventListener('click', onPauseMainMenu);
    document.getElementById('continue-btn').addEventListener('click', onContinue);
    document.getElementById('main-menu-btn').addEventListener('click', onMainMenu);
    document.getElementById('complete-retry-btn').addEventListener('click', onRestart);
    document.getElementById('failure-retry-btn').addEventListener('click', onRestart);
    document.getElementById('checkpoint-continue-btn').addEventListener('click', onCheckpointContinue);
    document.getElementById('failure-menu-btn').addEventListener('click', onPauseMainMenu);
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
    const showComplete = state === GameState.COMPLETE || state === GameState.VICTORY;
    const showFailure = state === GameState.FAILED;

    this.setVisible(this.menuScreenEl, showMenu);
    this.setVisible(this.instructionsScreenEl, showInstructions);
    this.setVisible(this.pauseScreenEl, showPause);
    this.setVisible(this.completeScreenEl, showComplete);
    this.setVisible(this.failureScreenEl, showFailure);
    if (showComplete) {
      const victory = state === GameState.VICTORY;
      this.completeTitleEl.textContent = victory ? 'The quarry is quiet.' : 'Passage found.';
      this.completeCopyEl.textContent = victory
        ? 'Both interferometers are aligned. The expedition is complete.'
        : 'The interferometer is quiet. A deeper route has opened.';
      this.continueButtonEl.firstElementChild.textContent = victory
        ? 'Return to main menu'
        : 'Continue expedition';
    }
    this.hudEl.classList.toggle('hidden', state !== GameState.PLAYING);
  }

  setVisible(element, visible) {
    element.classList.toggle('is-hidden', !visible);
    element.setAttribute('aria-hidden', String(!visible));
  }

  setFailureReason(collision) {
    const shadowHit = collision?.type === 'shadow';
    this.failureTitleEl.textContent = shadowHit ? 'The echo caught you.' : 'The quarry turned hostile.';
    this.failureCopyEl.textContent = shadowHit
      ? 'Your last safe position is marked. The echo will restart from there.'
      : 'You entered an unstable zone. A safe position is marked.';
  }

  async toggleSound() {
    const soundEnabled = await this.audio.toggle();
    const unavailable = !this.audio.context;
    this.soundButtonEl.setAttribute('aria-pressed', String(soundEnabled));
    this.soundLabelEl.textContent = unavailable ? 'Sound Unavailable' : soundEnabled ? 'Sound On' : 'Sound Off';
  }

  updateHUD({ level, levelName, targets = [], splitters = [], selectedSplitterId, hazard = null, collision = null }) {
    const completed = targets.filter((target) => target.completed).length;
    const count = targets.length;
    const activeTarget = targets.find((target) => !target.completed) ?? targets[targets.length - 1];
    const cancellation = activeTarget?.cancellation ?? 0;
    const holdProgress = activeTarget
      ? Math.min(1, activeTarget.holdTime / activeTarget.requiredHold)
      : 0;
    const progress = count ? (completed + holdProgress) / count : 0;
    const placed = splitters.filter((splitter) => !splitter.carried).length;
    const carriedIndex = splitters.findIndex((splitter) => splitter.id === selectedSplitterId);

    this.hudLevelEl.textContent = `LEVEL ${String(level).padStart(2, '0')} · ${(levelName ?? '').toUpperCase()}`;
    this.hudObjectiveEl.textContent = completed === count && count > 0
      ? 'Objective complete · find the exit'
      : 'Objective: cancel every wave target';
    this.hudProgressLabelEl.textContent = `${completed} / ${count} targets`;
    this.hudProgressFillEl.style.width = `${Math.round(progress * 100)}%`;
    this.hudPhaseEl.textContent = `Cancel: ${Math.round(cancellation * 100)}%`;
    this.hudSplitterStatusEl.textContent = carriedIndex >= 0
      ? `Carrying splitter ${carriedIndex + 1}`
      : `Splitters: ${placed} / ${splitters.length} staged`;

    let warning = 'Shadow dormant';
    let warningClass = '';
    if (collision) {
      warning = 'HAZARD CONTACT';
      warningClass = 'hud-danger';
    } else if (hazard?.warning) {
      warning = hazard.warning.type === 'shadow' ? 'Shadow nearby' : 'Danger zone nearby';
      warningClass = 'hud-warning';
    } else if (hazard?.shadowEnabled && !hazard.shadowStarted) {
      warning = 'Move to wake echo';
    } else if (hazard?.shadowEnabled && !hazard.shadowActive) {
      warning = `Shadow in ${Math.max(0, hazard.shadowDelay - (hazard.elapsed - hazard.shadowStartTime)).toFixed(1)}s`;
    } else if (hazard?.shadowActive) {
      warning = 'Shadow active';
    }
    this.hudShadowWarningEl.textContent = warning;
    this.hudShadowWarningEl.className = `hud-secondary ${warningClass}`.trim();
  }
}
