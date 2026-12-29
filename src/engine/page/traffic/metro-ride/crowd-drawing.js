import { createCrowd, crowdFragment, crowdVertex } from '../../people/crowd/create-crowd.js';
import { slowPeopleFragment } from '../../shaders/lite.js';
import { ESCALATOR_SLOPE } from '../metro-station/kit.js';
import { threeClasses } from '../metro-station.js';

const { random } = Math;

/** так помечены стоящие на эскалаторе: их место зависит от движения ленты */
const ESCALATOR_RIDER_MATERIAL = 19;

/** рисует пассажиров, сидящих на станции и едущих в вагонах общей толпой города */
export const createCrowdDrawing = ({ context, metro, stage, materials, crowdShaders, crowd }) => {
  const { player, sharedUniforms } = context;
  const { uniforms } = stage;
  const viewer = {
    x: 0,
    y: 0,
    yaw: 0,
    eyeHeight: 1.62,
  };
  const crowdMeshes = [];
  const actorByKey = new Map();
  let peopleRenderer;
  let lastPeopleTime = 0;

  const addCrowdMesh = (geometry, vertexSource, fragmentSource, crowdUniforms) => {
    const crowdMesh = new threeClasses.Mesh(
      geometry,
      materials.makeVariantMaterial(
        crowdShaders.vertex(vertexSource),
        crowdShaders.fragment(context.slow && fragmentSource === crowdFragment ? slowPeopleFragment : fragmentSource),
        0,
        {
          ...uniforms,
          uTime: sharedUniforms.uTime,
          ...crowdUniforms,
        },
      ),
    );
    crowdMesh.frustumCulled = false;
    stage.scene.add(crowdMesh);
    crowdMeshes.push(crowdMesh);
    return crowdMesh;
  };

  /** невидимый меш, чтобы шейдер толпы собрался вместе с остальными */
  const addShaderSample = () => {
    addCrowdMesh(new threeClasses.BufferGeometry(), crowdVertex, crowdFragment, {}).visible = false;
    crowdMeshes.pop();
  };

  const start = () => {
    peopleRenderer = createCrowd({
      add: addCrowdMesh,
      player: viewer,
      time: () => sharedUniforms.uTime.value,
      winter: context.winter || (() => false),
      rain: () => 0,
      night: () => 1,
      qual: context.qual || (() => 1),
      dry: 1,
    });
  };

  const actorFor = (actorKey, x, height, z, yaw, options) => {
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

  const collectPassengers = (visibleActors, dt) => {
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

  const collectEscalatorRider = (visibleActors, rider) => {
    const direction = Math.sign(rider.a);
    const travelled = (((Math.abs(rider.a) - direction * uniforms.uEt.value) % 68) + 68) % 68;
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
    metro.trains.forEach((train, trainIndex) => {
      if (train.phase == 'away') {
        return;
      }
      const side = train.g;
      stage.trainPeople.forEach((rider, riderIndex) => {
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

  const drawPeople = (dt) => {
    const visibleActors = [];
    collectPassengers(visibleActors, dt);
    collectStationPeople(visibleActors);
    collectTrainPeople(visibleActors);
    viewer.x = metro.x;
    viewer.y = -metro.z;
    viewer.yaw = player.yaw;
    peopleRenderer.draw(visibleActors, [0, 0]);
    for (const peopleMesh of crowdMeshes) {
      peopleMesh.visible = !!peopleMesh.userData.on;
    }
  };

  const animatePeople = () => {
    const now = sharedUniforms.uTime.value;
    const dt = Math.min(0.1, Math.max(0, now - lastPeopleTime));
    lastPeopleTime = now;
    drawPeople(dt);
  };

  return { start, addShaderSample, animatePeople };
};
