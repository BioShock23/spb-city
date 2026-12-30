import { Points } from 'three';
import type { BufferGeometry, Scene } from 'three';
import type { CreateMaterial, EngineMaterial } from '../../render/materials.ts';

/** добавляет в сцену прозрачные точки; видимость им включает отдельный проход */
/** `on`: рисовать в этом кадре, `any`: есть хоть одна капля */
export type SprayPoints = Points<BufferGeometry, EngineMaterial> & { on?: boolean; any?: boolean };

export type AddPoints = ReturnType<typeof createPointsAdder>;

export function createPointsAdder({ makeShader, scene }: { makeShader: CreateMaterial; scene: Scene }) {
  return (geometry: BufferGeometry, vertexShader: string, fragmentShader: string, renderOrder: number): SprayPoints => {
    const points = new Points(
      geometry,
      makeShader(
        vertexShader,
        fragmentShader,
        {},
        {
          transparent: true,
          depthWrite: false,
        },
      ),
    );
    points.frustumCulled = false;
    points.renderOrder = renderOrder;
    points.visible = false;
    scene.add(points);
    return points;
  };
}
