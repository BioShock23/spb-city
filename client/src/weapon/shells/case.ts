const SIDES = 8;

const rim = Array.from({ length: SIDES + 1 }, (_, i) => [Math.cos((i / SIDES) * Math.PI * 2), Math.sin((i / SIDES) * Math.PI * 2)]);

/** Гильза вдоль оси z: стенка корпуса, латунное донце (base равен 1) и две крышки. */
export const buildCase = () => {
  const [position, normal, base]: number[][] = [[], [], []];
  const addQuad = (points: number[][], normals: number[][], brass: number) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      position.push(...points[i]);
      normal.push(...normals[i]);
      base.push(brass);
    }
  };
  for (let i = 0; i < SIDES; i++) {
    const [[ax, ay], [bx, by]] = [rim[i], rim[i + 1]];
    for (const [from, to, brass] of [[-0.5, 0.2, 0], [0.2, 0.5, 1]])
      addQuad([[ax, ay, from], [bx, by, from], [bx, by, to], [ax, ay, to]], [[ax, ay, 0], [bx, by, 0], [bx, by, 0], [ax, ay, 0]], brass);
    for (const [z, brass] of [[-0.5, 0], [0.5, 1]])
      addQuad([[0, 0, z], [ax, ay, z], [bx, by, z], [0, 0, z]], Array(4).fill([0, 0, Math.sign(z)]), brass);
  }
  return { position, normal, base };
};
