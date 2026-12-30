import { animalHypot, animalMax, animalMin, animalSin, easeAnimalPose, lookAngleTo } from './park-animals/kit.ts';
import { animalBehaviors } from './park-animals/animal-behaviors.ts';
import type { AnimalWorld, ParkAnimal } from './park-animals/animal-behaviors.ts';

/** енот полощет, смотрит и встаёт на задние лапы */
function updateRaccoon(animal: ParkAnimal, world: AnimalWorld, dt: number, lookAngle: typeof lookAngleTo) {
  const distance = animalHypot(world.x - animal.x, world.y - animal.y);
  const cycle = animal.elapsed % 19;
  animal.stateTimer -= dt;
  animal.cool -= dt;
  if (animal.state != 'up' && distance < 2.7 && animal.cool <= 0 && world.playerHeight < 3) {
    animal.state = 'up';
    animal.stateTimer = 5.5;
  } else if (animal.state == 'up' && (animal.stateTimer < 0 || distance > 4)) {
    animal.state = 'sit';
    animal.cool = distance > 4 ? 1 : 8;
  }
  let rearUp = 0.32;
  let washAmount = 0;
  let armAngle = -0.15;
  let headPitch = -0.42;
  let headYaw = 0;
  const rearRatio = () => rearUp / 0.12;
  if (animal.state == 'up') {
    rearUp = 1.22;
    armAngle = -0.35 + 0.05 * animalSin(animal.elapsed * 2.1);
    headYaw = lookAngle(animal, world, 1.25);
    headPitch =
      -1.22 +
      animalMin(0.75, Math.atan2(world.playerHeight + 1.65 - 0.55, animalMax(0.6, distance))) +
      0.03 * animalSin(animal.elapsed * 3);
  } else if (cycle < 9.5) {
    animal.gaitPhase += dt * 11;
    washAmount = 0.14;
    headPitch = -0.72 + 0.03 * animalSin(animal.gaitPhase * 0.5);
    headYaw = 0.12 * animalSin(animal.elapsed * 1.3);
  } else if (cycle < 13) {
    rearUp = 0.7;
    armAngle = 0.55 + 0.05 * animalSin(animal.elapsed * 13);
    headPitch = -0.75 + 0.05 * animalSin(animal.elapsed * 13 + 1);
  } else {
    const lookPhase = cycle - 13;
    headPitch = -0.2;
    headYaw = lookPhase < 2 ? 0.95 : lookPhase < 4 ? -0.95 : distance < 14 ? lookAngle(animal, world, 1.1) : 0.2;
  }
  animal.up = (animal.up || 0) + ((animal.state == 'up' ? 0.12 : 0.012) - (animal.up || 0)) * animalMin(1, dt * 7);
  return [rearUp, washAmount, armAngle, headPitch, headYaw, rearRatio()];
}

animalBehaviors.enot = (animal, world, dt: number) => easeAnimalPose(animal, dt, 7, ...updateRaccoon(animal, world, dt, lookAngleTo));
