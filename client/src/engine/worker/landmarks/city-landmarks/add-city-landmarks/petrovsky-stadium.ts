import { addFootballPitch } from './football-pitch.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** стадион «Петровский» */
export function addPetrovskyStadium(mesh: MeshBuilder) {
  addFootballPitch(mesh, { x: -1647.7, y: 1435.8, turn: 54.4, pitchLength: 110, pitchWidth: 72 });
  const stadiumConcrete = [186, 182, 174];
  const ovalStyle = {
    segments: 72,
    scaleZ: 0.64,
    hard: 1,
  };
  const standSteps = [];
  for (let i = 0; i <= 13; i++) {
    const radius = 108 - i * 2.35;
    const height = 13 - i * 0.82;
    standSteps.push([radius, height]);
    if (i < 13) {
      standSteps.push([radius - 2.35, height]);
    }
  }
  standSteps.push([standSteps[standSteps.length - 1][0], 0]);
  mesh.lathe(
    0,
    0,
    0,
    [
      [110, 0],
      [111.5, 13.4],
      [109, 14.4],
      [108, 14.4],
      [108, 13],
    ],
    2,
    stadiumConcrete,
    ovalStyle,
  );
  for (let i = 0; i < standSteps.length - 1; i++) {
    mesh.lathe(
      0,
      0,
      0,
      [standSteps[i], standSteps[i + 1]],
      15,
      i % 2
        ? [178, 176, 170]
        : [
            [64, 112, 176],
            [64, 112, 176],
            [86, 142, 196],
          ][(i >> 1) % 3],
      ovalStyle,
    );
  }
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    mesh.bar(
      Math.cos(angle) * 111.2,
      0,
      Math.sin(angle) * 111.2 * 0.64,
      Math.cos(angle) * 112.8,
      13.6,
      Math.sin(angle) * 112.8 * 0.64,
      0.5,
      2,
      stadiumConcrete,
    );
  }
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2;
    mesh.lathe(
      0,
      0,
      0,
      [
        [110.9, 4.6],
        [111.4, 10.6],
      ],
      15,
      [58, 66, 74],
      {
        segments: 2,
        scaleZ: 0.64,
        startAngle: angle + 0.02,
        arc: 0.115,
      },
    );
  }
  for (const sideX of [1, -1]) {
    for (const sideZ of [1, -1]) {
      const mastX = sideX * 98;
      const mastZ = sideZ * 60;
      mesh.bar(mastX, 0, mastZ, mastX, 47, mastZ, 1.1, 17, [150, 154, 158], 0.6);
      const heading = Math.atan2(-mastZ, -mastX);
      for (let column = -3; column <= 3; column++) {
        for (let row = 0; row < 4; row++) {
          const lampX = mastX - Math.sin(heading) * column * 1.5 + Math.cos(heading) * 0.5;
          const lampZ = mastZ + Math.cos(heading) * column * 1.5 + Math.sin(heading) * 0.5;
          mesh.ball(lampX, 45 + row * 1.5, lampZ, 0.55, 0.55, 0.55, 19, [255, 246, 224], 6);
        }
      }
      for (const barY of [45, 46.5, 48, 49.5]) {
        mesh.bar(
          mastX - Math.sin(heading) * 5,
          barY,
          mastZ + Math.cos(heading) * 5,
          mastX + Math.sin(heading) * 5,
          barY,
          mastZ - Math.cos(heading) * 5,
          0.12,
          17,
          [120, 124, 128],
        );
      }
      for (const offset of [-4.8, 0, 4.8]) {
        mesh.bar(
          mastX - Math.sin(heading) * offset,
          offset ? 44.4 : 46.5,
          mastZ + Math.cos(heading) * offset,
          mastX - Math.sin(heading) * offset,
          50.2,
          mastZ + Math.cos(heading) * offset,
          0.2,
          17,
          [120, 124, 128],
        );
      }
      mesh
        .bar(
          mastX - Math.sin(heading) * 5,
          44.4,
          mastZ + Math.cos(heading) * 5,
          mastX + Math.sin(heading) * 5,
          44.4,
          mastZ - Math.cos(heading) * 5,
          0.25,
          17,
          [120, 124, 128],
        )
        .bar(
          mastX - Math.sin(heading) * 5,
          50.2,
          mastZ + Math.cos(heading) * 5,
          mastX + Math.sin(heading) * 5,
          50.2,
          mastZ - Math.cos(heading) * 5,
          0.25,
          17,
          [120, 124, 128],
        );
      mesh.round(mastX, mastZ, 1.4);
    }
  }
  let previous = null;
  for (let i = 0; i <= 40; i++) {
    const angle = (i / 40) * Math.PI * 2;
    const spot = mesh.w(Math.cos(angle) * 111, Math.sin(angle) * 71);
    if (previous) {
      mesh.solids.push([previous[0], -previous[1], spot[0], -spot[1]]);
    }
    previous = spot;
  }
}
