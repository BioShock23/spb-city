// @ts-nocheck
import { BANK_ORIGIN, bankOchre, bankToWorld } from '../../arches-and-bank.ts';
import { SKEWED_AXIS_DEGREES } from '../../../../shared/landmarks/skewed-axis.ts';

/** ставит сетку в координаты комплекса */
export const useCampusFrame = (mesh, turn = 0) => mesh.at(BANK_ORIGIN[0], BANK_ORIGIN[1], SKEWED_AXIS_DEGREES + turn);

/** ставит сетку в точку комплекса */
export const placeCampus = (mesh, x: number, z: number, turn = 0) => mesh.at(...bankToWorld(x, z), SKEWED_AXIS_DEGREES + turn);

/** путь по комплексу в координатах города */
export const toWorldPath = (path) => path.map((spot) => bankToWorld(...spot));

/** горизонтальные швы руста по фасаду */
export const addRustication = (facade, depth: number, fromY: number, toY: number, step: number) => {
  for (let y = fromY; y < toY; y += step) {
    facade.strip(depth - 0.1, depth + 0.03, y, y + 0.05, bankOchre, 15, 4);
  }
};
