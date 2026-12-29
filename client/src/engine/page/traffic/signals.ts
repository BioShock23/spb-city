// @ts-nocheck
export const TRAFFIC_LIGHT_PERIOD = 30;

export const trafficLightState = (time: number, phaseShift: number) => {
  const cycleShare = (time / TRAFFIC_LIGHT_PERIOD + phaseShift) % 1;
  return cycleShare > 0.54 && cycleShare < 0.94 ? 2 : cycleShare >= 0.94 ? 1 : 0;
};
