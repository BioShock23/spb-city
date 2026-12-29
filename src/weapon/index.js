import { everyFrame } from '../shared/frame.js';
import { clamp } from '../shared/math.js';
import { spread } from '../shared/random.js';
import { SCREENS } from '../ui/screens.js';
import { createBallistics } from '../world/ballistics.js';
import { createImpact } from '../world/impacts.js';
import { createAccuracy, createSway } from './accuracy.js';
import { createAim, VIEWS, WALK } from './aim.js';
import { BARE, createArsenal, START } from './arsenal.js';
import { createBags } from './bags.js';
import { WEAPONS } from './catalog.js';
import { BATTLE, CITY } from './crates/grid.js';
import { createKits } from './crates/kits.js';
import { createCrates } from './crates.js';
import { createHipfire, scatter } from './hipfire.js';
import { createHud } from './hud.js';
import { ICONS } from './icons.js';
import { listenInput } from './input.js';
import { lean, shakySpeed, steadiness, UPRIGHT } from './lean.js';
import { createLoot } from './loot.js';
import { createWeaponModels } from './models.js';
import { createOptics } from './optics.js';
import { FALL_TIME } from './parts.js';
import { createPicture } from './picture.js';
import { climbView, createStance, followPlayer, followPose, holdWeapon, poseOf, shakeView, takeInHands } from './pose.js';
import { breadthOf } from './projection.js';
import { TRACER_LIFE } from './quads.js';
import { createRecoil } from './recoil.js';
import { createRenderer } from './renderer.js';
import { createShells } from './shells.js';
import { createSmoke } from './smoke.js';
import { createSprint } from './sprint.js';
import * as mechanics from './trigger.js';
import { createGunVoice } from './voice.js';
import { createVolley } from './volley.js';

const MODES = new Set(['walk', 'roof', 'top', 'boat']);
const LONGEST_FRAME = 0.05;

/**
 * Запускает оружие игрока. Без WebGL2 игра остаётся без оружия: вернётся null.
 * outfit: с чем начать, battle: идёт бой, руки пустые, в ящиках другое.
 * footwork: присел игрок или скользит, см. src/player/footwork.js.
 * askCrate(cell) просит сервер отдать ящик и возвращает true, если тот ответит.
 */
