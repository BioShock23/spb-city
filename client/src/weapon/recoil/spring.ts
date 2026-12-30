const speedForPeak = (peak: number, frequency: number, damping: number) =>
  peak * frequency * Math.exp((damping / Math.sqrt(1 - damping ** 2)) * Math.acos(damping));

const createSpring = ([peak, frequency, damping]: number[]) => {
  let [value, speed] = [0, 0];
  return {
    peak,
    push: (reach: number) => (speed += speedForPeak(reach, frequency, damping)),
    step: (dt: number) => {
      speed -= (frequency ** 2 * value + 2 * damping * frequency * speed) * dt;
      value += speed * dt;
    },
    get value() {
      return value;
    },
  };
};

export type Spring = ReturnType<typeof createSpring>;

export const createSprings = <Axis extends string>(axes: Axis[], settings: Record<Axis, number[]>) => Object.fromEntries(axes.map((axis) => [axis, createSpring(settings[axis])])) as Record<Axis, Spring>;
