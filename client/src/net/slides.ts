// @ts-nocheck
import { clamp } from '../shared/math.ts';

const HEARD = 40;
const NEAR = 7;
const SIDE = 0.8;

/** Чужие подкаты слышно рядом: scrape(loudness, pan) звучит один раз в начале каждого. */
export const createSlides = (game, scrape) => {
  let sliding = new Set();

  const sound = ({ x, y }) => {
    const [dx, dy] = [x - game.player.x, y - game.player.y];
    const distance = Math.hypot(dx, dy);
    if (distance > HEARD) return;
    scrape(1 / (1 + (distance / NEAR) ** 2), clamp(Math.sin(Math.atan2(dx, dy) - game.player.yaw), -SIDE, SIDE));
  };

  return (peers) => {
    const now = peers.filter(({ stance, dead }) => stance === 'slide' && !dead);
    for (const peer of now) if (!sliding.has(peer.id)) sound(peer);
    sliding = new Set(now.map(({ id }) => id));
  };
};
