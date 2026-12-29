// @ts-nocheck
const speedForPeak = (peak, frequency, damping) =>
  peak * frequency * Math.exp((damping / Math.sqrt(1 - damping ** 2)) * Math.acos(damping));

const createSpring = ([peak, frequency, damping]) => {
  let [value, speed] = [0, 0];
  return {
    peak,
    push: (reach) => (speed += speedForPeak(reach, frequency, damping)),
    step: (dt) => {
      speed -= (frequency ** 2 * value + 2 * damping * frequency * speed) * dt;
      value += speed * dt;
    },
    get value() {
      return value;
    },
  };
};

export const createSprings = (axes, settings) => Object.fromEntries(axes.map((axis) => [axis, createSpring(settings[axis])]));
