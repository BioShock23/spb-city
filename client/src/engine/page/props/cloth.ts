import { createClothMesh } from './cloth/cloth-mesh.ts';
import { createInstallationRefresh } from './cloth/installations.ts';
import { createMountSearch } from './cloth/mounts.ts';
import { createClothParts } from './cloth/parts.ts';
import { createSheetSimulation } from './cloth/sheet-simulation.ts';
import { createUmbrellaUpdate } from './cloth/umbrellas.ts';
import { createInstallationWriter } from './cloth/write-installation.ts';
import type { PhysicsWorld } from '../math/rigid-body/create-physics-world.ts';
import type { RigidBody } from '../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../player/on-foot.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { ClothInstallation, Umbrella } from './cloth/parts.ts';
import type { LooseUnit } from './loose-bodies/create-loose-props/units.ts';

/** Что ткани нужно сверх общего окружения: тела, зонты в руках и хлопок купола. */
export interface ClothContext extends WorldContext {
  physics: PhysicsWorld;
  bods: RigidBody[];
  /** предметы, у которых есть зонт */
  units: LooseUnit[];
  flap: (body: RigidBody, strength: number) => void;
}

/** Ткань глазами остальной игры. */
export interface ClothSim {
  installations: ClothInstallation[];
  umbrellas: Umbrella[];
  readonly tris: number;
  step: (dt: number, time: number) => void;
  mesh?: EngineMesh | null;
  /** счётчик пропущенных обходов */
  w?: number;
}

/** физика белья, растяжек и зонтов на ветру */
export function createClothSim(context: ClothContext): ClothSim {
  const { add: addMesh, player, getConditions, mode: getMode, windSample: wind } = context;
  const parts = createClothParts();
  const { installations, umbrellas } = parts;
  const { view, geometry, setSheetArt, moveOriginTo, isMeshNeeded, buildMesh, uploadChanges } = createClothMesh(parts, addMesh);
  const findMount = createMountSearch(context);
  const refreshInstallations = createInstallationRefresh({ context, installations, view, setSheetArt, findMount });
  const { collectColliders, simulateSheet } = createSheetSimulation(context);
  const { writeSheetMesh, writeRods } = createInstallationWriter(view, wind);
  const updateUmbrellas = createUmbrellaUpdate({ context, umbrellas, view });
  let rescanTimer = 0;
  let accumulator = 0;
  let lastScanX = 1000000000;
  let lastScanY = 0;
  let lastScanRich = -1;
  let lastScanWinter = -1;
  const rescanWhenNeeded = (dt: number, isRich: boolean) => {
    if (
      (rescanTimer -= dt) < 0 &&
      (Math.abs(player.x - lastScanX) + Math.abs(player.y - lastScanY) > 4 ||
        (isRich ? 1 : 0) != lastScanRich ||
        (getConditions().win > 0.5 ? 1 : 0) != lastScanWinter ||
        (cloth.w = (cloth.w || 0) + 1) % 4 == 0)
    ) {
      rescanTimer = 0.4;
      lastScanX = player.x;
      lastScanY = player.y;
      lastScanRich = isRich ? 1 : 0;
      const isWinter = getConditions().win > 0.5 ? 1 : 0;
      refreshInstallations(isRich, isWinter, lastScanWinter);
      lastScanWinter = isWinter;
    }
  };
  const turnBannerToPlayer = (installation: ClothInstallation) => {
    const mount = installation.mount!;
    const side = (player.x - mount[0]) * (mount[3] - mount[1]) - (player.y - mount[1]) * (mount[2] - mount[0]) < 0 ? 1 : 0;
    if (side != installation.facingSide) {
      installation.facingSide = side;
      setSheetArt(installation.sheets[0], installation.bannerArt!, side);
    }
  };
  const simulateInstallations = (steps: number, time: number) => {
    let isAnyVisible = false;
    for (const installation of installations) {
      if (!installation.tile) {
        continue;
      }
      isAnyVisible = true;
      const distanceSq = (installation.x! - player.x) ** 2 + (installation.y! - player.y) ** 2;
      const isFar = distanceSq > 1600;
      if (!(isFar && (installation.skipsFrame = !installation.skipsFrame) && installation.wasSimulated)) {
        installation.wasSimulated = 1;
        if (installation.kind == 12) {
          turnBannerToPlayer(installation);
        }
        for (const sheet of installation.sheets) {
          for (let s = 0; s < Math.max(1, isFar ? Math.min(1, steps) : steps) && steps; s++) {
            simulateSheet(sheet, installation, time - (steps - 1 - s) / 60);
          }
          writeSheetMesh(sheet);
        }
        writeRods(installation);
      }
    }
    return isAnyVisible;
  };
  const cloth: ClothSim = {
    installations,
    umbrellas,
    get tris() {
      return view.triangleCount;
    },
    step(dt: number, time: number) {
      const isRich = context.qualityLevel() > 0;
      if (!(getMode() != 'sub' && getMode() != 'intro' && player.eyeHeight < 70)) {
        if (view.mesh) {
          view.mesh.userData.on = false;
        }
        return;
      }
      rescanWhenNeeded(dt, isRich);
      moveOriginTo(player);
      collectColliders();
      accumulator = Math.min(accumulator + dt, 0.05);
      let steps = 0;
      for (; accumulator >= 1 / 60;) {
        accumulator -= 1 / 60;
        steps++;
      }
      const isClothVisible = simulateInstallations(steps, time);
      const isUmbrellaVisible = updateUmbrellas(dt, time, isRich);
      if ((isClothVisible || isUmbrellaVisible) && isMeshNeeded()) {
        if (!buildMesh()) {
          return;
        }
        cloth.mesh = view.mesh;
      }
      const { mesh } = view;
      if (mesh) {
        uploadChanges();
        mesh.userData.on = view.triangleCount > 0;
        mesh.userData.lastShadowCascade = isRich ? 1 : 0;
        geometry.boundingSphere!.center.set(player.x, 4, -player.y);
      }
    },
  };
  return cloth;
}
