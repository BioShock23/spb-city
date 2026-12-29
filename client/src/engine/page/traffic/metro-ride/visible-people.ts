// @ts-nocheck
import { ESCALATOR_SLOPE } from '../metro-station/kit.ts';

const { random } = Math;

/** так помечены стоящие на эскалаторе: их место зависит от движения ленты */
const ESCALATOR_RIDER_MATERIAL = 19;

/** кого видно вокруг игрока: пассажиры, люди на скамейках и эскалаторе, едущие в вагонах */
export const createVisiblePeople = ({ metro, stage, crowd }) => {
  const actorByKey = new Map();

  const actorFor = (actorKey: number, x: number, height: number, z: number, yaw, options) => {
    let actor = actorByKey.get(actorKey);
    if (!actor) {
      actor = {
        seed: random(),
        heightScale: 0.93 + random() * 0.13,
        isStationary: 1,
        speed: 1,
      };
      actorByKey.set(actorKey, actor);
    }
    if (options.sit) {
      actor.sit = 1;
      actor.act ||= {
        clip: ['sit', 'sitPh', 'sitPh', 'sitTalk'][(random() * 4) | 0],
        endsAt: 1000000000,
      };
    }
    actor.x = x;
    actor.y = -z;
    actor.z = height - (options.sit ? 0.14 : 0.17);
    actor.yaw = yaw;
    if (options.still) {
      actor.previousX = actor.x - options.still;
      actor.previousY = actor.y;
    }
    return actor;
  };

  const collectPassengers = (visibleActors, peopleRenderer, dt: number) => {
    for (const passenger of crowd) {
      if (!passenger.on) {
        actorByKey.delete(passenger);
        continue;
      }
      if (Math.abs(passenger.z - metro.z) > 130) {
        continue;
      }
      const passengerActor = actorFor(
        passenger,
        passenger.x,
        Math.abs(passenger.x) > 9.45 - metro.trackShift ? 0.03 : 0,
        passenger.z,
        passenger.a,
        passenger.state == 'ride'
          ? {
              still: passenger.walkAmount > 0.1 ? 1.1 * dt : 0.000001,
            }
          : {},
      );
      if (Math.abs(passenger.z - metro.z) < 20) {
        peopleRenderer.live(passengerActor, dt);
      }
      visibleActors.push(passengerActor);
    }
  };

  const collectEscalatorRider = (visibleActors, rider: number) => {
    const direction = Math.sign(rider.a);
    const travelled = (((Math.abs(rider.a) - direction * stage.uniforms.uEt.value) % 68) + 68) % 68;
    if (travelled < 1) {
      return;
    }
    const riderActor = actorFor(rider, rider.x, rider.y + travelled * ESCALATOR_SLOPE, rider.z + travelled, rider.r, {
      still: 0.000001,
    });
    if (rider.lastTravelled !== undefined && Math.abs(travelled - rider.lastTravelled) > 30) {
      actorByKey.delete(rider);
    }
    rider.lastTravelled = travelled;
    visibleActors.push(riderActor);
  };

  const collectStationPeople = (visibleActors) => {
    for (const person of stage.stationMeshes[metro.layout].ppl) {
      if (person.materialId == ESCALATOR_RIDER_MATERIAL) {
        collectEscalatorRider(visibleActors, person);
      } else if (Math.abs(person.z - metro.z) < 60) {
        visibleActors.push(
          actorFor(person, person.x, person.y, person.z, person.r, {
            sit: person.sit,
            still: 0.000001,
          }),
        );
      }
    }
  };

  const collectTrainPeople = (visibleActors) => {
    metro.trains.forEach((train, trainIndex: number) => {
      if (train.phase == 'away') {
        return;
      }
      const side = train.g;
      stage.trainPeople.forEach((rider, riderIndex: number) => {
        const riderZ = side * (rider.z + train.trackOffset);
        const riderX = side * (rider.x - metro.trackShift);
        if (Math.abs(riderZ - metro.z) < 60) {
          visibleActors.push(
            actorFor(trainIndex * 1000 + riderIndex, riderX, rider.y, riderZ, rider.r + (side < 0 ? Math.PI : 0), {
              sit: rider.sit,
              still: 0.000001,
            }),
          );
        }
      });
    });
  };

  return (peopleRenderer, dt: number) => {
    const visibleActors = [];
    collectPassengers(visibleActors, peopleRenderer, dt);
    collectStationPeople(visibleActors);
    collectTrainPeople(visibleActors);
    return visibleActors;
  };
};
