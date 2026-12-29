// @ts-nocheck
import { createCrowd, crowdFragment, crowdVertex } from '../../people/crowd/create-crowd.ts';
import { slowPeopleFragment } from '../../shaders/lite.ts';
import { threeClasses } from '../metro-station.ts';
import { createVisiblePeople } from './visible-people.ts';

/** рисует людей в метро теми же фигурами, что и прохожих в городе */
export const createCrowdDrawing = ({ context, metro, stage, materials, crowdShaders, crowd }) => {
  const { player, sharedUniforms } = context;
  const viewer = {
    x: 0,
    y: 0,
    yaw: 0,
    eyeHeight: 1.62,
  };
  const crowdMeshes = [];
  const collectVisiblePeople = createVisiblePeople({ metro, stage, crowd });
  let peopleRenderer;
  let lastPeopleTime = 0;

  const addCrowdMesh = (geometry, vertexSource: string, fragmentSource: string, crowdUniforms) => {
    const crowdMesh = new threeClasses.Mesh(
      geometry,
      materials.makeVariantMaterial(
        crowdShaders.vertex(vertexSource),
        crowdShaders.fragment(context.slow && fragmentSource === crowdFragment ? slowPeopleFragment : fragmentSource),
        0,
        {
          ...stage.uniforms,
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

  const drawPeople = (dt: number) => {
    const visibleActors = collectVisiblePeople(peopleRenderer, dt);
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
