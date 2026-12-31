import { deviceModeFlags, gs } from '../ui/graphics-settings.ts';
import { makeSkin, type PersonLook } from './skeleton.ts';

export * from './skeleton.ts';

export function makePersonModel(person: PersonLook) {
  return makeSkin(person, person.lite || gs.mat < 1 || deviceModeFlags.lite() ? 0 : 1);
}
