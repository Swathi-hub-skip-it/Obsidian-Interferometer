/**
 * Manages the obsidian chamber background, walls, and ambient visuals.
 */
export class Environment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.walls = [];
  }

  setWalls(walls) {
    this.walls = walls;
  }

  update(dt) {
    void dt;
  }

  render(ctx) {
    ctx.save();
    ctx.fillStyle = '#11111a';
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle reference grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x <= this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y <= this.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