export const startWeapon = (game, { people, gunModels, witness, onShot, askCrate, footwork = UPRIGHT, battle = false, outfit = battle ? BARE : START }) => {
  const hud = createHud();
  const renderer = createRenderer(hud.canvas);
  if (!renderer) return null;
  const ballistics = createBallistics(game, people);
  const world = { trace: ballistics.trace, impact: createImpact(game, people, ballistics) };
  const volley = createVolley({ people, world, witness });
  const voice = createGunVoice(game);
  const optics = createOptics(game);
  const smoke = createSmoke();
  const sprint = createSprint({ battle });
  const hipfire = createHipfire();
  const accuracy = createAccuracy();
  const sway = createSway();
  const aim = createAim();
  const models = createWeaponModels(gunModels);
  const draw = createPicture(game, renderer, models);
  const shells = createShells(game, { onLand: (name, loudness) => voice.play('casing', name, loudness) });
  const arsenal = createArsenal(outfit);
  const { ammo } = arsenal;
  const state = { ...mechanics.createTrigger(), name: arsenal.slots[0], aiming: false, tracers: [] };
  const stance = createStance();
  const kits = createKits();
  const bags = createBags();
  let askBag = () => false;
  let shots = 0;
  let calm = false;
  let breathless = false;
  let recoil = state.name && createRecoil(state.name);
  let held = null;
  let fallen = [];

  const weaponNow = () => WEAPONS[state.name];
  const usable = () => MODES.has(game.mode) && !document.body.matches(`${SCREENS},.dead,.out`) && !document.querySelector('#map.on');
  const armed = () => Boolean(state.name && usable());

  const coneNow = () => {
    const [hip, aimed] = [hipfire.cone(state.name) * steadiness(footwork), accuracy.cone(state.name, footwork.crouched)];
    return hip + (aimed - hip) * aim.value;
  };

  const placeNow = () => held ?? { offset: weaponNow().at, turn: weaponNow().turn };

  const eject = () => {
    const weapon = weaponNow();
    const [right, up, back] = optics.axes(placeNow());
    const [aside, above, behind] = [2.3, 1.7, 0.35].map((speed) => speed * weapon.toss * (0.8 + Math.random() * 0.4));
    const speed = right.map((value, i) => value * aside + up[i] * above + back[i] * behind);
    shells.add(state.name, { at: optics.point(placeNow(), weapon.port), speed, yaw: game.player.yaw });
  };

  const shoot = () => {
    const weapon = weaponNow();
    const muzzle = optics.point(placeNow(), weapon.muzzle);
    const cone = coneNow();
    const directions = Array.from({ length: weapon.pellets ?? 1 }, () => optics.through(scatter(cone)));
    const hits = volley(weapon, optics.eye(), directions);
    for (const { point } of hits) state.tracers.push({ from: muzzle, to: point, age: 0 });
    shots++;
    onShot?.(state.name, hits);
    if (!weapon.cycle) eject();
    Object.assign(stance, { slide: 1, flash: 1, flashTurn: Math.random() * 3 });
    recoil.shot();
    sprint.interrupt();
    hipfire.shot(state.name);
    accuracy.shot(state.name);
    smoke.shot(muzzle, optics.barrel(placeNow()), weapon.smoke);
    stance.rise += weapon.climb * (0.8 + Math.random() * 0.4);
    game.player.yaw += spread(weapon.climb * 0.45);
    voice.play('shot', state.name);
  };

  const reload = () => {
    if (armed()) mechanics.beginReload(state, weaponNow(), ammo[state.name]);
  };

  const reactions = {
    sound: ({ step }) => voice.play(step, state.name),
    nudge: ({ nudge }) => recoil.nudge(nudge),
    pump: ({ stage }) => recoil.pump(stage),
    drop: ({ drop }) => held && fallen.push({ ...drop, ...held, name: state.name, age: 0 }),
    eject,
    shot: shoot,
    reload,
  };
  const react = (events) => {
    for (const event of events) reactions[event.type](event);
  };

  const pull = () => react(mechanics.pull(state, weaponNow(), ammo[state.name]));
  const release = () => mechanics.release(state, weaponNow(), sprint.ready);

  const hold = (name) => {
    mechanics.take(state, name, WEAPONS[name], ammo[name]);
    takeInHands(stance, WEAPONS[name]);
    if (name) recoil = createRecoil(name);
    fallen = [];
    aim.reset();
    hipfire.reset();
    accuracy.reset();
    smoke.cool();
    if (name) voice.play('raise', name);
  };

  const select = (chosen) => {
    if (arsenal.has(chosen)) hold(state.name === chosen ? null : chosen);
  };

  const loot = createLoot(game, {
    arsenal, bags, kits, hud, voice, hold, usable, battle,
    crates: createCrates(game, models.crates((battle ? BATTLE : CITY).found), { battle }),
    held: () => state.name,
    ask: askCrate,
    lift: (number) => askBag(number),
  });

  const putAway = () => {
    Object.assign(state, { trigger: false, aiming: false, tracers: [], reload: null });
    aim.reset();
    smoke.clear();
  };

  const move = (weapon, view, pose, dt) => {
    recoil.step(dt);
    aim.step(view, state.aiming && !state.reload && stance.raise > 0.6, dt);
    followPose(stance, pose, dt);
    game.player.pitch = climbView(stance, game.player.pitch, dt);
    const speed = shakySpeed(followPlayer(stance, game.player, dt), footwork);
    sprint.step(dt, { speed, reloading: Boolean(state.reload) });
    const motion = { speed, air: game.mode === 'walk' && game.player.air };
    hipfire.step(state.name, dt, motion);
    accuracy.step(state.name, dt, motion);
    sway.step(dt, breathless && aim.value > 0.5);
    const phase = game.player.bobPhase || 0;
    const carried = lean(sprint.place(state.name, weapon, phase), footwork);
    held = holdWeapon(stance, { view, carried, recoil, aim: aim.value, carry: sprint.carry, breadth: breadthOf({ width: innerWidth, height: innerHeight }), phase, speed, dt });
    smoke.step(dt, optics.point(held, weapon.muzzle), optics.barrel(held));
  };

  const showCrosshair = () => {
    const opacity = clamp(1 - aim.value * 2, 0, 1) * clamp(1 - sprint.carry, 0, 1);
    hud.showCrosshair(opacity, (coneNow() * game.camera.projectionMatrix.elements[5] * innerHeight) / 2);
  };

  const age = (items, limit, dt) => items.filter((item) => (item.age += dt) < limit);

  const play = (dt) => {
    const [weapon, view] = [weaponNow(), VIEWS[state.name]];
    react(mechanics.step(state, weapon, ammo[state.name], dt, sprint.ready));
    const pose = poseOf(weapon, state.reload);
    move(weapon, view, pose, dt);
    showCrosshair();
    fallen = age(fallen, FALL_TIME, dt);
    state.tracers = age(state.tracers, TRACER_LIFE, dt);
    const freeHand = { place: sprint.hand(game.player.bobPhase || 0), share: sprint.raise };
    draw({ state, stance, held, view, magazine: pose.magazine, freeHand, aim: aim.value, smoke: smoke.state, fallen });
  };

  let previous = performance.now();
  everyFrame((now) => {
    const dt = Math.min(LONGEST_FRAME, (now - previous) / 1000);
    previous = now;
    voice.prepare();
    shells.step(dt);
    const active = armed();
    hud.showWeapon(active);
    hud.showList(usable() && !matchMedia('(pointer:coarse)').matches, arsenal.slots, state.name, now);
    if (battle) hud.showKits(kits.count);
    loot.step(now);
    if (active) hud.showCounter(state.name, ammo[state.name], Boolean(state.reload));
    else hud.hideCounter();
    if (active) play(dt);
    else putAway();
  });

  listenInput({
    usable, armed, pull, release, reload, select,
    current: () => state.name,
    aim: (on) => (state.aiming = on),
    letGo: () => Object.assign(state, { trigger: false, aiming: false }),
    slots: () => arsenal.slots,
    open: loot.take,
  }, hud);

  return {
    weapons: WEAPONS, icons: ICONS, state, ammo, people, world, sound: voice,
    owned: arsenal.owned,
    openCrate: loot.open,
    /** Аптечки в запасе. */
    kits,
    /**
     * Сумки погибших: add кладёт на землю, empty(number, own) убирает, own отдаёт оружие игроку.
     * askWith задаёт, как просить сумку у сервера: ask(number) возвращает true, если тот ответит.
     */
    bags: { all: bags.all, has: bags.has, add: bags.add, empty: loot.empty, askWith: (ask) => (askBag = ask) },
    /** { shown, open }: видны ли ящики и можно ли их открывать. */
    allowLoot: loot.allow,
    /** Сколько раз игрок выстрелил. */
    get shots() {
      return shots;
    },
    /** Пока on, игрок не бегает. */
    keepCalm: (on) => (calm = on),
    /** Начало боя: с чем начинали, ящики полны, сумок нет. */
    reset() {
      arsenal.reset();
      loot.reset();
      putAway();
      hold(arsenal.slots[0]);
    },
    drawMap: loot.drawMap,
    usable, select, pull, release, reload,
    boost: sprint.boost,
    lookSpeed: () => (armed() ? 1 - VIEWS[state.name].zoom * aim.value : 1),
    walkSpeed: () => (armed() ? 1 - (1 - WALK) * aim.value : 1),
    /** Целится ли игрок. */
    get aiming() {
      return armed() && state.aiming;
    },
    /** Пока on, прицел почти не гуляет, но дыхания хватает ненадолго. */
    holdBreath: (on) => (breathless = on),
    running: (wanted, forward) => sprint.ask(wanted && !calm, forward, armed() && (state.aiming || state.trigger)),
    view(pitch, yaw, roll, camera) {
      if (!armed()) return [pitch, yaw, roll];
      const { turn, zoom } = recoil.view();
      camera.fov *= (1 + zoom) * (1 - VIEWS[state.name].zoom * aim.value);
      const [up, aside] = sway.turn(state.name, { crouched: footwork.crouched, moving: accuracy.moving }).map((value) => value * aim.value);
      return shakeView([pitch + up, yaw + aside, roll], stance, turn, sprint.look(game.player.bobPhase || 0), aim.value);
    },
    draw(kit) {
      loot.draw(kit);
      shells.draw(kit);
    },
  };
};
