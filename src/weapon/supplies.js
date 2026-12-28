import { createAmmo } from './ammo.js';
import { WEAPONS } from './catalog.js';
import { restock } from './magazine.js';
import { markPlace, toClip } from './projection.js';

const MARK_HEIGHT = 0.75;

/** Ящики на улице пополняют запас ammo, а метка на экране ведёт к ближайшему, когда патроны кончаются. */
export const createSupplies = (game, { ammo, mesh, hud, voice }) => {
  const onPickup = () => {
    const wanting = Object.entries(WEAPONS).filter(([name, { reserve }]) => ammo[name].reserve < reserve);
    for (const [name, weapon] of wanting) ammo[name].reserve = restock(ammo[name].reserve, weapon);
    if (wanting.length) voice.play('pickup');
    return wanting.length > 0;
  };
  const crates = createAmmo(game, { mesh, onPickup });

  return {
    step: crates.step,
    draw: crates.draw,
    /** name: оружие в руках или null. */
    showMark(name) {
      const crate = name && game.mode === 'walk' && ammo[name].reserve < WEAPONS[name].capacity ? crates.nearest() : null;
      if (!crate) hud.hideCrate();
      else hud.showCrate(markPlace(toClip(game.cam, [crate.x, crate.height + MARK_HEIGHT, -crate.y])), crates.distance(crate));
    },
  };
};
