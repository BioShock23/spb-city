import { addRollerCoaster } from './roller-coaster.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const firstCoasterTrack = [
  -3677, 3788, 4, -3640, 3780, 17, -3598, 3771, 33, -3575, 3771, 31, -3563, 3778, 24, -3559, 3786, 16, -3559, 3809, 3, -3564, 3816, 6,
  -3576, 3827, 13, -3590, 3829.4, 18, -3610, 3829.8, 5, -3628, 3830, 12, -3655, 3813, 3.5, -3668, 3807, 10, -3683, 3799, 4, -3693, 3792, 8,
  -3702, 3779, 13, -3705, 3762, 4, -3707, 3748, 9, -3711, 3737, 13, -3721, 3728, 10, -3733, 3723, 7, -3740, 3719, 9, -3745, 3714, 11, -3747,
  3705, 12, -3746, 3697, 10, -3741, 3692, 7, -3727, 3689, 4, -3714, 3688, 3, -3709, 3691, 3, -3703, 3732, 8, -3696, 3774, 3, -3692, 3783, 3,
  -3684, 3787, 3,
];

const loopCoasterTrack = [
  -3896, 3809, 3, -3894, 3804, 4, -3897, 3799, 6, -3914, 3790, 9, -3911, 3785.5, 10, -3901, 3789, 8, -3890, 3787, 5, -3880, 3779, 8, -3872,
  3768, 12, -3871, 3760, 10, -3874, 3752, 5, -3883, 3741, 4, -3894, 3732, 11, -3904, 3723, 16, -3909, 3720.4, 12, -3913, 3719.2, 7, -3917,
  3718.4, 4, -3951, 3718, 3.2, -3955, 3713, 7, -3959, 3701, 17, -3963, 3696, 22, -3968, 3693, 27, -3980, 3690, 35, -3990, 3690.4, 38, -3998,
  3695, 37, -4002, 3705, 32, -4004, 3715, 22, -4009, 3728, 12, -4006, 3740, 5, -3998, 3752, 2.6, -3993, 3758, 2, -3930, 3810, 1.6, -3932,
  3817, 1.6, -3917, 3829, 1.6, -3904, 3837, 2, -3897, 3838, 3, -3888, 3833, 4, -3882, 3825, 5, -3885, 3818, 4, -3891, 3812.6, 3,
];

/** решётчатая башня с каруселью на цепях */
const addSwingTower = (mesh: MeshBuilder) => {
  mesh.at(-3725, 3765);
  const steelColor = [196, 202, 210];
  for (let i = 0; i < 26; i++) {
    for (let face = 0; face < 4; face++) {
      const angle = (face * Math.PI) / 2 + Math.PI / 4;
      const nextAngle = angle + Math.PI / 2;
      const towerRadius = 1.7;
      const y = i * 3;
      mesh.bar(
        Math.cos(angle) * towerRadius,
        y,
        Math.sin(angle) * towerRadius,
        Math.cos(nextAngle) * towerRadius,
        y + 3,
        Math.sin(nextAngle) * towerRadius,
        0.07,
        17,
        steelColor,
      );
      if (!(i % 5)) {
        mesh.bar(
          Math.cos(angle) * towerRadius,
          y,
          Math.sin(angle) * towerRadius,
          Math.cos(angle) * towerRadius,
          Math.min(78, y + 15),
          Math.sin(angle) * towerRadius,
          0.16,
          17,
          steelColor,
        );
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    mesh
      .bar(0, 42.5, 0, Math.cos(angle) * 8, 43.4, Math.sin(angle) * 8, 0.14, 17, [220, 180, 60])
      .bar(Math.cos(angle) * 8, 43.4, Math.sin(angle) * 8, Math.cos(angle) * 9, 37, Math.sin(angle) * 9, 0.03, 17, steelColor)
      .box(Math.cos(angle) * 9, 36.4, Math.sin(angle) * 9, 1, 0.8, 0.6, 17, [190, 44, 40]);
  }
  mesh
    .lathe(
      0,
      78,
      0,
      [
        [2.6, 0],
        [2.6, 0.5],
        [0.1, 3],
      ],
      17,
      [220, 180, 60],
      {
        segments: 12,
      },
    )
    .round(0, 0, 3);
};

/** парк аттракционов на Крестовском острове */
export const addDivoOstrov = (mesh: MeshBuilder) => {
  addSwingTower(mesh);
  addRollerCoaster(mesh, firstCoasterTrack, [34, 44, 74], [164, 176, 60]);
  addRollerCoaster(mesh, loopCoasterTrack, [62, 150, 206], [234, 236, 238], [23, 13.5]);
};
