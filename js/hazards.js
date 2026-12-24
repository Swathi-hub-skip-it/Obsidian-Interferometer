/**
 * Manages environmental hazards such as unstable beams or void zones.
 */
export class HazardManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.elapsed = 0;
    this.shadowDelay = 3;
    this.shadowEnabled = false;
    this.shadowStarted = false;
    this.shadowStartTime = 0;
    this.shadowStart = { x: 0, y: 0 };
    this.shadowActivationRadius = 64;
    this.sampleInterval = 1 / 30;
    this.sampleAccumulator = 0;
    this.path = [];
    this.shadow = { active: false, x: 0, y: 0, rotation: 0 };
    this.zones = [];
    this.collision = null;
    this.warning = null;
  }

  configure(config = {}, player = null) {
    this.shadowDelay = config.shadowDelay ?? 3;
    this.shadowEnabled = config.shadowEnabled ?? false;
    this.shadowStarted = false;
    this.shadowStartTime = 0;
    this.zones = (config.zones ?? []).map((zone) => ({ ...zone }));
    this.elapsed = 0;
    this.sampleAccumulator = 0;
    this.path = [];
    if (player) {
      this.path.push({ time: 0, x: player.x, y: player.y, rotation: player.rotation });
      this.shadowStart = { x: player.x, y: player.y };
    }
    this.shadow = { active: false, x: player?.x ?? 0, y: player?.y ?? 0, rotation: player?.rotation ?? 0 };
    this.collision = null;
    this.warning = null;
  }

  update(dt, player) {
    this.elapsed += dt;
    if (!player) return;

    if (this.shadowEnabled) {
      if (!this.shadowStarted && Math.hypot(
        player.x - this.shadowStart.x,
        player.y - this.shadowStart.y
      ) >= this.shadowActivationRadius) {
        this.shadowStarted = true;
        this.shadowStartTime = this.elapsed;
      }

      this.sampleAccumulator += dt;
      while (this.sampleAccumulator >= this.sampleInterval) {
        this.sampleAccumulator -= this.sampleInterval;
        this.path.push({
          time: this.elapsed - this.sampleAccumulator,
          x: player.x,
          y: player.y,
          rotation: player.rotation,
        });
      }

      const sampleTime = this.elapsed - this.shadowDelay;
      while (this.path.length > 2 && this.path[1].time <= sampleTime) {
        this.path.shift();
      }

      this.shadow.active = this.shadowStarted && sampleTime >= 0 && this.path.length > 0;
      if (this.shadow.active) {
        let before = this.path[0];
        let after = this.path[this.path.length - 1];
        for (let index = 1; index < this.path.length; index += 1) {
          if (this.path[index].time >= sampleTime) {
            after = this.path[index];
            before = this.path[index - 1];
            break;
          }
        }
        const span = after.time - before.time;
        const amount = span > 0 ? Math.max(0, Math.min(1, (sampleTime - before.time) / span)) : 0;
        const rotationDelta = Math.atan2(
          Math.sin(after.rotation - before.rotation),
          Math.cos(after.rotation - before.rotation)
        );
        this.shadow.x = before.x + (after.x - before.x) * amount;
        this.shadow.y = before.y + (after.y - before.y) * amount;
        this.shadow.rotation = before.rotation + rotationDelta * amount;
      }
    } else {
      this.shadow.active = false;
    }

    this.warning = this.getWarning(player);
  }

  checkCollision(player) {
    const playerBounds = player.getBounds();
    let collision = null;

    for (const zone of this.zones) {
      if (this.overlaps(playerBounds, zone)) {
        collision = { type: 'danger-zone', id: zone.id ?? 'danger-zone' };
        break;
      }
    }

    if (!collision && this.shadow.active) {
      const shadowBounds = this.getVehicleBounds(this.shadow.x, this.shadow.y, this.shadow.rotation, player.width, player.height);
      if (this.overlaps(playerBounds, shadowBounds)) {
        collision = { type: 'shadow', id: 'shadow-echo' };
      }
    }

    if (collision && !this.collision) {
      this.collision = { ...collision, time: this.elapsed };
    } else if (!collision) {
      this.collision = null;
    }
    return this.collision;
  }

  getWarning(player) {
    let nearest = null;
    for (const zone of this.zones) {
      const centerX = zone.x + zone.width / 2;
      const centerY = zone.y + zone.height / 2;
      const distance = Math.hypot(centerX - player.x, centerY - player.y);
      if (distance < (zone.warningRadius ?? 80) && (!nearest || distance < nearest.distance)) {
        nearest = { type: 'danger-zone', distance };
      }
    }

    if (this.shadow.active) {
      const distance = Math.hypot(this.shadow.x - player.x, this.shadow.y - player.y);
      if (distance < 110 && (!nearest || distance < nearest.distance)) {
        nearest = { type: 'shadow', distance };
      }
    }
    return nearest;
  }

  overlaps(first, second) {
    return first.left < second.x + second.width &&
      first.right > second.x &&
      first.top < second.y + second.height &&
      first.bottom > second.y;
  }

  getVehicleBounds(x, y, rotation, width, height) {
    const cosine = Math.abs(Math.cos(rotation));
    const sine = Math.abs(Math.sin(rotation));
    const extentX = cosine * width / 2 + sine * height / 2;
    const extentY = sine * width / 2 + cosine * height / 2;
    return {
      x: x - extentX,
      y: y - extentY,
      width: extentX * 2,
      height: extentY * 2,
    };
  }

  render(ctx, player = null) {
    this.renderZones(ctx);
    if (!this.shadow.active) return;

    this.renderTrail(ctx);
    ctx.save();
    ctx.translate(this.shadow.x, this.shadow.y);
    ctx.rotate(this.shadow.rotation);
    ctx.globalAlpha = 0.68;
    ctx.shadowColor = '#f07459';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(107, 31, 39, 0.9)';
    ctx.strokeStyle = '#ff9272';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-21, -11);
    ctx.lineTo(14, -11);
    ctx.lineTo(22, -6);
    ctx.lineTo(22, 6);
    ctx.lineTo(14, 11);
    ctx.lineTo(-21, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffb28a';
    ctx.beginPath();
    ctx.arc(13, -5, 2.5, 0, Math.PI * 2);
    ctx.arc(13, 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (player) {
      const distance = Math.hypot(player.x - this.shadow.x, player.y - this.shadow.y);
      if (distance < 150) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 154, 119, 0.92)';
        ctx.font = '600 9px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#160b0c';
        ctx.shadowBlur = 5;
        ctx.fillText('SHADOW ECHO', this.shadow.x, this.shadow.y - 20);
        ctx.restore();
      }
    }
  }

  renderTrail(ctx) {
    const cutoff = this.elapsed - this.shadowDelay - 0.65;
    const trail = this.path.filter((sample) => sample.time >= cutoff);
    if (trail.length < 2) return;

    ctx.save();
    ctx.beginPath();
    trail.forEach((sample, index) => {
      if (index === 0) ctx.moveTo(sample.x, sample.y);
      else ctx.lineTo(sample.x, sample.y);
    });
    ctx.strokeStyle = 'rgba(240, 104, 87, 0.3)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#e95750';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
  }

  renderZones(ctx) {
    for (const zone of this.zones) {
      const pulse = 0.12 + (Math.sin(this.elapsed * 2 + zone.x * 0.03) + 1) * 0.045;
      ctx.save();
      ctx.fillStyle = `rgba(203, 54, 53, ${pulse})`;
      ctx.strokeStyle = 'rgba(248, 112, 82, 0.55)';
      ctx.lineWidth = 1;
      ctx.fillRect(zone.x, zone.y, zone.width, zone.height);
      ctx.strokeRect(zone.x, zone.y, zone.width, zone.height);
      ctx.restore();
    }
  }
}
