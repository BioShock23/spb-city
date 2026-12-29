import { waveHeight } from '../water/waves.js';
import { isWideRoad, overheadWireAnchor } from './transit-models.js';
import { FIRST_SHIP_KIND, rowboatKinds, shipSpecs } from './ships.js';
import { carLightDimensions } from './car-rendering.js';

/** инстансы машин, автобусов, трамваев и лодок с огнями */
export function createVehicleRenderer(context) {
  const { P: models, pl: player } = context;
  const kindCount = models.kinds.length;
  const nearCapacity = 150;
  const farCapacity = 1500;
  const heroCapacity = 32;
  const heroKinds = [];
  const meshes = [
    ...models.kinds.map((geometry) => context.dyn(geometry, nearCapacity)),
    ...models.kindsLo.map((lowGeometry) => context.dyn(lowGeometry, farCapacity)),
    ...Object.keys(models.hero).map((kindKey) => {
      heroKinds.push(+kindKey);
      return context.dyn(models.kindsLo[kindKey], heroCapacity);
    }),
  ];
  const heroSlotByKind = models.kinds.map((kindGeometry, kindIndex) => heroKinds.indexOf(kindIndex));
  const heroLoaded = new Uint8Array(kindCount);
  const boxMeshIndex = context.far ? meshes.push(context.dyn(models.carFar, farCapacity)) - 1 : -1;
  const boxScales = models.kindsLo.map((lowModel, lowKind) => {
    if (
      boxMeshIndex < 0 ||
      !(lowKind < 4 || (lowKind > 7 && lowKind < 12) || lowKind == 28 || lowKind == 29 || lowKind == 30 || lowKind == 26)
    ) {
      return null;
    }
    const positions = lowModel.attributes.position.array;
    const bounds = [0, 0, 1000000000, -1000000000];
    for (let i = 0; i < positions.length; i += 3) {
      bounds[0] = Math.max(bounds[0], positions[i]);
      bounds[1] = Math.max(bounds[1], positions[i + 1]);
      bounds[2] = Math.min(bounds[2], positions[i + 2]);
      bounds[3] = Math.max(bounds[3], positions[i + 2]);
    }
    return [Math.min(bounds[0], 1) * 0.93, bounds[1] * 0.96, ((bounds[3] - bounds[2]) / 2) * 0.95];
  });
  const counts = new Int32Array(meshes.length);
  const parkedCounts = new Int32Array(meshes.length);
  const uploadFrom = new Int32Array(meshes.length);
  const lightsMesh = context.fx;
  const lightsA = lightsMesh.geometry.attributes.iA.array;
  const instanceArrays = meshes.map((mesh) => mesh.geometry.attributes.iA.array);
  for (let lowIndex = kindCount; lowIndex < 2 * kindCount; lowIndex++) {
    meshes[lowIndex].userData.cut = (pass, isShadow) => !(pass == 'd' && !isShadow && viewKey > 1 && player.y3 < 60);
  }
  let wantedHero = -1;
  let heroCooldown = 0;
  let heroDistanceSq = 0;
  let anchorX = 1000000000;
  let anchorY = 0;
  let anchorYaw = 0;
  let anchorAltitude = 0;
  let parkedStamp = -1;
  let parkedLightCount = 0;
  let lightCount = 0;
  let originX = 0;
  let originY = 0;
  let viewKey = -1;
  const clamp = (x, low, high) => (x < low ? low : x > high ? high : x);
  const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const { sin, cos, abs, hypot } = Math;
  const pushVehicle = (
    kind,
    x,
    height,
    y,
    yaw,
    scaleX,
    scaleY,
    scaleZ,
    paintAndWheel,
    steer,
    pitch,
    lean,
    lights,
    distanceSq,
    detailDistanceSq,
  ) => {
    let meshIndex = kind;
    if (isWeak && distanceSq > 10000 && !boxScales[kind]) {
      return;
    }
    if (distanceSq > boxDistanceSq && boxMeshIndex >= 0 && boxScales[kind]) {
      meshIndex = boxMeshIndex;
      scaleX *= boxScales[kind][0];
      scaleY *= boxScales[kind][1];
      scaleZ *= boxScales[kind][2];
    } else if (distanceSq > detailDistanceSq) {
      meshIndex = kindCount + kind;
    } else if (distanceSq < heroDistanceSq && heroSlotByKind[kind] >= 0) {
      const heroMesh = 2 * kindCount + heroSlotByKind[kind];
      if (heroLoaded[kind]) {
        if (counts[heroMesh] < heroCapacity) {
          meshIndex = heroMesh;
        }
      } else {
        wantedHero = kind;
      }
    }
    if (
      counts[meshIndex] >=
      (meshIndex < kindCount ? nearCapacity : meshIndex < 2 * kindCount || meshIndex == boxMeshIndex ? farCapacity : heroCapacity)
    ) {
      return;
    }
    const offset = counts[meshIndex]++ * 12;
    const instances = instanceArrays[meshIndex];
    instances[offset] = x - originX;
    instances[offset + 1] = height;
    instances[offset + 2] = -(y - originY);
    instances[offset + 3] = Math.PI - yaw;
    instances[offset + 4] = scaleX;
    instances[offset + 5] = scaleY;
    instances[offset + 6] = scaleZ;
    instances[offset + 7] = paintAndWheel;
    instances[offset + 8] = steer;
    instances[offset + 9] = pitch;
    instances[offset + 10] = lean;
    instances[offset + 11] = lights;
  };
  const pushLights = (lampKind, lampX, lampHeight, lampY, lampYaw, widthScale, lengthScale, lampFlags, speed, colorSeed) => {
    if (lightCount >= 260) {
      return;
    }
    const lampOffset = lightCount++ * 12;
    const lampLayout = carLightDimensions[lampKind] || carLightDimensions[0];
    const lampData = lightsA;
    lampData[lampOffset] = lampX - originX;
    lampData[lampOffset + 1] = lampHeight;
    lampData[lampOffset + 2] = -(lampY - originY);
    lampData[lampOffset + 3] = Math.PI - lampYaw;
    lampData[lampOffset + 4] = lampLayout[0] * widthScale;
    lampData[lampOffset + 5] = lampLayout[1] * lengthScale;
    lampData[lampOffset + 6] = lampLayout[2] * lengthScale;
    lampData[lampOffset + 7] = lampLayout[3];
    lampData[lampOffset + 8] = lampFlags;
    lampData[lampOffset + 9] = speed;
    lampData[lampOffset + 10] = colorSeed;
    lampData[lampOffset + 11] = 0;
  };
  const markUpload = (uploadGeometry, from, to) => {
    const uploadBuffer = uploadGeometry.attributes.iA.data;
    uploadBuffer.clearUpdateRanges();
    if (to > from) {
      uploadBuffer.addUpdateRange(from * 12, (to - from) * 12);
      uploadBuffer.needsUpdate = true;
    }
  };
  const updateSuspension = (car, dt) => {
    if (!(dt > 0)) {
      return;
    }
    const speed2 = car.v || 0;
    const acceleration = clamp((speed2 - (car.pv >= 0 ? car.pv : speed2)) / dt, -7, 5);
    const yawRate = car.pw > -99 ? wrapAngle(car.yaw - car.pw) / dt : 0;
    car.pv = speed2;
    car.pw = car.yaw;
    const blend = 1 - Math.exp(-dt * 9);
    car.fa = (car.fa || 0) + (acceleration - (car.fa || 0)) * blend;
    car.fw = (car.fw || 0) + (clamp(yawRate, -1.2, 1.2) - (car.fw || 0)) * blend;
    const springs = car.sw || (car.sw = [0, 0, 0, 0, 0, 0]);
    const softness = car.bus ? 0.6 : 1;
    const springTargets = [clamp(-car.fa * 0.0115, -0.045, 0.075) * softness, clamp(car.fw * speed2 * 0.0135, -0.07, 0.07) * softness, 0];
    const roadCell = Math.floor(car.x / 2.6) * 7919 + Math.floor(car.y / 2.6);
    if (roadCell !== car.bc) {
      car.bc = roadCell;
      const noise = abs(sin(roadCell * 12.9898) * 43758.5453) % 1;
      const onTramTrack = context.onT(car.x, car.y);
      if (speed2 > 1.5 && (onTramTrack !== car.bt || noise < 0.05)) {
        const jolt = Math.min(1, speed2 / 9) * (onTramTrack !== car.bt ? 0.9 : 0.7);
        springs[5] -= 0.42 * jolt;
        springs[1] += 0.32 * jolt * (((noise * 20) % 1) - 0.3);
        springs[3] += 0.3 * jolt * (((noise * 40) % 1) - 0.5);
      }
      car.bt = onTramTrack;
    }
    const stepCount = Math.ceil(dt / 0.02);
    for (let step = 0; step < stepCount; step++) {
      const stepTime = dt / stepCount;
      for (let springAxis = 0; springAxis < 3; springAxis++) {
        springs[springAxis * 2 + 1] +=
          ((springTargets[springAxis] - springs[springAxis * 2]) * (springAxis == 2 ? 150 : 85) -
            springs[springAxis * 2 + 1] * (springAxis == 2 ? 9 : 7.5)) *
          stepTime;
        springs[springAxis * 2] += springs[springAxis * 2 + 1] * stepTime;
      }
    }
    const steerTarget = speed2 > 0.4 ? clamp(Math.atan((2.7 * car.fw) / Math.max(1.2, speed2)), -0.6, 0.6) : car.st || 0;
    car.st = (car.st || 0) + (steerTarget - (car.st || 0)) * Math.min(1, dt * 6);
    car.brk = acceleration < -0.9 || speed2 < 0.25 ? Math.min(0.35, (car.brk || 0) + dt * 3) : Math.max(0, (car.brk || 0) - dt);
    if ((car.tt = (car.tt || 0) - dt) < 0) {
      car.tt = 0.2;
      let turnSide = 0;
      if (car.cp && car.cp.con) {
        turnSide = car.cp.turn || 0;
      } else if (car.q && car.q.d < 38) {
        turnSide = car.q.t || 0;
      }
      if (!turnSide) {
        if (car.shv > 0.25 || car.bs) {
          turnSide = -1;
        } else if (car.shv < -0.25) {
          turnSide = 1;
        }
      }
      car.sg = turnSide > 0.45 ? 2 : turnSide < -0.45 ? 4 : 0;
    }
  };
  const wirePoint = [0, 0, 0, 0, 0];
  let frameTime = 0;
  const pushBus = (bus, busLights, busDistanceSq, busSway, busDt) => {
    if (bus.tb === undefined) {
      bus.tb = isWideRoad(bus.r) && bus.c < 0.5 ? 1 : 0;
    }
    const busKind = 14 + bus.tb;
    const busHeight = (bus.z || 0) + 0.05;
    pushVehicle(
      busKind,
      bus.x,
      busHeight + (busSway ? clamp(busSway[4], -0.04, 0.03) : 0),
      bus.y,
      bus.yaw,
      1,
      1,
      1,
      context.roll(bus),
      -(bus.st || 0),
      (busSway ? busSway[0] : 0) - (bus.pt || 0),
      busSway ? -busSway[2] : 0,
      busLights,
      busDistanceSq,
      nearDistanceSq * 4,
    );
    pushLights(busKind, bus.x, busHeight, bus.y, bus.yaw, 1, 1, busLights, bus.v, bus.c);
    if (!bus.tb || busDistanceSq > 40000) {
      return;
    }
    const sinYaw = sin(bus.yaw);
    const cosYaw = cos(bus.yaw);
    const rightX = -cosYaw;
    const rightY = sinYaw;
    const poleBaseX = bus.x - sinYaw * 0.6;
    const poleBaseY = bus.y - cosYaw * 0.6;
    const poleBaseHeight = busHeight + 3.42;
    const wire = overheadWireAnchor(bus.r, poleBaseX - sinYaw * 5.2, poleBaseY - cosYaw * 5.2, bus.yaw, wirePoint);
    const poles =
      bus.pol ||
      (bus.pol = [
        [0.3, -5.2, 0.35],
        [-0.3, -5.2, 0.35],
      ]);
    const poleBlend = 1 - Math.exp(-busDt * (wire ? 9 : 4));
    for (let poleIndex = 0; poleIndex < 2; poleIndex++) {
      const poleSide = poleIndex ? -1 : 1;
      const pole = poles[poleIndex];
      let sideOffset = poleSide * 0.32;
      let alongOffset = -5.2;
      let rise = 0.3;
      if (wire) {
        const wireSide = wire[3] * rightX + wire[4] * rightY > 0 ? poleSide : -poleSide;
        const dx = wire[0] + wire[3] * wireSide - poleBaseX;
        const dy = wire[1] + wire[4] * wireSide - poleBaseY;
        sideOffset = dx * rightX + dy * rightY;
        alongOffset = dx * sinYaw + dy * cosYaw;
        rise = wire[2] - poleBaseHeight;
      }
      pole[0] += (sideOffset - pole[0]) * poleBlend;
      pole[1] += (alongOffset - pole[1]) * poleBlend;
      pole[2] += (rise - pole[2]) * poleBlend;
      const footX = poleBaseX + rightX * poleSide * 0.3;
      const footY = poleBaseY + rightY * poleSide * 0.3;
      const tipX = poleBaseX + rightX * pole[0] + sinYaw * pole[1];
      const tipY = poleBaseY + rightY * pole[0] + cosYaw * pole[1];
      const poleSpan = hypot(tipX - footX, tipY - footY);
      pushVehicle(
        18,
        footX,
        poleBaseHeight,
        footY,
        Math.atan2(tipX - footX, tipY - footY),
        1,
        pole[2],
        poleSpan,
        bus.c % 1,
        0,
        0,
        0,
        2,
        busDistanceSq,
        1600,
      );
      if (poleIndex == 0) {
        if (wire && bus.v > 1) {
          bus.sd = (bus.sd ?? 12) - bus.v * busDt;
          if (bus.sd < 0) {
            bus.sd = 14 + Math.random() * 46;
            bus.sT = 0;
          }
        }
        if (bus.sT < 1) {
          bus.sT += busDt * 2.1;
          pushSpark(tipX, poleBaseHeight + pole[2], tipY, bus.sT, bus.id || 1);
        }
      }
    }
  };
  const pushSpark = (sparkX, sparkHeight, sparkY, sparkAge, sparkSeed) => {
    if (lightCount >= 260 || sparkAge >= 1) {
      return;
    }
    const sparkOffset = lightCount++ * 12;
    const sparkData = lightsA;
    sparkData[sparkOffset] = sparkX - originX;
    sparkData[sparkOffset + 1] = sparkHeight;
    sparkData[sparkOffset + 2] = -(sparkY - originY);
    sparkData[sparkOffset + 3] =
      sparkData[sparkOffset + 4] =
      sparkData[sparkOffset + 5] =
      sparkData[sparkOffset + 6] =
      sparkData[sparkOffset + 7] =
      sparkData[sparkOffset + 8] =
        0;
    sparkData[sparkOffset + 9] = sparkAge;
    sparkData[sparkOffset + 10] = (sparkSeed % 9.7) + 0.31;
    sparkData[sparkOffset + 11] = 1;
  };
  const pushTrams = (trams, riddenTram, tramDt) => {
    for (const tram of trams) {
      if (!tram.sec) {
        continue;
      }
      tram.gr ??= tram.x > 5300 && tram.y > -2600 && tram.y < 4600 && tram.c < 0.6;
      const tramSpeed = tram.v || 0;
      if (tramDt > 0) {
        tram.ac = (tram.ac || 0) + ((tramSpeed - (tram.pv ?? tramSpeed)) / tramDt - (tram.ac || 0)) * Math.min(1, tramDt * 6);
        tram.pv = tramSpeed;
      }
      const tramLights = 10 + (tram.ac < -0.4 || tramSpeed < 0.2 ? 1 : 0);
      for (let section = 0; section < 2; section++) {
        const [sectionX, sectionY, sectionYaw] = tram.sec[section];
        const dx = sectionX - player.x;
        const dy = sectionY - player.y;
        const tramDistanceSq = dx * dx + dy * dy + altitudePenaltySq;
        const sectionKind = 16 + section;
        const rocking = sin(tram.s * 0.9 + section * 2) * 0.006 * Math.min(1, tramSpeed / 5);
        if (!(section == 0 && tram === riddenTram)) {
          pushVehicle(
            sectionKind,
            sectionX,
            tram.z + 0.06,
            sectionY,
            sectionYaw,
            tram.gr ? 1.002 : 1,
            1,
            1,
            tram.c,
            0,
            clamp(-(tram.ac || 0) * 0.004, -0.01, 0.015),
            rocking,
            tramLights,
            tramDistanceSq,
            nearDistanceSq * 4,
          );
        }
        pushLights(sectionKind, sectionX, tram.z + 0.06, sectionY, sectionYaw, 1, 1, tramLights, tramSpeed, tram.c);
        if (section == 0 && tramDistanceSq < 60000) {
          if (tramSpeed > 1) {
            tram.sd = (tram.sd ?? 20) - tramSpeed * tramDt;
            if (tram.sd < 0) {
              tram.sd = 25 + Math.random() * 70;
              tram.sT = 0;
            }
          }
          if (tram.sT < 1) {
            tram.sT += tramDt * 2.1;
            pushSpark(sectionX - sin(sectionYaw) * 0.2, tram.z + 5.68, sectionY - cos(sectionYaw) * 0.2, tram.sT, tram.c * 50 + 1);
          }
        }
      }
    }
  };
  const pushBoats = (boats, waterLevel, isIcySeason, isMoored) => {
    for (const boat of boats) {
      const boatSpec = shipSpecs[boat.k];
      const dx = boat.x - player.x;
      const dy = boat.y - player.y;
      const boatDistanceSq = dx * dx + dy * dy + altitudePenaltySq;
      if (boatDistanceSq > 4000000 || (isMoored && isIcySeason && boat.k % 5 == 0) || (boat.k == 7 && boatDistanceSq > 400000)) {
        continue;
      }
      const sinHeading = sin(boat.h);
      const cosHeading = cos(boat.h);
      const probeLength = Math.min(boatSpec.L * 0.35, 9);
      const bowWave = waveHeight(boat.x + sinHeading * probeLength, boat.y + cosHeading * probeLength);
      const sternWave = waveHeight(boat.x - sinHeading * probeLength, boat.y - cosHeading * probeLength);
      const rightWave = waveHeight(boat.x + cosHeading * boatSpec.w, boat.y - sinHeading * boatSpec.w);
      const leftWave = waveHeight(boat.x - cosHeading * boatSpec.w, boat.y + sinHeading * boatSpec.w);
      const hullDip = boat.k == 2 ? 1 - clamp((boat.v || 0) / 11, 0, 1) : 0;
      if (boat.k == 7 && boatDistanceSq < 40000) {
        boat.ro = (boat.ro || 0) + frameTime * (0.9 + (boat.v || 0) * 0.9);
        const oarSwing = 0.62 * cos(boat.ro);
        const oarTilt = 0.1 + 0.13 * sin(boat.ro);
        const oarHeight = waterLevel + 0.04 + (bowWave + sternWave + rightWave + leftWave) * 0.16 + 0.62;
        for (const oarAlong of [0.72, -0.43]) {
          for (const oarSide of [1, -1]) {
            pushVehicle(
              rowboatKinds.k + 1,
              boat.x + sinHeading * oarAlong + cosHeading * oarSide * 0.84,
              oarHeight,
              boat.y + cosHeading * oarAlong - sinHeading * oarSide * 0.84,
              boat.h + (oarSide > 0 ? 0 : Math.PI) + oarSide * oarSwing,
              1,
              1,
              1,
              boat.c,
              0,
              0,
              oarTilt,
              0,
              boatDistanceSq,
              1000000000,
            );
          }
        }
      }
      pushVehicle(
        boat.k == 7 ? rowboatKinds.k : FIRST_SHIP_KIND + boat.k + (isMoored && boat.k == 5 ? 1 : 0),
        boat.x,
        waterLevel + 0.04 + (bowWave + sternWave + rightWave + leftWave) * 0.16 - hullDip * 1.05,
        boat.y,
        boat.h,
        1,
        1,
        1,
        boat.c,
        0,
        (-(bowWave - sternWave) / probeLength) * 0.3 - (boat.k == 2 ? (1 - hullDip) * 0.012 : 0),
        ((leftWave - rightWave) / boatSpec.w) * 0.16 - (boat.rl || 0),
        isMoored && isIcySeason ? 18 : 10,
        boatDistanceSq,
        nearDistanceSq * 7,
      );
    }
  };
  let nearDistanceSq = 900;
  let altitudePenaltySq = 0;
  let boxDistanceSq = 14400;
  let isWeak = false;
  const lightFlags = (signalCar) => 2 + (signalCar.brk > 0.08 ? 1 : 0) + (signalCar.sg || 0) + 8;
  function drawVehicles(
    deltaTime,
    drivingCars,
    otherCars,
    listParkedTiles,
    quality,
    parkedVersion,
    tramList,
    playerTram,
    boatList,
    seaLevel,
  ) {
    isWeak = !!context.weak && context.weak();
    const nearDistance = isWeak ? 12 : [30, 55, 85][quality];
    const detailSq = (nearDistanceSq = nearDistance * nearDistance);
    heroDistanceSq = [0, 144, 400][quality];
    boxDistanceSq = context.rows
      ? ([160, 200, 260][quality] * Math.max(1, Math.min(context.rows() / 900, 2))) ** 2
      : isWeak
        ? 1600
        : quality < 1
          ? 14400
          : 1 / 0;
    if (wantedHero >= 0 && !(heroCooldown-- > 0)) {
      const heroModel = models.hero[wantedHero]();
      const heroGeometry = meshes[2 * kindCount + heroSlotByKind[wantedHero]].geometry;
      for (const attributeName of ['position', 'normal', 'color']) {
        heroGeometry.setAttribute(attributeName, heroModel.attributes[attributeName]);
      }
      heroGeometry.setIndex(heroModel.index);
      heroLoaded[wantedHero] = 1;
      heroCooldown = 12;
      parkedStamp = -1;
    }
    wantedHero = -1;
    const altitudeSq = (altitudePenaltySq = Math.max(0, player.y3 - 6) ** 2);
    const isWinter = context.winter() > 0.5;
    const altitude = player.y3;
    if (
      hypot(player.x - anchorX, player.y - anchorY) > (altitude > 60 ? 14 : 3.5) ||
      abs(wrapAngle(player.yaw - anchorYaw)) > 0.16 ||
      abs(altitude - anchorAltitude) > (altitude > 60 ? 15 : 3) ||
      parkedStamp !== parkedVersion ||
      viewKey !== quality * 2 + isWinter
    ) {
      anchorX = originX = player.x;
      anchorY = originY = player.y;
      anchorYaw = player.yaw;
      anchorAltitude = altitude;
      parkedStamp = parkedVersion;
      viewKey = quality * 2 + isWinter;
      counts.fill(0);
      lightCount = 0;
      const parkedRange = isWeak ? 130 : [300, 650, 1100][quality];
      const parkedRangeSq = parkedRange * parkedRange;
      const sinView = sin(player.yaw);
      const cosView = cos(player.yaw);
      const kindByColor = context.kind;
      for (const [tileX, tileY, parked] of listParkedTiles()) {
        if (!(abs(tileX + 250 - anchorX) > parkedRange + 250 || abs(tileY + 250 - anchorY) > parkedRange + 250)) {
          for (let parkedIndex = 0; parkedIndex < parked.length; parkedIndex += 4) {
            const parkedX = tileX + parked[parkedIndex];
            const parkedY = tileY - parked[parkedIndex + 1];
            const offsetX = parkedX - anchorX;
            const offsetY = parkedY - anchorY;
            const parkedDistanceSq = offsetX * offsetX + offsetY * offsetY + altitudeSq;
            if (parkedDistanceSq > parkedRangeSq) {
              continue;
            }
            const ahead = offsetX * sinView + offsetY * cosView;
            const aside = abs(offsetX * cosView - offsetY * sinView);
            if (parkedDistanceSq > 3600 && ahead < aside * 0.35 - 25) {
              continue;
            }
            const seed = parked[parkedIndex + 3] % 1;
            const parkedKind = kindByColor(seed);
            const parkedScale = 0.97 + ((seed * 61.7) % 1) * 0.06;
            const parkedHeight = parked[parkedIndex + 3] >= 1 ? 0.17 : 0.03;
            const parkedYaw = Math.PI - parked[parkedIndex + 2];
            pushVehicle(
              parkedKind,
              parkedX,
              parkedHeight,
              parkedY,
              parkedYaw,
              parkedScale,
              parkedScale,
              parkedScale,
              seed,
              (((seed * 913) % 1) - 0.5) * ((seed * 77) % 1 > 0.6 ? 0.7 : 0.1),
              0,
              0,
              isWinter ? 18 : 0,
              parkedDistanceSq,
              detailSq,
            );
            if (parkedDistanceSq < 6400 && lightCount < 150) {
              pushLights(parkedKind, parkedX, parkedHeight, parkedY, parkedYaw, parkedScale, parkedScale, 0, 0, seed);
            }
          }
        }
      }
      parkedCounts.set(counts);
      parkedLightCount = lightCount;
      uploadFrom.fill(0);
    } else {
      counts.set(parkedCounts);
      lightCount = parkedLightCount;
      uploadFrom.set(parkedCounts);
    }
    const pushCar = (vehicle, isDriving) => {
      const carX = vehicle.x;
      const carY = vehicle.y;
      const toX = carX - player.x;
      const toY = carY - player.y;
      const carDistanceSq = toX * toX + toY * toY + altitudeSq;
      const carLights = isDriving ? lightFlags(vehicle) : vehicle.lit ? vehicle.lit + 9 : 0;
      const sway = vehicle.sw;
      if (vehicle.bus) {
        pushBus(vehicle, carLights, carDistanceSq, sway, frameTime);
        return;
      }
      if (vehicle.k === undefined) {
        vehicle.k = context.kind(vehicle.c);
      }
      const carScale = (0.97 + ((vehicle.c * 61.7) % 1) * 0.06) * (vehicle.big || 1);
      const carHeight = (vehicle.z || 0) + 0.05;
      if (!vehicle.nob) {
        pushVehicle(
          vehicle.k,
          carX,
          carHeight + (sway ? clamp(sway[4], -0.05, 0.04) : 0),
          carY,
          vehicle.yaw,
          carScale * (vehicle.wide || 1),
          carScale,
          carScale * (vehicle.long || 1),
          context.roll(vehicle),
          isDriving ? -(vehicle.st || 0) : 0,
          (sway ? sway[0] : 0) - (vehicle.pt || 0),
          sway ? -sway[2] : 0,
          isDriving || vehicle.lit ? carLights : isWinter ? 18 : 0,
          carDistanceSq,
          detailSq,
        );
      }
      pushLights(
        vehicle.k,
        carX,
        carHeight,
        carY,
        vehicle.yaw,
        carScale * (vehicle.wide || 1),
        carScale * (vehicle.long || 1),
        carLights,
        vehicle.v || 0,
        vehicle.c,
      );
    };
    frameTime = deltaTime;
    if (tramList) {
      pushTrams(tramList, playerTram, deltaTime);
    }
    if (boatList) {
      pushBoats(boatList, seaLevel, isWinter);
      pushBoats(boatList.moor, seaLevel, isWinter, 1);
    }
    for (const drivingCar of drivingCars) {
      updateSuspension(drivingCar, deltaTime);
      pushCar(drivingCar, 1);
    }
    for (const otherCar of otherCars) {
      if (otherCar.on !== 0) {
        pushCar(otherCar, 0);
      }
    }
    meshes.forEach((instancedMesh, meshSlot) => {
      const meshGeometry = instancedMesh.geometry;
      meshGeometry.instanceCount = counts[meshSlot];
      instancedMesh.userData.on = counts[meshSlot] > 0;
      instancedMesh.userData.O.value.set(originX, 0, -originY);
      if (counts[meshSlot]) {
        markUpload(meshGeometry, uploadFrom[meshSlot], counts[meshSlot]);
      }
    });
    markUpload(lightsMesh.geometry, 0, lightCount);
    lightsMesh.geometry.instanceCount = lightCount;
    lightsMesh.visible = lightCount > 0;
    lightsMesh.material.uniforms.uO.value.set(originX, 0, -originY);
  }
  return {
    draw: drawVehicles,
    M: meshes,
    fx(fxStrength) {
      lightsMesh.material.uniforms.uFx.value = fxStrength;
    },
    fxOff() {
      lightsMesh.visible = false;
    },
    off() {
      for (const hiddenMesh of meshes) {
        hiddenMesh.userData.on = false;
      }
      lightsMesh.visible = false;
    },
    sway: updateSuspension,
    flags: lightFlags,
  };
}
