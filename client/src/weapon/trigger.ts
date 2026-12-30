import { canReload, moveRounds, roomFor } from './magazine.ts';
import type { Weapon, WeaponName } from './catalog.ts';
import type { Rounds } from './magazine.ts';
import type { PUMP } from './recoil/profiles.ts';
import type { Fling, Nudge, Plan, ReloadStep } from './reload/plan.ts';

export interface TriggerState {
  name: WeaponName | null;
  /** палец на спуске; tapped: его уже отпустили, но один выстрел ещё за ним */
  trigger: boolean;
  tapped: boolean;
  cooldown: number;
  /** идущая перезарядка, dry: началась с пустого магазина */
  reload: (Plan & { dry: boolean; time: number }) | null;
  /** секунд до передёргивания */
  waiting: number | null;
  /** секунд с начала передёргивания */
  pumped: number;
  /** затвор остался сзади */
  locked: boolean;
}

/** что случилось с оружием в этом кадре */
export interface TriggerEvent {
  type: 'sound' | 'nudge' | 'drop' | 'pump' | 'eject' | 'shot' | 'reload';
  step?: string;
  nudge?: Nudge;
  drop?: Fling;
  stage?: keyof typeof PUMP;
}

const RAISE_PAUSE = 0.2;
const INTERRUPT_PAUSE = 0.12;
const EMPTY_PAUSE = 0.15;

const isLocked = (weapon: Weapon | undefined, store: Rounds) => Boolean(weapon?.boltLocks) && store.loaded === 0;

/**
 * Механика оружия. Функции меняют state и store (патроны) и отдают события по порядку:
 * sound, nudge, drop, pump, eject, shot, reload. Что от них видно и слышно, решает вызывающий.
 */
export const createTrigger = (): TriggerState => ({ name: null, trigger: false, tapped: false, cooldown: 0, reload: null, waiting: null, pumped: Infinity, locked: false });

export const take = (state: TriggerState, name: WeaponName | null, weapon: Weapon | undefined, store: Rounds) =>
  Object.assign(state, { name, trigger: false, cooldown: RAISE_PAUSE, reload: null, waiting: null, pumped: Infinity, locked: isLocked(weapon, store) });

export const beginReload = (state: TriggerState, weapon: Weapon, store: Rounds) => {
  if (state.reload || !canReload(store, weapon.capacity)) return;
  const dry = store.loaded === 0;
  Object.assign(state, { trigger: false, reload: { ...weapon.reload({ dry, count: roomFor(store, weapon.capacity) }), dry, time: 0 } });
};

const interruptReload = (state: TriggerState, weapon: Weapon): TriggerEvent[] => {
  const chambering = state.reload!.dry;
  Object.assign(state, { reload: null, cooldown: chambering ? weapon.cycle!.time : INTERRUPT_PAUSE });
  if (!chambering) return [];
  state.pumped = 0;
  return [{ type: 'sound', step: 'pump' }];
};

export const pull = (state: TriggerState, weapon: Weapon, store: Rounds) => {
  const events = state.reload && weapon.pump && store.loaded > 0 ? interruptReload(state, weapon) : [];
  if (state.reload) return events;
  Object.assign(state, { trigger: store.loaded > 0, tapped: false });
  if (store.loaded > 0) return events;
  events.push({ type: 'sound', step: 'dry' });
  if (store.reserve > 0) events.push({ type: 'reload' });
  return events;
};

/** Кнопку отпустили. Если оружие ещё опускается после бега, очередь сократится до одного выстрела. */
export const release = (state: TriggerState, weapon: Weapon | undefined, ready: boolean) => {
  if (weapon?.automatic) Object.assign(state, ready ? { trigger: false } : { tapped: true });
};

const takeReloadStep = (state: TriggerState, weapon: Weapon, store: Rounds, { sound, nudge, load, unlock, pump, drop }: ReloadStep) => {
  if (load) Object.assign(store, moveRounds(store, weapon.capacity, weapon.pump ? 1 : weapon.capacity));
  if (unlock) state.locked = false;
  if (pump) state.pumped = 0;
  return [sound && { type: 'sound', step: sound }, nudge && { type: 'nudge', nudge }, drop && { type: 'drop', drop }].filter(Boolean) as TriggerEvent[];
};

const stepReload = (state: TriggerState, weapon: Weapon, store: Rounds, dt: number) => {
  const { reload } = state;
  if (!reload) return [];
  const events: TriggerEvent[] = [];
  reload.time += dt;
  while (reload.steps.length && reload.steps[0].at <= reload.time) events.push(...takeReloadStep(state, weapon, store, reload.steps.shift()!));
  if (reload.time >= reload.duration) state.reload = null;
  return events;
};

const stepCycle = (state: TriggerState, { cycle }: Weapon, dt: number): TriggerEvent[] => {
  if (!cycle) return [];
  const events: TriggerEvent[] = [];
  const before = state.pumped;
  state.pumped += dt;
  const passed = (time: number) => before < time && state.pumped >= time;
  if (before === 0) events.push({ type: 'pump', stage: 'pull' });
  if (state.waiting !== null && (state.waiting -= dt) <= 0) {
    Object.assign(state, { waiting: null, pumped: 0 });
    events.push({ type: 'sound', step: 'pump' });
  } else if (passed(cycle.time * cycle.eject) && !state.reload) events.push({ type: 'eject' });
  if (passed(cycle.time * cycle.push)) events.push({ type: 'pump', stage: 'push' });
  return events;
};

/** Выстрел опоздал меньше чем на кадр: следующий ждёт меньше, поэтому темп не зависит от частоты кадров. */
const lateness = (cooldown: number, dt: number) => (cooldown > -dt ? cooldown : 0);

const shoot = (state: TriggerState, weapon: Weapon, store: Rounds, dt: number): TriggerEvent => {
  store.loaded--;
  if (weapon.cycle) state.waiting = store.loaded > 0 ? weapon.cycle.delay : null;
  Object.assign(state, { cooldown: weapon.interval + lateness(state.cooldown, dt), locked: isLocked(weapon, store) });
  return { type: 'shot' };
};

const stepTrigger = (state: TriggerState, weapon: Weapon, store: Rounds, dt: number, ready: boolean): TriggerEvent[] => {
  if (!state.trigger || state.cooldown > 0 || state.reload || !ready) return [];
  const events = store.loaded > 0 ? [shoot(state, weapon, store, dt)] : [];
  if (!weapon.automatic || !store.loaded || state.tapped) state.trigger = false;
  return events;
};

/** Один кадр механики. ready: оружие уже поднято после бега и может стрелять. */
export const step = (state: TriggerState, weapon: Weapon, store: Rounds, dt: number, ready: boolean): TriggerEvent[] => {
  state.cooldown -= dt;
  const events = [...stepReload(state, weapon, store, dt), ...stepCycle(state, weapon, dt)];
  if (store.loaded === 0 && state.cooldown < -EMPTY_PAUSE) beginReload(state, weapon, store);
  return [...events, ...stepTrigger(state, weapon, store, dt, ready)];
};
