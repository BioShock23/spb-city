import {
  CHUNKED_MAGIC,
  MERGED_MESH_PARAMS,
  inflateToBuffer,
  meshColumnLayout,
  releaseBuffer,
  typedArrayByBytes,
  viewMeshBuffer,
} from '../../../shared/geometry/mesh-unpack.js';
import { LAMP_MAP_SIZE } from '../../../shared/render/night-lights.js';
import { bakeAmbientOcclusion } from '../../geometry/mesh-processing.js';
import { MeshBuilder } from '../../../shared/geometry/mesh-builder.js';
import { addCityLandmarks } from '../../landmarks/city-landmarks/add-city-landmarks.js';
import { addNewMetroSites } from '../../landmarks/city-landmarks/add-new-metro-sites.js';
import { buildOutskirtsSites } from '../../landmarks/city-landmarks/build-outskirts-sites.js';
import { buildPalaceBridge } from '../../landmarks/city-landmarks/build-palace-bridge.js';
import { buildScarletSailsShip } from '../../landmarks/city-landmarks/build-scarlet-sails-ship.js';
import { projectLonLat } from '../../../shared/city/grid.js';
import { buildHistoricLandmarks } from '../../landmarks/historic-buildings/build-historic-landmarks.js';
import { decodeDistrictSync } from '../district-helpers.js';
import { buildLandmarkGround, buildLandmarkShells, buildWesternDiameterMesh } from '../../landmarks/outer-landmarks.js';
import { createTopsCollector } from '../../../shared/landmarks/tops.js';
import { createCellCollector } from './create-cell-collector.js';
import { vectorLength } from '../../../shared/math/vector-length.js';

const packedByteLength = (sizes) => sizes[0] * 20 + sizes.slice(1).reduce((sum, count) => sum + count, 0) * (sizes[0] < 65536 ? 2 : 4);

/** дельта-кодирование и перестановка байтов перед сжатием */
function deltaShuffle(sizes, buffer) {
  const output = new Uint8Array(buffer.byteLength);
  let offset = 0;
  for (const [count, stride, bytesPer] of meshColumnLayout(sizes)) {
    const source = new typedArrayByBytes[bytesPer](buffer, offset, count);
    for (let component = 0; component < stride; component++) {
      const rows = count / stride;
      const target = offset + component * rows * bytesPer;
      let previous = 0;
      for (let row = 0; row < rows; row++) {
        const entry = source[row * stride + component];
        let delta = entry - previous;
        previous = entry;
        delta =
          bytesPer == 1
            ? delta & 255
            : bytesPer == 2
              ? (((delta << 16) >> 31) ^ (delta << 1)) & 65535
              : ((delta >> 31) ^ (delta << 1)) >>> 0;
        for (let byte = 0; byte < bytesPer; byte++) {
          output[target + byte * rows + row] = delta >>> (byte * 8);
        }
      }
    }
    offset += count * bytesPer;
  }
  return output.buffer;
}

const deflate = (bytes) => new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();

let blockCheckPromise = null;

const needsBlockCompression = () =>
  (blockCheckPromise ||= (async () => {
    const probe = new Uint8Array(60000);
    let seed = 7;
    for (let i = 0; i < probe.length; i++) {
      probe[i] = ((seed = (seed * 16807) % 2147483647) >> 8) & 3;
    }
    try {
      return (await inflateToBuffer(await deflate(probe))).byteLength != probe.length;
    } catch {
      return true;
    }
  })());

async function deflateInBlocks(buffer) {
  const blocks = [];
  for (let offset = 0; offset < buffer.byteLength; offset += LAMP_MAP_SIZE) {
    blocks.push(await deflate(new Uint8Array(buffer, offset, Math.min(LAMP_MAP_SIZE, buffer.byteLength - offset))));
  }
  const header = new Uint32Array(2 + blocks.length);
  header[0] = CHUNKED_MAGIC;
  header[1] = blocks.length;
  blocks.forEach((block, i) => (header[2 + i] = block.byteLength));
  return new Blob([header, ...blocks]).arrayBuffer();
}

const packMesh = async (sizes, buffer) => {
  const filtered = deltaShuffle(sizes, buffer);
  const packed = await ((await needsBlockCompression()) ? deflateInBlocks(filtered) : deflate(filtered));
  releaseBuffer(filtered);
  return packed;
};

