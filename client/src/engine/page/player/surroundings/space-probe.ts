import { HEARING } from '../../audio/space.ts';

const RAYS = 16;
const STEP = 2.5;
const PER_CALL = 4;

/** расстояния до стен вокруг, по нескольку лучей за вызов; isWall(x, y) отвечает, внутри ли здания точка */
export const createSpaceProbe = (isWall: (x: number, y: number) => unknown) => {
  const distances = new Array<number>(RAYS).fill(HEARING);
  let next = 0;
  const measure = (x: number, y: number, ray: number) => {
    const angle = (ray / RAYS) * Math.PI * 2;
    const [stepX, stepY] = [Math.sin(angle) * STEP, Math.cos(angle) * STEP];
    for (let i = 1; i * STEP < HEARING; i++) {
      if (isWall(x + stepX * i, y + stepY * i)) return i * STEP;
    }
    return HEARING;
  };
  return (x: number, y: number) => {
    for (let i = 0; i < PER_CALL; i++) {
      distances[next] = measure(x, y, next);
      next = (next + 7) % RAYS;
    }
    return distances;
  };
};
