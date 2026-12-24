/**
 * Represents the player entity.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 24;
    this.height = 24;
    this.speed = 200;
    this.vx = 0;
    this.vy = 0;
  }

  update(dt, keys) {
    // Placeholder for movement & interaction logic
    void dt;
    void keys;
  }

  render(ctx) {
    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(
      this.x - this.width / 2,
      this.y - this.height / 2,
      this.width,
      this.height
    );
    ctx.restore();
  }
}
