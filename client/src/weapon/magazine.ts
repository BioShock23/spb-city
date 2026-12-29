// @ts-nocheck
const CRATE_MAGAZINES = 2;

export const canReload = ({ loaded, reserve }, capacity: number) => reserve > 0 && loaded < capacity;

export const roomFor = ({ loaded, reserve }, capacity: number) => Math.min(capacity - loaded, reserve);

/** Перекладывает не больше count патронов из запаса в магазин. */
export const moveRounds = (store, capacity: number, count: number) => {
  const moved = Math.min(count, roomFor(store, capacity));
  return { loaded: store.loaded + moved, reserve: store.reserve - moved };
};

export const restock = (reserve: number, weapon, magazines = CRATE_MAGAZINES) => Math.min(weapon.reserve, reserve + weapon.capacity * magazines);

/** В новый магазин влезает не всё: лишнее возвращается в запас. */
export const refit = ({ loaded, reserve }, capacity: number) => {
  const kept = Math.min(loaded, capacity);
  return { loaded: kept, reserve: reserve + loaded - kept };
};
