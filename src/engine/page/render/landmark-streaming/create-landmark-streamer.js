import { MERGED_MESH_PARAMS, releaseBuffer, viewMeshBuffer } from '../../../shared/geometry/mesh-unpack.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { unpackMesh } from '../../geometry/mesh-unpack.js';
import { quality } from '../../boot/quality.js';

/** подгружает и выгружает уровни детализации памятников */
export function createLandmarkStreamer({
  three,
  big: isBigDevice,
  stop: mayInterrupt = () => false,
  put: addMesh,
  load: uploadGeometry,
  requestLandmarks: requestData,
  landmarkEntries: meshRegistry,
  farLodDistances,
  player,
  lod: lodDistances,
  moved: onChanged,
  far: merger,
}) {
  const entries = [];
  const emptyGeometry = new three.BufferGeometry();
  for (const [attributeName, ArrayType, size] of [
    ['aP', Int16Array, 4],
    ['aN', Int8Array, 4],
    ['aK', Uint8Array, 4],
    ['aT', Int16Array, 2],
  ]) {
    emptyGeometry.setAttribute(attributeName, new three.BufferAttribute(new ArrayType(3 * size), size));
  }
  emptyGeometry.setIndex(new three.BufferAttribute(new Uint16Array(3), 1));
  const emptyByType = {
    Int16Array: new Int16Array(),
    Int8Array: new Int8Array(),
    Uint8Array: new Uint8Array(),
    Uint16Array: new Uint16Array(),
    Uint32Array: new Uint32Array(),
  };
  const releaseAfterUpload = (attribute, onReleased) => {
    attribute.onUpload(function () {
      const uploaded = this.array;
      this.array = emptyByType[uploaded.constructor.name];
      if (onReleased) {
        onReleased();
      } else {
        releaseBuffer(uploaded.buffer);
      }
    });
    return attribute;
  };
  const makeGeometries = (entry, counts, buffer) => {
    const [positions, normals, colors, uvs, ...indexLists] = viewMeshBuffer(counts, buffer);
    const attributes = {};
    let pendingUploads = 4;
    const releaseSource = () => {
      if (!--pendingUploads) {
        releaseBuffer(buffer);
      }
    };
    for (const [attributeName, column, size] of [
      ['aP', positions, 4],
      ['aN', normals, 4],
      ['aK', colors, 4],
      ['aT', uvs, 2],
    ]) {
      attributes[attributeName] = releaseAfterUpload(new three.BufferAttribute(column, size), releaseSource);
    }
    return indexLists.map((indices) => {
      if (!indices.length) {
        return null;
      }
      const geometry = new three.BufferGeometry();
      for (const attributeName in attributes) {
        geometry.setAttribute(attributeName, attributes[attributeName]);
      }
      geometry.setIndex(releaseAfterUpload(new three.BufferAttribute(indices.slice(), 1)));
      geometry.boundingSphere = entry.boundingSphere;
      uploadGeometry(geometry);
      return geometry;
    });
  };
  const installLevel = (entry, isDetailed, counts, buffer) => {
    const oldGeometries = isDetailed ? [entry.g[2]] : [entry.g[0], entry.g[1]];
    const made = makeGeometries(entry, counts, buffer);
    if (isDetailed) {
      entry.g[2] = made[0];
    } else {
      [entry.g[0], entry.g[1]] = made;
    }
    entry.mesh.geometry = entry.g.find((geometry, level) => geometry && level >= entry.level) || entry.g[3] || emptyGeometry;
    for (const geometry of oldGeometries) {
      if (geometry) {
        geometry.dispose();
      }
    }
  };
  const unloadLevel = (entry, isDetailed) => {
    const oldGeometries = isDetailed ? [entry.g[2]] : [entry.g[0], entry.g[1]];
    if (isDetailed) {
      entry.g[2] = entry.none[1] ? null : undefined;
    } else {
      entry.g[0] = entry.g[1] = entry.none[0] ? null : undefined;
    }
    if (oldGeometries.includes(entry.mesh.geometry)) {
      entry.mesh.geometry = entry.g[3] || emptyGeometry;
    }
    for (const geometry of oldGeometries) {
      if (geometry) {
        geometry.dispose();
      }
    }
  };
  let loadingCount = 0;
  let aimPoint = null;
  let mayAbortRun = 0;
  const groundDistanceToBox = (box, x, y) => vectorLength(Math.max(0, box[0] - x, x - box[1]), Math.max(0, box[4] + y, -y - box[5]));
  const distanceTo = (entry) => {
    const box = entry.b;
    const distance = vectorLength(
      Math.max(0, box[0] - player.x, player.x - box[1]),
      Math.max(0, box[2] - player.eyeHeight, player.eyeHeight - box[3]),
      Math.max(0, box[4] + player.y, -player.y - box[5]),
    );
    return aimPoint ? Math.min(distance, groundDistanceToBox(box, aimPoint[0], aimPoint[1])) : distance;
  };
  const behindPenalty = (entry) => {
    if (aimPoint) {
      return 0;
    }
    const box = entry.b;
    const dx = (box[0] + box[1]) / 2 - player.x;
    const dy = -(box[4] + box[5]) / 2 - player.y;
    return dx * Math.sin(player.yaw) + dy * Math.cos(player.yaw) < -20 ? 150 : 0;
  };
  const boundingCircle = (batch) => {
    let minX = 1000000000;
    let maxX = -1000000000;
    let minY = 1000000000;
    let maxY = -1000000000;
    for (const { b: box } of batch) {
      minX = Math.min(minX, box[0]);
      maxX = Math.max(maxX, box[1]);
      minY = Math.min(minY, -box[5]);
      maxY = Math.max(maxY, -box[4]);
    }
    return [(minX + maxX) / 2, (minY + maxY) / 2, vectorLength(maxX - minX, maxY - minY) / 2 + 250];
  };
  const isRectNear = (rect, radius) =>
    vectorLength(Math.max(0, rect[0] - player.x, player.x - rect[1]), Math.max(0, rect[2] + player.y, -player.y - rect[3])) < radius ||
    (aimPoint &&
      vectorLength(Math.max(0, rect[0] - aimPoint[0], aimPoint[0] - rect[1]), Math.max(0, rect[2] + aimPoint[1], -aimPoint[1] - rect[3])) <
        radius);
  let lastPose = null;
  let velocityX = 0;
  let velocityY = 0;
  let requestedAt = -1000000000;
  const soonDistance = (entry) =>
    Math.min(distanceTo(entry), groundDistanceToBox(entry.b, player.x + velocityX * 4, player.y + velocityY * 4));
  const trackVelocity = (now) => {
    if (!(lastPose && now - lastPose[2] < 150)) {
      if (lastPose) {
        const seconds = (now - lastPose[2]) / 1000;
        const dx = player.x - lastPose[0];
        const dy = player.y - lastPose[1];
        const hasJumped = vectorLength(dx, dy) > 120 * Math.max(1, seconds);
        velocityX = hasJumped || seconds > 3 ? 0 : dx / seconds;
        velocityY = hasJumped || seconds > 3 ? 0 : dy / seconds;
      }
      lastPose = [player.x, player.y, now];
    }
  };
  const missingNearby = () => {
    const missing = [];
    const requested = streamer.run && new Set(streamer.run);
    for (const entry of entries) {
      if (entry.g[0] === undefined && (!entry.asked || (requested && requested.has(entry) && !entry.z[0])) && soonDistance(entry) < 150) {
        missing.push(entry);
      }
    }
    return missing;
  };
  const expireRequest = () => {
    const now = performance.now();
    trackVelocity(now);
    if (!(aimPoint || !streamer.run || streamer.isUrgent || now - requestedAt < 1200 || !missingNearby().length || !mayInterrupt())) {
      requestedAt = now;
      for (const entry of streamer.run) {
        if (!entry.z[0] || !entry.z[1]) {
          entry.asked = 0;
        }
      }
      streamer.run = null;
    }
  };
  const streamer = {
    isUrgent: false,
    cells(cellList) {
      if (entries.length) {
        streamer.fly = null;
      }
      const toMerge = [];
      for (const cell of cellList) {
        const sphere = new three.Sphere(
          new three.Vector3((cell.b[0] + cell.b[1]) / 2, (cell.b[2] + cell.b[3]) / 2, (cell.b[4] + cell.b[5]) / 2),
          vectorLength(cell.b[1] - cell.b[0], cell.b[3] - cell.b[2], cell.b[5] - cell.b[4]) / 2,
        );
        const entry = {
          boundingSphere: sphere,
          index: entries.length,
          y: cell.y,
          vertexCount: cell.indexCount,
          src: cell.src,
          asked: 0,
          reloadMask: 0,
          maxDistances:
            cell.rangeClass > 2 ? [900, 1600, 2600] : cell.rangeClass > 1 ? [260, 450, 750] : cell.rangeClass ? farLodDistances : undefined,
          b: cell.b,
          level: 3,
          g: [undefined, undefined, undefined, null],
          z: [],
          none: [0, 0],
        };
        if (cell.packedMesh) {
          if (merger) {
            toMerge.push({
              entry,
              packedMesh: cell.packedMesh,
              x: cell.x,
              z: cell.z,
            });
            entry.g[3] = merger.placeholderGeometry;
          } else {
            entry.g[3] = makeGeometries(entry, cell.packedMesh.meshCounts, cell.packedMesh.b)[0];
          }
        }
        entry.mesh = addMesh(entry.g[3] || emptyGeometry, new three.Vector3(cell.x, MERGED_MESH_PARAMS.originY, cell.z));
        entry.on = entry.mesh.userData.on = !!entry.g[3];
        entry.mesh.userData.bounds = cell.b;
        if (merger) {
          entry.mesh.userData.cut = () => entry.mesh.geometry !== merger.placeholderGeometry;
        }
        entries.push(entry);
        meshRegistry.push(entry);
      }
      if (toMerge.length) {
        merger.pack(toMerge, (rejected) => {
          const packedMesh = toMerge.find((item) => item.entry === rejected).packedMesh;
          rejected.g[3] = makeGeometries(rejected, packedMesh.meshCounts, packedMesh.b)[0];
          if (rejected.mesh.geometry === merger.placeholderGeometry) {
            rejected.mesh.geometry = rejected.g[3] || emptyGeometry;
          }
          onChanged();
        });
      }
      onChanged();
    },
    on(message) {
      if (message.sbox) {
        streamer.far = message.sbox;
        return;
      }
      const entry = entries[message.cellId];
      if (message.z) {
        entry.z[message.level] = [message.counts, message.z];
        if (entry.g[message.level ? 2 : 0] !== undefined) {
          entry.reloadMask |= 1 << message.level;
        }
      } else {
        installLevel(entry, message.level, message.counts, message.b);
      }
      onChanged();
    },
    far: null,
    fly: null,
    run: null,
    fails: 0,
    last: null,
    lastF: null,
    fail() {
      streamer.fails++;
      streamer.fly = streamer.run = null;
      if (!streamer.lastF && !streamer.last) {
        streamer.far = null;
      } else if (streamer.last) {
        for (const entryId of streamer.last) {
          entries[entryId].asked = 0;
        }
      } else {
        streamer.far.push(streamer.lastF);
      }
    },
    more() {
      if (streamer.fails > 2) {
        return;
      }
      if (!streamer.far) {
        if (
          requestData({
            box: 1,
          })
        ) {
          streamer.far = [];
        }
        return;
      }
      const urgent = aimPoint ? [] : missingNearby().filter((entry) => !entry.asked);
      const farIndex = urgent.length
        ? -1
        : streamer.far.findIndex(([farLevel, boxes]) =>
            boxes.some((box) => isRectNear(box, farLevel > 4 ? 3000 : farLevel > 3 ? 1100 : farLodDistances[0] + 1600)),
          );
      if (farIndex >= 0) {
        if (
          requestData({
            far: streamer.far[farIndex][0],
            no: entries.length,
          })
        ) {
          streamer.fly = streamer.lastF = streamer.far.splice(farIndex, 1)[0];
          streamer.last = null;
        }
        return;
      }
      const reach = isBigDevice ? 1 / 0 : lodDistances()[2] + 550;
      const candidates = [];
      for (const entry of entries) {
        if (!entry.asked) {
          const distance = distanceTo(entry);
          if (distance < reach) {
            candidates.push([distance + behindPenalty(entry), entry]);
          }
        }
      }
      if (!candidates.length) {
        return;
      }
      candidates.sort((a, b) => a[0] - b[0]);
      const batch = [];
      let vertexCount = 0;
      if (aimPoint) {
        const aimed = candidates.filter((candidate) => groundDistanceToBox(candidate[1].b, aimPoint[0], aimPoint[1]) < aimPoint[2]);
        if (aimed.length) {
          candidates.splice(0, candidates.length, ...aimed);
        }
      } else if (urgent.length) {
        candidates.splice(0, candidates.length, ...urgent.map((entry) => [soonDistance(entry), entry]).sort((a, b) => a[0] - b[0]));
      }
      for (const [, entry] of candidates) {
        if (
          entry.src == candidates[0][1].src &&
          (!vertexCount || vertexCount + entry.vertexCount < (isBigDevice ? (candidates[0][0] < 700 ? 6000000 : 12000000) : 2200000))
        ) {
          batch.push(entry);
          vertexCount += entry.vertexCount;
        }
      }
      if (
        requestData({
          src: batch[0].src,
          more: batch.map((entry) => [entry.index, entry.y]),
          nearCircle: batch[0].src ? null : boundingCircle(batch),
        })
      ) {
        for (const entry of batch) {
          entry.asked = 1;
        }
        streamer.last = batch.map((entry) => entry.index);
        streamer.run = batch;
        streamer.isUrgent = urgent.length > 0;
      }
    },
    end() {
      streamer.run = null;
      streamer.isUrgent = false;
    },
    step() {
      expireRequest();
      streamer.more();
      const distances = lodDistances();
      let best = null;
      let bestLevel = 0;
      let bestScore = 1000000000;
      for (const entry of entries) {
        for (const level of [0, 1]) {
          const distance = distanceTo(entry);
          const range = distances[level + 1] + (level ? 150 : 160);
          const slot = level ? 2 : 0;
          if (distance > range + (level ? 450 : 200)) {
            if (entry.reloadMask) {
              entry.reloadMask &= ~(1 << level);
            }
            if (entry.g[slot] !== undefined && entry.z[level] && !entry.w) {
              unloadLevel(entry, level);
            }
          } else if (
            distance < range &&
            (entry.g[slot] === undefined || (entry.reloadMask >> level) & 1) &&
            entry.z[level] &&
            !entry.w &&
            loadingCount < 2
          ) {
            const score = distance + behindPenalty(entry) + (entry.g[slot] === undefined ? 0 : 400);
            if (score < bestScore) {
              bestScore = score;
              best = entry;
              bestLevel = level;
            }
          }
        }
      }
      if (best) {
        const entry = best;
        const level = bestLevel;
        loadingCount++;
        entry.w = 1;
        if (loadingCount < 2) {
          onChanged();
        }
        entry.reloadMask &= ~(1 << level);
        const [counts, buffer] = entry.z[level];
        unpackMesh(counts, buffer, isBigDevice ? 7 : quality.mid && quality.go ? 1.5 : 3).then(
          (decoded) => {
            loadingCount--;
            entry.w = 0;
            installLevel(entry, level, counts, decoded);
            onChanged();
          },
          (error) => {
            loadingCount--;
            entry.z[level] = null;
            entry.w = 0;
            console.error('памятник', error);
          },
        );
      }
    },
    get busy() {
      return loadingCount;
    },
    aim(x, y, radii) {
      if (!aimPoint) {
        mayAbortRun = 1;
      }
      aimPoint = [x, y, radii[0]];
      if (
        mayAbortRun &&
        streamer.run &&
        entries.some((entry) => !entry.asked && groundDistanceToBox(entry.b, x, y) < radii[0]) &&
        mayInterrupt()
      ) {
        mayAbortRun = 0;
        for (const entry of streamer.run) {
          if (!entry.z[0] || !entry.z[1]) {
            entry.asked = 0;
          }
        }
        streamer.run = null;
      }
      streamer.step();
      let isReady = !(streamer.far || [])
        .concat(streamer.fly ? [streamer.fly] : [])
        .some(([, boxes]) =>
          boxes.some((box) => vectorLength(Math.max(0, box[0] - x, x - box[1]), Math.max(0, box[2] + y, -y - box[3])) < radii[0]),
        );
      for (const entry of entries) {
        const distance = groundDistanceToBox(entry.b, x, y);
        if ((distance < radii[0] && entry.g[0] === undefined) || (distance < radii[1] && entry.g[2] === undefined)) {
          isReady = false;
        }
      }
      return isReady || streamer.fails > 2;
    },
    rough(x, y, radius) {
      return (
        !!streamer.far &&
        entries.length > 0 &&
        !streamer.far
          .concat(streamer.fly ? [streamer.fly] : [])
          .some(([, boxes]) =>
            boxes.some((box) => vectorLength(Math.max(0, box[0] - x, x - box[1]), Math.max(0, box[2] + y, -y - box[3])) < radius),
          ) &&
        entries.every(
          (entry) =>
            groundDistanceToBox(entry.b, x, y) > radius ||
            entry.isMerged ||
            (entry.g[3] !== undefined && (!merger || entry.g[3] !== merger.placeholderGeometry)),
        )
      );
    },
    drop() {
      aimPoint = null;
    },
    entries,
  };
  return streamer;
}
