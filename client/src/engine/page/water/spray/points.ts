// @ts-nocheck
import { Points } from 'three';

/** добавляет в сцену прозрачные точки; видимость им включает отдельный проход */
export function createPointsAdder({ makeShader, scene }) {
  return (geometry, vertexShader, fragmentShader, renderOrder: number) => {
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
