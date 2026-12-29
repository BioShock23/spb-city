import { clamp } from '../../../../shared/math/scalar.js';
import { looseBodyTypes } from '../loose-body-types.js';

/** попадание в прохожего: он подпрыгивает, а зимой может ответить снежком */
export function createPeopleHits({ context, bodies, retaliations, isWinter }) {
  const { people: walkers, citySound: sound } = context;
  const knockPerson = (person, body, speed) => {
    if (!(person.jolt > 0)) {
      person.jolt = 1.5;
      person.hopSpeed = 1.9 + Math.min(0.7, speed * 0.05);
      person.hopHeight = 0.001;
      person.x += clamp(body.vx * 0.03, -0.25, 0.25);
      person.y -= clamp(body.vz * 0.03, -0.25, 0.25);
      if (isWinter() && body.bodyType === looseBodyTypes.snow[0] && retaliations.length < 2 && Math.random() < 0.6) {
        retaliations.push({
          a: person,
          throwDelay: 1.1,
        });
        person.jolt = 2.4;
      }
      if (sound.ouch) {
        sound.ouch(person.seed);
      }
    }
  };
  const hitPeople = () => {
    for (const body of bodies) {
      if (body.on && body.throwState == 1 && body.up) {
        for (const person of walkers) {
          if (person.yaw === null || person.jolt > 0) {
            continue;
          }
          const dx = person.x - body.x;
          const dy = person.y + body.z;
          if (dx * dx + dy * dy < 1.1 && body.y < (person.z || 0) + 2.3 && body.vx * body.vx + body.vz * body.vz > 9) {
            knockPerson(person, body, Math.sqrt(body.vx * body.vx + body.vz * body.vz));
          }
        }
      }
    }
  };
  const updateJolts = (dt) => {
    for (const walker of walkers) {
      if (walker.hopHeight > 0) {
        walker.hopSpeed -= 9.8 * dt;
        walker.hopHeight += walker.hopSpeed * dt;
        if (walker.hopHeight <= 0) {
          walker.hopHeight = 0;
        }
      }
      if (walker.jolt > 0) {
        walker.jolt -= dt;
      }
    }
  };
  return { hitPeople, updateJolts };
}
