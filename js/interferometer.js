/**
 * Manages optical beams, splitters, mirrors, and interference phase state.
 */
export class Interferometer {
  constructor() {
    this.emitters = [];
    this.mirrors = [];
    this.detectors = [];
    this.splitters = [];
    this.sources = [];
    this.targets = [];
    this.selectedSplitterId = null;
    this.phaseDegrees = 0;
    this.waveTime = 0;
  }

  reset() {
    this.emitters = [];
    this.mirrors = [];
    this.detectors = [];
    this.splitters = [];
    this.sources = [];
    this.targets = [];
    this.selectedSplitterId = null;
    this.phaseDegrees = 0;
    this.waveTime = 0;
  }

  setSplitters(splitters) {
    this.splitters = splitters.map((splitter, index) => ({
      ...splitter,
      id: splitter.id ?? `splitter-${index + 1}`,
      angle: splitter.angle ?? 0,
      radius: splitter.radius ?? 13,
    }));
    this.selectedSplitterId = null;
  }

  configurePuzzle(puzzle = {}) {
    this.sources = (puzzle.sources ?? []).map((source) => ({
      frequency: 0.8,
      waveSpeed: 260,
      phase: 0,
      amplitude: 1,
      ...source,
    }));
    this.targets = (puzzle.targets ?? []).map((target) => ({
      cancellation: 0,
      holdTime: 0,
      requiredHold: 1.5,
      threshold: 0.94,
      completed: false,
      ...target,
      routes: target.routes ?? [],
    }));

    for (const target of this.targets) {
      const routes = target.routes;
      const reference = routes[0];
      const referenceSource = this.sources.find((source) => source.id === reference?.sourceId);
      const referenceSplitter = this.splitters.find((splitter) => splitter.id === reference?.splitterId);
      if (!referenceSource || !referenceSplitter || routes.length < 2) continue;

      const referenceAnchor = reference.anchor ?? referenceSplitter;
      const referenceLength = Math.hypot(referenceSource.x - referenceAnchor.x, referenceSource.y - referenceAnchor.y)
        + Math.hypot(target.x - referenceAnchor.x, target.y - referenceAnchor.y);
      const referencePhase = referenceSource.phase
        - referenceLength / referenceSource.waveSpeed * referenceSource.frequency * Math.PI * 2;

      for (const route of routes.slice(1)) {
        if (route.phaseOffset !== undefined) continue;
        const source = this.sources.find((item) => item.id === route.sourceId);
        const splitter = this.splitters.find((item) => item.id === route.splitterId);
        if (!source || !splitter) continue;
        const anchor = route.anchor ?? splitter;
        const pathLength = Math.hypot(source.x - anchor.x, source.y - anchor.y)
          + Math.hypot(target.x - anchor.x, target.y - anchor.y);
        const routePhase = source.phase
          - pathLength / source.waveSpeed * source.frequency * Math.PI * 2;
        route.phaseOffset = Math.PI + referencePhase - routePhase;
      }
    }
    this.waveTime = 0;
  }

  get selectedSplitter() {
    return this.splitters.find((splitter) => splitter.id === this.selectedSplitterId) ?? null;
  }

  interact(player, solids = []) {
    if (this.selectedSplitter) {
      if (this.canPlace(this.selectedSplitter, solids)) {
        this.selectedSplitter.carried = false;
        this.selectedSplitterId = null;
        return 'placed';
      }
      return 'blocked';
    }

    const nearest = this.splitters
      .map((splitter) => ({
        splitter,
        distance: Math.hypot(splitter.x - player.x, splitter.y - player.y),
      }))
      .filter(({ distance }) => distance <= 72)
      .sort((a, b) => a.distance - b.distance)[0];

    if (!nearest) return 'out-of-range';
    this.selectedSplitterId = nearest.splitter.id;
    nearest.splitter.carried = true;
    nearest.splitter.angleOffset = nearest.splitter.angle - player.rotation;
    this.updateCarriedPosition(player);
    return 'picked-up';
  }

  rotateSelected(direction) {
    const splitter = this.selectedSplitter;
    if (!splitter) return false;
    splitter.angle = (splitter.angle + direction * Math.PI / 4 + Math.PI * 2) % (Math.PI * 2);
    splitter.angleOffset = (splitter.angleOffset ?? 0) + direction * Math.PI / 4;
    return true;
  }

