import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { sounds } from "./audio";

type Vec2 = { x: number; y: number };
type EnemyKind = "drifter" | "spinner" | "shooter" | "splitter" | "tank" | "serpent" | "dasher" | "boss";
type WeaponKind = "default" | "spread" | "laser";
type PowerupKind = "weapon_spread" | "weapon_laser" | "shield" | "bomb" | "heal";

type Player = {
  pos: Vec2;
  vel: Vec2;
  radius: number;
  angle: number;
  cooldown: number;
  invuln: number;
  lives: number;
  bombs: number;
  weapon: WeaponKind;
  weaponTimer: number;
  hasShield: boolean;
};

type Bullet = {
  pos: Vec2;
  vel: Vec2;
  radius: number;
  life: number;
  damage: number;
  color: string;
  friendly: boolean;
  piercing?: boolean;
};

type Enemy = {
  id: number;
  pos: Vec2;
  vel: Vec2;
  radius: number;
  hp: number;
  maxHp: number;
  kind: EnemyKind;
  angle: number;
  fire: number;
  phase: number;
  value: number;
  color: string;
  targetPos?: Vec2;
  isStealth?: boolean;
  dashTimer?: number;
  parentSegmentId?: number;
};

type Particle = {
  pos: Vec2;
  vel: Vec2;
  life: number;
  ttl: number;
  radius: number;
  color: string;
  spin: number;
  glow: number;
  kind: "dot" | "ring" | "spark" | "lightning";
};

type FloatText = {
  id: number;
  pos: Vec2;
  vel: Vec2;
  life: number;
  ttl: number;
  text: string;
  color: string;
  size: number;
};

type Powerup = {
  id: number;
  pos: Vec2;
  kind: PowerupKind;
  radius: number;
  life: number;
  angle: number;
};

type Hazard = {
  id: number;
  kind: "black_hole" | "laser_barrier";
  pos: Vec2;
  pos2?: Vec2; // for laser barrier
  radius: number;
  hp: number;
  maxHp: number;
  angle: number;
  rotSpeed: number;
  energy: number;
};

type Star = {
  x: number;
  y: number;
  size: number;
  depth: number;
  phase: number;
  color: string;
};

type GameState = {
  width: number;
  height: number;
  time: number;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number;
  bestCombo: number;
  multiplier: number;
  wave: number;
  phaseTier: number; // 1 to 5
  started: boolean;
  paused: boolean;
  gameOver: boolean;
  spawnMeter: number;
  screenShake: number;
  flash: number;
  backgroundPulse: number;
  nextEntityId: number;
  player: Player;
  bullets: Bullet[];
  enemyBullets: Bullet[];
  enemies: Enemy[];
  particles: Particle[];
  texts: FloatText[];
  powerups: Powerup[];
  hazards: Hazard[];
  stars: Star[];
  aim: Vec2;
};

type InputState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
  bomb: boolean;
  pointerActive: boolean;
  pointerX: number;
  pointerY: number;
  moveX: number;
  moveY: number;
};

const TAU = Math.PI * 2;

const THEMES = [
  {
    name: "Cyber",
    bgDark: "#02040a",
    bgLight: "rgba(12, 20, 44, 0.42)",
    grid: "rgba(84, 171, 255, 0.08)",
    glow: "rgba(60, 240, 255, 0.15)",
    player: "#67f8ff",
    playerCore: "#ecfeff",
    drifter: "#ff4fd8",
    spinner: "#6df1ff",
    shooter: "#ffe95d",
    splitter: "#8fff5a",
    tank: "#ff8e3c",
    serpent: "#ff2a8d",
    dasher: "#b854ff",
    boss: "#ff0055",
    bullet: "#79f7ff",
    enemyBullet: "#ff7c5c",
  },
  {
    name: "Éclipse Solaire",
    bgDark: "#0a0302",
    bgLight: "rgba(44, 15, 12, 0.45)",
    grid: "rgba(255, 120, 50, 0.09)",
    glow: "rgba(255, 140, 40, 0.15)",
    player: "#ffcc00",
    playerCore: "#fffae0",
    drifter: "#ff4500",
    spinner: "#ff1a66",
    shooter: "#ffae00",
    splitter: "#e6ff00",
    tank: "#d10000",
    serpent: "#ff0077",
    dasher: "#ff00e6",
    boss: "#ff0022",
    bullet: "#ffea75",
    enemyBullet: "#ff3300",
  },
  {
    name: "Matrice Acide",
    bgDark: "#020a04",
    bgLight: "rgba(12, 44, 20, 0.45)",
    grid: "rgba(60, 255, 100, 0.09)",
    glow: "rgba(50, 255, 120, 0.15)",
    player: "#55ff88",
    playerCore: "#e0ffea",
    drifter: "#ccff00",
    spinner: "#00ffcc",
    shooter: "#ffea00",
    splitter: "#00ff66",
    tank: "#ff0055",
    serpent: "#00ff22",
    dasher: "#00bfff",
    boss: "#ff0088",
    bullet: "#88ffaa",
    enemyBullet: "#ff2266",
  },
  {
    name: "Néant Spectral",
    bgDark: "#07020a",
    bgLight: "rgba(32, 12, 44, 0.45)",
    grid: "rgba(200, 80, 255, 0.09)",
    glow: "rgba(210, 90, 255, 0.15)",
    player: "#e680ff",
    playerCore: "#fae0ff",
    drifter: "#9900cc",
    spinner: "#ff3399",
    shooter: "#00e6ff",
    splitter: "#ff66cc",
    tank: "#6600ff",
    serpent: "#cc00ff",
    dasher: "#ffffff",
    boss: "#ff00aa",
    bullet: "#f0a8ff",
    enemyBullet: "#9900ff",
  },
  {
    name: "Hyperespace Gamma",
    bgDark: "#05050d",
    bgLight: "rgba(40, 40, 80, 0.45)",
    grid: "rgba(255, 255, 255, 0.12)",
    glow: "rgba(255, 255, 255, 0.2)",
    player: "#ffffff",
    playerCore: "#ffffff",
    drifter: "#ff0055",
    spinner: "#00ffaa",
    shooter: "#ffcc00",
    splitter: "#00ddff",
    tank: "#ff5500",
    serpent: "#ff00ff",
    dasher: "#ffff00",
    boss: "#ff0000",
    bullet: "#ffffff",
    enemyBullet: "#ff0044",
  },
];

function getTheme(tier: number) {
  const index = Math.max(0, Math.min(THEMES.length - 1, tier - 1));
  return THEMES[index];
}

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function wrap(value: number, max: number) {
  while (value < 0) value += max;
  while (value >= max) value -= max;
  return value;
}

function len(vec: Vec2) {
  return Math.hypot(vec.x, vec.y);
}

function normalize(vec: Vec2) {
  const magnitude = len(vec);
  if (magnitude < 0.0001) return { x: 1, y: 0 };
  return { x: vec.x / magnitude, y: vec.y / magnitude };
}

function torusDelta(delta: number, size: number) {
  if (delta > size / 2) return delta - size;
  if (delta < -size / 2) return delta + size;
  return delta;
}

function torusVector(from: Vec2, to: Vec2, width: number, height: number) {
  return {
    x: torusDelta(to.x - from.x, width),
    y: torusDelta(to.y - from.y, height),
  };
}

function wrapPosition(pos: Vec2, width: number, height: number) {
  pos.x = wrap(pos.x, width);
  pos.y = wrap(pos.y, height);
}

