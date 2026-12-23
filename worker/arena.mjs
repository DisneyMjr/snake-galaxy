export const RADIUS = 1500;
export const CAPACITY = 12;
const FOOD_TOTAL = 160;
const FOOD_COLORS = 6;
const STEP = 0.05;
const SKINS = new Set(['cyber', 'magma', 'venom', 'plasma', 'galaxy', 'gold', 'frost', 'rgb']);
const distanceSquared = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const point = (radius) => {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.sqrt(Math.random()) * radius;
  return { x: Math.round(Math.cos(angle) * distance), y: Math.round(Math.sin(angle) * distance) };
};

export class Arena {
  players = new Map();
  food = Array.from({ length: FOOD_TOTAL }, () => this.makeFood());
  nextFood = 0;

  makeFood(position = point(RADIUS - 25), value = 4) {
    return { ...position, value, color: Math.floor(Math.random() * FOOD_COLORS) };
  }

  join(id, options) {
    const name = (typeof options.name === 'string' ? options.name : '')
      .replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, 14) || 'Jogador';
    const skin = SKINS.has(options.skin) ? options.skin : 'cyber';
    const angle = Math.random() * Math.PI * 2;
    let position = point(RADIUS - 360);
    for (let attempt = 0; attempt < 12; attempt++) {
      if ([...this.players.values()].every(other => distanceSquared(other, position) > 220 ** 2)) break;
      position = point(RADIUS - 360);
    }
    const body = Array.from({ length: 12 }, (_, index) => ({
      x: position.x - Math.cos(angle) * index * 12,
      y: position.y - Math.sin(angle) * index * 12
    }));
    this.players.set(id, {
      id, name, skin, ...position, angle, targetAngle: angle, body,
      score: 70, kills: 0, bestRank: this.players.size + 1,
      shield: 2.0, boost: false, boosting: false
    });
  }

  input(id, input) {
    const player = this.players.get(id);
    if (!player || !Number.isFinite(input.angle) || typeof input.boost !== 'boolean') return;
    player.targetAngle = Math.atan2(Math.sin(input.angle), Math.cos(input.angle));
    player.boost = input.boost;
  }

  move(player) {
    const difference = player.targetAngle - player.angle;
    const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
    const angle = player.angle + Math.max(-0.18, Math.min(0.18, turn));
    player.angle = Math.atan2(Math.sin(angle), Math.cos(angle));
    player.shield = Math.max(0, player.shield - STEP);
    player.boosting = player.boost && player.score > 30;
    if (player.boosting) player.score = Math.max(30, player.score - STEP * 14);
    const speed = player.boosting ? 290 : 170;
    player.x += Math.cos(player.angle) * speed * STEP;
    player.y += Math.sin(player.angle) * speed * STEP;
    const length = Math.min(55, 8 + Math.floor(player.score / 15));
    while (player.body.length < length) player.body.push({ ...player.body.at(-1) });
    player.body.length = length;
    player.body[0] = { x: player.x, y: player.y };
    for (let index = 1; index < length; index++) {
      const previous = player.body[index - 1];
      const segment = player.body[index];
      const dx = segment.x - previous.x, dy = segment.y - previous.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 12) {
        segment.x = previous.x + dx * 12 / distance;
        segment.y = previous.y + dy * 12 / distance;
      }
    }
  }

  tick() {
    const players = [...this.players.values()];
    const defeated = new Map();
    for (const player of players) this.move(player);
    for (const player of players) {
      if (player.x ** 2 + player.y ** 2 > RADIUS ** 2) {
        defeated.set(player.id, { player, reason: 'border' });
        continue;
      }
      if (player.shield > 0) continue;
      const killer = players.find(other => other !== player && other.shield <= 0 &&
        other.body.some(segment => distanceSquared(player, segment) < 18 ** 2));
      if (killer) defeated.set(player.id, { player, reason: 'collision', killer });
    }
    for (const { player, killer } of defeated.values()) {
      if (killer) killer.kills++;
      this.players.delete(player.id);
      for (const segment of player.body.slice(0, 30)) {
        this.food[this.nextFood++ % FOOD_TOTAL] = this.makeFood(
          { x: Math.round(segment.x), y: Math.round(segment.y) }, 8
        );
      }
    }
    const leaders = [...this.players.values()].sort((a, b) => b.score - a.score);
    leaders.forEach((player, index) => {
      player.bestRank = Math.min(player.bestRank, index + 1);
      for (let i = 0; i < this.food.length; i++) {
        if (distanceSquared(player, this.food[i]) >= 22 ** 2) continue;
        player.score += this.food[i].value;
        this.food[i] = this.makeFood();
      }
    });
    return defeated;
  }

  snapshot() {
    return {
      type: 'state', radius: RADIUS,
      food: this.food.map(({ x, y, color, value }) => [x, y, color, value]),
      players: [...this.players.values()].map(player => ({
        id: player.id, name: player.name, skin: player.skin,
        x: Math.round(player.x), y: Math.round(player.y),
        angle: Number(player.angle.toFixed(3)), score: Math.floor(player.score),
        kills: player.kills, rank: player.bestRank, shield: Number(player.shield.toFixed(2)),
        boosting: player.boosting,
        body: player.body.flatMap(({ x, y }) => [Math.round(x), Math.round(y)])
      }))
    };
  }
}
