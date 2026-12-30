import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** башня Лахта центра */
export function addLakhtaTower(mesh: MeshBuilder) {
  mesh.at(-7679, 5346, 10);
  const lakhtaProfile = [];
  for (let i = 0; i <= 46; i++) {
    const y = i * 10;
    const share = y / 462;
    const radius = Math.max(0.25, 31 * (1 - Math.pow(share, 1.75)) * (1 + 0.1 * Math.sin(Math.min(1, share * 2) * Math.PI)));
    lakhtaProfile.push([radius, y]);
  }
  lakhtaProfile.push([0.1, 462]);
  const twistPerMeter = Math.PI / 2 / 462;
  mesh.lathe(0, 0, 0, lakhtaProfile, 18, [132, 158, 176], {
    segments: 5,
    flat: 1,
    twist: twistPerMeter,
  });
  mesh.lathe(
    0,
    0,
    0,
    lakhtaProfile.map(([radius, y]) => [radius * 0.985, y]),
    18,
    [156, 178, 190],
    {
      segments: 5,
      flat: 1,
      twist: twistPerMeter,
      startAngle: Math.PI / 5,
    },
  );
  mesh.round(0, 0, 36);
}
