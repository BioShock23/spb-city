// @ts-nocheck
import { createGame } from './game.ts';

const within = ({ left, right, low, high }, x, y) => x > left && x < right && y > low && y < high;

/** Город из прямоугольных стен. Стены мешают ходить, видеть и стрелять. */
export const createTown = ({ walls = [], ...overrides } = {}) => {
  const town = { walls, blind: false, impacts: [], shots: [], wounds: [], protected: false };

  town.blocked = (x, y) => town.walls.some((wall) => within(wall, x, y));
  town.game = createGame({
    isInsideBuilding: town.blocked,
    sceneManager: { entries: [] },
    collideWithParkedCars: (fromX, fromY, x, y) => [x, y],
    ...overrides,
  });

  const trace = (from, dir, range) => {
    if (town.blind) return { surface: 'wall', distance: 0, point: from };
    const at = (distance) => from.map((value, i) => value + dir[i] * distance);
    for (let distance = 0; distance < range; distance += 0.1) {
      const [x, height, z] = at(distance);
      if (height < 0) return { surface: 'ground', distance, point: at(distance) };
      if (town.blocked(x, -z)) return { surface: 'wall', distance, point: at(distance) };
    }
    return { surface: null, distance: range, point: at(range) };
  };

  town.people = { fallen: new Map(), tough: new Map() };
  town.weapon = {
    people: town.people,
    state: { tracers: [] },
    world: { trace, impact: (hit) => void town.impacts.push(hit) },
    sound: { play: (kind, name, volume, side) => void town.shots.push({ kind, name, volume, side }) },
  };
  town.health = {
    state: { dead: 0 },
    hurt(amount, cause) {
      if (town.protected) return false;
      town.wounds.push({ amount, cause });
      return true;
    },
  };
  return town;
};
