import type { PlayerCar } from '../engine/page/player/car-drive.ts';
import type { placementState } from '../engine/page/player/placement.ts';
import type { GridSlot } from './mode.ts';
import { race, gridJump } from './mode.ts';

export function createGrid({ enter, jump, settled, vehicle, placement, refresh, frame }: {
  enter(go: boolean): void;
  jump(x:number, y:number, ready:()=>void, key:symbol): void;
  settled(): boolean;
  vehicle: Pick<PlayerCar, 'prep' | 'grid'>;
  placement: Pick<typeof placementState, 'pressedKeys' | 'playerMode'>;
  refresh():void;
  frame(step:()=>void):void;
}) {
  let version = 0;
  return (key: symbol, slot: GridSlot, report: (blocked:boolean)=>void, current:()=>boolean) => {
    if (!race.enabled || key !== gridJump) return;
    const token = ++version;
    race.driving = false;
    function wait() {
      if (token !== version || !current()) return;
      if (!settled() || !vehicle.prep()) return frame(wait);
      enter(false);
      jump(slot.x, slot.y, () => {
        if (token !== version || !current()) return;
        if (!vehicle.grid?.(key, slot)) return report(true);
        placement.pressedKeys = {};
        placement.playerMode = 'car';
        refresh();
        report(false);
      }, key);
    }
    wait();
  };
}
