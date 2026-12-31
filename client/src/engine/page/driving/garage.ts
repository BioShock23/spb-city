import { vehicles } from '../../shared/driving/vehicles.ts';
import { crew, sitting } from './cabin.ts';
import { vehicleRender } from './vehicle-render.ts';
import type { DrivenCar } from '../../shared/driving/drive.ts';
import type { VehicleProfile } from '../../shared/driving/vehicles.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Game } from '../boot/startup/game-object.ts';
import type { PlayerCar } from '../player/car-drive.ts';
import type { StandingCar } from '../traffic/cars/car-record.ts';
import type { VehicleKit } from './vehicle-render.ts';

export let profile = vehicles[0];
export const hull = [...profile.hull];

const setProfile = (next: VehicleProfile) => {
  profile = next;
  hull.splice(0, hull.length, ...profile.hull);
};

export function takeVehicle(car:PlayerCar, model:number, pose:Parameters<NonNullable<PlayerCar['takeWheel']>>[0]) {
  const spec = vehicles[model];
  if (!spec || !car.takeWheel) return false;
  setProfile(spec);
  car.carState.vehicleProfile = spec;
  car.takeWheel(pose);
  car.changeVehicle();
  return true;
}

export function selectVehicle(game: Pick<Game, 'playerCar'> & { toast?: (text: string) => void }, next: VehicleProfile) {
  if (!vehicles.includes(next)) return false;
  if (next === profile) return true;
  if (crew.riding || crew.together) {
    game.toast?.('Выйдите из общей машины перед сменой модели');
    return false;
  }
  const previous = profile;
  const vehicle = game.playerCar;
  if (!vehicle) return false;
  const car = vehicle.carState;
  setProfile(next);
  const parked = vehicle.parkedCar;
  const blocked = vehicle.on
    ? vehicle.hit(car.x, car.y, car.a)
    : parked && vehicle.hit(parked.x, parked.y, parked.yaw, parked.z + 0.15);
  if (blocked) {
    setProfile(previous);
    game.toast?.('Для смены машины нужно больше места');
    return false;
  }
  car.vehicleProfile = next;
  if (vehicle.on) vehicle.changeVehicle();
  return true;
}

/** машина на улице: рост, ширина и длина под выбранный кузов */
type CarProxy = Pick<StandingCar, 'colorSeed' | 'big' | 'wide' | 'long'> & { isBodyHidden?: Flag };

// Preserve the traffic renderer's lights, shadow and network proxy.
export function exterior(proxy: CarProxy) {
  proxy.big = 1 / (.97 + proxy.colorSeed * 61.7 % 1 * .06);
  proxy.isBodyHidden = true;
  proxy.wide = profile.width / vehicles[0].width;
  proxy.long = profile.length / vehicles[0].length;
}

export function createGarage(drive: { state: { spin: number }; reset: () => void }, camera: { chase: () => void }) {
  let render: ReturnType<typeof vehicleRender.createRenderer> | undefined;
  const spin = { front: 0, rear: 0 };
  let previous:PlayerCar["parkedCar"]=null;
  return {
    step(car: DrivenCar, dt: number) {
      const roll = car.speed * dt / profile.wheelRadius;
      const slip = drive.state.spin * dt * 30 * (car.gear < 0 ? -1 : 1);
      const fwd = profile.drivetrain === 'fwd';
      spin.front = (spin.front + roll + (fwd ? slip : 0)) % (2 * Math.PI);
      if (!car.isHandbrakeOn) spin.rear = (spin.rear + roll + (fwd ? 0 : slip)) % (2 * Math.PI);
    },
    frame(kit: VehicleKit, vehicle: PlayerCar, inside: boolean) {
      render ??= vehicleRender.createRenderer(kit);
      vehicle.carState.vehicleProfile = profile;
      if (crew.me===-1) {
        const {x,y,g:height,a:yaw}=vehicle.carState;
        const row={id:-1,driver:-1,seat:0,model:vehicles.indexOf(profile)};
        crew.bodies = vehicle.on ? [sitting(row,{x,y,height,yaw})] : [];
      }
      if(previous && previous!==vehicle.parkedCar) previous.isBodyHidden=false;
      previous=vehicle.parkedCar;
      if (vehicle.parkedCar) {
        vehicle.parkedCar.isBodyHidden = false;
        exterior(vehicle.parkedCar);
      }
      render(vehicle, profile, inside, spin, performance.now() / 1000);
    },
    reset() {
      spin.front = spin.rear = 0;
      drive.reset();
      camera.chase();
    },
  };
}
