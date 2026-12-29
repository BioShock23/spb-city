// @ts-nocheck
/** Погоня без машин, которая записывает вызовы. createChase передаётся полиции, links: то, что полиция дала погоне. */
export const createChaseDouble = ({ units = [] } = {}) => {
  const chase = {
    units,
    calls: [],
    links: null,
    get active() {
      return units.length > 0;
    },
    step: (dt) => void chase.calls.push(['step', dt]),
    hold: () => void chase.calls.push(['hold']),
    dismiss() {
      chase.calls.push(['dismiss']);
      units.length = 0;
    },
    lights: (uniform) => void chase.calls.push(['lights', uniform]),
    count: (name) => chase.calls.filter(([called]) => called === name).length,
  };
  return chase;
};