/** находит высшую точку геометрии у каждой метки */
const trackTagHeights = (tags) => {
  const grid = new Map();
  for (const tag of tags) {
    for (let x = Math.floor((tag.x - tag.r) / 64); x <= (tag.x + tag.r) / 64; x++) {
      for (let y = Math.floor((tag.y - tag.r) / 64); y <= (tag.y + tag.r) / 64; y++) {
        const key = x * 8192 + y;
        if (grid.has(key)) {
          grid.get(key).push(tag);
        } else {
          grid.set(key, [tag]);
        }
      }
    }
  }
  return (positions) => {
    for (let i = 0; i < positions.length; i += 4) {
      if (positions[i + 1] > 9) {
        for (const tag of grid.get(Math.floor(positions[i] / 64) * 8192 + Math.floor(-positions[i + 2] / 64)) || []) {
          const dx = positions[i] - tag.x;
          const dy = -positions[i + 2] - tag.y;
          if (positions[i + 1] > tag.h && dx < tag.r && dx > -tag.r && dy < tag.r && dy > -tag.r) {
            tag.h = positions[i + 1];
            tag.X = positions[i];
            tag.Z = positions[i + 2];
          }
        }
      }
    }
  };
};

/** сливает упакованные части клетки в один буфер */
function mergePackedParts(parts) {
  let vertexCount = 0;
  const indexCounts = parts[0].I.map(() => 0);
  for (const part of parts) {
    vertexCount += part.N.length / 4;
    part.I.forEach((indices, i) => (indexCounts[i] += indices.length));
  }
  const sizes = [vertexCount, ...indexCounts];
  const [positions, normals, colors, uvs, ...indexArrays] = viewMeshBuffer(sizes, new ArrayBuffer(packedByteLength(sizes)));
  let vertexOffset = 0;
  const cursors = indexCounts.map(() => 0);
  for (const part of parts) {
    positions.set(part.P, vertexOffset * 4);
    normals.set(part.N, vertexOffset * 4);
    colors.set(part.K, vertexOffset * 4);
    uvs.set(part.T, vertexOffset * 2);
    part.I.forEach((indices, i) => {
      const target = indexArrays[i];
      let cursor = cursors[i];
      for (let k = 0; k < indices.length; k++) {
        target[cursor++] = indices[k] + vertexOffset;
      }
      cursors[i] = cursor;
    });
    vertexOffset += part.N.length / 4;
    for (const array of [part.P, part.N, part.K, part.T, ...part.I]) {
      releaseBuffer(array.buffer);
    }
  }
  return {
    m: sizes,
    b: positions.buffer,
  };
}

const occlusionScratch = {};

/** запекает затенение в упакованные вершины клетки */
const bakePackedOcclusion = (cell, packed) => {
  const [positions, normals, , , indices] = viewMeshBuffer(packed.m, packed.b);
  const vertexCount = packed.m[0];
  const world = new Float32Array(vertexCount * 4);
  for (let i = 0; i < vertexCount * 4; i += 4) {
    world[i] = positions[i] * MERGED_MESH_PARAMS.S + cell.x;
    world[i + 1] = positions[i + 1] * MERGED_MESH_PARAMS.S + MERGED_MESH_PARAMS.Y0;
    world[i + 2] = positions[i + 2] * MERGED_MESH_PARAMS.S + cell.z;
    world[i + 3] = positions[i + 3];
  }
  const occlusion = bakeAmbientOcclusion(world, normals, indices, 18, occlusionScratch);
  for (let i = 0; i < vertexCount; i++) {
    positions[i * 4 + 3] |= occlusion[i * 4] << 6;
  }
  releaseBuffer(world.buffer);
  releaseBuffer(occlusion.buffer);
};

const buildWithSink = (capacity, sink, build) => {
  MeshBuilder.big = (mesh) => {
    sink(mesh);
    mesh.n = 0;
    mesh.I.length = 0;
    if (mesh.I.L) {
      mesh.I.L.length = 0;
    }
  };
  MeshBuilder.cap = capacity;
  try {
    return build((mesh) => {
      sink(mesh);
      for (const array of [mesh.P, mesh.N, mesh.K, mesh.T, mesh.I.a]) {
        releaseBuffer(array.buffer);
      }
      return mesh.sol;
    });
  } finally {
    MeshBuilder.big = null;
    MeshBuilder.cap = 1 / 0;
  }
};

const meshViews = (mesh) => ({
  p: mesh.P.subarray(0, mesh.n * 4),
  n: mesh.N.subarray(0, mesh.n * 4),
  k: mesh.K.subarray(0, mesh.n * 4),
  t: mesh.T.subarray(0, mesh.n * 2),
  i: mesh.I.a.subarray(0, mesh.I.length),
  j: mesh.I.L && mesh.I.L.a.subarray(0, mesh.I.L.length),
});

