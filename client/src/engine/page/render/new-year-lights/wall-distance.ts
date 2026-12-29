// @ts-nocheck
/** расстояние от точки до ближайшей стены в заданную сторону, 0 если стены нет */
export function createWallProbe({ isInBuilding, isInSolid }) {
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
