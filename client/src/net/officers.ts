// @ts-nocheck
import { fallAmount } from '../people/body.ts';
import { lyingPose } from '../people/scene-pose.ts';
import { MASS } from '../police/chase/fleet.ts';
import { MODELS } from '../police/chase/models.ts';
import { createSiren } from '../police/chase/siren.ts';
import { createSquadPlace } from '../police/squad/place.ts';
import { aimPose, walkPose } from '../police/squad/poses.ts';
import { createCars } from './cars.ts';
import { walk } from './gait.ts';
import { createTrack } from './track.ts';
import { createTroupe } from './troupe.ts';

const SLOTS = 16;
const NUMBERS = 256;
const BEHIND = 220;
const SILENCE = 1500;
const LONG_AGO = 60;
const DEGREES = 180 / Math.PI;
const BARREL = 0.24;
const CREDIT = 2000;

const idOf = (owner: number, number: number) => owner * NUMBERS + number;
const numberOf = (id: number) => id % NUMBERS;
const ownerOf = (id: number) => Math.floor(id / NUMBERS);

const poseOf = (cop) => {
  if (cop.dead) return lyingPose(walkPose({ phase: 0, pace: 0 }), { sign: -1, amount: fallAmount(cop.dead) });
  return cop.weapon === 'empty' ? walkPose(cop) : aimPose({ ...cop, pitch: cop.pitch * DEGREES });
};

const lookOf = (id: number) => ({ ...MODELS[id % MODELS.length], big: 1.03 });

/** Полиция, которая гонится за другими игроками: её ведут их игры, здесь она видна и слышна. */
export const createOfficers = (game, { onFall, onKill, local = () => performance.now() }) => {
  const near = new Map();
  const heard = new Map();
  const wounded = new Map();
  const cars = createCars(game, { lookOf, mass: MASS, driverOf: (id) => ({ target: ownerOf(id), officer: numberOf(id) }) });
  const units = [];
  const siren = createSiren(game, { level: 1 }, units);
  const troupe = createTroupe(game, { place: { ...createSquadPlace('police-of-others', SLOTS), untouchable: true }, slots: SLOTS, poseOf, onFall });

  const forget = (owner: number) => {
    heard.delete(owner);
    for (const id of near.keys()) if (ownerOf(id) === owner) near.delete(id);
  };

  const creditKill = (id: number) => {
    if (local() - (wounded.get(id) ?? -Infinity) < CREDIT) onKill?.();
    wounded.delete(id);
  };

  const see = (id: number, { health, motion }) => {
    if (!near.has(id)) near.set(id, { track: createTrack(BEHIND), phase: 0, shown: null, health, dead: health ? 0 : LONG_AGO });
    const officer = near.get(id);
    if (officer.health && !health) creditKill(id);
    officer.health = health;
    officer.track.push(motion);
  };

  return {
    receive({ id: owner, officers }) {
      const present = new Set(officers.map(({ number }) => idOf(owner, number)));
      for (const id of near.keys()) if (ownerOf(id) === owner && !present.has(id)) near.delete(id);
      heard.set(owner, local());
      for (const officer of officers) see(idOf(owner, officer.number), officer);
    },
    forget,
    clear() {
      near.clear();
      heard.clear();
    },
    place: (owner: number, number: number) => near.get(idOf(owner, number))?.shown,
    /** Этот игрок попал в чужого полицейского. */
    hit: (owner: number, number: number) => wounded.set(idOf(owner, number), local()),
    nudge: (owner: number, number: number, push) => near.get(idOf(owner, number))?.track.nudge(push),
    recoil(owner: number, number: number) {
      const officer = near.get(idOf(owner, number));
      if (officer) officer.kick = 1;
    },
    muzzle: (owner: number, number: number) => troupe.muzzle(idOf(owner, number), () => BARREL),
    targets: () => troupe.targets().map(({ id, ...target }) => ({ ...target, id: ownerOf(id), officer: numberOf(id) })),
    step(now: number, dt: number) {
      for (const [owner, moment] of heard) if (local() - moment > SILENCE) forget(owner);
      const shown = [...near].map(([id, officer]) => {
        const place = officer.track.show(now, dt);
        walk(officer, place, dt);
        return { ...place, id, phase: officer.phase, pace: officer.pace, dead: officer.dead, kick: officer.kick };
      });
      const onFoot = shown.filter(({ mode }) => mode !== 'car');
      troupe.show(onFoot, onFoot.length > 0);
      if (!near.size) troupe.dismiss();
      cars.show(shown.filter(({ mode }) => mode === 'car'));
      units.splice(0, units.length, ...cars.all().map((body) => ({ body })));
      siren.step(dt);
    },
    all: () => [...near].flatMap(([id, { shown, health }]) => (shown ? [{ ...shown, id, health }] : [])),
    lights: siren.lights,
  };
};