/** шесть источников геометрии для воркера */
const geometrySources = [
  (request, sink) =>
    buildWithSink(MERGED_MESH_PARAMS.CAP, sink, (emit) => [
      emit(
        addCityLandmarks({
          xy: projectLonLat,
          winter: request.win,
        }),
      ),
      emit(buildHistoricLandmarks()),
    ]),
  (request, sink) =>
    buildWithSink(MERGED_MESH_PARAMS.CAP, sink, (emit) => {
      const mesh = new MeshBuilder();
      addNewMetroSites(mesh);
      return [emit(mesh)];
    }),
  (request, sink) => buildWithSink(MERGED_MESH_PARAMS.CAP, sink, (emit) => [emit(buildOutskirtsSites(decodeDistrictSync(request.sub)))]),
  (request, sink) => buildWithSink(MERGED_MESH_PARAMS.CAP, sink, (emit) => [emit(buildLandmarkShells())]),
  (request, sink) => buildWithSink(MERGED_MESH_PARAMS.CAP, sink, (emit) => [emit(buildLandmarkGround())]),
  (request, sink) => buildWithSink(MERGED_MESH_PARAMS.CAP, sink, (emit) => [emit(buildWesternDiameterMesh(request.zs))]),
];

/** у этих источников есть стены: пригород и дома-памятники; земля и ЗСД полёту не мешают */
const STANDING_SOURCES = new Set([2, 3]);

/** строит основные достопримечательности, разводной мост и корабль */
function buildCoreScene(request, isNear) {
  const trackTags = trackTagHeights(request.tags);
  const nearCollector = createCellCollector(0);
  const farCollector = createCellCollector(1);
  const tops = createTopsCollector();
  nearCollector.near = farCollector.near = isNear;
  MeshBuilder.lo = 1;
  const solids = [
    ...geometrySources[0](request, (mesh) => {
      const views = meshViews(mesh);
      trackTags(views.p);
      tops.add(views);
      nearCollector.eat(views);
    }),
    ...geometrySources[1](request, (mesh) => {
      const views = meshViews(mesh);
      tops.add(views);
      farCollector.eat(views);
    }),
  ];
  MeshBuilder.lo = false;
  const geometryWithSolids = (mesh) => ({
    g: mesh.geo(),
    sol: mesh.sol,
  });
  const { M: bridgeSpan, l1: firstLeaf, l2: secondLeaf, ...bridge } = buildPalaceBridge(request.prof);
  bridge.at = [bridgeSpan.cx, bridgeSpan.cy, bridgeSpan.c, bridgeSpan.s];
  return {
    A: nearCollector,
    B: farCollector,
    sol: solids,
    tops: tops.pack(),
    BR: bridge,
    M: geometryWithSolids(bridgeSpan),
    l1: geometryWithSolids(firstLeaf),
    l2: geometryWithSolids(secondLeaf),
    ship: geometryWithSolids(buildScarletSailsShip()),
    tags: request.tags,
  };
}

function buildDistantSource(subset, isNear, sourceIndex = 2, zones) {
  const collector = createCellCollector(sourceIndex > 3 ? sourceIndex - 2 : 1);
  collector.near = isNear;
  const tops = createTopsCollector();
  MeshBuilder.lo = sourceIndex == 2 ? 3 : 1;
  const solids = geometrySources[sourceIndex](
    {
      sub: subset,
      zs: zones,
    },
    (mesh) => {
      const views = meshViews(mesh);
      if (STANDING_SOURCES.has(sourceIndex)) {
        tops.add(views);
      }
      collector.eat(views);
    },
  )[0];
  MeshBuilder.lo = false;
  return {
    B: collector,
    sol: solids,
    tops: tops.pack(),
  };
}