  update(dt, player, solids = []) {
    this.waveTime += dt;
    if (this.selectedSplitter) {
      this.updateCarriedPosition(player);
      this.selectedSplitter.blocked = !this.canPlace(this.selectedSplitter, solids);
    }

    for (const target of this.targets) {
      target.justCompleted = false;
      target.justAligned = false;
      const inputs = target.routes.map((route) => this.evaluateRoute(route, target));
      const activeInputs = inputs.filter((input) => input.amplitude > 0.08);
      const totalAmplitude = inputs.reduce((sum, input) => sum + input.amplitude, 0);
      const real = inputs.reduce((sum, input) => sum + Math.cos(input.phase) * input.amplitude, 0);
      const imaginary = inputs.reduce((sum, input) => sum + Math.sin(input.phase) * input.amplitude, 0);
      target.cancellation = activeInputs.length >= 2 && totalAmplitude > 0
        ? Math.max(0, Math.min(1, 1 - Math.hypot(real, imaginary) / totalAmplitude))
        : 0;
      target.inputs = inputs;
      target.signalPresent = activeInputs.length >= 2;
      const inCancellationWindow = target.signalPresent && target.cancellation >= target.threshold;
      target.justAligned = inCancellationWindow && !target.inCancellationWindow;
      target.inCancellationWindow = inCancellationWindow;

      if (!target.completed && inCancellationWindow) {
        target.holdTime += dt;
        if (target.holdTime >= target.requiredHold) {
          target.completed = true;
          target.justCompleted = true;
        }
      } else if (!target.completed) {
        target.holdTime = Math.max(0, target.holdTime - dt * 1.6);
        target.justCompleted = false;
      }
    }

    if (this.targets.length > 0) {
      this.phaseDegrees = Math.round(this.targets[0].cancellation * 180);
    }
  }

  evaluateRoute(route, target) {
    const source = this.sources.find((item) => item.id === route.sourceId);
    const splitter = this.splitters.find((item) => item.id === route.splitterId);
    if (!source || !splitter) return { amplitude: 0, phase: 0, route, source, splitter };

    const angleDifference = Math.atan2(
      Math.sin(2 * (splitter.angle - route.requiredAngle)),
      Math.cos(2 * (splitter.angle - route.requiredAngle))
    ) / 2;
    const angleGain = Math.exp(-Math.pow(angleDifference / (route.angleTolerance ?? 0.17), 2) * 1.5);
    const anchor = route.anchor ?? splitter;
    const positionError = Math.hypot(splitter.x - anchor.x, splitter.y - anchor.y);
    const positionGain = Math.max(0, 1 - positionError / (route.positionTolerance ?? 28));
    const amplitude = source.amplitude * angleGain * positionGain;
    const pathLength = Math.hypot(source.x - splitter.x, source.y - splitter.y)
      + Math.hypot(target.x - splitter.x, target.y - splitter.y);
    const propagationPhase = (this.waveTime - pathLength / source.waveSpeed)
      * source.frequency * Math.PI * 2;

    return {
      amplitude,
      phase: source.phase + propagationPhase + (route.phaseOffset ?? 0),
      pathLength,
      source,
      splitter,
      route,
    };
  }

  updateCarriedPosition(player) {
    const splitter = this.selectedSplitter;
    if (!splitter) return;
    const offset = 40;
    splitter.x = player.x + Math.cos(player.rotation) * offset;
    splitter.y = player.y + Math.sin(player.rotation) * offset;
    splitter.angle = player.rotation + (splitter.angleOffset ?? 0);
  }

  canPlace(splitter, solids = []) {
    const bounds = {
      left: splitter.x - splitter.radius,
      right: splitter.x + splitter.radius,
      top: splitter.y - splitter.radius,
      bottom: splitter.y + splitter.radius,
    };
    if (bounds.left < 24 || bounds.right > 936 || bounds.top < 92 || bounds.bottom > 448) {
      return false;
    }
    const hitsSolid = solids.some((solid) => (
      bounds.left < solid.x + solid.width &&
      bounds.right > solid.x &&
      bounds.top < solid.y + solid.height &&
      bounds.bottom > solid.y
    ));
    const overlapsSplitter = this.splitters.some((other) => (
      other.id !== splitter.id && Math.hypot(other.x - splitter.x, other.y - splitter.y) < splitter.radius + other.radius
    ));
    return !hitsSolid && !overlapsSplitter;
  }

  render(ctx, player = null) {
    for (const [index, target] of this.targets.entries()) {
      this.renderTargetWaves(ctx, target, index + 1);
    }
    for (const splitter of this.splitters) {
      const selected = splitter.id === this.selectedSplitterId;
      const inRange = player && Math.hypot(splitter.x - player.x, splitter.y - player.y) <= 72;
      this.renderSplitter(ctx, splitter, selected, inRange);
    }

    if (this.selectedSplitter) {
      this.renderStatus(ctx, this.selectedSplitter.blocked);
    }
  }