function polygonPath(ctx: CanvasRenderingContext2D, sides: number, radius: number, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = rotation + (i / sides) * TAU - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function starPath(
  ctx: CanvasRenderingContext2D,
  points: number,
  outerRadius: number,
  innerRadius: number,
  rotation = 0
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = rotation + (i / (points * 2)) * TAU - Math.PI / 2;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function makeStars(count: number): Star[] {
  const colors = ["#ffffff", "#cce6ff", "#ffcce6", "#ffffcc", "#d9b3ff"];
  return Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: rand(0.6, 2.2),
    depth: rand(0.15, 1),
    phase: rand(0, TAU),
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
}

function createPlayer(width: number, height: number): Player {
  return {
    pos: { x: width / 2, y: height / 2 },
    vel: { x: 0, y: 0 },
    radius: 15,
    angle: 0,
    cooldown: 0,
    invuln: 0,
    lives: 3,
    bombs: 2,
    weapon: "default",
    weaponTimer: 0,
    hasShield: false,
  };
}

function createGameState(width: number, height: number, bestScore = 0, started = false): GameState {
  return {
    width,
    height,
    time: 0,
    score: 0,
    bestScore,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    multiplier: 1,
    wave: 1,
    phaseTier: 1,
    started,
    paused: false,
    gameOver: false,
    spawnMeter: 0,
    screenShake: 0,
    flash: 0,
    backgroundPulse: 0,
    nextEntityId: 1,
    player: createPlayer(width, height),
    bullets: [],
    enemyBullets: [],
    enemies: [],
    particles: [],
    texts: [],
    powerups: [],
    hazards: [],
    stars: makeStars(220),
    aim: { x: 1, y: 0 },
  };
}

function spawnBurst(state: GameState, x: number, y: number, color: string, amount: number, radius = 8) {
  for (let i = 0; i < amount; i += 1) {
    const angle = rand(0, TAU);
    const speed = rand(100, 650) + radius * 5;
    const roll = Math.random();
    let kind: Particle["kind"] = "dot";
    if (roll > 0.8) kind = "ring";
    else if (roll > 0.6) kind = "spark";

    state.particles.push({
      pos: { x, y },
      vel: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
      life: rand(0.4, 1.0),
      ttl: 1.0,
      radius: rand(1.8, 5.0),
      color,
      spin: rand(-10, 10),
      glow: rand(12, 30),
      kind,
    });
  }
}

function spawnLightning(state: GameState, from: Vec2, to: Vec2, color: string) {
  const steps = 6;
  let current = { ...from };
  const delta = { x: to.x - from.x, y: to.y - from.y };
  const stepVec = { x: delta.x / steps, y: delta.y / steps };

  for (let i = 1; i <= steps; i++) {
    const next = {
      x: from.x + stepVec.x * i + rand(-15, 15),
      y: from.y + stepVec.y * i + rand(-15, 15),
    };
    state.particles.push({
      pos: { x: (current.x + next.x) / 2, y: (current.y + next.y) / 2 },
      vel: { x: rand(-10, 10), y: rand(-10, 10) },
      life: rand(0.1, 0.25),
      ttl: 0.25,
      radius: rand(1, 3),
      color,
      spin: rand(0, TAU),
      glow: 20,
      kind: "lightning",
    });
    current = next;
  }
}

function spawnText(state: GameState, x: number, y: number, text: string, color: string, size = 16) {
  state.texts.push({
    id: state.nextEntityId++,
    pos: { x, y },
    vel: { x: rand(-20, 20), y: rand(-80, -45) },
    life: 1.2,
    ttl: 1.2,
    text,
    color,
    size,
  });
}

function createEnemy(state: GameState, specificKind?: EnemyKind, posOverride?: Vec2, parentSegId?: number): Enemy {
  const difficulty = 1 + state.time / 25 + state.score / 6000;
  const wave = state.wave;
  const theme = getTheme(state.phaseTier);

  let kind: EnemyKind = specificKind || "drifter";
  if (!specificKind) {
    const roll = Math.random();
    if (wave >= 3 && roll > 0.88) kind = "serpent";
    else if (wave >= 4 && roll > 0.78) kind = "dasher";
    else if (wave >= 5 && roll > 0.65) kind = "tank";
    else if (wave >= 3 && roll > 0.50) kind = "shooter";
    else if (wave >= 2 && roll > 0.35) kind = "spinner";
    else if (wave >= 2 && roll > 0.22) kind = "splitter";
  }

  const side = Math.floor(Math.random() * 4);
  const pad = rand(50, 140);
  const position = posOverride || (
    side === 0
      ? { x: -pad, y: rand(0, state.height) }
      : side === 1
        ? { x: state.width + pad, y: rand(0, state.height) }
        : side === 2
          ? { x: rand(0, state.width), y: -pad }
          : { x: rand(0, state.width), y: state.height + pad }
  );

  const id = state.nextEntityId++;

  if (kind === "spinner") {
    return {
      id,
      pos: position,
      vel: { x: 0, y: 0 },
      radius: 23,
      hp: Math.floor(3 + difficulty * 0.4),
      maxHp: Math.floor(3 + difficulty * 0.4),
      kind,
      angle: rand(0, TAU),
      fire: 0,
      phase: rand(0, TAU),
      value: 175,
      color: theme.spinner,
    };
  }

  if (kind === "shooter") {
    return {
      id,
      pos: position,
      vel: { x: 0, y: 0 },
      radius: 21,
      hp: Math.floor(3 + difficulty * 0.3),
      maxHp: Math.floor(3 + difficulty * 0.3),
      kind,
      angle: rand(0, TAU),
      fire: rand(0.6, 1.4),
      phase: rand(0, TAU),
      value: 200,
      color: theme.shooter,
    };
  }

  if (kind === "splitter") {
    return {
      id,
      pos: position,
      vel: { x: 0, y: 0 },
      radius: 20,
      hp: Math.floor(2 + difficulty * 0.2),
      maxHp: Math.floor(2 + difficulty * 0.2),
      kind,
      angle: rand(0, TAU),
      fire: 0,
      phase: rand(0, TAU),
      value: 150,
      color: theme.splitter,
    };
  }

  if (kind === "tank") {
    return {
      id,
      pos: position,
      vel: { x: 0, y: 0 },
      radius: 32,
      hp: Math.floor(8 + difficulty * 1.5),
      maxHp: Math.floor(8 + difficulty * 1.5),
      kind,
      angle: rand(0, TAU),
      fire: 0,
      phase: rand(0, TAU),
      value: 350,
      color: theme.tank,
    };
  }

  if (kind === "serpent") {
    return {
      id,
      pos: position,
      vel: { x: 0, y: 0 },
      radius: specificKind ? 16 : 22, // head is bigger
      hp: specificKind ? 2 : 5,
      maxHp: specificKind ? 2 : 5,
      kind,
      angle: rand(0, TAU),
      fire: 0,
      phase: rand(0, TAU),
      value: specificKind ? 90 : 300,
      color: theme.serpent,
      parentSegmentId: parentSegId,
    };
  }

  if (kind === "dasher") {
    return {
      id,
      pos: position,
      vel: { x: 0, y: 0 },
      radius: 19,
      hp: Math.floor(3 + difficulty * 0.3),
      maxHp: Math.floor(3 + difficulty * 0.3),
      kind,
      angle: rand(0, TAU),
      fire: 0,
      phase: rand(0, TAU),
      value: 240,
      color: theme.dasher,
      dashTimer: rand(2.0, 4.0),
      isStealth: false,
    };
  }

  if (kind === "boss") {
    const bossHp = Math.floor(50 + state.wave * 15);
    return {
      id,
      pos: position,
      vel: { x: 0, y: 0 },
      radius:SpecificBossRadius(state.wave),
      hp: bossHp,
      maxHp: bossHp,
      kind,
      angle: rand(0, TAU),
      fire: 2.0,
      phase: 0,
      value: 2500,
      color: theme.boss,
    };
  }

  return {
    id,
    pos: position,
    vel: { x: 0, y: 0 },
    radius: 18,
    hp: Math.floor(2 + difficulty * 0.2),
    maxHp: Math.floor(2 + difficulty * 0.2),
    kind: "drifter",
    angle: rand(0, TAU),
    fire: 0,
    phase: rand(0, TAU),
    value: 110,
    color: theme.drifter,
  };
}

function SpecificBossRadius(wave: number) {
  return Math.min(60, 42 + wave * 2);
}

function spawnPowerup(state: GameState, pos: Vec2) {
  const rolls = ["weapon_spread", "weapon_laser", "shield", "bomb", "heal"] as const;
  const kind = rolls[Math.floor(Math.random() * rolls.length)];
  state.powerups.push({
    id: state.nextEntityId++,
    pos: { ...pos },
    kind,
    radius: 15,
    life: 18.0, // disappears after 18s
    angle: rand(0, TAU),
  });
}

function spawnHazard(state: GameState) {
  if (state.hazards.length >= 2) return;
  const isBlackHole = Math.random() > 0.5;
  const pad = 100;

  if (isBlackHole) {
    state.hazards.push({
      id: state.nextEntityId++,
      kind: "black_hole",
      pos: { x: rand(pad, state.width - pad), y: rand(pad, state.height - pad) },
      radius: 40,
      hp: 25,
      maxHp: 25,
      angle: rand(0, TAU),
      rotSpeed: 1.5,
      energy: 0,
    });
  } else {
    const pos1 = { x: rand(pad, state.width - pad), y: rand(pad, state.height - pad) };
    const angle = rand(0, TAU);
    const length = rand(220, 380);
    const pos2 = { x: pos1.x + Math.cos(angle) * length, y: pos1.y + Math.sin(angle) * length };
    state.hazards.push({
      id: state.nextEntityId++,
      kind: "laser_barrier",
      pos: pos1,
      pos2,
      radius: 20,
      hp: 30,
      maxHp: 30,
      angle,
      rotSpeed: rand(0.5, 1.2) * (Math.random() > 0.5 ? 1 : -1),
      energy: 0,
    });
  }
}

// --- DRAWING FUNCTIONS ---

function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, time: number, theme: typeof THEMES[0]) {
  ctx.save();
  ctx.translate(player.pos.x, player.pos.y);

  // Orbital Shield Ring
  if (player.hasShield) {
    ctx.save();
    ctx.rotate(time * 3);
    ctx.shadowColor = "#00ffcc";
    ctx.shadowBlur = 20;
    ctx.strokeStyle = "#00ffcc";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 14, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  ctx.rotate(player.angle);

  const flicker = player.invuln > 0 ? 0.4 + 0.6 * Math.sin(time * 35) : 1;
  const glow = 25 + Math.sin(time * 10) * 5;

  ctx.shadowColor = theme.player;
  ctx.shadowBlur = glow;
  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.player;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.15 * flicker})`;
  ctx.globalAlpha = flicker;

  // Player body (sleek fighter ship)
  ctx.beginPath();
  ctx.moveTo(player.radius + 10, 0);
  ctx.lineTo(-10, player.radius * 0.85);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, -player.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ship Core
  ctx.shadowBlur = 15;
  ctx.fillStyle = theme.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, TAU);
  ctx.fill();

  // Thruster fire
  if (player.vel.x !== 0 || player.vel.y !== 0) {
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#ff0077";
    ctx.strokeStyle = `rgba(255, 0, 119, ${0.8 * flicker})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-22 - Math.random() * 10, 0);
    ctx.lineTo(-10, 4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number) {
  ctx.save();
  ctx.translate(enemy.pos.x, enemy.pos.y);
  ctx.rotate(enemy.angle + enemy.phase * 0.1);

  const pulse = 0.8 + Math.sin(time * 6 + enemy.phase) * 0.2;
  const healthMix = enemy.hp / enemy.maxHp;
  const isStealth = enemy.isStealth ?? false;

  if (isStealth) {
    ctx.globalAlpha = 0.25;
    ctx.shadowBlur = 5;
  } else {
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = enemy.kind === "boss" ? 40 : 20;
  }

  ctx.shadowColor = enemy.color;
  ctx.lineWidth = enemy.kind === "boss" || enemy.kind === "tank" ? 3.5 : 2.5;
  ctx.strokeStyle = enemy.color;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.08 * pulse})`;

  if (enemy.kind === "drifter") {
    polygonPath(ctx, 3, enemy.radius, Math.PI / 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-enemy.radius * 0.2, 0);
    ctx.lineTo(enemy.radius * 0.5, 0);
    ctx.stroke();
  } else if (enemy.kind === "splitter") {
    polygonPath(ctx, 6, enemy.radius, Math.PI / 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.3 + 0.3 * healthMix})`;
    ctx.beginPath();
    ctx.moveTo(-enemy.radius * 0.5, -enemy.radius * 0.3);
    ctx.lineTo(enemy.radius * 0.5, enemy.radius * 0.3);
    ctx.moveTo(-enemy.radius * 0.5, enemy.radius * 0.3);
    ctx.lineTo(enemy.radius * 0.5, -enemy.radius * 0.3);
    ctx.stroke();
  } else if (enemy.kind === "spinner") {
    starPath(ctx, 6, enemy.radius, enemy.radius * 0.5, time * 2.5 + enemy.phase);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.4, 0, TAU);
    ctx.stroke();
  } else if (enemy.kind === "shooter") {
    polygonPath(ctx, 4, enemy.radius, Math.PI / 4 + time * 0.2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.4, 0, TAU);
    ctx.stroke();
    // Gun muzzle
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(enemy.radius * 1.2, 0);
    ctx.stroke();
  } else if (enemy.kind === "tank") {
    polygonPath(ctx, 8, enemy.radius, Math.PI / 8 + time * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.2 * healthMix})`;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.45, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === "serpent") {
    polygonPath(ctx, 5, enemy.radius, time * 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.3, 0, TAU);
    ctx.fill();
  } else if (enemy.kind === "dasher") {
    starPath(ctx, 4, enemy.radius, enemy.radius * 0.3, time * 3 + enemy.phase);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.5, 0, TAU);
    ctx.stroke();
  } else if (enemy.kind === "boss") {
    // Multi-layered menacing boss construct
    ctx.save();
    ctx.rotate(-time * 0.5);
    polygonPath(ctx, 12, enemy.radius);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(time * 0.8);
    starPath(ctx, 8, enemy.radius * 0.8, enemy.radius * 0.4);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + 0.4 * healthMix})`;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.35, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  // Core glow
  ctx.shadowBlur = 0;
  ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.3 * healthMix})`;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, enemy.radius * 0.15), 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawBullet(ctx: CanvasRenderingContext2D, bullet: Bullet) {
  ctx.save();
  ctx.translate(bullet.pos.x, bullet.pos.y);
  const glow = bullet.friendly ? 22 : 18;
  ctx.shadowColor = bullet.color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = bullet.color;
  ctx.globalAlpha = clamp(bullet.life / 1.0, 0.1, 1);

  if (bullet.piercing) {
    ctx.rotate(Math.atan2(bullet.vel.y, bullet.vel.x));
    ctx.beginPath();
    ctx.moveTo(bullet.radius * 2.5, 0);
    ctx.lineTo(-bullet.radius * 1.5, bullet.radius);
    ctx.lineTo(-bullet.radius * 0.8, 0);
    ctx.lineTo(-bullet.radius * 1.5, -bullet.radius);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, bullet.radius, 0, TAU);
    ctx.fill();
    // Motion streak
    ctx.globalAlpha *= 0.5;
    ctx.beginPath();
    ctx.moveTo(-bullet.vel.x * 0.02, -bullet.vel.y * 0.02);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = bullet.color;
    ctx.lineWidth = bullet.radius * 1.3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPowerup(ctx: CanvasRenderingContext2D, pow: Powerup, time: number) {
  ctx.save();
  ctx.translate(pow.pos.x, pow.pos.y);
  ctx.rotate(pow.angle + time * 1.5);

  const mix = 0.5 + 0.5 * Math.sin(time * 8);
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 20;

  // Capsule outline
  ctx.strokeStyle = pow.kind === "heal" ? "#ff00aa" : pow.kind === "bomb" ? "#ffcc00" : pow.kind === "shield" ? "#00ffcc" : "#67f8ff";
  ctx.lineWidth = 2.5;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + 0.1 * mix})`;
  polygonPath(ctx, 6, pow.radius);
  ctx.fill();
  ctx.stroke();

  // Icon / Letter inside
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 13px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.rotate(-(pow.angle + time * 1.5)); // keep text upright
  const letter = pow.kind === "weapon_spread" ? "S" : pow.kind === "weapon_laser" ? "L" : pow.kind === "shield" ? "B" : pow.kind === "bomb" ? "💥" : "♥";
  ctx.fillText(letter, 0, 1);

  ctx.restore();
}

