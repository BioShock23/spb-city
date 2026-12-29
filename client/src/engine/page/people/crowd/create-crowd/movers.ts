// @ts-nocheck
/** идущие рядом: между расчётами толпы их двигают на каждом кадре */
export function createMovers() {
  const movers = [];
  let moverCount = 0;
  return {
    clear() {
      moverCount = 0;
    },
    getMovers: () => ({
      movers,
      count: moverCount,
    }),
    /** legScale: рост человека, 0 вдали: там ноги между расчётами стоят */
    add(person, mesh, offset: number, clip, legScale: number) {
      const mover =
        movers[moverCount] ||
        (movers[moverCount] = {
          a: null,
          mesh: null,
          instanceOffset: 0,
          x: 0,
          z: 0,
          framesPerSecond: 0,
          lastFrame: 0,
        });
      const speed = person.gaitSpeed * person.heightScale;
      moverCount++;
      mover.a = person;
      mover.mesh = mesh;
      mover.instanceOffset = offset;
      mover.x = Math.sin(person.yaw) * speed;
      mover.z = -Math.cos(person.yaw) * speed;
      mover.framesPerSecond = legScale ? (speed / (legScale * clip.strideLength * Math.max(person.walkAmount, 0.45))) * clip[0] : 0;
      mover.lastFrame = clip.firstFrame + clip[0];
    },
    glide(dt: number) {
      for (let i = 0; i < moverCount; i++) {
        const mover = movers[i];
        const buffer = mover.mesh.D;
        const values = buffer.array;
        const offset = mover.instanceOffset;
        values[offset] += mover.x * dt;
        values[offset + 2] += mover.z * dt;
        values[offset + 8] = Math.min(mover.lastFrame, values[offset + 8] + mover.framesPerSecond * dt);
        if (!buffer.updateRanges.length) {
          buffer.addUpdateRange(0, mover.mesh.n * 20);
          buffer.needsUpdate = true;
        }
      }
    },
  };
}