  renderTargetWaves(ctx, target, targetNumber) {
    for (const input of target.inputs ?? []) {
      if (!input.source || !input.splitter) continue;
      const source = input.source;
      const splitter = input.splitter;
      const pathLength = input.pathLength || 1;
      const beamAlpha = Math.max(0.08, input.amplitude * 0.38);
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = source.color ?? '#8ce5d2';
      ctx.globalAlpha = beamAlpha;
      ctx.shadowColor = source.color ?? '#8ce5d2';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(splitter.x, splitter.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.restore();

      const progress = ((this.waveTime * source.waveSpeed) % pathLength) / pathLength;
      const point = this.pointOnRoute(source, splitter, target, progress);
      ctx.save();
      ctx.globalAlpha = Math.max(0.15, input.amplitude);
      ctx.fillStyle = source.color ?? '#8ce5d2';
      ctx.shadowColor = source.color ?? '#8ce5d2';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    const ringCount = 3;
    for (let index = 0; index < ringCount; index += 1) {
      const phase = ((this.waveTime * 0.6 + index / ringCount) % 1);
      ctx.globalAlpha = target.signalPresent ? (1 - phase) * target.cancellation * 0.48 : 0.18;
      ctx.strokeStyle = target.completed ? '#c1e6b6' : '#f1a36f';
      ctx.lineWidth = target.completed ? 2 : 1;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 8 + phase * 25, 0, Math.PI * 2);
      ctx.stroke();
    }
    const holdProgress = Math.min(1, target.holdTime / target.requiredHold);
    ctx.globalAlpha = target.signalPresent && target.cancellation >= target.threshold ? 0.94 : 0.24;
    ctx.strokeStyle = target.completed ? '#d2f3be' : '#f5d28f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 34, -Math.PI / 2, -Math.PI / 2 + holdProgress * Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = target.completed ? '#cbf4bd' : '#e5c08b';
    ctx.font = '600 9px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#101614';
    ctx.shadowBlur = 5;
    ctx.fillText(
      target.completed ? `TARGET ${targetNumber} · CANCELLED` : `TARGET ${targetNumber} · ${Math.round(target.cancellation * 100)}%`,
      target.x,
      target.y - 36
    );
    ctx.restore();
  }

  pointOnRoute(source, splitter, target, progress) {
    const firstLength = Math.hypot(splitter.x - source.x, splitter.y - source.y);
    const totalLength = firstLength + Math.hypot(target.x - splitter.x, target.y - splitter.y);
    const distance = progress * totalLength;
    if (distance <= firstLength) {
      const amount = firstLength > 0 ? distance / firstLength : 0;
      return {
        x: source.x + (splitter.x - source.x) * amount,
        y: source.y + (splitter.y - source.y) * amount,
      };
    }
    const secondLength = totalLength - firstLength;
    const amount = secondLength > 0 ? (distance - firstLength) / secondLength : 1;
    return {
      x: splitter.x + (target.x - splitter.x) * amount,
      y: splitter.y + (target.y - splitter.y) * amount,
    };
  }

  renderSplitter(ctx, splitter, selected, inRange) {
    ctx.save();
    ctx.translate(splitter.x, splitter.y);

    const axisLength = selected ? 42 : 31;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = selected ? '#f5dc8c' : '#9ee5d0';
    ctx.shadowBlur = selected ? 14 : 8;
    ctx.strokeStyle = selected ? 'rgba(255, 224, 135, 0.94)' : 'rgba(112, 218, 198, 0.7)';
    ctx.lineWidth = selected ? 2 : 1.5;
    for (const angle of [splitter.angle, splitter.angle + Math.PI / 2]) {
      ctx.beginPath();
      ctx.moveTo(-Math.cos(angle) * axisLength, -Math.sin(angle) * axisLength);
      ctx.lineTo(Math.cos(angle) * axisLength, Math.sin(angle) * axisLength);
      ctx.stroke();

      const endX = Math.cos(angle) * axisLength;
      const endY = Math.sin(angle) * axisLength;
      ctx.fillStyle = selected ? '#ffe49a' : '#b0f0d7';
      ctx.beginPath();
      ctx.arc(endX, endY, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (selected || inRange) {
      ctx.strokeStyle = selected ? 'rgba(255, 224, 135, 0.78)' : 'rgba(192, 230, 207, 0.62)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, selected ? 23 : 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.rotate(splitter.angle);
    ctx.shadowColor = selected ? '#f3d37e' : '#8be1ca';
    ctx.shadowBlur = selected ? 15 : 9;
    ctx.fillStyle = selected ? '#ead292' : '#91cbb9';
    ctx.strokeStyle = selected ? '#fff1be' : '#d6f5e1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#263d37';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (inRange && !selected) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '600 9px "DM Sans", sans-serif';
      ctx.fillStyle = '#e8ead7';
      ctx.shadowColor = '#101614';
      ctx.shadowBlur = 5;
      ctx.fillText('E  PICK UP', splitter.x, splitter.y - 29);
      ctx.restore();
    }
  }

  renderStatus(ctx, blocked) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '600 10px "DM Sans", sans-serif';
    ctx.fillStyle = blocked ? '#ffad83' : '#f2e7be';
    ctx.shadowColor = '#101614';
    ctx.shadowBlur = 6;
    ctx.fillText(
      blocked ? 'BLOCKED · MOVE TO CLEAR GROUND' : 'CARRYING  ·  Q / R ROTATE  ·  E PLACE',
      480,
      514
    );
    ctx.restore();
  }
}
