import { hooks } from '../../../../game.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { GAUGE_LAYOUT, INSTRUMENT_PANEL_MOUNT, REAR_MIRROR_POSITION, STEERING_WHEEL_MOUNT } from '../car-interior.ts';
import { createCockpitRain } from './cockpit-rain.ts';
import type { Camera, Matrix4, Vector3 } from 'three';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { CarGame, PlayerCar } from '../car-drive.ts';
import type { CarSound } from './car-sound.ts';
import type { Cockpit } from './cockpit-build.ts';
import type { DriverView } from './driver-view.ts';

/** подвижное в салоне: руль, стрелки, рычаг, ароматизатор, лампы, зеркало, дворники */
export function createCockpitDrawing({ game, car, view, cockpit, sound }: { game: CarGame; car: PlayerCar; view: DriverView; cockpit: Cockpit; sound: CarSound }) {
  const { THREE, sharedUniforms: uniforms } = game;
  const { inputs } = cockpit;
  const carState = car.carState;
  const relativeMatrix = new THREE.Matrix4();
  const scratchMatrix = new THREE.Matrix4();
  const translationMatrix = new THREE.Matrix4();
  let freshenerSwingZ = 0;
  let freshenerSpeedZ = 0;
  let freshenerSwingX = 0;
  let freshenerSpeedX = 0;
  let shownKmh = 0;
  let shownRpm = 0;
  let lastBlink: Flag = 0;
  let mirrorTimer = 0;
  const updateViewProjection = () => {
    const cameraPosition = uniforms.uCam.value;
    inputs.viewProjection.value
      .copy(view.depthSquashMatrix)
      .multiply(uniforms.uVP.value)
      .multiply(translationMatrix.makeTranslation(cameraPosition.x, cameraPosition.y, cameraPosition.z));
  };
  const setPartMatrix = (target: Matrix4, pivotX: number, pivotY: number, pivotZ: number, tiltAngle: number, spinAngle: number) =>
    target
      .copy(relativeMatrix)
      .multiply(scratchMatrix.makeTranslation(pivotX, pivotY, pivotZ))
      .multiply(scratchMatrix.makeRotationX(tiltAngle))
      .multiply(scratchMatrix.makeRotationZ(spinAngle));
  const { moveWipers, showRainOnGlass } = createCockpitRain({ game, cockpit, setPartMatrix });
  const placeBody = (cameraPosition: Vector3) => {
    relativeMatrix.copy(view.bodyMatrix);
    const elements = relativeMatrix.elements;
    elements[12] -= cameraPosition.x;
    elements[13] -= cameraPosition.y;
    elements[14] -= cameraPosition.z;
    inputs.parts.value[0].copy(relativeMatrix);
  };
  const turnWheelAndNeedles = (dt: number) => {
    const kmh = Math.abs(carState.speed) * 3.6;
    shownKmh += (kmh - shownKmh) * Math.min(1, dt * 8);
    shownRpm += (carState.rpm - shownRpm) * Math.min(1, dt * 12);
    setPartMatrix(
      inputs.parts.value[1],
      STEERING_WHEEL_MOUNT[0],
      STEERING_WHEEL_MOUNT[1],
      STEERING_WHEEL_MOUNT[2],
      -STEERING_WHEEL_MOUNT[3],
      -carState.steerAngle * 7.5,
    );
    const cosTilt = Math.cos(INSTRUMENT_PANEL_MOUNT[3]);
    const sinTilt = Math.sin(INSTRUMENT_PANEL_MOUNT[3]);
    for (let needleIndex = 0; needleIndex < 2; needleIndex++) {
      const gauge = GAUGE_LAYOUT[needleIndex];
      const gaugeY = gauge[1];
      const gaugeZ = 0;
      setPartMatrix(
        inputs.parts.value[2 + needleIndex],
        INSTRUMENT_PANEL_MOUNT[0] + gauge[0],
        INSTRUMENT_PANEL_MOUNT[1] + gaugeY * cosTilt + gaugeZ * sinTilt,
        INSTRUMENT_PANEL_MOUNT[2] - gaugeY * sinTilt + gaugeZ * cosTilt,
        -INSTRUMENT_PANEL_MOUNT[3],
        2.25 -
          4.5 * (needleIndex ? shownRpm / 8000 : Math.min(shownKmh, 180) / 180) +
          (needleIndex ? Math.sin(inputs.time.value * 31) * 0.004 : 0),
      );
    }
  };
  const moveGearLever = () => {
    const gearColumn = carState.gear < 0 ? 1 : ((carState.gear - 1) / 2) | 0;
    const gearRow = carState.gear < 0 || (carState.gear - 1) % 2 ? 1 : -1;
    const shiftBlend = carState.shiftTime > 0 ? 0.35 : 1;
    setPartMatrix(
      inputs.parts.value[4],
      0,
      0.53,
      -0.12,
      gearRow * 0.13 * shiftBlend + Math.sin(inputs.time.value * 23) * 0.004,
      -(gearColumn - 1) * 0.09,
    );
  };
  const swingFreshener = (dt: number) => {
    const step = dt / 3;
    for (let i = 0; i < 3; i++) {
      freshenerSpeedZ +=
        (-(freshenerSwingZ - clamp(carState.forwardAcceleration * 0.09, -0.6, 0.6) * 1) * 85 - freshenerSpeedZ * 2.2) * step;
      freshenerSwingZ += freshenerSpeedZ * step;
      freshenerSpeedX += (-(freshenerSwingX + clamp(carState.w * carState.speed * 0.09, -0.7, 0.7)) * 85 - freshenerSpeedX * 2.2) * step;
      freshenerSwingX += freshenerSpeedX * step;
    }
    setPartMatrix(
      inputs.parts.value[7],
      REAR_MIRROR_POSITION[0] + 0,
      REAR_MIRROR_POSITION[1] - 0.03,
      REAR_MIRROR_POSITION[2] - 0.012,
      freshenerSwingZ,
      freshenerSwingX,
    );
  };
  const lightDashboard = () => {
    const night = uniforms.uNight.value;
    const isBlinkOn = (uniforms.uTime.value * 1.45) % 1 < 0.5;
    if (car.turnSignal && isBlinkOn != lastBlink) {
      lastBlink = isBlinkOn;
      sound.playBlinkerClick(isBlinkOn);
    }
    inputs.dashLights.value.set(
      clamp(night * 1.6, 0, 1),
      (car.turnSignal && isBlinkOn ? (car.turnSignal == 4 ? 1 : 2) : 0) + (carState.isHandbrakeOn ? 4 : 0),
      0,
      carState.g,
    );
  };
  const findCarsBehind = (dt: number) => {
    if ((mirrorTimer -= dt) < 0) {
      mirrorTimer = 0.05;
      const sinHeading = Math.sin(carState.a);
      const cosHeading = Math.cos(carState.a);
      let mirrorCarCount = 0;
      for (const mirrorSlot of inputs.mirrorCars.value) {
        mirrorSlot.w = 0;
      }
      for (const vehicle of game.cars) {
        const dx = vehicle.x - carState.x;
        const dy = vehicle.y - carState.y;
        const behind = -(dx * sinHeading + dy * cosHeading);
        if (behind < 4 || behind > 70 || mirrorCarCount > 2) {
          continue;
        }
        const sideways = dx * cosHeading - dy * sinHeading;
        if (!(Math.abs(sideways) > 9)) {
          inputs.mirrorCars.value[mirrorCarCount++].set(sideways, behind - 2, vehicle.colorSeed || 0, vehicle.bus ? 1.25 : 0.86);
        }
      }
    }
  };
  const draw = (dt: number, camera: Camera) => {
    hooks.car.draw(carState);
    if (!car.mesh) {
      return;
    }
    if (!hooks.car.inside) {
      cockpit.setVisible(false);
      return;
    }
    cockpit.setVisible(true);
    placeBody(camera.position);
    turnWheelAndNeedles(dt);
    moveGearLever();
    moveWipers(dt);
    swingFreshener(dt);
    lightDashboard();
    findCarsBehind(dt);
    inputs.time.value = (inputs.time.value + dt) % 600;
    inputs.speed.value = Math.abs(carState.speed);
    showRainOnGlass(dt);
  };
  return { draw, updateViewProjection };
}
