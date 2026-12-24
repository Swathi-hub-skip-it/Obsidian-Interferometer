/**
 * Represents the player entity.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 46;
    this.height = 28;
    this.speed = 200;
    this.vx = 0;
    this.vy = 0;
    this.rotation = 0;
    this.rotationSpeed = 5.5;
    this.animationTime = 0;
    this.isMoving = false;
    this.collisionRadius = 16;
  }

  update(dt, keys, bounds = { width: 960, height: 540 }) {
    let inputX = 0;
    let inputY = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) inputY -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) inputY += 1;

    const inputLength = Math.hypot(inputX, inputY);
    this.isMoving = inputLength > 0;
    if (this.isMoving) {
      inputX /= inputLength;
      inputY /= inputLength;
      const targetRotation = Math.atan2(inputY, inputX);
      const angleDelta = Math.atan2(
        Math.sin(targetRotation - this.rotation),
        Math.cos(targetRotation - this.rotation)
      );
      this.rotation += angleDelta * Math.min(this.rotationSpeed * dt, 1);
      this.vx = inputX * this.speed;
      this.vy = inputY * this.speed;
      this.animationTime += dt;
    } else {
      this.vx = 0;
      this.vy = 0;
    }

    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;
    const cosine = Math.abs(Math.cos(this.rotation));
    const sine = Math.abs(Math.sin(this.rotation));
    const extentX = cosine * halfWidth + sine * halfHeight;
    const extentY = sine * halfWidth + cosine * halfHeight;
    this.x = Math.max(extentX, Math.min(bounds.width - extentX, this.x + this.vx * dt));
    this.y = Math.max(extentY, Math.min(bounds.height - extentY, this.y + this.vy * dt));
  }

  getBounds() {
    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;
    const cosine = Math.abs(Math.cos(this.rotation));
    const sine = Math.abs(Math.sin(this.rotation));
    const extentX = cosine * halfWidth + sine * halfHeight;
    const extentY = sine * halfWidth + cosine * halfHeight;
    return {
      left: this.x - extentX,
      right: this.x + extentX,
      top: this.y - extentY,
      bottom: this.y + extentY,
    };
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    const bob = this.isMoving ? Math.sin(this.animationTime * 18) * 0.7 : 0;
    ctx.translate(0, bob);

    ctx.save();
    ctx.shadowColor = 'rgba(86, 202, 177, 0.48)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(81, 169, 145, 0.15)';
    ctx.beginPath();
    ctx.ellipse(-2, 1, 25, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (this.isMoving) this.drawDust(ctx);
    this.drawHeadlights(ctx);
    this.drawWheels(ctx);
    this.drawChassis(ctx);
    this.drawCanopy(ctx);
    ctx.restore();
  }

  drawDust(ctx) {
    const flicker = 0.55 + Math.sin(this.animationTime * 24) * 0.2;
    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.fillStyle = '#ef8955';
    ctx.shadowColor = '#e8643d';
    ctx.shadowBlur = 8;
    for (let index = 0; index < 3; index += 1) {
      const offset = (this.animationTime * 54 + index * 8) % 17;
      ctx.beginPath();
      ctx.arc(-this.width / 2 - offset, (index - 1) * 5, 1.4 - index * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawHeadlights(ctx) {
    const beam = ctx.createLinearGradient(this.width / 2 - 3, 0, this.width / 2 + 38, 0);
    beam.addColorStop(0, 'rgba(224, 248, 208, 0.27)');
    beam.addColorStop(1, 'rgba(224, 248, 208, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(this.width / 2 - 2, -8);
    ctx.lineTo(this.width / 2 + 38, -20);
    ctx.lineTo(this.width / 2 + 38, 20);
    ctx.lineTo(this.width / 2 - 2, 8);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.shadowColor = '#d8ffcf';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#e8ffd7';
    for (const y of [-8, 8]) {
      ctx.beginPath();
      ctx.ellipse(this.width / 2 - 2, y, 2.4, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawWheels(ctx) {
    ctx.fillStyle = '#090e0d';
    ctx.strokeStyle = '#606c63';
    ctx.lineWidth = 1;
    for (const x of [-12, 12]) {
      for (const y of [-this.height / 2 + 1, this.height / 2 - 1]) {
        ctx.beginPath();
        ctx.roundRect(x - 5, y - 3, 11, 6, 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  drawChassis(ctx) {
    const body = ctx.createLinearGradient(0, -this.height / 2, 0, this.height / 2);
    body.addColorStop(0, '#65736b');
    body.addColorStop(0.35, '#303a35');
    body.addColorStop(1, '#1b2421');
    ctx.fillStyle = body;
    ctx.strokeStyle = 'rgba(194, 210, 192, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-this.width / 2 + 5, -this.height / 2 + 2);
    ctx.lineTo(this.width / 2 - 9, -this.height / 2 + 2);
    ctx.lineTo(this.width / 2, -8);
    ctx.lineTo(this.width / 2, 8);
    ctx.lineTo(this.width / 2 - 9, this.height / 2 - 2);
    ctx.lineTo(-this.width / 2 + 5, this.height / 2 - 2);
    ctx.lineTo(-this.width / 2, 8);
    ctx.lineTo(-this.width / 2, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(154, 207, 183, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-this.width / 2 + 6, 0);
    ctx.lineTo(this.width / 2 - 8, 0);
    ctx.stroke();

    ctx.fillStyle = '#d8794b';
    ctx.fillRect(-this.width / 2 + 1, -6, 2, 4);
    ctx.fillRect(-this.width / 2 + 1, 2, 2, 4);
  }

  drawCanopy(ctx) {
    const glass = ctx.createLinearGradient(1, -8, 1, 8);
    glass.addColorStop(0, '#bfd8c6');
    glass.addColorStop(0.42, '#53796f');
    glass.addColorStop(1, '#243c37');
    ctx.fillStyle = glass;
    ctx.strokeStyle = 'rgba(221, 239, 216, 0.62)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(9, -7);
    ctx.lineTo(15, -4);
    ctx.lineTo(15, 4);
    ctx.lineTo(9, 7);
    ctx.lineTo(-7, 8);
    ctx.lineTo(-10, 4);
    ctx.lineTo(-10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(236, 250, 225, 0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(8, -5);
    ctx.stroke();
  }
}
