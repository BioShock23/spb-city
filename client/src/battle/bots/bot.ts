// @ts-nocheck
import { wrapAngle } from '../../shared/angles.ts';
import { characterOf } from './characters.ts';
import { createGun, isGun } from './gun.ts';

const FASTEST = 1000;

const arm = (weapon: string) => (isGun(weapon) ? createGun(weapon) : null);

/** Бот, каким его прислал сервер. Продолжает с того места и с тем оружием, на котором его оставил прежний хозяин. */
export const createBot = ({ id, health, motion }, chance) => {
  const { mode, weapon, x, y, height, yaw, pitch } = motion;
  const character = characterOf(id);
  return {
    id, health, mode, weapon, x, y, height, yaw, pitch,
    character: { ...character, skill: character.skill * chance.between(0.88, 1.12) },
    side: chance.side(), gun: arm(weapon), told: null,
    goal: null, path: [], ticket: null, stuck: 0, waits: 0, pace: 0, avoided: new Set(), asked: 0,
    target: 0, seen: 0, ready: 0, clear: false, last: null, decided: false, footing: null, shifts: 0,
    alert: null, angry: 0, deaf: 0, look: yaw, thinks: 0, off: Infinity, moving: 0, owed: 0, spot: null, jumps: 0,
  };
};

const SWAP = 700;

/** Меняет оружие. Сервер помнит время прошлого выстрела, поэтому новое стреляет не раньше, чем смогло бы старое. */
export const equip = (bot, weapon: string, now: number) => {
  const next = Math.max(bot.gun?.next ?? 0, now + SWAP);
  Object.assign(bot, { weapon, gun: arm(weapon) });
  if (bot.gun) bot.gun.next = next;
};

/** Что рассказать серверу: место и скорость с прошлого раза. */
export const motionOf = (bot, at: number) => {
  const { mode, weapon, x, y, height, yaw, pitch, told } = bot;
  const seconds = told && told.mode === mode ? (at - told.at) / 1000 : 0;
  const speed = (now: number, before: number) => (seconds > 0 && seconds < 1 ? Math.max(-FASTEST, Math.min(FASTEST, (now - before) / seconds)) : 0);
  const motion = { at, mode, stance: 'stand', weapon, x, y, height, yaw, pitch, vx: speed(x, told?.x), vy: speed(y, told?.y), spin: speed(wrapAngle(yaw - (told?.yaw ?? yaw)), 0) };
  bot.told = motion;
  return motion;
};
