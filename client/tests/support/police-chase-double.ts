import type { createChase } from '../../src/police/chase/index.ts';
import type { LogEntry } from './game.ts';

/** машина погони в тестах, где погони нет: место кузова */
export interface UnitDouble {
  body: { x: number; y: number; yaw: number };
}

interface ChaseDouble {
  units: UnitDouble[];
  calls: LogEntry[];
  /** всё, что полиция дала погоне: игра, розыск, видимость */
  links: Parameters<typeof createChase>[0] | null;
  readonly active: boolean;
  step: (dt: number) => void;
  hold: () => void;
  dismiss: () => void;
  lights: (uniform: unknown) => void;
  count: (name: string) => number;
}

/** Погоня без машин, которая записывает вызовы. createChase передаётся полиции, links: то, что полиция дала погоне. */
export const createChaseDouble = ({ units = [] }: { units?: UnitDouble[] } = {}) => {
  const chase: ChaseDouble = {
    units,
    calls: [],
    links: null,
    get active() {
      return units.length > 0;
    },
    step: (dt: number) => void chase.calls.push(['step', dt]),
    hold: () => void chase.calls.push(['hold']),
    dismiss() {
      chase.calls.push(['dismiss']);
      units.length = 0;
    },
    lights: (uniform: unknown) => void chase.calls.push(['lights', uniform]),
    count: (name: string) => chase.calls.filter(([called]) => called === name).length,
  };
  return chase;
};
