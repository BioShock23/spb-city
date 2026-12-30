/** расстояние от точки до ближайшей стены в заданную сторону, 0 если стены нет */
export type PointTest = (x: number, y: number) => boolean;

/** расстояние до стены в эту сторону, 0: стены нет */
export type DistanceToWall = ReturnType<typeof createWallProbe>;

export function createWallProbe({ isInBuilding, isInSolid }: { isInBuilding: PointTest; isInSolid: PointTest }) {
  return (x: number, y: number, directionX: number, directionY: number, maxDistance: number) => {
    for (let distance = 5; distance < maxDistance; distance += 0.75) {
      if (
        isInBuilding(x + directionX * distance, y + directionY * distance) ||
        isInSolid(x + directionX * distance, y + directionY * distance)
      ) {
        return distance;
      }
    }
    return 0;
  };
}
