import { ESCALATOR_SLOPE } from '../metro-station/kit.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Crowd } from '../../people/crowd/create-crowd.ts';
import type { CrowdPerson } from '../../people/walkers/kit.ts';
import type { MetroPlace } from '../metro-ride.ts';
import type { StationPerson } from '../metro-station/station-mesh-builder.ts';
import type { Passenger } from './passengers.ts';
import type { MetroStage } from './stage.ts';

const { random } = Math;

/** так помечены стоящие на эскалаторе: их место зависит от движения ленты */
const ESCALATOR_RIDER_MATERIAL = 19;

interface ActorPose {
  sit?: Flag;
  /** насколько сдвинуть прошлое место: от этого зависит, шагает ли фигура */
  still?: number;
}

/** едущие в вагонах общие для обоих поездов, их ключ: номер */
type ActorKey = Passenger | StationPerson | number;

interface VisiblePeopleParts {
  metro: MetroPlace;
  stage: MetroStage;
  crowd: Passenger[];
}

/** кого видно вокруг игрока: пассажиры, люди на скамейках и эскалаторе, едущие в вагонах */
export const createVisiblePeople = ({ metro, stage, crowd }: VisiblePeopleParts) => {
  const actorByKey = new Map<ActorKey, CrowdPerson>();

  const actorFor = (actorKey: ActorKey, x: number, height: number, z: number, yaw: number, options: ActorPose) => {
    let actor = actorByKey.get(actorKey)!;
    if (!actor) {
      actor = {
        seed: random(),
        heightScale: 0.93 + random() * 0.13,
        isStationary: 1,
        speed: 1,
      } as CrowdPerson;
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

  const collectPassengers = (visibleActors: CrowdPerson[], peopleRenderer: Crowd, dt: number) => {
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

  const collectEscalatorRider = (visibleActors: CrowdPerson[], rider: StationPerson) => {
    const direction = Math.sign(rider.a!);
    const travelled = (((Math.abs(rider.a!) - direction * stage.uniforms.uEt.value) % 68) + 68) % 68;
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

  const collectStationPeople = (visibleActors: CrowdPerson[]) => {
    for (const person of stage.stationMeshes[metro.layout].ppl!) {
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

  const collectTrainPeople = (visibleActors: CrowdPerson[]) => {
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

  return (peopleRenderer: Crowd, dt: number) => {
    const visibleActors: CrowdPerson[] = [];
    collectPassengers(visibleActors, peopleRenderer, dt);
    collectStationPeople(visibleActors);
    collectTrainPeople(visibleActors);
    return visibleActors;
  };
};
