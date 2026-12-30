import { profile, selectVehicle } from '../../engine/page/driving/garage.ts';
import { vehicles } from '../../engine/shared/driving/vehicles.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { VehicleProfile } from '../../engine/shared/driving/vehicles.ts';

/** Полное имя модели не влезает в плитку, оно остаётся всплывающей подсказкой. */
const SHORT: Record<string, string> = { tagaz: 'Accent ТагАЗ', bmw330i: 'BMW 330i', fiesta: 'Ford Fiesta', accent: 'Accent LC' };
const CREDITS = [['Источники фасадов', 'facades.json'], ['Модели машин', 'vehicles.LICENSE.txt'], ['Дороги', 'roads.LICENSE.txt']];

const create = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, props: object, ...children: Node[]): HTMLElementTagNameMap[Tag] => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const carButton = ({ id, model }: VehicleProfile) => {
  const button = create('button', { title: model, textContent: SHORT[id] ?? model });
  button.dataset.car = id;
  return button;
};

/** Ряд с марками машин под режимами и ссылки на источники данных. */
export const addCars = (game: Game) => {
  const buttons = vehicles.map(carButton);
  const mark = () => buttons.forEach((button) => button.classList.toggle('on', button.dataset.car === profile.id));
  for (const [i, button] of buttons.entries())
    button.onclick = () => {
      selectVehicle(game, vehicles[i]);
      mark();
      button.blur();
    };
  mark();

  const cars = create('div', { id: 'mk', className: 'b p mn' }, create('div', { className: 'mp p' }, ...buttons));
  cars.dataset.l = 'Машина';
  document.querySelector('#mm')!.after(cars);
  const links = CREDITS.map(([textContent, href]) => create('a', { textContent, href, target: '_blank', rel: 'noopener' }));
  document.querySelector('#top .g')!.append(create('div', { id: 'credits' }, ...links));
};