function drawHazard(ctx: CanvasRenderingContext2D, haz: Hazard, time: number) {
  ctx.save();

  if (haz.kind === "black_hole") {
    ctx.translate(haz.pos.x, haz.pos.y);
    ctx.rotate(time * haz.rotSpeed);

    // Event Horizon ring
    ctx.shadowColor = "#9900ff";
    ctx.shadowBlur = 35 + Math.sin(time * 5) * 10;
    ctx.strokeStyle = "#cc66ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, haz.radius, 0, TAU);
    ctx.stroke();

    // Swirling dark matter waves
    ctx.fillStyle = "rgba(10, 0, 25, 0.85)";
    ctx.beginPath();
    ctx.arc(0, 0, haz.radius * 0.85, 0, TAU);
    ctx.fill();

    ctx.rotate(-time * 3);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.setLineDash([15, 15]);
    ctx.beginPath();
    ctx.arc(0, 0, haz.radius * 0.6, 0, TAU);
    ctx.stroke();

    // Accretion disk glow
    const disk = ctx.createRadialGradient(0, 0, haz.radius * 0.2, 0, 0, haz.radius * 1.5);
    disk.addColorStop(0, "rgba(0,0,0,1)");
    disk.addColorStop(0.6, "rgba(150, 0, 255, 0.4)");
    disk.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = disk;
    ctx.beginPath();
    ctx.arc(0, 0, haz.radius * 1.5, 0, TAU);
    ctx.fill();

  } else if (haz.kind === "laser_barrier" && haz.pos2) {
    // Two spinning anchor points with a blazing plasma beam
    const center = { x: (haz.pos.x + haz.pos2.x) / 2, y: (haz.pos.y + haz.pos2.y) / 2 };
    ctx.translate(center.x, center.y);
    ctx.rotate(haz.angle);

    const dist = len({ x: haz.pos2.x - haz.pos.x, y: haz.pos2.y - haz.pos.y }) / 2;

    // The laser beam
    ctx.shadowColor = "#ff0055";
    ctx.shadowBlur = 30 + Math.sin(time * 15) * 10;
    ctx.strokeStyle = "#ff0055";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-dist, 0);
    ctx.lineTo(dist, 0);
    ctx.stroke();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-dist, 0);
    ctx.lineTo(dist, 0);
    ctx.stroke();

    // Anchor nodes
    [-dist, dist].forEach((xPos) => {
      ctx.save();
      ctx.translate(xPos, 0);
      ctx.rotate(time * 4);
      ctx.fillStyle = "#220011";
      ctx.strokeStyle = "#ff0055";
      ctx.lineWidth = 3;
      polygonPath(ctx, 4, haz.radius);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
  }

  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, particle: Particle) {
  const alpha = clamp(particle.life / particle.ttl, 0, 1);
  ctx.save();
  ctx.translate(particle.pos.x, particle.pos.y);
  ctx.rotate(particle.spin);
  ctx.shadowColor = particle.color;
  ctx.shadowBlur = particle.glow;
  ctx.fillStyle = particle.color;
  ctx.globalAlpha = alpha;

  if (particle.kind === "ring") {
    ctx.lineWidth = Math.max(1, particle.radius * 0.4);
    ctx.strokeStyle = particle.color;
    ctx.beginPath();
    ctx.arc(0, 0, particle.radius * (0.6 + (1 - alpha) * 1.5), 0, TAU);
    ctx.stroke();
  } else if (particle.kind === "spark") {
    ctx.fillRect(-particle.radius, -particle.radius / 3, particle.radius * 2, particle.radius / 1.5);
  } else if (particle.kind === "lightning") {
    ctx.strokeStyle = particle.color;
    ctx.lineWidth = particle.radius;
    ctx.beginPath();
    ctx.moveTo(-particle.radius * 3, -particle.radius * 3);
    ctx.lineTo(particle.radius * 3, particle.radius * 3);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, particle.radius, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

function drawFloatText(ctx: CanvasRenderingContext2D, text: FloatText) {
  const alpha = clamp(text.life / text.ttl, 0, 1);
  const scale = 0.8 + 0.4 * Math.sin((1 - alpha) * Math.PI);
  ctx.save();
  ctx.translate(text.pos.x, text.pos.y);
  ctx.scale(scale, scale);
  ctx.shadowColor = text.color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = text.color;
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${text.size}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.text, 0, 0);
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, state: GameState, clock: number, theme: typeof THEMES[0]) {
  const { width, height } = state;

  ctx.fillStyle = theme.bgDark;
  ctx.fillRect(0, 0, width, height);

  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, theme.bgLight);
  background.addColorStop(0.5, theme.bgDark);
  background.addColorStop(1, theme.bgLight);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  // Core background pulsing aura
  const glow = ctx.createRadialGradient(
    state.player.pos.x + Math.sin(clock * 0.5) * 100,
    state.player.pos.y + Math.cos(clock * 0.4) * 80,
    0,
    state.player.pos.x,
    state.player.pos.y,
    Math.max(width, height) * 0.7
  );
  glow.addColorStop(0, theme.glow);
  glow.addColorStop(0.5, "rgba(0, 0, 0, 0.05)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Parallax Stars
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (const star of state.stars) {
    const speedX = Math.sin(clock * 0.08 + star.phase) * star.depth * 30;
    const speedY = Math.cos(clock * 0.07 + star.phase * 1.5) * star.depth * 25;
    const x = wrap(star.x * width + speedX, width);
    const y = wrap(star.y * height + speedY, height);
    const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(clock * 3.0 + star.phase));
    ctx.fillStyle = star.color;
    ctx.globalAlpha = twinkle * star.depth;
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, TAU);
    ctx.fill();

    // Hyperdrive motion trails on intense tiers
    if (state.phaseTier >= 4 && playerMotion(state.player.vel)) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - state.player.vel.x * 0.03 * star.depth, y - state.player.vel.y * 0.03 * star.depth);
      ctx.strokeStyle = star.color;
      ctx.lineWidth = star.size * 0.8;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Glowing Cyber Grid
  ctx.save();
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  const spacing = 75;
  const gridWobbleX = ((clock * 20) % spacing + spacing) % spacing;
  const gridWobbleY = ((clock * 15) % spacing + spacing) % spacing;
  for (let x = -spacing; x <= width + spacing; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x + gridWobbleX, 0);
    ctx.lineTo(x + gridWobbleX, height);
    ctx.stroke();
  }
  for (let y = -spacing; y <= height + spacing; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y + gridWobbleY);
    ctx.lineTo(width, y + gridWobbleY);
    ctx.stroke();
  }
  ctx.restore();

  // Dramatic Vignette
  ctx.save();
  const vignette = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.2, width / 2, height / 2, Math.max(width, height) * 0.8);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.82)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function playerMotion(vel: Vec2) {
  return len(vel) > 80;
}

