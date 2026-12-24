/**
 * Manages the obsidian chamber background, walls, and ambient visuals.
 */
export class Environment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.track = { solids: [], bridges: [] };
    this.time = 0;
    this.cameraOffset = 0;
    this.shards = [];
    this.embers = Array.from({ length: 28 }, (_, index) => ({
      x: (index * 173 + 61) % width,
      y: 170 + ((index * 97 + 23) % 310),
      speed: 9 + (index % 5) * 4,
      drift: 8 + (index % 4) * 3,
      phase: index * 1.71,
      size: 1 + (index % 3) * 0.45,
    }));
  }

  setTrack(track) {
    this.track = track;
  }

  update(dt, focusX = this.width / 2) {
    this.time += dt;
    const targetOffset = Math.max(-120, Math.min(120, focusX - this.width / 2));
    this.cameraOffset += (targetOffset - this.cameraOffset) * Math.min(dt * 2.4, 1);

    for (const ember of this.embers) {
      ember.y -= ember.speed * dt;
      ember.x += Math.sin(this.time * 0.7 + ember.phase) * ember.drift * dt;
      if (ember.y < 115) {
        ember.y = this.height + 8;
        ember.x = (ember.x + this.width) % this.width;
      }
    }

    for (const shard of this.shards) {
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      shard.vy += 110 * dt;
      shard.rotation += shard.spin * dt;
      shard.life -= dt;
    }
    this.shards = this.shards.filter((shard) => shard.life > 0);
  }

  breakObstacle(obstacle, impactSpeed) {
    if (!obstacle.breakable || obstacle.broken || impactSpeed < 105) return false;
    obstacle.broken = true;
    const count = 15;
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      const speed = 34 + (index % 4) * 13 + Math.min(impactSpeed - 105, 80) * 0.25;
      this.shards.push({
        x: obstacle.x + obstacle.width / 2,
        y: obstacle.y + obstacle.height / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        rotation: angle,
        spin: (index % 2 ? 1 : -1) * (1.5 + (index % 3)),
        size: 3 + (index % 4) * 1.4,
        life: 0.85 + (index % 3) * 0.12,
        maxLife: 1.09,
      });
    }
    return true;
  }

  render(ctx) {
    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, this.height);
    sky.addColorStop(0, '#151b1b');
    sky.addColorStop(0.48, '#24221f');
    sky.addColorStop(1, '#111615');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    this.drawVolcanicGlow(ctx);
    this.drawRidge(ctx, 0.12, '#202728', 236, [0, 200, 320, 455, 590, 760, 960]);
    this.drawRidge(ctx, 0.28, '#191f20', 288, [0, 125, 282, 388, 540, 690, 845, 960]);
    this.drawQuarryWalls(ctx);
    this.drawHaze(ctx);
    this.drawTrack(ctx);
    this.drawShards(ctx);
    this.drawEmbers(ctx);
    ctx.restore();
  }

  drawTrack(ctx) {
    const solids = this.track.solids ?? [];
    for (const solid of solids) {
      if (solid.broken) continue;
      if (solid.type === 'lava') this.drawLavaSection(ctx, solid);
    }

    for (const bridge of this.track.bridges ?? []) {
      this.drawGlassBridge(ctx, bridge);
    }

    for (const solid of solids) {
      if (solid.broken) continue;
      if (solid.type === 'wall' || solid.type === 'rock') this.drawRockObstacle(ctx, solid);
      if (solid.type === 'glass') this.drawGlassObstacle(ctx, solid);
      if (solid.type === 'crystal') {
        this.drawCrystal(
          ctx,
          solid.x + solid.width / 2,
          solid.y + solid.height,
          solid.height,
          solid.width,
          '#73978b'
        );
      }
    }
    if (this.track.exit) this.drawExit(ctx, this.track.exit);
  }

  drawExit(ctx, exit) {
    const unlocked = Boolean(exit.unlocked);
    const pulse = 0.58 + (Math.sin(this.time * 2.2) + 1) * 0.12;
    ctx.save();
    ctx.translate(exit.x, exit.y);
    ctx.strokeStyle = unlocked ? `rgba(183, 238, 181, ${pulse})` : 'rgba(190, 199, 183, 0.5)';
    ctx.fillStyle = unlocked ? 'rgba(118, 185, 123, 0.13)' : 'rgba(121, 132, 121, 0.1)';
    ctx.lineWidth = 2;
    ctx.shadowColor = unlocked ? '#a8e8a3' : '#87938a';
    ctx.shadowBlur = unlocked ? 18 : 6;
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, exit.radius - 6, 0, Math.PI * 2);
    ctx.setLineDash([3, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = unlocked ? '#d9f4ce' : '#d1d8ca';
    ctx.font = '600 8px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'EXIT' : 'SEALED', 0, exit.radius + 15);
    ctx.restore();
  }

  drawGlassObstacle(ctx, obstacle) {
    ctx.save();
    ctx.shadowColor = 'rgba(125, 223, 212, 0.68)';
    ctx.shadowBlur = 12;
    const glass = ctx.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, obstacle.y + obstacle.height);
    glass.addColorStop(0, 'rgba(185, 231, 218, 0.78)');
    glass.addColorStop(0.5, 'rgba(76, 139, 131, 0.72)');
    glass.addColorStop(1, 'rgba(35, 83, 78, 0.84)');
    ctx.fillStyle = glass;
    ctx.strokeStyle = 'rgba(218, 255, 242, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height, 3);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(225, 251, 234, 0.56)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(obstacle.x + obstacle.width * 0.45, obstacle.y + 2);
    ctx.lineTo(obstacle.x + obstacle.width * 0.57, obstacle.y + obstacle.height * 0.42);
    ctx.lineTo(obstacle.x + obstacle.width * 0.37, obstacle.y + obstacle.height * 0.68);
    ctx.lineTo(obstacle.x + obstacle.width * 0.53, obstacle.y + obstacle.height - 2);
    ctx.stroke();
    ctx.restore();
  }

  drawShards(ctx) {
    for (const shard of this.shards) {
      ctx.save();
      ctx.translate(shard.x, shard.y);
      ctx.rotate(shard.rotation);
      ctx.globalAlpha = Math.min(1, shard.life / 0.35);
      ctx.fillStyle = 'rgba(156, 229, 212, 0.82)';
      ctx.strokeStyle = 'rgba(234, 255, 244, 0.86)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-shard.size, -shard.size * 0.45);
      ctx.lineTo(shard.size * 0.7, -shard.size);
      ctx.lineTo(shard.size, shard.size * 0.6);
      ctx.lineTo(-shard.size * 0.35, shard.size);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawLavaSection(ctx, section) {
    const pulse = 0.86 + Math.sin(this.time * 2.4 + section.x * 0.025) * 0.1;
    ctx.save();
    ctx.shadowColor = '#f16b37';
    ctx.shadowBlur = 13;
    const lava = ctx.createLinearGradient(0, section.y, 0, section.y + section.height);
    lava.addColorStop(0, `rgba(248, 125, 61, ${0.88 * pulse})`);
    lava.addColorStop(0.35, '#bc4e31');
    lava.addColorStop(1, '#592928');
    ctx.fillStyle = lava;
    ctx.beginPath();
    ctx.roundRect(section.x, section.y, section.width, section.height, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 190, 113, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(section.x + 5, section.y + 4);
    ctx.lineTo(section.x + section.width - 5, section.y + 4);
    ctx.stroke();
    ctx.restore();
  }

  drawGlassBridge(ctx, bridge) {
    ctx.save();
    ctx.shadowColor = 'rgba(114, 223, 195, 0.55)';
    ctx.shadowBlur = 12;
    const glass = ctx.createLinearGradient(bridge.x, bridge.y, bridge.x + bridge.width, bridge.y + bridge.height);
    glass.addColorStop(0, 'rgba(121, 177, 158, 0.72)');
    glass.addColorStop(0.5, 'rgba(185, 218, 196, 0.88)');
    glass.addColorStop(1, 'rgba(82, 139, 128, 0.76)');
    ctx.fillStyle = glass;
    ctx.strokeStyle = 'rgba(221, 247, 217, 0.88)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bridge.x, bridge.y, bridge.width, bridge.height, 5);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(29, 65, 58, 0.5)';
    ctx.lineWidth = 1;
    for (let x = bridge.x + 12; x < bridge.x + bridge.width; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, bridge.y + 5);
      ctx.lineTo(x, bridge.y + bridge.height - 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawRockObstacle(ctx, obstacle) {
    ctx.save();
    const isWall = obstacle.type === 'wall';
    const rock = ctx.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, obstacle.y + obstacle.height);
    rock.addColorStop(0, isWall ? '#414944' : '#59625b');
    rock.addColorStop(0.22, '#303834');
    rock.addColorStop(1, '#1a211e');
    ctx.fillStyle = rock;
    ctx.strokeStyle = isWall ? 'rgba(161, 174, 160, 0.32)' : 'rgba(188, 198, 180, 0.62)';
    ctx.lineWidth = isWall ? 1 : 1.4;
    ctx.beginPath();
    ctx.roundRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height, isWall ? 2 : 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(205, 215, 196, 0.23)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(obstacle.x + 5, obstacle.y + 5);
    ctx.lineTo(obstacle.x + obstacle.width - 7, obstacle.y + 5);
    ctx.stroke();
    ctx.restore();
  }

  drawVolcanicGlow(ctx) {
    const pulse = 0.88 + Math.sin(this.time * 0.8) * 0.08;
    const glow = ctx.createRadialGradient(704, 284, 12, 704, 284, 340);
    glow.addColorStop(0, `rgba(218, 91, 39, ${0.23 * pulse})`);
    glow.addColorStop(0.35, 'rgba(177, 64, 34, 0.10)');
    glow.addColorStop(1, 'rgba(167, 55, 30, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(350, 0, 610, 520);
  }

  drawRidge(ctx, depth, color, baseline, peaks) {
    ctx.save();
    ctx.translate(-this.cameraOffset * depth, 0);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-180, this.height);
    ctx.lineTo(-180, baseline + 60);
    for (let index = 0; index < peaks.length; index += 1) {
      const x = peaks[index];
      const y = baseline + ((index % 2) ? 24 : -38) + (index % 3) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width + 180, this.height);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(151, 164, 155, 0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-100, baseline + 38);
    peaks.forEach((x, index) => {
      ctx.lineTo(x, baseline + ((index % 2) ? 24 : -38) + (index % 3) * 16);
    });
    ctx.lineTo(this.width + 100, baseline + 30);
    ctx.stroke();
    ctx.restore();
  }

  drawQuarryWalls(ctx) {
    const wall = ctx.createLinearGradient(0, 245, 0, 475);
    wall.addColorStop(0, '#252b29');
    wall.addColorStop(0.48, '#1a201f');
    wall.addColorStop(1, '#111615');
    ctx.fillStyle = wall;
    ctx.beginPath();
    ctx.moveTo(0, 278);
    ctx.lineTo(91, 302);
    ctx.lineTo(150, 286);
    ctx.lineTo(218, 323);
    ctx.lineTo(295, 308);
    ctx.lineTo(375, 342);
    ctx.lineTo(466, 324);
    ctx.lineTo(544, 350);
    ctx.lineTo(645, 315);
    ctx.lineTo(714, 333);
    ctx.lineTo(795, 292);
    ctx.lineTo(876, 314);
    ctx.lineTo(960, 274);
    ctx.lineTo(960, 454);
    ctx.lineTo(0, 454);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(128, 146, 135, 0.13)';
    ctx.lineWidth = 2;
    [[62, 305, 95, 406], [217, 323, 184, 425], [380, 342, 414, 430], [640, 316, 604, 421], [802, 295, 835, 414], [908, 300, 875, 422]].forEach((line) => {
      ctx.beginPath();
      ctx.moveTo(line[0], line[1]);
      ctx.lineTo(line[2], line[3]);
      ctx.stroke();
    });

    ctx.fillStyle = 'rgba(183, 197, 181, 0.13)';
    for (let index = 0; index < 17; index += 1) {
      const x = (index * 71 + 25) % this.width;
      const y = 323 + ((index * 43) % 86);
      ctx.fillRect(x, y, 2 + (index % 3), 1);
    }
  }

  drawHaze(ctx) {
    const shift = Math.sin(this.time * 0.13) * 28;
    const haze = ctx.createLinearGradient(0, 288 + shift, 0, 430 + shift);
    haze.addColorStop(0, 'rgba(207, 120, 71, 0)');
    haze.addColorStop(0.55, 'rgba(182, 91, 57, 0.055)');
    haze.addColorStop(1, 'rgba(207, 120, 71, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 275, this.width, 175);
  }

  drawLavaChannel(ctx) {
    const pulse = 0.84 + Math.sin(this.time * 2.2) * 0.08;
    ctx.save();
    ctx.shadowColor = '#f16b37';
    ctx.shadowBlur = 20;
    ctx.fillStyle = `rgba(214, 74, 35, ${0.28 * pulse})`;
    ctx.beginPath();
    ctx.moveTo(385, 540);
    ctx.lineTo(462, 540);
    ctx.lineTo(558, 445);
    ctx.lineTo(613, 441);
    ctx.lineTo(668, 474);
    ctx.lineTo(732, 467);
    ctx.lineTo(781, 540);
    ctx.lineTo(852, 540);
    ctx.lineTo(768, 432);
    ctx.lineTo(664, 423);
    ctx.lineTo(595, 399);
    ctx.lineTo(530, 418);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const lava = ctx.createLinearGradient(0, 420, 0, 540);
    lava.addColorStop(0, '#e4592f');
    lava.addColorStop(0.28, '#9d3829');
    lava.addColorStop(1, '#492220');
    ctx.fillStyle = lava;
    ctx.beginPath();
    ctx.moveTo(421, 540);
    ctx.lineTo(452, 540);
    ctx.lineTo(561, 451);
    ctx.lineTo(615, 447);
    ctx.lineTo(662, 478);
    ctx.lineTo(724, 472);
    ctx.lineTo(772, 540);
    ctx.lineTo(804, 540);
    ctx.lineTo(740, 452);
    ctx.lineTo(666, 451);
    ctx.lineTo(616, 421);
    ctx.lineTo(552, 432);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 190, 110, 0.56)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(574, 443);
    ctx.lineTo(613, 439);
    ctx.lineTo(656, 466);
    ctx.lineTo(707, 463);
    ctx.stroke();
  }

  drawPlatforms(ctx) {
    this.drawPlatform(ctx, [[0, 385], [250, 385], [279, 401], [260, 412], [0, 412]], '#343a37');
    this.drawPlatform(ctx, [[318, 353], [475, 353], [497, 367], [478, 379], [330, 378]], '#303735');
    this.drawPlatform(ctx, [[568, 376], [728, 376], [750, 389], [731, 400], [579, 399]], '#353b37');
    this.drawPlatform(ctx, [[779, 349], [960, 349], [960, 374], [794, 374], [771, 362]], '#303633');
    this.drawPlatform(ctx, [[0, 478], [326, 478], [354, 496], [343, 540], [0, 540]], '#171d1b');
    this.drawPlatform(ctx, [[790, 477], [960, 477], [960, 540], [815, 540], [777, 505]], '#171d1b');

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#9db1a4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 389);
    ctx.lineTo(228, 389);
    ctx.moveTo(336, 357);
    ctx.lineTo(464, 357);
    ctx.moveTo(590, 380);
    ctx.lineTo(716, 380);
    ctx.moveTo(805, 353);
    ctx.lineTo(941, 353);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = 'rgba(93, 159, 146, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(339, 379);
    ctx.lineTo(475, 379);
    ctx.moveTo(586, 400);
    ctx.lineTo(726, 400);
    ctx.stroke();

    ctx.fillStyle = 'rgba(105, 174, 158, 0.12)';
    ctx.beginPath();
    ctx.moveTo(339, 380);
    ctx.lineTo(475, 380);
    ctx.lineTo(462, 395);
    ctx.lineTo(350, 395);
    ctx.closePath();
    ctx.fill();
  }

  drawPlatform(ctx, points, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(175, 187, 176, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  drawCrystals(ctx) {
    this.drawCrystal(ctx, 116, 378, 39, 15, '#77978d');
    this.drawCrystal(ctx, 143, 380, 25, 10, '#8a9e90');
    this.drawCrystal(ctx, 844, 347, 46, 17, '#6d9089');
    this.drawCrystal(ctx, 874, 350, 31, 11, '#9ca89a');
    this.drawCrystal(ctx, 926, 352, 24, 9, '#5f807a');
    this.drawCrystal(ctx, 286, 479, 28, 12, '#657d74');
  }

  drawCrystal(ctx, x, base, height, width, color) {
    ctx.save();
    ctx.shadowColor = 'rgba(103, 197, 177, 0.45)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - width / 2, base);
    ctx.lineTo(x - width * 0.32, base - height * 0.7);
    ctx.lineTo(x - width * 0.1, base - height);
    ctx.lineTo(x + width * 0.08, base - height * 0.48);
    ctx.lineTo(x + width * 0.3, base - height * 0.8);
    ctx.lineTo(x + width / 2, base);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(193, 224, 206, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.1, base - height);
    ctx.lineTo(x - width * 0.04, base);
    ctx.moveTo(x + width * 0.3, base - height * 0.8);
    ctx.lineTo(x - width * 0.04, base);
    ctx.stroke();
    ctx.restore();
  }

  drawEmbers(ctx) {
    ctx.save();
    for (const ember of this.embers) {
      const flicker = 0.3 + (Math.sin(this.time * 3 + ember.phase) + 1) * 0.22;
      ctx.globalAlpha = flicker;
      ctx.fillStyle = '#ffb36b';
      ctx.shadowColor = '#ef6537';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
