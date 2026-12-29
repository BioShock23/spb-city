import { vehicles } from '../../shared/driving/vehicles.js';
import { vehicleRender } from './vehicle-render.js';

export let profile = vehicles[0];
export const hull = [...profile.hull];

const setProfile = next => {
  profile = next;
  hull.splice(0, hull.length, ...profile.hull);
};

export function selectVehicle(game, next) {
  if (!vehicles.includes(next)) return false;
  if (next === profile) return true;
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

export function addVehicleMenu(game) {
  const panel = document.querySelector('#top .g');
  if (!panel) return;
  const menu = document.createElement('select');
  menu.setAttribute('aria-label', 'Машина');
  menu.style.cssText = 'background:#262a31;color:white;border:0;border-radius:12px;padding:10px;font:inherit;max-width:100%';
  for (const { id, model } of vehicles) menu.add(new Option(model, id));
  menu.value = profile.id;
  menu.onchange = () => {
    selectVehicle(game, vehicles[menu.selectedIndex]);
    menu.value = profile.id;
    menu.blur();
  };
  panel.append(menu);
  const links = document.createElement('small');
  links.style.cssText = 'display:flex;gap:12px;padding:8px;opacity:.8';
  for (const [label, href] of [['Источники фасадов', 'facades.json'], ['Модели машин', 'vehicles.LICENSE.txt'], ['Дороги', 'roads.LICENSE.txt']]) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener';
    link.style.color = 'inherit';
    links.append(link);
  }
  panel.append(links);
}

// Preserve the traffic renderer's lights, shadow and network proxy.
export function exterior(proxy) {
  proxy.big = 1 / (.97 + proxy.colorSeed * 61.7 % 1 * .06);
  proxy.isBodyHidden = proxy.isBodyHidden || !profile.stock;
  proxy.wide = profile.width / vehicles[0].width;
  proxy.long = profile.length / vehicles[0].length;
}

export function createGarage(drive, camera) {
  let render;
  const spin = { front: 0, rear: 0 };
  return {
    step(car, dt) {
      const roll = car.speed * dt / profile.wheelRadius;
      const slip = drive.state.spin * dt * 30 * (car.gear < 0 ? -1 : 1);
      const fwd = profile.drivetrain === 'fwd';
      spin.front = (spin.front + roll + (fwd ? slip : 0)) % (2 * Math.PI);
      if (!car.isHandbrakeOn) spin.rear = (spin.rear + roll + (fwd ? 0 : slip)) % (2 * Math.PI);
    },
    frame(kit, vehicle, inside) {
      render ??= vehicleRender.createRenderer(kit);
      vehicle.carState.vehicleProfile = profile;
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