function drawArena(ctx: CanvasRenderingContext2D, state: GameState, clock: number) {
  const { width, height } = state;
  const theme = getTheme(state.phaseTier);

  drawBackground(ctx, state, clock, theme);

  const shakeX = (Math.random() - 0.5) * state.screenShake;
  const shakeY = (Math.random() - 0.5) * state.screenShake;

  ctx.save();
  ctx.translate(shakeX, shakeY);
  ctx.globalCompositeOperation = "lighter";

  for (const hazard of state.hazards) drawHazard(ctx, hazard, clock);
  for (const powerup of state.powerups) drawPowerup(ctx, powerup, clock);
  for (const bullet of state.bullets) drawBullet(ctx, bullet);
  for (const bullet of state.enemyBullets) drawBullet(ctx, bullet);
  for (const enemy of state.enemies) drawEnemy(ctx, enemy, clock);
  for (const particle of state.particles) drawParticle(ctx, particle);
  for (const text of state.texts) drawFloatText(ctx, text);
  drawPlayer(ctx, state.player, clock, theme);

  ctx.restore();

  if (state.flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(255, 255, 255, ${state.flash * 0.2})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<GameState>(createGameState(1280, 720, 0, false));
  const inputRef = useRef<InputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    bomb: false,
    pointerActive: false,
    pointerX: 0,
    pointerY: 0,
    moveX: 0,
    moveY: 0,
  });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerRef = useRef<number | null>(null);
  const joyOriginRef = useRef({ x: 0, y: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const bestScoreRef = useRef(0);
  const [hud, setHud] = useState({
    score: 0,
    bestScore: 0,
    combo: 0,
    multiplier: 1,
    lives: 3,
    bombs: 2,
    wave: 1,
    phaseTier: 1,
    weapon: "default" as WeaponKind,
    started: false,
    paused: false,
    gameOver: false,
    hasBoss: false,
    bossHp: 0,
    bossMaxHp: 1,
  });
  const [audioMuted, setAudioMuted] = useState(false);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => { /* repli : reste dans la page */ });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const startJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    event.preventDefault();
    joyPointerRef.current = event.pointerId;
    joyOriginRef.current = { x: event.clientX, y: event.clientY };
    const base = joyBaseRef.current;
    if (base) {
      base.style.left = `${event.clientX}px`;
      base.style.top = `${event.clientY}px`;
      base.style.opacity = "1";
    }
    if (joyKnobRef.current) joyKnobRef.current.style.transform = "translate(-50%, -50%)";
    inputRef.current.moveX = 0;
    inputRef.current.moveY = 0;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // le pointeur peut avoir deja ete relache
    }
  };

  const moveJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerRef.current !== event.pointerId) return;
    event.preventDefault();
    const dx = event.clientX - joyOriginRef.current.x;
    const dy = event.clientY - joyOriginRef.current.y;
    const max = 44;
    const dist = Math.hypot(dx, dy);
    const ratio = Math.min(1, dist / max);
    const nx = dist > 0 ? (dx / dist) * ratio : 0;
    const ny = dist > 0 ? (dy / dist) * ratio : 0;
    inputRef.current.moveX = nx;
    inputRef.current.moveY = ny;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(calc(-50% + ${nx * max}px), calc(-50% + ${ny * max}px))`;
    }
  };

  const endJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerRef.current !== event.pointerId) return;
    joyPointerRef.current = null;
    inputRef.current.moveX = 0;
    inputRef.current.moveY = 0;
    if (joyBaseRef.current) joyBaseRef.current.style.opacity = "0";
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore
    }
  };

  function beginRun() {
    if (window.matchMedia("(pointer: coarse), (hover: none)").matches && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => { /* repli : reste dans la page */ });
    }
    sounds.startMusic();
    const current = gameRef.current;
    gameRef.current = createGameState(current.width, current.height, bestScoreRef.current, true);
    inputRef.current.fire = false;
    inputRef.current.bomb = false;
    inputRef.current.moveX = 0;
    inputRef.current.moveY = 0;
    gameRef.current.aim = { x: 1, y: 0 };
    setHud({
      score: 0,
      bestScore: bestScoreRef.current,
      combo: 0,
      multiplier: 1,
      lives: 3,
      bombs: 2,
      wave: 1,
      phaseTier: 1,
      weapon: "default",
      started: true,
      paused: false,
      gameOver: false,
      hasBoss: false,
      bossHp: 0,
      bossMaxHp: 1,
    });
  }

  function togglePause() {
    const state = gameRef.current;
    if (!state.started || state.gameOver) return;
    state.paused = !state.paused;
    if (state.paused) sounds.stopMusic();
    else sounds.startMusic();
    setHud((prev) => ({ ...prev, paused: state.paused }));
  }

  function triggerSmartBomb() {
    const state = gameRef.current;
    const player = state.player;
    if (!state.started || state.paused || state.gameOver || player.bombs <= 0) return;

    player.bombs -= 1;
    state.flash = 1.0;
    state.screenShake = 40;
    sounds.playBomb();

    // Evaporate all enemy bullets
    state.enemyBullets = [];

    // Deal devastating damage to all enemies
    for (const enemy of state.enemies) {
      enemy.hp -= 20;
      spawnBurst(state, enemy.pos.x, enemy.pos.y, enemy.color, 15, enemy.radius);
      spawnLightning(state, player.pos, enemy.pos, "#ffcc00");
    }
    spawnText(state, player.pos.x, player.pos.y - 20, "💥 ONDE DE CHOC !", "#ffcc00", 22);
  }

  function toggleAudioMute() {
    const muted = sounds.toggleMute();
    setAudioMuted(muted);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const loadBestScore = () => {
      try {
        const raw = window.localStorage.getItem("distorsion-neon-best-score");
        const stored = raw ? Number(raw) : 0;
        if (Number.isFinite(stored) && stored > 0) {
          bestScoreRef.current = stored;
        }
      } catch {
        bestScoreRef.current = 0;
      }
    };

    loadBestScore();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const state = gameRef.current;
      state.width = width;
      state.height = height;
      state.bestScore = Math.max(state.bestScore, bestScoreRef.current);

      wrapPosition(state.player.pos, width, height);
      for (const item of state.bullets) wrapPosition(item.pos, width, height);
      for (const item of state.enemyBullets) wrapPosition(item.pos, width, height);
      for (const item of state.enemies) wrapPosition(item.pos, width, height);

      if (!state.started) {
        state.player.pos = { x: width / 2, y: height / 2 };
      }

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const spawnSerpentBody = (head: Enemy) => {
      const state = gameRef.current;
      const count = 5;
      for (let i = 1; i <= count; i++) {
        const seg = createEnemy(
          state,
          "serpent",
          {
            x: head.pos.x - Math.cos(head.angle) * i * 28,
            y: head.pos.y - Math.sin(head.angle) * i * 28,
          },
          head.id
        );
        seg.radius = 16;
        seg.hp = 2;
        seg.maxHp = 2;
        state.enemies.push(seg);
      }
    };

    const spawnEnemyWave = () => {
      const state = gameRef.current;
      // Spawn boss every 4 waves
      if (state.wave % 4 === 0 && !state.enemies.some((e) => e.kind === "boss")) {
        sounds.playBossAlert();
        spawnText(state, state.width / 2, state.height / 3, "⚠️ VAGUE BOSSE !", "#ff0055", 36);
        state.enemies.push(createEnemy(state, "boss", { x: state.width / 2, y: -100 }));
      } else {
        const newEnemy = createEnemy(state);
        state.enemies.push(newEnemy);
        if (newEnemy.kind === "serpent") {
          spawnSerpentBody(newEnemy);
        }
      }

      // Occasionally spawn hazard
      if (Math.random() > 0.85) {
        spawnHazard(state);
      }
    };

    const awardKill = (source: Vec2, enemyKind: EnemyKind, enemyColor: string, enemyRadius: number) => {
      const state = gameRef.current;
      const before = state.multiplier;
      const scoreGain = Math.round(enemyRadius * 10 * before * (1 + state.wave * 0.1));
      state.score += scoreGain;
      state.combo = state.combo > 0 ? state.combo + 1 : 1;
      state.comboTimer = 1.6; // generous combo timer
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.multiplier = 1 + Math.min(19, Math.floor((state.combo - 1) / 4));
      state.backgroundPulse = clamp(state.backgroundPulse + 0.2, 0, 1);
      state.screenShake = clamp(state.screenShake + enemyRadius * 0.6, 0, 30);
      state.flash = clamp(state.flash + 0.05, 0, 1);

      sounds.playExplosion(enemyRadius);

      spawnText(state, source.x, source.y - 10, `+${scoreGain}`, enemyColor, 18);
      if (state.multiplier > before) {
        spawnText(state, source.x, source.y + 12, `x${state.multiplier} SUPER COMBOS !`, "#67f8ff", 22);
      }

      // Chance to spawn powerup
      if (enemyKind === "boss" || enemyKind === "tank" || Math.random() > 0.92) {
        spawnPowerup(state, source);
      }
    };

    const spawnSplitChildren = (enemy: Enemy) => {
      const state = gameRef.current;
      for (let i = 0; i < 2; i += 1) {
        const angle = (i / 2) * TAU + rand(-0.3, 0.3);
        state.enemies.push({
          id: state.nextEntityId++,
          pos: { x: enemy.pos.x + Math.cos(angle) * 10, y: enemy.pos.y + Math.sin(angle) * 10 },
          vel: { x: Math.cos(angle) * rand(90, 150), y: Math.sin(angle) * rand(90, 150) },
          radius: 12,
          hp: 1,
          maxHp: 1,
          kind: "drifter",
          angle,
          fire: 0,
          phase: rand(0, TAU),
          value: 60,
          color: enemy.color,
        });
      }
    };

    const damagePlayer = (source: Vec2) => {
      const state = gameRef.current;
      const player = state.player;
      if (player.invuln > 0 || state.gameOver) return;

      if (player.hasShield) {
        player.hasShield = false;
        player.invuln = 1.5;
        sounds.playExplosion(50);
        spawnBurst(state, player.pos.x, player.pos.y, "#00ffcc", 25, 20);
        spawnText(state, player.pos.x, player.pos.y - 15, "🛡️ BOUCLIER BRISÉ !", "#00ffcc", 20);
        return;
      }

      player.lives -= 1;
      player.invuln = 1.5;
      player.weapon = "default"; // lose weapon upgrade on hit
      player.vel.x += rand(-220, 220);
      player.vel.y += rand(-220, 220);
      state.combo = 0;
      state.comboTimer = 0;
      state.multiplier = 1;
      state.spawnMeter = Math.max(0, state.spawnMeter - 0.4);
      state.screenShake = 35;
      state.flash = 0.4;
      state.backgroundPulse = 0.6;

      sounds.playPlayerHit();

      const impact = torusVector(source, player.pos, state.width, state.height);
      const push = normalize(impact);
      player.pos.x += push.x * 25;
      player.pos.y += push.y * 25;
      wrapPosition(player.pos, state.width, state.height);

      spawnBurst(state, source.x, source.y, "#ff3300", 25, 15);
      spawnText(state, source.x, source.y - 15, "-1 VIE", "#ff3300", 22);

      if (player.lives <= 0) {
        state.gameOver = true;
        sounds.stopMusic();
        bestScoreRef.current = Math.max(bestScoreRef.current, state.score);
        state.bestScore = bestScoreRef.current;
        try {
          window.localStorage.setItem("distorsion-neon-best-score", String(bestScoreRef.current));
        } catch {
          // Ignore
        }
      }
    };

    const loop = (now: number) => {
      const state = gameRef.current;
      const previous = (loop as typeof loop & { last?: number }).last ?? now;
      const dt = Math.min((now - previous) / 1000, 0.033);
      (loop as typeof loop & { last?: number }).last = now;
      const clock = now / 1000;

      if (state.started && !state.paused && !state.gameOver) {
        state.time += dt;

        // Progressive evolution of waves and visual theme
        const prevWave = state.wave;
        state.wave = 1 + Math.floor(state.time / 20);
        state.phaseTier = Math.max(1, Math.min(5, Math.ceil(state.wave / 3)));
        sounds.setPhase(state.wave);

        if (state.wave > prevWave) {
          spawnText(state, state.width / 2, state.height / 4, `VAGUE ${state.wave}`, "#ffffff", 32);
          if (state.phaseTier > Math.ceil(prevWave / 3)) {
            spawnText(state, state.width / 2, state.height / 3 + 40, `🌌 ÉVOLUTION GRAPHIQUE : ${getTheme(state.phaseTier).name.toUpperCase()}`, "#00ffcc", 28);
          }
        }

        const input = inputRef.current;
        const player = state.player;

        // Trigger bomb input
        if (input.bomb) {
          triggerSmartBomb();
          input.bomb = false;
        }

        const move = {
          x: (input.right ? 1 : 0) - (input.left ? 1 : 0),
          y: (input.down ? 1 : 0) - (input.up ? 1 : 0),
        };
        if (Math.hypot(input.moveX, input.moveY) > 0.12) {
          move.x = input.moveX;
          move.y = input.moveY;
        }
        const moveLength = len(move);
        if (moveLength > 0) {
          const direction = normalize(move);
          const accel = player.weapon === "spread" ? 1600 : 1450; // slight speed bonus
          player.vel.x += direction.x * accel * dt;
          player.vel.y += direction.y * accel * dt;
        }

        const drag = Math.pow(0.0007, dt);
        player.vel.x *= drag;
        player.vel.y *= drag;

        const maxSpeed = player.weapon === "spread" ? 380 : 350;
        const speed = len(player.vel);
        if (speed > maxSpeed) {
          const capped = normalize(player.vel);
          player.vel.x = capped.x * maxSpeed;
          player.vel.y = capped.y * maxSpeed;
        }

        player.pos.x += player.vel.x * dt;
        player.pos.y += player.vel.y * dt;
        wrapPosition(player.pos, state.width, state.height);

        if (input.pointerActive) {
          const pointer = { x: input.pointerX, y: input.pointerY };
          state.aim = normalize(torusVector(player.pos, pointer, state.width, state.height));
        } else if (moveLength > 0.1) {
          state.aim = normalize(move);
        }

        player.angle = Math.atan2(state.aim.y, state.aim.x);

        // Weapon timer
        if (player.weapon !== "default") {
          player.weaponTimer -= dt;
          if (player.weaponTimer <= 0) {
            player.weapon = "default";
            spawnText(state, player.pos.x, player.pos.y - 15, "ARME ÉPUISÉE", "#ff8e3c", 16);
          }
        }

        // Shooting mechanics
        player.cooldown -= dt;
        if (input.fire && player.cooldown <= 0) {
          const muzzle = normalize(state.aim);
          const theme = getTheme(state.phaseTier);

          if (player.weapon === "laser") {
            // High speed piercing laser bolts
            sounds.playShoot("laser");
            const bulletSpeed = 1200;
            state.bullets.push({
              pos: { x: player.pos.x + muzzle.x * 20, y: player.pos.y + muzzle.y * 20 },
              vel: { x: muzzle.x * bulletSpeed + player.vel.x * 0.1, y: muzzle.y * bulletSpeed + player.vel.y * 0.1 },
              radius: 6,
              life: 1.2,
              damage: 2.5,
              color: "#00e6ff",
              friendly: true,
              piercing: true,
            });
            player.cooldown = 0.14;
          } else if (player.weapon === "spread") {
            // Triple spread shot
            sounds.playShoot("spread");
            const bulletSpeed = 900;
            const spreadAngles = [-0.18, 0, 0.18];
            spreadAngles.forEach((ang) => {
              const rotated = {
                x: muzzle.x * Math.cos(ang) - muzzle.y * Math.sin(ang),
                y: muzzle.x * Math.sin(ang) + muzzle.y * Math.cos(ang),
              };
              state.bullets.push({
                pos: { x: player.pos.x + rotated.x * 18, y: player.pos.y + rotated.y * 18 },
                vel: { x: rotated.x * bulletSpeed + player.vel.x * 0.12, y: rotated.y * bulletSpeed + player.vel.y * 0.12 },
                radius: 4,
                life: 1.0,
                damage: 1,
                color: "#ffcc00",
                friendly: true,
              });
            });
            player.cooldown = 0.15;
          } else {
            // Default twin-stick plasma rapid fire
            sounds.playShoot("default");
            const bulletSpeed = 920;
            state.bullets.push({
              pos: { x: player.pos.x + muzzle.x * 18, y: player.pos.y + muzzle.y * 18 },
              vel: { x: muzzle.x * bulletSpeed + player.vel.x * 0.12, y: muzzle.y * bulletSpeed + player.vel.y * 0.12 },
              radius: 3.5,
              life: 1.15,
              damage: 1,
              color: theme.bullet,
              friendly: true,
            });
            player.cooldown = 0.10;
          }

          state.backgroundPulse = clamp(state.backgroundPulse + 0.04, 0, 1);
          spawnBurst(state, player.pos.x + muzzle.x * 18, player.pos.y + muzzle.y * 18, "#ffffff", 2, 4);
        }

        // Enemy spawn rate scales with progression
        state.spawnMeter += dt * (0.55 + state.wave * 0.08 + state.score / 15000);
        while (state.spawnMeter >= 1) {
          state.spawnMeter -= 1;
          spawnEnemyWave();
        }

        // Update hazards
        for (const haz of state.hazards) {
          if (haz.kind === "laser_barrier" && haz.pos2) {
            haz.angle += haz.rotSpeed * dt;
            const center = { x: (haz.pos.x + haz.pos2.x) / 2, y: (haz.pos.y + haz.pos2.y) / 2 };
            const dist = len({ x: haz.pos2.x - haz.pos.x, y: haz.pos2.y - haz.pos.y }) / 2;
            haz.pos = { x: center.x - Math.cos(haz.angle) * dist, y: center.y - Math.sin(haz.angle) * dist };
            haz.pos2 = { x: center.x + Math.cos(haz.angle) * dist, y: center.y + Math.sin(haz.angle) * dist };
          }
        }

        // Apply black hole gravity pull
        for (const haz of state.hazards) {
          if (haz.kind === "black_hole") {
            // Pull player slightly
            const pullPlayer = torusVector(player.pos, haz.pos, state.width, state.height);
            const distPlayer = len(pullPlayer);
            if (distPlayer < 400 && distPlayer > haz.radius * 0.5) {
              const dirP = normalize(pullPlayer);
              const forceP = (1 - distPlayer / 400) * 120;
              player.vel.x += dirP.x * forceP * dt;
              player.vel.y += dirP.y * forceP * dt;
            }

            // Pull enemies slightly
            for (const e of state.enemies) {
              const pullE = torusVector(e.pos, haz.pos, state.width, state.height);
              const distE = len(pullE);
              if (distE < 350 && distE > haz.radius * 0.5) {
                const dirE = normalize(pullE);
                const forceE = (1 - distE / 350) * 100;
                e.vel.x += dirE.x * forceE * dt;
                e.vel.y += dirE.y * forceE * dt;
              }
            }

            // Suck in bullets
            for (const b of [...state.bullets, ...state.enemyBullets]) {
              const pullB = torusVector(b.pos, haz.pos, state.width, state.height);
              const distB = len(pullB);
              if (distB < 250) {
                const dirB = normalize(pullB);
                b.vel.x += dirB.x * 1200 * dt;
                b.vel.y += dirB.y * 1200 * dt;
                if (distB < haz.radius * 0.8) {
                  b.life = 0;
                  haz.energy += 1;
                  if (haz.energy >= 40) {
                    // Overload explosion !
                    haz.energy = 0;
                    haz.hp = 0;
                    sounds.playBomb();
                    spawnBurst(state, haz.pos.x, haz.pos.y, "#9900ff", 40, 50);
                    spawnText(state, haz.pos.x, haz.pos.y, "⚛️ OVERLOAD !", "#cc66ff", 28);
                  }
                }
              }
            }
          }
        }

        for (const bullet of state.bullets) {
          bullet.pos.x += bullet.vel.x * dt;
          bullet.pos.y += bullet.vel.y * dt;
          bullet.life -= dt;
          wrapPosition(bullet.pos, state.width, state.height);
        }

        for (const bullet of state.enemyBullets) {
          bullet.pos.x += bullet.vel.x * dt;
          bullet.pos.y += bullet.vel.y * dt;
          bullet.life -= dt;
          wrapPosition(bullet.pos, state.width, state.height);
        }

        // Powerups collection
        state.powerups = state.powerups.filter((pow) => {
          pow.life -= dt;
          const delta = torusVector(pow.pos, player.pos, state.width, state.height);
          if (len(delta) < pow.radius + player.radius) {
            sounds.playPowerup();
            state.flash = clamp(state.flash + 0.1, 0, 1);
            if (pow.kind === "weapon_spread") {
              player.weapon = "spread";
              player.weaponTimer = 22;
              spawnText(state, player.pos.x, player.pos.y - 15, "⚡ ARME ÉVENTAIL !", "#ffcc00", 20);
            } else if (pow.kind === "weapon_laser") {
              player.weapon = "laser";
              player.weaponTimer = 22;
              spawnText(state, player.pos.x, player.pos.y - 15, "⚡ RAYON PLASMA !", "#00e6ff", 20);
            } else if (pow.kind === "shield") {
              player.hasShield = true;
              spawnText(state, player.pos.x, player.pos.y - 15, "🛡️ BOUCLIER ACTIF !", "#00ffcc", 20);
            } else if (pow.kind === "bomb") {
              player.bombs += 1;
              spawnText(state, player.pos.x, player.pos.y - 15, "💥 +1 BOMBE !", "#ffea00", 20);
            } else if (pow.kind === "heal") {
              player.lives += 1;
              spawnText(state, player.pos.x, player.pos.y - 15, "♥ +1 VIE !", "#ff00aa", 20);
            }
            return false;
          }
          return pow.life > 0;
        });

        // Enemies update & AI
        for (const enemy of state.enemies) {
          enemy.fire -= dt;
          enemy.phase += dt;

          const toPlayer = torusVector(enemy.pos, player.pos, state.width, state.height);
          const dist = len(toPlayer) || 1;
          const direction = normalize(toPlayer);
          const tangent = { x: -direction.y, y: direction.x };
          const difficulty = 1 + state.time / 28 + state.score / 8000;
          const chase = 65 + difficulty * 15;

          if (enemy.kind === "drifter") {
            enemy.vel.x += direction.x * chase * dt;
            enemy.vel.y += direction.y * chase * dt;
          } else if (enemy.kind === "splitter") {
            enemy.vel.x += direction.x * (chase * 1.3) * dt + Math.cos(state.time * 5 + enemy.phase) * 15 * dt;
            enemy.vel.y += direction.y * (chase * 1.3) * dt + Math.sin(state.time * 5 + enemy.phase) * 15 * dt;
          } else if (enemy.kind === "spinner") {
            const orbit = 170 + Math.sin(state.time * 2.5 + enemy.phase) * 45;
            const target = {
              x: player.pos.x + direction.x * orbit + tangent.x * Math.sin(state.time * 3 + enemy.phase) * 60,
              y: player.pos.y + direction.y * orbit + tangent.y * Math.sin(state.time * 3 + enemy.phase) * 60,
            };
            const toOrbit = torusVector(enemy.pos, target, state.width, state.height);
            const orbitDir = normalize(toOrbit);
            enemy.vel.x += orbitDir.x * (chase * 1.25) * dt;
            enemy.vel.y += orbitDir.y * (chase * 1.25) * dt;
          } else if (enemy.kind === "shooter") {
            const desired = 260 + Math.sin(state.time * 2 + enemy.phase) * 50;
            const delta = dist - desired;
            enemy.vel.x += direction.x * delta * 0.95 * dt;
            enemy.vel.y += direction.y * delta * 0.95 * dt;
            if (enemy.fire <= 0 && dist < 600) {
              const shot = normalize(toPlayer);
              state.enemyBullets.push({
                pos: { x: enemy.pos.x + shot.x * (enemy.radius + 4), y: enemy.pos.y + shot.y * (enemy.radius + 4) },
                vel: { x: shot.x * 500 + enemy.vel.x * 0.2, y: shot.y * 500 + enemy.vel.y * 0.2 },
                radius: 3.8,
                life: 1.8,
                damage: 1,
                color: "#ff3300",
                friendly: false,
              });
              enemy.fire = rand(0.8, 1.4);
              spawnBurst(state, enemy.pos.x, enemy.pos.y, "#ff3300", 5, 5);
            }
          } else if (enemy.kind === "tank") {
            enemy.vel.x += direction.x * (chase * 0.75) * dt;
            enemy.vel.y += direction.y * (chase * 0.75) * dt;
          } else if (enemy.kind === "serpent") {
            if (enemy.parentSegmentId) {
              // Follow parent segment
              const parent = state.enemies.find((e) => e.id === enemy.parentSegmentId);
              if (parent) {
                const toParent = torusVector(enemy.pos, parent.pos, state.width, state.height);
                const pDist = len(toParent);
                if (pDist > 25) {
                  const pDir = normalize(toParent);
                  enemy.vel.x += pDir.x * 350 * dt;
                  enemy.vel.y += pDir.y * 350 * dt;
                }
              } else {
                // If parent destroyed, become independent head
                enemy.parentSegmentId = undefined;
              }
            } else {
              // Independent slithering head
              enemy.vel.x += direction.x * (chase * 1.2) * dt + Math.sin(state.time * 4 + enemy.phase) * tangent.x * 120 * dt;
              enemy.vel.y += direction.y * (chase * 1.2) * dt + Math.sin(state.time * 4 + enemy.phase) * tangent.y * 120 * dt;
            }
          } else if (enemy.kind === "dasher") {
            // Stealth mode or Dash
            enemy.dashTimer = (enemy.dashTimer ?? 2) - dt;
            if (enemy.dashTimer <= 0) {
              // Perform lightning dash at player
              const dashDir = normalize(toPlayer);
              enemy.vel.x = dashDir.x * 650;
              enemy.vel.y = dashDir.y * 650;
              enemy.dashTimer = rand(3.0, 5.0);
              enemy.isStealth = false;
              spawnBurst(state, enemy.pos.x, enemy.pos.y, "#ffffff", 8, 10);
            } else if (enemy.dashTimer > 1.0) {
              enemy.isStealth = true;
              enemy.vel.x += direction.x * (chase * 0.5) * dt;
              enemy.vel.y += direction.y * (chase * 0.5) * dt;
            } else {
              // Getting ready to dash
              enemy.isStealth = false;
              enemy.vel.x *= Math.pow(0.5, dt);
              enemy.vel.y *= Math.pow(0.5, dt);
            }
          } else if (enemy.kind === "boss") {
            // Menacing Boss AI
            // Moves majestically horizontally or toward player
            enemy.vel.x += direction.x * (chase * 0.45) * dt;
            enemy.vel.y += direction.y * (chase * 0.45) * dt;

            if (enemy.fire <= 0) {
              // Perform special nova attack or summon drifters
              sounds.playShoot("laser");
              const rays = 12;
              for (let r = 0; r < rays; r++) {
                const ang = (r / rays) * TAU + enemy.phase;
                state.enemyBullets.push({
                  pos: { x: enemy.pos.x + Math.cos(ang) * 45, y: enemy.pos.y + Math.sin(ang) * 45 },
                  vel: { x: Math.cos(ang) * 420, y: Math.sin(ang) * 420 },
                  radius: 5,
                  life: 2.5,
                  damage: 1,
                  color: "#ff0055",
                  friendly: false,
                });
              }
              enemy.fire = 2.4;
              spawnBurst(state, enemy.pos.x, enemy.pos.y, "#ff0055", 15, 40);
            }
          }

          enemy.vel.x += tangent.x * Math.sin(state.time * 2.5 + enemy.phase) * 10 * dt;
          enemy.vel.y += tangent.y * Math.sin(state.time * 2.5 + enemy.phase) * 10 * dt;

          const speedCap =
            enemy.kind === "boss" ? 110 :
            enemy.kind === "tank" ? 95 :
            enemy.kind === "dasher" ? 700 :
            enemy.kind === "serpent" ? 210 :
            enemy.kind === "spinner" ? 160 : 180;

          const damping = Math.pow(enemy.kind === "dasher" ? 0.97 : enemy.kind === "tank" ? 0.992 : 0.985, dt * 60);
          enemy.vel.x *= damping;
          enemy.vel.y *= damping;

          const enemySpeed = len(enemy.vel);
          if (enemySpeed > speedCap) {
            const capped = normalize(enemy.vel);
            enemy.vel.x = capped.x * speedCap;
            enemy.vel.y = capped.y * speedCap;
          }

          enemy.pos.x += enemy.vel.x * dt;
          enemy.pos.y += enemy.vel.y * dt;
          wrapPosition(enemy.pos, state.width, state.height);
          enemy.angle = Math.atan2(enemy.vel.y, enemy.vel.x) || enemy.angle;
        }

        // Resolve bullets against hazards
        for (const haz of state.hazards) {
          for (const bullet of state.bullets) {
            if (bullet.life <= 0) continue;
            if (haz.kind === "black_hole") {
              const delta = torusVector(bullet.pos, haz.pos, state.width, state.height);
              if (len(delta) < haz.radius) {
                bullet.life = 0;
                haz.hp -= bullet.damage;
                spawnBurst(state, bullet.pos.x, bullet.pos.y, "#cc66ff", 4, 10);
              }
            } else if (haz.kind === "laser_barrier" && haz.pos2) {
              [-1, 1].forEach((sign) => {
                const nodePos = haz.pos2 ? (sign > 0 ? haz.pos2 : haz.pos) : haz.pos;
                const delta = torusVector(bullet.pos, nodePos, state.width, state.height);
                if (len(delta) < haz.radius + 4) {
                  if (!bullet.piercing) bullet.life = 0;
                  haz.hp -= bullet.damage;
                  spawnBurst(state, bullet.pos.x, bullet.pos.y, "#ff0055", 4, 10);
                }
              });
            }
          }

          // Player against hazards
          if (player.invuln <= 0) {
            if (haz.kind === "black_hole") {
              const delta = torusVector(player.pos, haz.pos, state.width, state.height);
              if (len(delta) < haz.radius) {
                damagePlayer(haz.pos);
              }
            } else if (haz.kind === "laser_barrier" && haz.pos2) {
              const pA = haz.pos;
              const pB = haz.pos2;
              const pP = player.pos;

              const vAB = { x: pB.x - pA.x, y: pB.y - pA.y };
              const vAP = { x: pP.x - pA.x, y: pP.y - pA.y };
              const abLenSq = vAB.x * vAB.x + vAB.y * vAB.y;
              let tParam = (vAP.x * vAB.x + vAP.y * vAB.y) / abLenSq;
              tParam = clamp(tParam, 0, 1);
              const proj = { x: pA.x + tParam * vAB.x, y: pA.y + tParam * vAB.y };

              const delta = torusVector(pP, proj, state.width, state.height);
              if (len(delta) < player.radius + 6) {
                damagePlayer(proj);
              }
            }
          }
        }

        // Clean up hazards
        state.hazards = state.hazards.filter((h) => {
          if (h.hp <= 0) {
            sounds.playExplosion(60);
            awardKill(h.pos, "tank", "#ffffff", 35);
            return false;
          }
          return true;
        });

        // Resolve Player bullets against Enemies
        for (const bullet of state.bullets) {
          if (bullet.life <= 0) continue;
          for (const enemy of state.enemies) {
            if (enemy.hp <= 0) continue;
            const delta = torusVector(bullet.pos, enemy.pos, state.width, state.height);
            const hitRadius = bullet.radius + enemy.radius;
            if (delta.x * delta.x + delta.y * delta.y <= hitRadius * hitRadius) {
              if (!bullet.piercing) bullet.life = 0;
              enemy.hp -= bullet.damage;
              enemy.vel.x += delta.x * 2.0;
              enemy.vel.y += delta.y * 2.0;
              sounds.playHit();
              spawnBurst(state, bullet.pos.x, bullet.pos.y, enemy.color, 4, 6);
              state.flash = clamp(state.flash + 0.02, 0, 1);
              break;
            }
          }
        }

        // Resolve Enemy bullets against Player
        for (const bullet of state.enemyBullets) {
          if (bullet.life <= 0) continue;
          const delta = torusVector(bullet.pos, player.pos, state.width, state.height);
          const hitRadius = bullet.radius + player.radius;
          if (delta.x * delta.x + delta.y * delta.y <= hitRadius * hitRadius) {
            bullet.life = 0;
            damagePlayer(bullet.pos);
          }
        }

        // Resolve Enemies against Player
        for (const enemy of state.enemies) {
          if (enemy.hp <= 0) continue;
          const delta = torusVector(enemy.pos, player.pos, state.width, state.height);
          const hitRadius = enemy.radius + player.radius * 0.88;
          if (player.invuln <= 0 && delta.x * delta.x + delta.y * delta.y <= hitRadius * hitRadius) {
            damagePlayer(enemy.pos);
            enemy.hp -= player.hasShield ? 10 : 3; // shield bash damages enemy
            spawnBurst(state, enemy.pos.x, enemy.pos.y, enemy.color, 12, enemy.radius);
          }
        }

        const aliveEnemies: Enemy[] = [];

        for (const enemy of state.enemies) {
          if (enemy.hp <= 0) {
            if (enemy.kind === "splitter") {
              spawnSplitChildren(enemy);
            }
            awardKill(enemy.pos, enemy.kind, enemy.color, enemy.radius);
          } else {
            aliveEnemies.push(enemy);
          }
        }
        state.enemies = aliveEnemies;

        state.bullets = state.bullets.filter((bullet) => bullet.life > 0);
        state.enemyBullets = state.enemyBullets.filter((bullet) => bullet.life > 0);
        state.particles = state.particles.filter((particle) => {
          particle.life -= dt;
          particle.pos.x += particle.vel.x * dt;
          particle.pos.y += particle.vel.y * dt;
          particle.vel.x *= 0.985;
          particle.vel.y *= 0.985;
          return particle.life > 0;
        });
        state.texts = state.texts.filter((text) => {
          text.life -= dt;
          text.pos.x += text.vel.x * dt;
          text.pos.y += text.vel.y * dt;
          text.vel.y += 100 * dt;
          return text.life > 0;
        });

        state.player.invuln = Math.max(0, state.player.invuln - dt);
        state.flash = Math.max(0, state.flash - dt * 1.3);
        state.screenShake = Math.max(0, state.screenShake - dt * 20);
        state.backgroundPulse = Math.max(0, state.backgroundPulse - dt * 0.4);
        state.comboTimer = Math.max(0, state.comboTimer - dt);

        if (state.comboTimer <= 0 && state.combo > 0) {
          state.combo = 0;
          state.multiplier = 1;
        }

        state.bestScore = Math.max(state.bestScore, state.score);
      }

      if (state.started && state.player.lives <= 0) {
        state.gameOver = true;
      }

      if (state.bestScore > bestScoreRef.current) {
        bestScoreRef.current = state.bestScore;
      }

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawArena(context, state, clock);

      const currentBoss = state.enemies.find((e) => e.kind === "boss");

      setHud({
        score: state.score,
        bestScore: bestScoreRef.current,
        combo: state.combo,
        multiplier: state.multiplier,
        lives: state.player.lives,
        bombs: state.player.bombs,
        wave: state.wave,
        phaseTier: state.phaseTier,
        weapon: state.player.weapon,
        started: state.started,
        paused: state.paused,
        gameOver: state.gameOver,
        hasBoss: !!currentBoss,
        bossHp: currentBoss ? currentBoss.hp : 0,
        bossMaxHp: currentBoss ? currentBoss.maxHp : 1,
      });

      (loop as typeof loop & { raf?: number }).raf = requestAnimationFrame(loop);
    };

    (loop as typeof loop & { last?: number }).last = performance.now();
    (loop as typeof loop & { raf?: number }).raf = requestAnimationFrame(loop);

    const onKeyDown = (event: KeyboardEvent) => {
      const state = gameRef.current;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Spacebar"].includes(event.key)) {
        event.preventDefault();
      }

      if (event.key === "Escape") {
        event.preventDefault();
        togglePause();
        return;
      }

      if (event.key.toLowerCase() === "r") {
        event.preventDefault();
        beginRun();
        return;
      }

      if (event.key.toLowerCase() === "b" || event.key === "Shift") {
        event.preventDefault();
        triggerSmartBomb();
        return;
      }

      if (!state.started || state.gameOver) {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          beginRun();
        }
      }

      if (event.key === "w" || event.key === "z" || event.key === "ArrowUp") inputRef.current.up = true;
      if (event.key === "s" || event.key === "ArrowDown") inputRef.current.down = true;
      if (event.key === "a" || event.key === "q" || event.key === "ArrowLeft") inputRef.current.left = true;
      if (event.key === "d" || event.key === "ArrowRight") inputRef.current.right = true;
      if (event.key === " " || event.key === "Spacebar") inputRef.current.fire = true;
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === "w" || event.key === "z" || event.key === "ArrowUp") inputRef.current.up = false;
      if (event.key === "s" || event.key === "ArrowDown") inputRef.current.down = false;
      if (event.key === "a" || event.key === "q" || event.key === "ArrowLeft") inputRef.current.left = false;
      if (event.key === "d" || event.key === "ArrowRight") inputRef.current.right = false;
      if (event.key === " " || event.key === "Spacebar") inputRef.current.fire = false;
    };

    const updatePointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      inputRef.current.pointerX = event.clientX - rect.left;
      inputRef.current.pointerY = event.clientY - rect.top;
      inputRef.current.pointerActive = true;
    };

    const onPointerDown = (event: PointerEvent) => {
      updatePointer(event);
      inputRef.current.fire = true;
      canvas.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event: PointerEvent) => {
      updatePointer(event);
    };

    const onPointerUp = (event: PointerEvent) => {
      inputRef.current.fire = false;
      inputRef.current.pointerActive = true;
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore
      }
    };

    const onPointerLeave = () => {
      inputRef.current.pointerActive = false;
      inputRef.current.fire = false;
    };

    const onVisibility = () => {
      if (document.hidden && gameRef.current.started && !gameRef.current.gameOver) {
        gameRef.current.paused = true;
        sounds.stopMusic();
        setHud((prev) => ({ ...prev, paused: true }));
      }
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      const raf = (loop as typeof loop & { raf?: number }).raf;
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const themeName = getTheme(hud.phaseTier).name.toUpperCase();
  const startMessage = hud.gameOver ? "PARTIE TERMINÉE" : hud.paused ? "JEU EN PAUSE" : "FRONT DE GUERRE SPATIAL";
  const subtitle = hud.gameOver
    ? "L'essaim a eu raison de vous. Lancez une nouvelle partie pour repousser vos limites et découvrir de nouveaux univers graphiques."
    : hud.paused
      ? "Appuyez sur Échap pour retourner au combat."
      : "Déplacement : ZQSD / WASD / Flèches. Visée : Souris. Tir : Clic / Espace. Bombe : B / Maj.";
  const touchSubtitle = hud.gameOver
    ? "L'essaim a eu raison de vous. Lancez une nouvelle partie pour repousser vos limites."
    : hud.paused
      ? "Touchez REPRENDRE LA PARTIE pour retourner au combat."
      : "Joystick à gauche pour bouger, visez et tirez au doigt à droite, bombe à l'écran.";
  const weaponLabel = hud.weapon === "spread" ? "ÉVENTAIL" : hud.weapon === "laser" ? "RAYON" : "STANDARD";

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#02040a] text-white">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Joystick tactile dans l'image (moitié gauche) */}
      <div
        className="touch-only absolute inset-y-0 left-0 w-1/2 touch-none"
        onPointerDown={startJoystick}
        onPointerMove={moveJoystick}
        onPointerUp={endJoystick}
        onPointerCancel={endJoystick}
        aria-label="Joystick de déplacement"
      >
        <div
          ref={joyBaseRef}
          className="pointer-events-none absolute h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan-300/45 bg-cyan-400/10 opacity-0 shadow-[0_0_24px_rgba(103,248,255,0.25)] backdrop-blur-sm transition-opacity duration-150"
        >
          <div
            ref={joyKnobRef}
            className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-100/70 bg-cyan-300/40 shadow-[0_0_18px_rgba(103,248,255,0.6)]"
          />
        </div>
      </div>

      {/* Persistent Top HUD */}
      <div
        className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-6"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))", paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <header className="flex flex-col gap-1.5 sm:gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-[0.55rem] uppercase tracking-[0.16em] text-cyan-200/70 sm:text-[0.65rem] sm:tracking-[0.4em]">
                GÉOMÉTRIE & SURVIE • PHASE {hud.phaseTier} ({themeName})
              </p>
              <h1 className="break-words text-base font-black uppercase leading-tight tracking-[0.08em] text-cyan-50 drop-shadow-[0_0_18px_rgba(103,248,255,0.5)] sm:text-3xl sm:tracking-[0.2em]">
                DISTORSION SPATIALE
              </h1>
            </div>

            <div className="shrink-0 text-right text-[0.6rem] font-bold uppercase tracking-[0.1em] text-cyan-100/80 sm:text-xs sm:tracking-[0.25em]">
              <p className="text-base font-black text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)] sm:text-xl">
                {hud.score.toLocaleString()} PTS
              </p>
              <p className="mt-0.5 text-[0.55rem] text-cyan-200/60 sm:text-xs">Meilleur : {hud.bestScore.toLocaleString()}</p>
            </div>
          </div>

          {/* Boss HP Bar */}
          {hud.hasBoss && (
            <div className="w-full self-center rounded-xl border border-rose-500/50 bg-black/60 p-2 text-center shadow-[0_0_20px_rgba(255,0,85,0.4)] sm:max-w-md">
              <p className="mb-1 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-rose-300 sm:text-[0.7rem] sm:tracking-[0.3em]">
                CONSTRUCTEUR BOSSE ({hud.bossHp} / {hud.bossMaxHp})
              </p>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-rose-500/30 bg-rose-950/50 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-600 to-pink-500 shadow-[0_0_12px_rgba(255,0,85,0.8)] transition-all duration-100"
                  style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </header>

        {/* Persistent Bottom Controls / HUD */}
        <footer className="pointer-events-none flex flex-col gap-2 text-[0.6rem] font-bold uppercase tracking-[0.08em] text-cyan-100/80 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:text-xs sm:tracking-[0.2em]">
          <div className="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-start sm:gap-2">
            <div className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-cyan-500/30 bg-black/50 px-3 py-2 shadow-[0_0_15px_rgba(103,248,255,0.15)] backdrop-blur-md sm:gap-3 sm:rounded-full sm:px-4 sm:py-2.5">
              <span className="text-rose-400">VIES : {hud.lives}</span>
              <span className="text-cyan-500">•</span>
              <span className="text-amber-400">BOMBES : {hud.bombs}</span>
              <span className="text-cyan-500">•</span>
              <span className="text-cyan-200">ARME : {weaponLabel}</span>
            </div>
            <p className="pl-1 text-[0.55rem] text-cyan-200/50 sm:pl-2 sm:text-[0.65rem]">Vague actuelle : {hud.wave}</p>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Action buttons for touch / interactive users */}
            {hud.started && !hud.gameOver && (
              <>
                <button
                  type="button"
                  onClick={triggerSmartBomb}
                  disabled={hud.bombs <= 0}
                  className="min-h-[44px] flex-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-2.5 text-[0.6rem] font-extrabold uppercase tracking-[0.12em] text-amber-200 shadow-[0_0_20px_rgba(255,204,0,0.25)] transition hover:bg-amber-400/25 active:scale-95 disabled:opacity-40 disabled:hover:bg-amber-400/15 sm:flex-none sm:px-4 sm:text-xs sm:tracking-[0.2em]"
                >
                  BOMBE
                </button>
                <button
                  type="button"
                  onClick={togglePause}
                  className="min-h-[44px] flex-1 rounded-full border border-fuchsia-400/30 bg-fuchsia-400/15 px-3 py-2.5 text-[0.6rem] font-extrabold uppercase tracking-[0.12em] text-fuchsia-200 transition hover:bg-fuchsia-400/25 active:scale-95 sm:flex-none sm:px-4 sm:text-xs sm:tracking-[0.2em]"
                >
                  {hud.paused ? "REPRENDRE" : "PAUSE"}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className="min-h-[44px] flex-1 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-2.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-cyan-100 transition hover:bg-cyan-500/25 active:scale-95 sm:flex-none sm:px-4 sm:text-xs sm:tracking-[0.15em]"
              aria-label={fullscreen ? "Quitter le plein écran" : "Passer en plein écran"}
            >
              {fullscreen ? "⤡ QUITTER" : "⛶ PLEIN ÉCRAN"}
            </button>

            <button
              type="button"
              onClick={toggleAudioMute}
              className="min-h-[44px] flex-1 rounded-full border border-slate-500/40 bg-slate-800/60 px-3 py-2.5 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-slate-200 transition hover:bg-slate-700/80 active:scale-95 sm:flex-none sm:px-4 sm:text-xs sm:tracking-[0.15em]"
            >
              {audioMuted ? "🔇 SON COUPÉ" : "🔊 SON ACTIF"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-cyan-500/30 bg-black/50 px-3 py-2 text-right shadow-[0_0_15px_rgba(103,248,255,0.15)] backdrop-blur-md sm:block sm:px-4 sm:py-2.5">
            <p className="text-xs font-black text-cyan-300 sm:text-base">MULTIPLICATEUR x{hud.multiplier}</p>
            <p className="text-[0.55rem] text-cyan-200/60 sm:mt-0.5 sm:text-[0.68rem]">Enchaînement : {hud.combo}</p>
          </div>
        </footer>
      </div>

      {/* Main Overlays (Menu / Pause / Game Over) */}
      {(!hud.started || hud.paused || hud.gameOver) && (
        <div
          className="absolute inset-0 z-30 overflow-y-auto overscroll-contain bg-slate-950/75 px-4 py-4 backdrop-blur-md transition-all duration-300"
          style={{ touchAction: "pan-y" }}
        >
          <div className="flex min-h-full items-center justify-center">
            <div className="pointer-events-auto w-full max-w-2xl py-3 text-center sm:py-6">
              <p className="mb-2 text-[0.6rem] font-extrabold uppercase tracking-[0.25em] text-cyan-300/80 sm:mb-3 sm:text-xs sm:tracking-[0.6em]">
                {startMessage}
              </p>
              <h2 className="break-words text-3xl font-black uppercase leading-tight tracking-[0.08em] text-white drop-shadow-[0_0_35px_rgba(103,248,255,0.45)] sm:text-5xl sm:tracking-[0.15em] md:text-7xl">
                DISTORSION SPATIALE
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-xs leading-6 text-cyan-100/80 sm:mt-4 sm:text-base sm:leading-7">
                <span className="keyboard-only">{subtitle}</span>
                <span className="touch-only">{touchSubtitle}</span>
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-8 sm:gap-4">
                <button
                  type="button"
                  onClick={beginRun}
                  className="min-h-[44px] rounded-full border-2 border-cyan-400 bg-gradient-to-r from-cyan-500/20 to-blue-600/20 px-6 py-3 text-xs font-black uppercase tracking-[0.16em] text-cyan-50 shadow-[0_0_30px_rgba(103,248,255,0.3)] transition hover:from-cyan-500/40 hover:to-blue-600/40 hover:scale-105 active:scale-95 sm:px-8 sm:py-4 sm:text-sm sm:tracking-[0.25em]"
                >
                  {hud.gameOver ? "NOUVELLE PARTIE" : hud.paused ? "REPRENDRE LA PARTIE" : "LANCER LA PARTIE"}
                </button>
              </div>

              {/* Application Credits exactly as requested */}
              <div className="mt-6 flex flex-col items-center justify-center gap-2 border-t border-cyan-500/20 pt-4 sm:mt-12 sm:pt-8">
                <p className="max-w-full text-[0.6rem] font-black uppercase tracking-[0.16em] text-cyan-200/80 drop-shadow-[0_0_10px_rgba(103,248,255,0.5)] sm:text-[0.75rem] sm:tracking-[0.5em]">
                  CRÉÉ PAR HYLST - GEOFFROY AVEC L'AIDE D'UNE IA
                </p>
                <p className="text-[0.55rem] uppercase tracking-[0.18em] text-cyan-100/70 sm:text-[0.65rem] sm:tracking-[0.3em]">
                  Graphismes générés par IA
                </p>
                <p className="text-[0.55rem] uppercase tracking-[0.18em] text-slate-400/80 sm:text-[0.65rem] sm:tracking-[0.3em]">
                  Twin-Stick Shooter • Difficulté & Graphismes Évolutifs
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