/** обрабатывает запрос воркеру и шлёт части */
export async function handleBuildRequest(request, post) {
  const { at: viewPoint } = request;
  const isNear = (cell, level) =>
    vectorLength(Math.max(0, Math.abs(cell.x - viewPoint[0]) - 110), Math.max(0, Math.abs(cell.z + viewPoint[1]) - 110)) <
    request.near[level];
  if (request.more) {
    const collector = createCellCollector(0);
    const cellIds = new Map(request.more.map(([id, cellKey]) => [cellKey, id]));
    collector.W = new Set(cellIds.keys());
    MeshBuilder.near = request.box_ || null;
    try {
      geometrySources[request.src](request, (mesh) => collector.eat(meshViews(mesh)));
    } finally {
      MeshBuilder.near = null;
    }
    for (const [key, cell] of collector.C) {
      for (const level of [0, 1]) {
        if (cell.A[level].length) {
          const merged = mergePackedParts(cell.A[level]);
          cell.A[level] = 0;
          if (request.ao) {
            bakePackedOcclusion(cell, merged);
          }
          const packed = await packMesh(merged.m, merged.b);
          releaseBuffer(merged.b);
          post(
            {
              c: cellIds.get(key),
              j: level,
              m: merged.m,
              z: packed,
            },
            [packed],
          );
        }
      }
    }
    post({
      end: 1,
    });
    return;
  }
  if (request.q) {
    const collector = createCellCollector(0);
    const results = [];
    const transfers = [];
    const ranges = [130, 900];
    collector.near = (cell, level) => {
      const distance = vectorLength(Math.max(0, Math.abs(cell.x - viewPoint[0]) - 90), Math.max(0, Math.abs(cell.z + viewPoint[1]) - 90));
      return level ? distance >= ranges[0] && distance < ranges[1] : distance < ranges[0];
    };
    MeshBuilder.near = [...viewPoint, request.q];
    try {
      geometrySources[0](request, (mesh) => collector.eat(meshViews(mesh)));
    } finally {
      MeshBuilder.near = null;
    }
    for (const cell of collector.C.values()) {
      for (const level of [0, 1]) {
        if (cell.A[level].length) {
          for (const part of cell.A[level]) {
            part.I = [part.I.at(-1)];
          }
          const merged = mergePackedParts(cell.A[level]);
          results.push({
            x: cell.x,
            z: cell.z,
            b: cell.b,
            m: merged.m,
            B: merged.b,
          });
          transfers.push(merged.b);
        }
      }
    }
    post(
      {
        q: results,
      },
      transfers,
    );
    return;
  }
  if (request.box) {
    const boxes = [];
    for (const source of request.zs ? [2, 3, 4, 5] : [2, 3, 4]) {
      const boundsByTile = new Map();
      geometrySources[source](request, (mesh) => {
        for (let i = 0; i < mesh.n * 4; i += 4) {
          const x = mesh.P[i];
          const z = mesh.P[i + 2];
          const key = Math.floor(x / 500) * 4096 + Math.floor(z / 500);
          let bounds = boundsByTile.get(key);
          if (!bounds) {
            boundsByTile.set(key, (bounds = [1000000000, -1000000000, 1000000000, -1000000000]));
          }
          if (x < bounds[0]) {
            bounds[0] = x;
          }
          if (x > bounds[1]) {
            bounds[1] = x;
          }
          if (z < bounds[2]) {
            bounds[2] = z;
          }
          if (z > bounds[3]) {
            bounds[3] = z;
          }
        }
      });
      boxes.push([source, [...boundsByTile.values()]]);
    }
    post({
      sbox: boxes,
    });
    post({
      end: 1,
    });
    return;
  }
  let nextId = request.no || 0;
  const transfers = [];
  const pending = [];
  const describeCells = (collector, source) =>
    [...collector.C.values()].map((cell) => {
      const extra = cell.A[2].length ? mergePackedParts(cell.A[2]) : null;
      if (extra) {
        transfers.push(extra.b);
      }
      pending.push([nextId, cell]);
      nextId++;
      return {
        y: cell.y,
        n: cell.n,
        src: source,
        x: cell.x,
        z: cell.z,
        b: cell.b,
        mx: collector.mx,
        F: extra,
      };
    });
  if (request.far) {
    const distant = buildDistantSource(request.sub, isNear, request.far, request.zs);
    post(
      {
        cells: describeCells(distant.B, request.far),
        sol: distant.sol,
        tops: distant.tops,
      },
      transfers,
    );
  } else {
    const { A: nearCollector, B: farCollector, ...rest } = buildCoreScene(request, isNear);
    for (const key of ['M', 'l1', 'l2', 'ship']) {
      for (const attribute in rest[key].g) {
        transfers.push(rest[key].g[attribute].buffer);
      }
    }
    post(
      {
        ...rest,
        cells: [...describeCells(nearCollector, 0), ...describeCells(farCollector, 1)],
      },
      transfers,
    );
  }
  for (const [id, cell] of pending) {
    for (const level of [0, 1]) {
      if (cell.A[level].length) {
        const merged = mergePackedParts(cell.A[level]);
        cell.A[level] = 0;
        post(
          {
            c: id,
            j: level,
            m: merged.m,
            b: merged.b,
          },
          [merged.b],
        );
      }
    }
  }
  post({
    near: 1,
  });
  post({
    end: 1,
  });
}
