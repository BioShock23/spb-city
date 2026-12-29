// @ts-nocheck
const EYES = 1.72;
const NEARBY = 12;
const BODY = 0.3;
const CAR = { length: 2.2, width: 0.95, height: 1.4 };
const BUS = { length: 5.9, width: 1.3, height: 3 };

export const velocityOf = ({ vx, vy, speed: v = 0, yaw = 0 }) => (vx === undefined ? [Math.sin(yaw) * v, Math.cos(yaw) * v] : [vx, vy]);

export const touches = (car, { x, y, eyeHeight: y3 }) => {
  const { length, width, height } = car.bus ? BUS : CAR;
  const [dx, dy] = [x - car.x, y - car.y];
  if (Math.abs(dx) + Math.abs(dy) > NEARBY || Math.abs(y3 - EYES - (car.z || 0)) > height) return false;
  const [sin, cos] = [Math.sin(car.yaw || 0), Math.cos(car.yaw || 0)];
  return Math.abs(dx * sin + dy * cos) < length + BODY && Math.abs(dx * cos - dy * sin) < width + BODY;
};
