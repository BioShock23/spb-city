import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createWorld } from '../support/world.ts';
import type { Game } from '../../src/engine/page/boot/startup/game-object.ts';
import type { CarState } from '../../src/engine/page/player/car-drive/state.ts';

const PAGE = '<div id="top"><div class="g"><div id="mm"></div><div id="mt"></div></div></div>';

const open = async ({ blocked = false } = {}) => {
  const { document } = createWorld({ html: PAGE });
  const { addCars } = await import('../../src/ui/menu/cars.ts');
  const game = { playerCar: { carState: {} as Partial<CarState>, on: true, hit: () => blocked, changeVehicle() {} }, toast() {} };
  addCars(game as unknown as Game);
  return {
    game,
    order: () => [...document.querySelectorAll('.g > *')].map(({ id }) => id),
    chosen: () => [...document.querySelectorAll<HTMLElement>('[data-car].on')].map(({ dataset }) => dataset.car),
    click: (id: string) => document.querySelector<HTMLElement>(`[data-car=${id}]`)!.click(),
  };
};

test('AddCars_Always_PutsRowUnderModesAndCreditsLast', async () => {
  // Arrange
  // Act
  const menu = await open();

  // Assert
  assert.deepEqual(menu.order(), ['mm', 'mk', 'mt', 'credits']);
  assert.equal(menu.chosen().length, 1);
});

test('Click_Car_ChangesItAndMarksButton', async () => {
  // Arrange
  const menu = await open();

  // Act
  menu.click('bmw330i');

  // Assert
  assert.deepEqual([menu.chosen(), menu.game.playerCar.carState.vehicleProfile!.id], [['bmw330i'], 'bmw330i']);
});

test('Click_NoRoomForCar_KeepsMarkOnOldOne', async () => {
  // Arrange
  const menu = await open({ blocked: true });
  const [before] = menu.chosen();

  // Act
  menu.click(before === 'fiesta' ? 'accent' : 'fiesta');

  // Assert
  assert.deepEqual(menu.chosen(), [before]);
});
