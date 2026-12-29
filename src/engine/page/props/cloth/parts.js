/** полотна, верёвки с шестами и зонты: общий список вершин, у каждой части в нём своё место */
export function createClothParts() {
  const sheets = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  let vertexCount = 0;
  const addVertex = (rgba, u = -1, v = -1) => {
    colors.push(...rgba);
    uvs.push(u, v);
    return vertexCount++;
  };
  const createSheet = (columns, rows, isLite, kind) => {
    const sheet = {
      k: kind,
      nx: columns,
      ny: rows,
      n: columns * rows,
      v0: vertexCount,
      on: false,
      lite: isLite,
      X: new Float32Array(columns * rows * 3),
      L: new Float32Array(columns * rows * 3),
      pin: new Uint8Array(columns * rows),
      P: new Float32Array(columns * rows * 3),
      rx: 0,
      ry: 0,
      i0: indices.length,
      sleep: 0,
    };
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        addVertex([1, 1, 1, 0], 0, 0);
      }
    }
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < columns - 1; i++) {
        const corner = sheet.v0 + j * columns + i;
        indices.push(corner, corner + columns, corner + 1, corner + 1, corner + columns, corner + columns + 1);
      }
    }
    sheet.i1 = indices.length;
    sheets.push(sheet);
    return sheet;
  };
  const rods = [];
  const createRod = (pointCount, color, isLite) => {
    const rod = {
      v0: vertexCount,
      m: pointCount,
      i0: indices.length,
      on: false,
      lite: isLite,
    };
    for (let i = 0; i < pointCount; i++) {
      for (let k = 0; k < 4; k++) {
        addVertex(color);
      }
    }
    for (let i = 0; i < pointCount - 1; i++) {
      for (let k = 0; k < 4; k++) {
        const a = rod.v0 + i * 4 + k;
        const b = rod.v0 + i * 4 + ((k + 1) % 4);
        indices.push(a, b, a + 4, b, b + 4, a + 4);
      }
    }
    rod.i1 = indices.length;
    rods.push(rod);
    return rod;
  };
  const installations = [];
  const ropeColor = [0.35, 0.22, 0.1, 0.06];
  const poleColor = [0.5, 0.47, 0.4, 0];
  const createSlots = (isLite) => {
    for (let i = 0; i < 1; i++) {
      installations.push({
        k: 11,
        lite: isLite,
        s: [
          createSheet(6, 6, isLite, 11),
          createSheet(5, 5, isLite, 11),
          createSheet(4, 6, isLite, 11),
          createSheet(4, 5, isLite, 11),
          createSheet(4, 4, isLite, 11),
        ],
        r: [createRod(2, ropeColor, isLite), createRod(2, ropeColor, isLite), createRod(9, poleColor, isLite)],
        e: null,
      });
    }
    for (let i = 0; i < (isLite ? 1 : 2); i++) {
      installations.push({
        k: 12,
        lite: isLite,
        s: [createSheet(15, 4, isLite, 12)],
        r: [
          createRod(3, poleColor, isLite),
          createRod(3, poleColor, isLite),
          createRod(2, poleColor, isLite),
          createRod(2, poleColor, isLite),
        ],
        e: null,
      });
    }
  };
  const umbrellas = [];
  const umbrellaColors = [
    [0.62, 0.05, 0.05],
    [0.05, 0.2, 0.32],
    [0.66, 0.4, 0.04],
    [0.06, 0.25, 0.1],
  ];
  const createUmbrella = (isLite, colorIndex) => {
    const umbrella = {
      v0: vertexCount,
      i0: indices.length,
      on: false,
      lite: isLite,
      q: colorIndex,
      f: 1,
      vf: 0,
      t: 0,
      sw: 0,
      vs: 0,
      tx: 0,
      tz: 0,
    };
    for (let sector = 0; sector < 8; sector++) {
      const color = sector & 1 ? [0.78, 0.76, 0.7, 0] : [...umbrellaColors[colorIndex % 4], 0];
      const apex = addVertex(color);
      let previousRing = null;
      for (let ring = 1; ring < 4; ring++) {
        const ringVertices = [addVertex(color), addVertex(color), addVertex(color)];
        for (let i = 0; i < 2; i++) {
          if (previousRing) {
            indices.push(previousRing[i], ringVertices[i], previousRing[i + 1], previousRing[i + 1], ringVertices[i], ringVertices[i + 1]);
          } else {
            indices.push(apex, ringVertices[i], ringVertices[i + 1]);
          }
        }
        previousRing = ringVertices;
      }
    }
    umbrella.i1 = indices.length;
    umbrellas.push(umbrella);
  };
  createSlots(1);
  for (let i = 0; i < 4; i++) {
    createUmbrella(1, i);
  }
  createSlots(0);
  for (let i = 4; i < 10; i++) {
    createUmbrella(0, i);
  }
  return { sheets, rods, umbrellas, installations, colors, uvs, indices, vertexCount };
}
