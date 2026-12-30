import type { BuildingParts } from '../buildings.ts';
/** портик с колоннами на плитах */
export function addPortico({ facade, edge, building, mesh }: Pick<BuildingParts, 'facade' | 'edge' | 'building' | 'mesh'>) {
  const { baseY } = building;
  const { width, normalX, normalY } = edge;
  const { grid, pointAt, vertexAt, dirX, dirY } = facade;
  const columnBays = grid.bayCount % 2 ? 5 : grid.bayCount > 9 ? 6 : 4;
  const sideBays = (grid.bayCount - columnBays) / 2;
  const bayWidth = grid.bayWidth;
  const porticoBase = baseY + grid.firstFloorY + 2 * grid.floorHeight + 0.06;
  const porticoTop = baseY + grid.firstFloorY + (grid.floorCount - 1) * grid.floorHeight - 0.12;
  const columnRadius = 0.36;
  const stoneColor = [222, 214, 198];
  const porticoStart = Math.max(0, sideBays * bayWidth - 0.7);
  const porticoEnd = Math.min(width, (sideBays + columnBays) * bayWidth + 0.7);
  const addSlab = (start: number, span: number, depth: number, y: number, height: number) => {
    const frontStart = pointAt(start, depth);
    const frontEnd = pointAt(start + span, depth);
    const backEnd = pointAt(start + span, 0);
    const backStart = pointAt(start, 0);
    const addFace = (from: number[], to: number[], normal: number[]) =>
      mesh.quad(
        vertexAt(from, y, normal, stoneColor),
        vertexAt(to, y, normal, stoneColor),
        vertexAt(to, y + height, normal, stoneColor),
        vertexAt(from, y + height, normal, stoneColor),
      );
    addFace(frontStart, frontEnd, [normalX, 0, -normalY]);
    addFace(frontEnd, backEnd, [dirX, 0, -dirY]);
    addFace(backStart, frontStart, [-dirX, 0, dirY]);
    const up = [0, 1, 0];
    const down = [0, -1, 0];
    mesh.quad(
      vertexAt(frontStart, y + height, up, stoneColor),
      vertexAt(frontEnd, y + height, up, stoneColor),
      vertexAt(backEnd, y + height, up, stoneColor),
      vertexAt(backStart, y + height, up, stoneColor),
    );
    mesh.quad(
      vertexAt(backStart, y, down, stoneColor),
      vertexAt(backEnd, y, down, stoneColor),
      vertexAt(frontEnd, y, down, stoneColor),
      vertexAt(frontStart, y, down, stoneColor),
    );
  };
  addSlab(porticoStart, porticoEnd - porticoStart, 0.62, porticoBase - 0.24, 0.24);
  addSlab(porticoStart, porticoEnd - porticoStart, 0.5, porticoTop, 0.42);
  addSlab(porticoStart - 0.08, porticoEnd - porticoStart + 0.16, 0.66, porticoTop + 0.42, 0.14);
  for (let column = 0; column <= columnBays; column++) {
    const center = (sideBays + column) * bayWidth;
    addSlab(center - 0.48, 0.96, 0.54, porticoBase, 0.2);
    addSlab(center - 0.46, 0.92, 0.52, porticoTop - 0.16, 0.16);
    const columnVertex = (angle: number, y: number, radius: number) => {
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      return vertexAt(
        pointAt(center + sin * radius, cos * radius + 0.02),
        y,
        [dirX * sin + normalX * cos, 0, -(dirY * sin + normalY * cos)],
        stoneColor,
      );
    };
    for (let k = 0; k < 6; k++) {
      const fromAngle = (k / 6 - 0.5) * Math.PI;
      const toAngle = ((k + 1) / 6 - 0.5) * Math.PI;
      for (const [lowRadius, highRadius, lowY, highY] of [
        [columnRadius * 1.22, columnRadius * 1.02, porticoBase + 0.2, porticoBase + 0.42],
        [columnRadius, columnRadius * 0.86, porticoBase + 0.42, porticoTop - 0.5],
        [columnRadius * 0.88, columnRadius * 1.25, porticoTop - 0.5, porticoTop - 0.16],
      ]) {
        mesh.quad(
          columnVertex(fromAngle, lowY, lowRadius),
          columnVertex(toAngle, lowY, lowRadius),
          columnVertex(toAngle, highY, highRadius),
          columnVertex(fromAngle, highY, highRadius),
        );
      }
    }
  }
}
