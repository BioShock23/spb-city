import { lampGold } from '../colors.ts';
import { isaacBronze, isaacRedGranite, isaacStone } from './colors.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** смотровая площадка с перилами */
const addViewingGallery = (mesh: MeshBuilder) => {
  mesh.lathe(
    0,
    42,
    0,
    [
      [19.5, 0],
      [19.5, 3],
      [13.3, 3],
    ],
    15,
    isaacStone,
    {
      segments: 48,
    },
  );
  mesh.box(0, 42, 0, 70.6, 0.1, 42.6, 3, [132, 140, 134]).box(0, 31.6, 0, 77.4, 0.08, 49.4, 3, [132, 140, 134]);
  mesh
    .lathe(
      0,
      46.02,
      0,
      [
        [19.24, 0],
        [19.24, 0.07],
        [19.36, 0.07],
        [19.36, 0],
      ],
      23,
      [34, 36, 38],
      {
        segments: 72,
        hard: 1,
      },
    )
    .lathe(
      0,
      45.12,
      0,
      [
        [19.27, 0],
        [19.27, 0.05],
        [19.33, 0.05],
        [19.33, 0],
      ],
      23,
      [34, 36, 38],
      {
        segments: 72,
        hard: 1,
      },
    );
  for (let i = 0; i < 240; i++) {
    const angle = (i / 240) * Math.PI * 2;
    const isMajor = i % 10 == 0;
    mesh.bar(
      Math.cos(angle) * 19.3,
      45,
      Math.sin(angle) * 19.3,
      Math.cos(angle) * 19.3,
      isMajor ? 46.2 : 46.04,
      Math.sin(angle) * 19.3,
      isMajor ? 0.045 : 0.014,
      23,
      [34, 36, 38],
    );
  }
};

/** барабан с окнами за кругом колонн, над колоннами статуи */
const addDrum = (mesh: MeshBuilder) => {
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    mesh.shaft(Math.cos(angle) * 16.9, 45, Math.sin(angle) * 16.9, 0.74, 14, 16, isaacRedGranite, {
      baseMaterial: 23,
      baseColor: isaacBronze,
      capitalMaterial: 23,
      capitalColor: isaacBronze,
    });
    mesh.man(Math.cos(angle) * 17, 62.6, Math.sin(angle) * 17, 2);
  }
  mesh.lathe(
    0,
    45,
    0,
    [
      [13.4, 0],
      [13.4, 14],
    ],
    15,
    isaacStone,
    {
      segments: 48,
    },
  );
  for (let i = 0; i < 12; i++) {
    const angle = ((i + 0.5) / 12) * Math.PI * 2;
    mesh.lathe(
      0,
      47,
      0,
      [
        [13.5, 0],
        [13.5, 8],
      ],
      18,
      [50, 54, 60],
      {
        segments: 3,
        startAngle: angle - 0.09,
        arc: 0.18,
      },
    );
  }
};

/** верхний ярус барабана */
const addUpperDrum = (mesh: MeshBuilder) => {
  mesh.lathe(
    0,
    59,
    0,
    [
      [17.8, 0],
      [18.4, 1.4],
      [18.4, 2.2],
      [17.6, 2.4],
      [17.6, 3.6],
      [14, 3.6],
      [13.6, 4],
      [13.6, 14.5],
      [14.6, 15.2],
      [14.6, 16.2],
      [13.4, 16.4],
    ],
    15,
    isaacStone,
    {
      segments: 48,
    },
  );
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    mesh.lathe(
      0,
      65,
      0,
      [
        [13.7, 0],
        [13.7, 5.4],
      ],
      18,
      [50, 54, 60],
      {
        segments: 2,
        startAngle: angle - 0.05,
        arc: 0.1,
      },
    );
  }
};

/** золотой купол с рёбрами, фонарь и крест */
const addGildedDome = (mesh: MeshBuilder) => {
  const domeProfile = [];
  for (let i = 0; i <= 16; i++) {
    const angle = (i / 16) * 1.42;
    domeProfile.push([Math.cos(angle) * 13.2, Math.sin(angle) * 15.6]);
  }
  mesh.lathe(0, 75.2, 0, domeProfile, 11, lampGold, {
    segments: 48,
  });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    for (let j = 0; j < 11; j++) {
      const fromLat = (j / 12) * 1.42;
      const toLat = ((j + 1) / 12) * 1.42;
      mesh.bar(
        Math.cos(angle) * Math.cos(fromLat) * 13.25,
        75.2 + Math.sin(fromLat) * 15.6,
        Math.sin(angle) * Math.cos(fromLat) * 13.25,
        Math.cos(angle) * Math.cos(toLat) * 13.25,
        75.2 + Math.sin(toLat) * 15.6,
        Math.sin(angle) * Math.cos(toLat) * 13.25,
        0.17,
        11,
        lampGold,
      );
    }
  }
  mesh
    .lathe(
      0,
      90.3,
      0,
      [
        [2.9, 0],
        [2.9, 0.6],
        [2.3, 0.7],
        [2.3, 5],
        [2.9, 5.3],
        [2.6, 5.8],
        [1.9, 7.2],
        [0.5, 8.4],
        [0.2, 9],
      ],
      11,
      lampGold,
      {
        segments: 20,
      },
    )
    .cross(0, 98.9, 0, 2.6);
};

/** главный купол */
export const addDome = (mesh: MeshBuilder) => {
  addViewingGallery(mesh);
  addDrum(mesh);
  addUpperDrum(mesh);
  addGildedDome(mesh);
};
