import { buildSkaterGeometry } from './build-skater-geometry.js';
import { SHIN_LENGTH, SKATE_BLADE_HEIGHT, THIGH_LENGTH } from './kit.js';
import { flowAt, iceCoverAt, waveHeight } from '../../water/waves.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { photoLook } from '../../camera/film-look.js';
import { clamp, lerp, wrapAngle } from '../../../shared/math/scalar.js';

export const skaterVertex = `in vec3 position,normal;in vec4 color;in vec2 aT;uniform mat4 uVP,uK[15];uniform vec3 uC[3];out vec3 vP,vN;out vec4 vK;out vec2 vT;flat out float vS;
void main(){vK=color;if(aT.y>.5)vK.rgb*=uC[int(aT.y-.5)];vT=vec2(0);vS=.3;mat4 m=uK[int(aT.x+.5)];vec4 q=m*vec4(position,1.);vP=q.xyz;vN=mat3(m)*normal;gl_Position=uVP*q;}`;

const bladeTrailVertex =
  'in vec4 position;in vec2 aB;uniform mat4 uVP;uniform vec2 uRes;uniform float uNow;out float vA;out float vX;void main(){vec2 d=normalize(position.zw+1e-6),n=vec2(-d.y,d.x);vec4 q=uVP*vec4(position.x,uZ,position.y,1);float px=q.w*1.3/uRes.y,w=max(.016,px);q=uVP*vec4(position.x+n.x*aB.x*w,uZ,position.y+n.y*aB.x*w,1);q.z-=.0006*q.w;gl_Position=q;vX=aB.x;vA=abs(aB.y)<.5?0.:(.016/w*.75+.25)*smoothstep(80.,40.,uNow-aB.y)*smoothstep(90.,30.,q.w);}';

const bladeTrailFragment =
  'in float vA,vX;out vec4 O;void main(){O=vec4(mix(vec3(1.15,1.2,1.3),vec3(.2,.23,.3),uNight),vA*.62*smoothstep(1.,.35,abs(vX)));}';

const iceSprayVertex =
  'in vec4 position;uniform mat4 uVP;uniform vec2 uRes;out float vA;void main(){vec4 q=uVP*vec4(position.xyz,1);gl_Position=q;gl_PointSize=clamp(position.w*uRes.y/max(q.w,.1),1.,14.);vA=position.w>0.?1.:0.;}';

const iceSprayFragment =
  'in float vA;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;O=vec4(mix(vec3(1.5,1.55,1.65),vec3(.8,.78,.74),uNight),vA*.85*smoothstep(1.,.3,d));}';

/** катание на коньках и сапборде с компаньонами, следами, брызгами */
export function createSkating(host) {
  const { T: three, pl: player } = host;
  const skaterGeometry = buildSkaterGeometry(three);
  const Matrix4 = three.Matrix4;
  const scratch = new Matrix4();
  const zeroMatrix = new Matrix4().makeScale(0, 0, 0);
  const poseKeys = ['lx', 'lz', 'lk', 'rx', 'rz', 'rk', 'ax', 'az', 'ak', 'bx', 'bz', 'bk', 'tx', 'ty', 'hx', 'hy', 'la', 'ra', 'lt', 'rt'];
  const createSkater = (colors) => {
    const bones = Array.from(
      {
        length: 15,
      },
      () => new Matrix4(),
    );
    const geometry = new three.BufferGeometry();
    const mesh = host.add(
      geometry.setIndex(skaterGeometry.index),
      skaterVertex,
      host.fs,
      {
        uK: {
          value: bones,
        },
        uC: {
          value: colors.map((color) => new three.Vector3(...color)),
        },
      },
      '',
      {},
    );
    mesh.userData.on = false;
    for (const attributeName in skaterGeometry.attributes) {
      geometry.setAttribute(attributeName, skaterGeometry.attributes[attributeName]);
    }
    const pose = {};
    const targetPose = {};
    for (const key of poseKeys) {
      pose[key] = targetPose[key] = 0;
    }
    return {
      K: bones,
      m: mesh,
      P: pose,
      G: targetPose,
      ph: Math.random() * 6,
      push: 0,
      x: 0,
      y: 0,
      z: 0,
      h: 0,
      v: 0,
      b: 0,
      sp: 0,
      sc: 0,
      foot: [
        [0, 0, 1],
        [0, 0, 1],
      ],
    };
  };
  const setBone = (out, base, x, y, z, rotX, rotY, rotZ) => {
    out.copy(base).multiply(scratch.makeTranslation(x, y, z));
    if (rotY) {
      out.multiply(scratch.makeRotationY(rotY));
    }
    if (rotZ) {
      out.multiply(scratch.makeRotationZ(rotZ));
    }
    if (rotX) {
      out.multiply(scratch.makeRotationX(rotX));
    }
    return out;
  };
  function animateSkater(skater, delta, state) {
    const target = skater.G;
    const pose = skater.P;
    const stride = Math.sin(skater.ph);
    const leftKick = Math.max(0, -stride) ** 0.8;
    const rightKick = Math.max(0, stride) ** 0.8;
    const push = skater.push;
    const speedShare = Math.min(1, skater.v / 9);
    const crouch = 0.34 + 0.3 * speedShare * push + 0.12 * Math.abs(skater.b);
    target.lx = -crouch - 0.28 * push + push * leftKick * 1;
    target.rx = -crouch - 0.28 * push + push * rightKick * 1;
    target.lz = 0.05 + push * leftKick * 0.62;
    target.rz = -0.05 - push * rightKick * 0.62;
    target.lk = 2 * crouch + 0.32 * push - push * leftKick * (1.6 * crouch + 0.2);
    target.rk = 2 * crouch + 0.32 * push - push * rightKick * (1.6 * crouch + 0.2);
    target.lt = push * leftKick * 0.55;
    target.rt = -push * rightKick * 0.55;
    target.la = target.ra = 0;
    target.tx = 0.22 + 0.62 * push * (0.55 + 0.45 * speedShare);
    target.ty = stride * 0.26 * push;
    target.hx = -0.7 * target.tx;
    target.hy = -target.ty * 0.7;
    const swing = stride * push;
    target.ax = -swing * 1.05 + 0.12;
    target.bx = swing * 1.05 + 0.12;
    target.az = 0.26 + 0.2 * (1 - push) + Math.abs(swing) * 0.18;
    target.bz = -target.az;
    target.ak = -0.55 - 0.5 * push;
    target.bk = target.ak;
    if (skater.sc > 0.02) {
      const brake = skater.sc;
      target.lx -= brake * 0.35;
      target.rx -= brake * 0.2;
      target.lk += brake * 0.5;
      target.rk += brake * 0.35;
      target.tx -= brake * 0.25;
      target.az += brake * 0.7;
      target.bz -= brake * 0.7;
      target.ty += brake * 0.5 * skater.side;
    }
    if (state == 'air') {
      target.lx = -0.12;
      target.rx = -0.22;
      target.lk = 0.1;
      target.rk = 0.28;
      target.lz = -0.07;
      target.rz = 0.07;
      target.lt = target.rt = 0;
      target.tx = -0.03;
      target.ty = target.hx = target.hy = 0;
      target.ax = target.bx = -0.75;
      target.az = -0.2;
      target.bz = 0.2;
      target.ak = target.bk = -1.75;
    } else if (state == 'land') {
      target.lx = -0.75;
      target.lk = 1.15;
      target.lz = 0.02;
      target.rx = 0.75;
      target.rk = 0.1;
      target.rz = -0.18;
      target.tx = 0.42;
      target.az = 1.25;
      target.bz = -1.25;
      target.ax = target.bx = -0.2;
      target.ak = target.bk = -0.12;
      target.hx = -0.4;
    } else if (state == 'fall') {
      target.lx = -1.5;
      target.rx = -1.35;
      target.lk = 0.45;
      target.rk = 0.75;
      target.lz = 0.35;
      target.rz = -0.28;
      target.tx = -0.38;
      target.hx = 0.3;
      target.ax = target.bx = 0.95;
      target.az = 0.45;
      target.bz = -0.45;
      target.ak = target.bk = -0.1;
      target.la = target.ra = 0.5;
    }
    const blend = 1 - Math.exp(-delta * (state == 'air' ? 15 : state == 'fall' ? 11 : 9));
    for (const key of poseKeys) {
      pose[key] += (target[key] - pose[key]) * blend;
    }
    const bones = skater.K;
    const root = bones[0];
    root.makeRotationY(Math.PI - skater.h - skater.sp).multiply(scratch.makeRotationZ(-skater.b));
    setBone(bones[1], root, 0, 0.1, 0, pose.tx, pose.ty, 0);
    setBone(bones[2], bones[1], 0, 0.52, 0.02, pose.hx, pose.hy, 0);
    setBone(bones[3], bones[1], 0.2, 0.41, 0, pose.ax, 0, pose.az);
    setBone(bones[4], bones[3], 0, -0.29, 0, pose.ak, 0, 0);
    setBone(bones[5], bones[1], -0.2, 0.41, 0, pose.bx, 0, pose.bz);
    setBone(bones[6], bones[5], 0, -0.29, 0, pose.bk, 0, 0);
    setBone(bones[7], root, 0.095, -0.03, 0, pose.lx, 0, pose.lz);
    setBone(bones[8], bones[7], 0, -THIGH_LENGTH, 0, pose.lk, 0, 0);
    setBone(
      bones[11],
      bones[8],
      0,
      -SHIN_LENGTH,
      0,
      -pose.lx - pose.lk + pose.la * -1 + (state == 'air' ? 0.5 : 0),
      pose.lt,
      -pose.lz * 0.55,
    );
    setBone(bones[9], root, -0.095, -0.03, 0, pose.rx, 0, pose.rz);
    setBone(bones[10], bones[9], 0, -THIGH_LENGTH, 0, pose.rk, 0, 0);
    setBone(bones[12], bones[10], 0, -SHIN_LENGTH, 0, -pose.rx - pose.rk - pose.ra + (state == 'air' ? 0.5 : 0), pose.rt, -pose.rz * 0.55);
    const flutter = Math.sin(skater.t * 7 + skater.ph) * 0.12;
    const scarfLift = clamp(skater.v * 0.13 + Math.abs(skater.w || 0) * 0.06, 0.1, 1.35);
    setBone(bones[13], bones[1], 0.05, 0.49, -0.165, scarfLift - pose.tx + flutter, 0, 0.12 + flutter);
    setBone(bones[14], bones[13], 0, -0.33, 0, flutter * 1.6, 0, -flutter);
    const bladeHeights = [bones[11], bones[12]].map((boot) => boot.elements[13] - SKATE_BLADE_HEIGHT * boot.elements[5]);
    const lowest = state == 'fall' ? Math.min(bladeHeights[0], bladeHeights[1], -0.17) : Math.min(bladeHeights[0], bladeHeights[1]);
    const hipY = skater.z - lowest;
    skater.hip = hipY;
    for (const bone of bones) {
      const elements = bone.elements;
      elements[12] += skater.x;
      elements[13] += hipY;
      elements[14] -= skater.y;
    }
    [bones[11], bones[12]].forEach((boot, i) => {
      const elements = boot.elements;
      const foot = skater.foot[i];
      foot[0] = elements[12] - elements[4] * SKATE_BLADE_HEIGHT;
      foot[1] = elements[14] - elements[6] * SKATE_BLADE_HEIGHT;
      foot[2] = bladeHeights[i] - lowest > 0.045 || skater.air || state == 'fall' ? 0 : 1;
    });
  }
  let paddleRig = null;
  const vec = (x = 0, y = 0, z = 0) => new three.Vector3(x, y, z);
  const scratchA = vec();
  const scratchB = vec();
  const scratchC = vec();
  const scratchD = vec();
  const scratchE = vec();
  const setBasis = (matrix, xAxis, yAxis, zAxis, origin) => {
    matrix.makeBasis(xAxis, yAxis, zAxis);
    matrix.setPosition(origin.x, origin.y, origin.z);
    return matrix;
  };
  const orientBone = (matrix, from, to, facing) => {
    const along = scratchC.copy(from).sub(to).normalize();
    const front = scratchD.copy(facing).addScaledVector(along, -facing.dot(along)).normalize();
    const side = scratchE.crossVectors(along, front);
    return setBasis(matrix, side, along, front, from);
  };
  const solveLimb = (upperBone, lowerBone, root, target, upperLength, lowerLength, bendHint) => {
    const toTarget = scratchA.copy(target).sub(root);
    const reach = clamp(toTarget.length(), 0.1, upperLength + lowerLength - 0.004);
    toTarget.normalize();
    const alongDistance = (upperLength * upperLength - lowerLength * lowerLength + reach * reach) / (2 * reach);
    const offsetDistance = Math.sqrt(Math.max(0, upperLength * upperLength - alongDistance * alongDistance));
    const bendDirection = scratchB.copy(bendHint).addScaledVector(toTarget, -bendHint.dot(toTarget)).normalize();
    const joint = vec().copy(root).addScaledVector(toTarget, alongDistance).addScaledVector(bendDirection, offsetDistance);
    const end = vec().copy(root).addScaledVector(toTarget, reach);
    orientBone(upperBone, root, joint, bendHint);
    orientBone(lowerBone, joint, end, bendHint);
  };
  const kneeHint = vec(0, 0.1, 1);
  const _elbowHint = vec(0, -0.7, -0.5);
  const paddleBlade = vec();
  const paddleGrip = vec();
  const shaftDirection = vec();
  const shoulder = vec();
  function animatePaddler(rider, delta) {
    const bones = rider.K;
    const cycle = (rider.ph / (2 * Math.PI)) % 1;
    const isStroke = cycle < 0.52;
    const push = rider.push;
    const paddleSide = rider.sd;
    const phase = isStroke ? cycle / 0.52 : (cycle - 0.52) / 0.48;
    const eased = phase * phase * (3 - 2 * phase);
    const bladeForward = isStroke ? lerp(1, -0.42, eased) : lerp(-0.42, 1, eased);
    const bladeHeight = isStroke ? -0.3 - 0.12 * Math.sin(Math.PI * phase) : -0.2 + 0.5 * Math.sin(Math.PI * phase);
    const bladeSide = 0.46 + (isStroke ? 0 : 0.2 * Math.sin(Math.PI * phase));
    rider.px = lerp(rider.px || 0.5, paddleSide * bladeSide, Math.min(1, delta * 9));
    paddleBlade.set(rider.px, lerp(-0.12, bladeHeight, push), lerp(0.35, bladeForward, push));
    paddleGrip.set(lerp(0, rider.px * 0.35, 0.8), 1.36, lerp(0.3, 0.3 + bladeForward * 0.2, push));
    shaftDirection.copy(paddleGrip).sub(paddleBlade).normalize();
    const lean = 0.1 + push * (0.16 + 0.24 * (isStroke ? 1 - eased : eased));
    const crouch = 0.05 + 0.05 * push + rider.wob * 0.12;
    const pelvis = vec(0, 0.9 - crouch, -0.06 - lean * 0.16);
    const boardMatrix = torsoScratch
      .makeRotationY(Math.PI - rider.h)
      .multiply(scratch.makeRotationX(-rider.pt))
      .multiply(scratch.makeRotationZ(-rider.b));
    bones[0].makeTranslation(pelvis.x, pelvis.y, pelvis.z);
    bones[1]
      .copy(bones[0])
      .multiply(scratch.makeTranslation(0, 0.1, 0))
      .multiply(scratch.makeRotationY(-rider.px * 0.5 * push * (isStroke ? 1 - 2 * eased : 2 * eased - 1)))
      .multiply(scratch.makeRotationZ(rider.b * 0.7 - rider.px * 0.12 * push))
      .multiply(scratch.makeRotationX(lean));
    setBone(bones[2], bones[1], 0, 0.52, 0.02, -lean * 0.75, rider.look || 0, 0);
    const isRightStroke = rider.px > 0;
    for (const i of [0, 1]) {
      const side = i ? -1 : 1;
      shoulder.set(side * 0.2, 0.41, 0).applyMatrix4(bones[1]);
      const isUpperHand = isRightStroke == !i;
      const hand = vec()
        .copy(paddleBlade)
        .addScaledVector(shaftDirection, isUpperHand ? 1.02 : 1.86);
      hand.addScaledVector(scratchA.copy(hand).sub(shoulder).normalize(), -0.03);
      solveLimb(bones[3 + i * 2], bones[4 + i * 2], shoulder.clone(), hand, 0.29, 0.275, vec(side * 0.8, -0.8, -0.25));
      const hip = vec(side * 0.095, pelvis.y - 0.03, pelvis.z);
      const ankle = vec(side * 0.18, 0.07, i ? -0.06 : 0.08);
      solveLimb(bones[7 + i * 2], bones[8 + i * 2], hip, ankle, THIGH_LENGTH, SHIN_LENGTH, kneeHint);
      bones[11 + i].makeTranslation(ankle.x, ankle.y + 0.02, ankle.z).multiply(scratch.makeRotationY(side * 0.12));
    }
    bones[13].copy(zeroMatrix);
    bones[14].copy(zeroMatrix);
    if (!paddleRig) {
      const bones = Array.from(
        {
          length: 15,
        },
        () => new Matrix4(),
      );
      const geometry = buildSkaterGeometry(three, 1);
      paddleRig = {
        K: bones,
        m: host.add(
          geometry,
          skaterVertex,
          host.fs,
          {
            uK: {
              value: bones,
            },
            uC: {
              value: [vec(1, 1, 1), vec(1, 1, 1), vec(1, 1, 1)],
            },
          },
          '',
          {},
        ),
      };
    }
    paddleRig.K[0].identity();
    scratchE.crossVectors(shaftDirection, scratchD.set(0, 0, 1).addScaledVector(shaftDirection, -shaftDirection.z).normalize());
    setBasis(paddleRig.K[1], scratchE.clone(), shaftDirection.clone(), scratchD.clone(), paddleBlade);
    const boardY = rider.z;
    for (const matrix of [...bones, paddleRig.K[0], paddleRig.K[1]]) {
      matrix.premultiply(boardMatrix);
      const elements = matrix.elements;
      elements[12] += rider.x;
      elements[13] += boardY;
      elements[14] -= rider.y;
    }
    const paddleElements = paddleRig.K[1].elements;
    rider.bx = paddleElements[12] + paddleElements[4] * 0.2;
    rider.by = -(paddleElements[14] + paddleElements[6] * 0.2);
  }
  const torsoScratch = new Matrix4();
  const TRAIL_COUNT = 1500;
  const trailPositions = new Float32Array(TRAIL_COUNT * 16);
  const trailData = new Float32Array(TRAIL_COUNT * 8);
  const trailIndices = new Uint16Array(TRAIL_COUNT * 6);
  for (let i = 0; i < TRAIL_COUNT; i++) {
    trailData.set([1, 0, -1, 0, -1, 0, 1, 0], i * 8);
    trailIndices.set(
      [0, 1, 2, 0, 2, 3].map((corner) => corner + i * 4),
      i * 6,
    );
  }
  const trailGeometry = new three.BufferGeometry();
  const trailPositionAttr = new three.BufferAttribute(trailPositions, 4);
  const trailDataAttr = new three.BufferAttribute(trailData, 2);
  trailGeometry.setAttribute('position', trailPositionAttr);
  trailGeometry.setAttribute('aB', trailDataAttr);
  trailGeometry.setIndex(new three.BufferAttribute(trailIndices, 1));
  const iceHeight = {
    value: 0,
  };
  const trailClock = {
    value: 1,
  };
  const trailMesh = new three.Mesh(
    trailGeometry,
    host.sh(
      bladeTrailVertex.replace('uniform float uNow', 'uniform float uNow,uZ'),
      bladeTrailFragment,
      {
        uZ: iceHeight,
        uNow: trailClock,
      },
      {
        transparent: true,
        depthWrite: false,
      },
    ),
  );
  trailMesh.frustumCulled = false;
  trailMesh.renderOrder = 5;
  trailMesh.visible = false;
  host.scene.add(trailMesh);
  let trailCursor = 0;
  const addTrailSegment = (fromX, fromZ, toX, toZ) => {
    const slot = trailCursor++ % TRAIL_COUNT;
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    trailPositions.set([fromX, fromZ, dx, dz, fromX, fromZ, dx, dz, toX, toZ, dx, dz, toX, toZ, dx, dz], slot * 16);
    for (let i = 0; i < 4; i++) {
      trailData[slot * 8 + i * 2 + 1] = trailClock.value;
    }
    trailPositionAttr.addUpdateRange(slot * 16, 16);
    trailDataAttr.addUpdateRange(slot * 8, 8);
    trailPositionAttr.needsUpdate = trailDataAttr.needsUpdate = true;
  };
  const SPRAY_COUNT = 260;
  const sprayPositions = new Float32Array(SPRAY_COUNT * 4);
  const sprayVelocities = new Float32Array(SPRAY_COUNT * 4);
  const sprayGeometry = new three.BufferGeometry();
  const sprayPositionAttr = new three.BufferAttribute(sprayPositions, 4);
  sprayGeometry.setAttribute('position', sprayPositionAttr);
  const sprayPoints = new three.Points(
    sprayGeometry,
    host.sh(
      iceSprayVertex,
      iceSprayFragment,
      {},
      {
        transparent: true,
        depthWrite: false,
      },
    ),
  );
  sprayPoints.frustumCulled = false;
  sprayPoints.renderOrder = 6;
  sprayPoints.visible = false;
  host.scene.add(sprayPoints);
  let sprayCursor = 0;
  let sprayTimeLeft = 0;
  const emitSpray = (count, x, z, y, velocityX, velocityZ, velocityY, spread) => {
    for (; count-- > 0;) {
      const offset = (sprayCursor++ % SPRAY_COUNT) * 4;
      sprayPositions[offset] = x + (Math.random() - 0.5) * 0.25;
      sprayPositions[offset + 1] = y;
      sprayPositions[offset + 2] = z + (Math.random() - 0.5) * 0.25;
      sprayPositions[offset + 3] = 0.014 + Math.random() * 0.03;
      sprayVelocities[offset] = velocityX + (Math.random() - 0.5) * spread;
      sprayVelocities[offset + 1] = velocityY * (0.4 + Math.random());
      sprayVelocities[offset + 2] = velocityZ + (Math.random() - 0.5) * spread;
      sprayVelocities[offset + 3] = 0.35 + Math.random() * 0.6;
    }
    sprayTimeLeft = 1.2;
  };
  const updateSpray = (delta) => {
    if (sprayTimeLeft <= 0) {
      return;
    }
    sprayTimeLeft -= delta;
    const floorY = iceHeight.value;
    for (let offset = 0; offset < SPRAY_COUNT * 4; offset += 4) {
      if (sprayVelocities[offset + 3] <= 0) {
        sprayPositions[offset + 3] = 0;
        continue;
      }
      sprayVelocities[offset + 3] -= delta;
      sprayVelocities[offset + 1] -= 9.8 * delta;
      sprayPositions[offset] += sprayVelocities[offset] * delta;
      sprayPositions[offset + 1] = Math.max(floorY, sprayPositions[offset + 1] + sprayVelocities[offset + 1] * delta);
      sprayPositions[offset + 2] += sprayVelocities[offset + 2] * delta;
      if (sprayPositions[offset + 1] <= floorY) {
        sprayVelocities[offset] *= 0.8;
        sprayVelocities[offset + 2] *= 0.8;
      }
    }
    sprayPositionAttr.needsUpdate = true;
  };
  const SHADOW_COUNT = 7;
  const shadowPositions = new Float32Array(SHADOW_COUNT * 12);
  const shadowData = new Float32Array(SHADOW_COUNT * 8);
  const shadowIndices = [];
  for (let i = 0; i < SHADOW_COUNT; i++) {
    shadowData.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8);
    shadowIndices.push(...[0, 1, 2, 0, 2, 3].map((corner) => corner + i * 4));
  }
  const shadowGeometry = new three.BufferGeometry();
  const shadowPositionAttr = new three.BufferAttribute(shadowPositions, 3);
  shadowGeometry.setAttribute('position', shadowPositionAttr);
  shadowGeometry.setAttribute('aB', new three.BufferAttribute(shadowData, 2));
  shadowGeometry.setIndex(shadowIndices);
  const shadowMesh = new three.Mesh(
    shadowGeometry,
    host.sh(
      'in vec3 position;in vec2 aB;uniform mat4 uVP;out vec2 vB;void main(){vB=aB;vec4 q=uVP*vec4(position,1);q.z-=.0004*q.w;gl_Position=q;}',
      'in vec2 vB;out vec4 O;void main(){float d=length(vB);O=vec4(.01,.012,.02,.5*smoothstep(1.,.0,d)*smoothstep(1.,.35,d));}',
      {},
      {
        transparent: true,
        depthWrite: false,
      },
    ),
  );
  shadowMesh.frustumCulled = false;
  shadowMesh.renderOrder = 4;
  shadowMesh.visible = false;
  host.scene.add(shadowMesh);
  const placeShadow = (slot, skater) => {
    const isShown = skater.m.userData.on;
    const size = isShown ? 0.62 + (skater.z - iceHeight.value) * 0.25 : 0;
    const alongX = Math.sin(skater.h) * size * 1.25;
    const alongZ = Math.cos(skater.h) * size * 1.25;
    const x = skater.x;
    const y = iceHeight.value;
    const z = -skater.y;
    const acrossX = Math.cos(skater.h) * size * 0.8;
    const acrossZ = Math.sin(skater.h) * size * 0.8;
    shadowPositions.set(
      [
        x - alongX - acrossX,
        y,
        z + alongZ - acrossZ,
        x - alongX + acrossX,
        y,
        z + alongZ + acrossZ,
        x + alongX + acrossX,
        y,
        z - alongZ + acrossZ,
        x + alongX - acrossX,
        y,
        z - alongZ - acrossZ,
      ],
      slot * 12,
    );
  };
  let noiseSource = null;
  let noiseFilter;
  let noiseGain;
  const setBladeSound = (volume, frequency) => {
    const audio = host.ac();
    if (!audio || !host.snd()) {
      if (noiseGain) {
        noiseGain.gain.value = 0;
      }
      return;
    }
    if (!noiseSource) {
      const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }
      noiseSource = audio.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;
      noiseFilter = audio.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.Q.value = 0.8;
      noiseGain = audio.createGain();
      noiseGain.gain.value = 0;
      noiseSource
        .connect(noiseFilter)
        .connect(noiseGain)
        .connect(host.out() || audio.destination);
      noiseSource.start();
    }
    noiseGain.gain.setTargetAtTime(volume, audio.currentTime, 0.035);
    noiseFilter.frequency.setTargetAtTime(frequency, audio.currentTime, 0.05);
  };
  const playThud = (volume, pitch = 900) => {
    const audio = host.ac();
    if (!audio || !host.snd()) {
      return;
    }
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(pitch * 0.3, now);
    oscillator.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    oscillator.connect(gain).connect(host.out() || audio.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.22);
  };
  const isSolidIce = (x, y) => !iceCoverAt || iceCoverAt(x, y) > 0.5;
  const isOpenArea = (x, y, margin = 0.5) =>
    host.water(x, y) && host.water(x + margin, y) && host.water(x - margin, y) && host.water(x, y + margin) && host.water(x, y - margin);
  const clearDistance = (x, y, heading, limit) => {
    let distance = 2;
    for (; distance < limit && host.water(x + Math.sin(heading) * distance, y + Math.cos(heading) * distance); distance += 3) {}
    return distance;
  };
  const findClearHeading = (x, y, preferred = 0) => {
    let bestScore = 0;
    let bestHeading = 0;
    for (let i = 0; i < 24; i++) {
      const candidate = preferred + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.2618;
      const score = clearDistance(x, y, candidate, 120) - Math.abs(i) * 0.4;
      if (score > bestScore) {
        bestScore = score;
        bestHeading = candidate;
      }
    }
    return bestHeading;
  };
  const findSkatingSpot = (x, y, ignoreThinIce, maxRadius = 1200) => {
    for (let radius = 0; radius < maxRadius; radius += radius < 80 ? 3 : 9) {
      for (let i = 0, count = Math.max(1, (radius * 0.8) | 0); i < count; i++) {
        const angle = (i / count) * 2 * Math.PI;
        const spotX = x + Math.sin(angle) * radius;
        const spotY = y + Math.cos(angle) * radius;
        if (isOpenArea(spotX, spotY, 3) && (ignoreThinIce || isSolidIce(spotX, spotY))) {
          return [spotX, spotY];
        }
      }
    }
    return null;
  };
  const shoreNormal = (x, y, out) => {
    let sumX = 0;
    let sumY = 0;
    for (let i = 0; i < 12; i++) {
      const sinAngle = Math.sin((i * Math.PI) / 6);
      const cosAngle = Math.cos((i * Math.PI) / 6);
      const sign = host.water(x + sinAngle * 1.1, y + cosAngle * 1.1) ? 1 : -1;
      sumX += sinAngle * sign;
      sumY += cosAngle * sign;
    }
    const normalLength = vectorLength(sumX, sumY) || 1;
    out[0] = sumX / normalLength;
    out[1] = sumY / normalLength;
  };
  const hero = createSkater([
    [1, 0, 0.17],
    [1, 0.86, 0.05],
    [0.035, 0.04, 0.06],
  ]);
  const companionColors = [
    [
      [0.05, 0.2, 0.55],
      [0.8, 0.1, 0.08],
      [0.06, 0.06, 0.07],
    ],
    [
      [0.95, 0.5, 0.05],
      [0.05, 0.3, 0.3],
      [0.05, 0.07, 0.16],
    ],
    [
      [0.05, 0.38, 0.2],
      [0.9, 0.85, 0.75],
      [0.09, 0.06, 0.05],
    ],
    [
      [0.04, 0.34, 0.4],
      [0.95, 0.45, 0.1],
      [0.12, 0.12, 0.14],
    ],
    [
      [0.75, 0.72, 0.66],
      [0.55, 0.1, 0.35],
      [0.04, 0.05, 0.1],
    ],
    [
      [0.35, 0.16, 0.55],
      [0.95, 0.7, 0.1],
      [0.05, 0.05, 0.06],
    ],
  ];
  let companions = null;
  const skating = {
    on: false,
    v: 0,
    h: 0,
    mesh: hero.m,
    jumps: 0,
    best: 0,
  };
  let velocityX = 0;
  let velocityY = 0;
  let jumpHeight = 0;
  let jumpSpeed = 0;
  let spinSpeed = 0;
  let spinAngle = 0;
  let landingState = '';
  let landingTimer = 0;
  let time = 0;
  let lastYaw = 0;
  let lookIdle = 9;
  let cameraDistance = 4;
  let cameraDrop = 0;
  let isDemo = false;
  let nextWarningAt = 0;
  let wasJumpPressed = 0;
  let jumpStreak = 0;
  const unusedPair = [0, 0];
  let distanceTravelled = 0;
  let cameraRoll = 0;
  const shoreOut = [0, 0];
  skating.start = (x, y, kind) => {
    skating.on = true;
    skating.kind = kind || '';
    player.x = x;
    player.y = y;
    skating.h = hero.h = findClearHeading(x, y, player.yaw);
    player.yaw = lastYaw = skating.h;
    player.pitch = -0.1;
    velocityX = Math.sin(skating.h) * 2;
    velocityY = Math.cos(skating.h) * 2;
    jumpHeight = jumpSpeed = spinAngle = 0;
    hero.sp = 0;
    landingState = '';
    time = 0;
    lookIdle = 9;
    cameraDistance = 4;
    jumpStreak = 0;
    distanceTravelled = 0;
    if (skating.kind) {
      hero.wob = 0;
      hero.pt = hero.b = 0;
      hero.sd = 1;
      hero.push = 0;
      hero.ph = 0;
      velocityX *= 0.3;
      velocityY *= 0.3;
      return;
    }
    if (!companions) {
      companions = companionColors.map((colors) => createSkater(colors));
    }
    companions.forEach((companion, i) => {
      companion.x = 1000000000;
      companion.home = i;
    });
  };
  skating.stop = () => {
    if (skating.on) {
      skating.on = false;
      hero.m.userData.on = false;
      if (paddleRig) {
        paddleRig.m.userData.on = false;
      }
      if (companions) {
        for (const companion of companions) {
          companion.m.userData.on = false;
        }
      }
      trailMesh.visible = sprayPoints.visible = shadowMesh.visible = false;
      photoLook.roll = 0;
      setBladeSound(0, 2000);
    }
  };
  const JUMP_NAMES = ['', 'Тулуп', 'Двойной тулуп', 'Тройной тулуп', 'Четверной тулуп'];
  const current = [0, 0];
  let strokeCount = 0;
  skating.sup = (delta, forward, turn, isSprinting) => {
    const rider = hero;
    time += delta;
    forward = clamp(forward, -1, 1);
    turn = clamp(turn, -1, 1);
    let sinHeading = Math.sin(skating.h);
    let cosHeading = Math.cos(skating.h);
    let speedAlong = velocityX * sinHeading + velocityY * cosHeading;
    let speedSide = velocityX * cosHeading - velocityY * sinHeading;
    const isPaddling = Math.abs(forward) > 0.15 || Math.abs(turn) > 0.15;
    rider.push += ((isPaddling ? 1 : 0) - rider.push) * Math.min(1, delta * 4);
    if (isPaddling) {
      const cycleBefore = (rider.ph / (2 * Math.PI)) % 1;
      rider.ph += delta * (isSprinting ? 7.6 : 5.2) * (forward < -0.15 ? -1 : 1);
      if (rider.ph < 0) {
        rider.ph += 200 * Math.PI;
      }
      const cycle = (rider.ph / (2 * Math.PI)) % 1;
      if ((cycleBefore > 0.9 && cycle < 0.1) || (forward < -0.15 && cycleBefore < 0.1 && cycle > 0.9)) {
        strokeCount++;
        rider.sd = turn > 0.15 ? 1 : turn < -0.15 ? -1 : strokeCount % 4 == 0 ? -rider.sd : rider.sd;
      }
      const power = cycle < 0.52 ? Math.sin((cycle / 0.52) * Math.PI) : 0;
      speedAlong += forward * (isSprinting ? 4.6 : 2.7) * power * delta;
      skating.w = (skating.w || 0) + turn * (1.9 + (isSprinting ? 0.8 : 0)) * power * delta;
      if ((cycleBefore < 0.05 && cycle >= 0.05) || (cycleBefore < 0.52 && cycle >= 0.52)) {
        host.stroke(rider.bx, rider.by, cycle < 0.3 ? 0.5 : 0.3);
      }
    }
    skating.w = (skating.w || 0) * Math.exp(-delta * 1.5) + turn * delta * 0.35;
    const turnRate = skating.w;
    skating.h += turnRate * delta;
    player.yaw += turnRate * delta * 0.85;
    lastYaw += turnRate * delta * 0.85;
    speedAlong *= Math.exp(-delta * (0.32 + 0.06 * Math.abs(speedAlong)));
    speedSide *= Math.exp(-delta * 1.7);
    sinHeading = Math.sin(skating.h);
    cosHeading = Math.cos(skating.h);
    velocityX = sinHeading * speedAlong + cosHeading * speedSide;
    velocityY = cosHeading * speedAlong - sinHeading * speedSide;
    flowAt(player.x, player.y, current);
    let nextX = player.x + (velocityX + current[0] * 0.35) * delta;
    let nextY = player.y + (velocityY + current[1] * 0.35) * delta;
    const nose = [nextX + sinHeading * 1.5, nextY + cosHeading * 1.5];
    const tail = [nextX - sinHeading * 1.4, nextY - cosHeading * 1.4];
    if (!isOpenArea(nextX, nextY, 0.55) || !host.water(...nose) || !host.water(...tail)) {
      shoreNormal(nextX, nextY, shoreOut);
      const intoShore = velocityX * shoreOut[0] + velocityY * shoreOut[1];
      if (intoShore < 0) {
        if (-intoShore > 1.1 && time > nextWarningAt) {
          nextWarningAt = time + 1;
          host.bump(0.2);
          rider.wob = 1;
        }
        velocityX -= shoreOut[0] * intoShore * 1.4;
        velocityY -= shoreOut[1] * intoShore * 1.4;
      }
      const cross = sinHeading * shoreOut[1] - cosHeading * shoreOut[0];
      skating.w -=
        (Math.abs(cross) < 0.05 ? 0.05 : cross) * delta * 2.2 * Math.sign(sinHeading * shoreOut[0] + cosHeading * shoreOut[1] || 1) * -1;
      nextX = player.x + shoreOut[0] * delta * 0.9;
      nextY = player.y + shoreOut[1] * delta * 0.9;
      if (!host.water(nextX, nextY)) {
        nextX = player.x;
        nextY = player.y;
      }
    }
    distanceTravelled += vectorLength(nextX - player.x, nextY - player.y);
    player.x = nextX;
    player.y = nextY;
    skating.v = vectorLength(velocityX, velocityY);
    const waterLevel = host.wl();
    const waveAt = (along, across) =>
      waveHeight(nextX + sinHeading * along + cosHeading * across, nextY + cosHeading * along - sinHeading * across) +
      host.wake(nextX + sinHeading * along + cosHeading * across, nextY + cosHeading * along - sinHeading * across);
    const front = waveAt(1.3, 0);
    const back = waveAt(-1.3, 0);
    const left = waveAt(0, 0.5);
    const right = waveAt(0, -0.5);
    const surface = waterLevel + (front + back + left + right) / 4 + 0.13;
    rider.z += Math.abs(rider.z - surface) > 1 ? surface - rider.z : (surface - rider.z) * Math.min(1, delta * 7);
    rider.pt += (clamp((front - back) / 2.6, -0.25, 0.25) - rider.pt) * Math.min(1, delta * 5);
    rider.wob *= Math.exp(-delta * 1.4);
    rider.b += (clamp(right - left, -0.2, 0.2) - rider.b) * Math.min(1, delta * 5) + rider.wob * Math.sin(time * 9) * 0.02;
    rider.x = nextX;
    rider.y = nextY;
    rider.h = skating.h;
    rider.v = skating.v;
    rider.t = time;
    rider.look = clamp(wrapAngle(skating.h - player.yaw) * -0.4, -0.5, 0.5) * 0;
    player.g = waterLevel;
    player.y3 = player.ry = lerp(player.ry, surface + 1.5, Math.abs(player.ry - surface - 1.5) > 2 ? 1 : Math.min(1, delta * 5));
    animatePaddler(rider, delta);
    if (Math.abs(player.yaw - lastYaw) > 0.0001) {
      lookIdle = 0;
    } else {
      lookIdle += delta;
    }
    if (lookIdle > 2) {
      player.yaw += wrapAngle(skating.h - player.yaw) * Math.min(1, delta * 1.4);
      player.pitch += (-0.13 - player.pitch) * Math.min(1, delta * 0.8);
    }
    lastYaw = player.yaw;
    photoLook.roll = 0;
  };
  skating.step = (delta, forward, turn, isSprinting, isJumpPressed) => {
    if (!skating.on || delta <= 0) {
      return;
    }
    if (skating.kind) {
      return skating.sup(delta, forward, turn, isSprinting);
    }
    time += delta;
    trailClock.value = time + 1;
    forward = clamp(forward, -1, 1);
    turn = clamp(turn, -1, 1);
    const rider = hero;
    let sinHeading = Math.sin(skating.h);
    let cosHeading = Math.cos(skating.h);
    let speedAlong = velocityX * sinHeading + velocityY * cosHeading;
    let speedSide = velocityX * cosHeading - velocityY * sinHeading;
    landingTimer -= delta;
    if (landingTimer < 0 && (landingState == 'land' || landingState == 'fall')) {
      landingState = '';
    }
    const isFallen = landingState == 'fall';
    if (isJumpPressed && !wasJumpPressed && !rider.air && !isFallen) {
      rider.air = 1;
      jumpSpeed = 4.7 + Math.min(0.7, Math.abs(speedAlong) * 0.07);
      jumpHeight = 0;
      spinAngle = 0;
      spinSpeed = 0;
      rider.sp = 0;
      playThud(0.12);
      emitSpray(8, player.x, -player.y, iceHeight.value, velocityX * 0.3, -velocityY * 0.3, 1.6, 1);
    }
    wasJumpPressed = isJumpPressed;
    if (rider.air) {
      jumpHeight += jumpSpeed * delta;
      jumpSpeed -= 11 * delta;
      const targetSpin = Math.abs(turn) > 0.25 ? turn * 23 : 0;
      spinSpeed += (targetSpin - spinSpeed) * Math.min(1, delta * (targetSpin ? 9 : 3));
      spinAngle += spinSpeed * delta;
      if (!targetSpin && jumpSpeed < 0) {
        const snappedAngle = Math.round(spinAngle / 2 / Math.PI + (spinSpeed > 0 ? 0.22 : spinSpeed < 0 ? -0.22 : 0)) * 2 * Math.PI;
        spinAngle += (snappedAngle - spinAngle) * Math.min(1, delta * 9);
        spinSpeed *= Math.exp(-delta * 9);
      }
      rider.sp = spinAngle;
      if (jumpHeight <= 0) {
        jumpHeight = 0;
        rider.air = 0;
        const turns = Math.round(Math.abs(spinAngle) / 2 / Math.PI);
        const underRotation = Math.abs(Math.abs(spinAngle) - turns * 2 * Math.PI);
        rider.sp = wrapAngle(spinAngle);
        spinSpeed = 0;
        if (underRotation > 2.45) {
          landingState = 'fall';
          landingTimer = 1.5;
          jumpStreak = 0;
          host.say('Недокрут! Вставай, лёд потерпит');
          playThud(0.3, 500);
        } else {
          landingState = turns ? 'land' : '';
          landingTimer = 0.75;
          playThud(0.16);
          if (turns) {
            jumpStreak++;
            skating.jumps++;
            host.say(JUMP_NAMES[Math.min(4, turns)] + (jumpStreak > 1 ? '. Подряд: ' + jumpStreak : ''));
          }
        }
        emitSpray(10 + turns * 8, player.x, -player.y, iceHeight.value, velocityX * 0.4, -velocityY * 0.4, 1.8, 2.2);
      }
    } else {
      rider.sp *= Math.exp(-delta * 7);
      const maxSpeed = isSprinting ? 13 : 8.5;
      if (forward > 0 && !isFallen) {
        rider.ph += delta * (isSprinting ? 6.6 : 4.9);
        rider.push += (1 - rider.push) * Math.min(1, delta * 4);
        speedAlong +=
          forward *
          (isSprinting ? 5.6 : 3.7) *
          (0.35 + 0.9 * Math.abs(Math.sin(rider.ph))) *
          Math.max(0, 1 - speedAlong / maxSpeed) *
          delta;
      } else {
        rider.push *= Math.exp(-delta * 3);
      }
      if (forward < 0 && !isFallen) {
        if (speedAlong > 0.4) {
          rider.sc = Math.min(1, rider.sc + delta * 6);
          speedAlong -= Math.min(speedAlong, (3.5 + rider.sc * 5.5) * -forward * delta);
          if (!rider.side) {
            rider.side = turn > 0 ? -1 : 1;
          }
          if (Math.random() < delta * 70) {
            emitSpray(
              (3 + speedAlong * 0.7) | 0,
              player.x + sinHeading * 0.2,
              -player.y - cosHeading * 0.2,
              iceHeight.value,
              velocityX * 0.75,
              -velocityY * 0.75,
              0.8 + speedAlong * 0.16,
              1.4,
            );
          }
        } else {
          rider.sc *= Math.exp(-delta * 7);
          speedAlong += (forward * 1.8 - speedAlong) * Math.min(1, delta * 1.6);
        }
      } else {
        rider.sc *= Math.exp(-delta * 7);
        if (rider.sc < 0.05) {
          rider.side = 0;
        }
      }
      speedAlong -= Math.sign(speedAlong) * Math.min(Math.abs(speedAlong), (isFallen ? 3.2 : 0.09 + 0.035 * Math.abs(speedAlong)) * delta);
      const turnRate = isFallen ? 0 : turn * Math.min(2.5, 10.5 / Math.max(3, Math.abs(speedAlong)));
      skating.h += turnRate * delta;
      player.yaw += turnRate * delta * 0.85;
      lastYaw += turnRate * delta * 0.85;
      const grip = Math.exp(-delta * 6);
      if (Math.abs(speedSide) > 1.1 && Math.random() < delta * 40) {
        emitSpray(3, player.x, -player.y, iceHeight.value, velocityX * 0.5, -velocityY * 0.5, 0.9, 1);
      }
      speedSide *= grip;
      speedAlong -= Math.abs(turnRate) * Math.abs(speedAlong) * 0.035 * delta;
      sinHeading = Math.sin(skating.h);
      cosHeading = Math.cos(skating.h);
      velocityX = sinHeading * speedAlong + cosHeading * speedSide;
      velocityY = cosHeading * speedAlong - sinHeading * speedSide;
      const lean = clamp(((turnRate * Math.abs(speedAlong)) / 9.8) * 0.8, -0.62, 0.62) + rider.sc * rider.side * 0;
      rider.b += ((isFallen ? 0 : lean) - rider.b) * Math.min(1, delta * 6);
    }
    const speed = vectorLength(velocityX, velocityY);
    let nextX = player.x + velocityX * delta;
    let nextY = player.y + velocityY * delta;
    if (!isOpenArea(nextX, nextY)) {
      shoreNormal(player.x, player.y, shoreOut);
      const intoShore = velocityX * shoreOut[0] + velocityY * shoreOut[1];
      if (intoShore < 0) {
        velocityX -= shoreOut[0] * intoShore * 1.3;
        velocityY -= shoreOut[1] * intoShore * 1.3;
        if (-intoShore > 5.2 && !isFallen && !rider.air) {
          landingState = 'fall';
          landingTimer = 1.6;
          jumpStreak = 0;
          host.bump(0.5);
          playThud(0.35, 500);
          host.say('Гранит крепче. Вставай');
          emitSpray(26, nextX, -nextY, iceHeight.value, velocityX * 0.4, -velocityY * 0.4, 2, 2.4);
        } else if (-intoShore > 1.4) {
          host.bump(0.15);
          playThud(0.12, 600);
        }
      }
      nextX = player.x + velocityX * delta;
      nextY = player.y + velocityY * delta;
      if (!isOpenArea(nextX, nextY)) {
        const slideX = player.x + shoreOut[0] * delta * 1.5;
        const slideY = player.y + shoreOut[1] * delta * 1.5;
        if (host.water(slideX, slideY)) {
          nextX = slideX;
          nextY = slideY;
        } else {
          nextX = player.x;
          nextY = player.y;
        }
      }
    }
    if (!isSolidIce(nextX, nextY) && isSolidIce(player.x, player.y)) {
      velocityX *= -0.35;
      velocityY *= -0.35;
      nextX = player.x;
      nextY = player.y;
      if (time > nextWarningAt) {
        nextWarningAt = time + 4;
        host.say('Дальше полынья. Держись ближе к берегу');
      }
    }
    if (companions) {
      for (const companion of companions) {
        if (companion.m.userData.on && !rider.air) {
          const dx = nextX - companion.x;
          const dy = nextY - companion.y;
          const distance = vectorLength(dx, dy);
          if (distance < 0.75 && distance > 0.01) {
            nextX += (dx / distance) * (0.75 - distance);
            nextY += (dy / distance) * (0.75 - distance);
            velocityX += (dx / distance) * 0.8;
            velocityY += (dy / distance) * 0.8;
          }
        }
      }
    }
    distanceTravelled += vectorLength(nextX - player.x, nextY - player.y);
    player.x = nextX;
    player.y = nextY;
    skating.v = speed;
    const ice = host.wl() + 0.05;
    iceHeight.value = ice + 0.012;
    player.g = ice;
    player.y3 = player.ry = ice + 1.55 + jumpHeight * 0.7;
    rider.x = nextX;
    rider.y = nextY;
    rider.z = ice + jumpHeight;
    rider.h = skating.h;
    rider.v = speed;
    rider.t = time;
    rider.w = spinSpeed;
    animateSkater(rider, delta, rider.air ? 'air' : landingState);
    updateTrails(rider, unusedPair);
    updateCompanions(delta);
    updateSpray(delta);
    placeShadow(0, rider);
    companions.forEach((companion, i) => placeShadow(i + 1, companion));
    shadowPositionAttr.needsUpdate = true;
    setBladeSound(
      rider.air
        ? 0
        : clamp(
            0.006 + speed * 0.0035 + Math.abs(rider.b) * 0.05 + rider.sc * speed * 0.028 + rider.push * Math.abs(Math.sin(rider.ph)) * 0.03,
            0,
            0.16,
          ),
      1500 + speed * 110 + rider.sc * 1500,
    );
    if (Math.abs(player.yaw - lastYaw) > 0.0001) {
      lookIdle = 0;
    } else {
      lookIdle += delta;
    }
    const desiredYaw = speed > 1 && speedAlong > 0 ? Math.atan2(velocityX, velocityY) : skating.h;
    if (lookIdle > 1.4) {
      player.yaw += wrapAngle(desiredYaw - player.yaw) * Math.min(1, delta * 2.4);
      player.pitch += (-0.1 - player.pitch) * Math.min(1, delta);
    }
    lastYaw = player.yaw;
    cameraRoll += (-rider.b * 0.14 - cameraRoll) * Math.min(1, delta * 4);
    photoLook.roll = cameraRoll;
  };
  const updateTrails = (skater, _unused) => {
    for (let i = 0; i < 2; i++) {
      const foot = skater.foot[i];
      const lastFeet =
        skater.lf ||
        (skater.lf = [
          [0, 0, 0],
          [0, 0, 0],
        ]);
      const previous = lastFeet[i];
      if (!foot[2]) {
        previous[2] = 0;
        continue;
      }
      if (!previous[2]) {
        previous[0] = foot[0];
        previous[1] = foot[1];
        previous[2] = 1;
        continue;
      }
      const distance = vectorLength(foot[0] - previous[0], foot[1] - previous[1]);
      if (distance > 3) {
        previous[0] = foot[0];
        previous[1] = foot[1];
      } else if (distance > 0.28) {
        addTrailSegment(previous[0], previous[1], foot[0], foot[1]);
        previous[0] = foot[0];
        previous[1] = foot[1];
      }
    }
  };
  function updateCompanions(delta) {
    for (const companion of companions) {
      const distanceToPlayer = vectorLength(companion.x - player.x, companion.y - player.y);
      if (distanceToPlayer > 95) {
        companion.m.userData.on = false;
        if ((companion.wt = (companion.wt || Math.random() * 0.5) - delta) > 0) {
          continue;
        }
        companion.wt = 0.3;
        const angle = skating.h + (Math.random() - 0.5) * (isDemo ? 0.5 : time < 1.5 ? 5 : 1.3);
        const radius = isDemo
          ? time < 1.5
            ? 7 + companion.home * 5 + Math.random() * 4
            : 40 + Math.random() * 20
          : time < 1.5
            ? 6 + Math.random() * 30
            : 45 + Math.random() * 30;
        const x = player.x + Math.sin(angle) * radius;
        const y = player.y + Math.cos(angle) * radius;
        if (
          !isOpenArea(x, y, 1.2) ||
          !isSolidIce(x, y) ||
          companions.some((other) => other != companion && vectorLength(other.x - x, other.y - y) < 3)
        ) {
          continue;
        }
        companion.x = x;
        companion.y = y;
        companion.h = isDemo
          ? findClearHeading(x, y, skating.h + (companion.home & 1 ? Math.PI : 0))
          : findClearHeading(x, y, Math.random() * 6.28);
        companion.v = 2 + Math.random() * 3;
        companion.vt = 2.4 + Math.random() * 3.6;
        companion.b = companion.sp = companion.sc = 0;
        companion.t = Math.random() * 9;
        companion.lf = null;
        companion.m.userData.on = true;
        companion.tn = 0;
        companion.md = '';
        continue;
      }
      companion.t += delta;
      if ((companion.tn -= delta) < 0) {
        companion.tn = 0.35 + Math.random() * 0.3;
        const probe = (heading) => clearDistance(companion.x, companion.y, heading, 16) + Math.random() * 1.5;
        const ahead = probe(companion.h);
        const leftClear = probe(companion.h - 0.55);
        const rightClear = probe(companion.h + 0.55);
        companion.om =
          ahead > 13 && Math.min(leftClear, rightClear) > 5 ? (Math.random() - 0.5) * 0.5 : leftClear > rightClear ? -1.25 : 1.25;
        if (ahead < 6 && Math.max(leftClear, rightClear) < 7) {
          companion.om *= 2;
        }
        companion.go = Math.sin(companion.t * 0.7 + companion.home * 2) > -0.35;
        if (Math.random() < 0.012 && companion.v > 3 && !companion.jt && companion.home < 3) {
          companion.jt = 0.8;
        }
      }
      if (companion.jt) {
        companion.jt -= delta;
        companion.air = 1;
        const t = 1 - companion.jt / 0.8;
        companion.zz = 4 * 0.62 * t * (1 - t);
        companion.sp = t * 2 * Math.PI * (companion.home == 1 ? 2 : 1);
        if (companion.jt <= 0) {
          companion.jt = 0;
          companion.air = 0;
          companion.sp = 0;
          companion.zz = 0;
          companion.lt = 0.7;
        }
      } else {
        companion.om = companion.om || 0;
        companion.o_ = lerp(companion.o_ || 0, companion.om, Math.min(1, delta * 3));
        companion.h += companion.o_ * delta;
        companion.push += ((companion.go ? 1 : 0) - companion.push) * Math.min(1, delta * 3);
        if (companion.go) {
          companion.ph += delta * 4.4;
        }
        companion.v += ((companion.go ? companion.vt : companion.vt * 0.6) - companion.v) * Math.min(1, delta * 0.7);
        companion.b += (clamp(((companion.o_ * companion.v) / 9.8) * 0.8, -0.4, 0.4) - companion.b) * Math.min(1, delta * 5);
      }
      companion.lt = Math.max(0, (companion.lt || 0) - delta);
      const nextX = companion.x + Math.sin(companion.h) * companion.v * delta;
      const nextY = companion.y + Math.cos(companion.h) * companion.v * delta;
      if (isOpenArea(nextX, nextY)) {
        companion.x = nextX;
        companion.y = nextY;
      } else {
        companion.h = findClearHeading(companion.x, companion.y, companion.h + Math.PI * 0.5);
        companion.v *= 0.4;
        companion.tn = 0.6;
      }
      if (isDemo) {
        const dx = companion.x - player.x;
        const dy = companion.y - player.y;
        const sinHeading = Math.sin(skating.h);
        const cosHeading = Math.cos(skating.h);
        const ahead = dx * sinHeading + dy * cosHeading;
        const sideways = dx * cosHeading - dy * sinHeading;
        if (ahead > -1 && ahead < 9 && Math.abs(sideways) < 2) {
          const shove = (sideways < 0 ? -1 : 1) * delta * 2.2;
          if (isOpenArea(companion.x + cosHeading * shove, companion.y - sinHeading * shove)) {
            companion.x += cosHeading * shove;
            companion.y -= sinHeading * shove;
          }
        }
      }
      companion.z = host.wl() + 0.05 + (companion.zz || 0);
      companion.w = companion.air ? 9 : 0;
      animateSkater(companion, delta, companion.air ? 'air' : companion.lt ? 'land' : '');
      if (distanceToPlayer < 40) {
        updateTrails(companion);
      }
    }
  }
  skating.demo = (isOn) => {
    isDemo = isOn;
    if (isOn) {
      if (!companions) {
        companions = companionColors.map((colors) => createSkater(colors));
      }
      time = 0;
      companions.forEach((companion, i) => {
        companion.x = 1000000000;
        companion.home = i;
        companion.wt = 0;
        companion.m.userData.on = false;
      });
      hero.m.userData.on = false;
      hero.air = 0;
    } else if (!skating.on) {
      if (companions) {
        for (const companion of companions) {
          companion.m.userData.on = false;
        }
      }
      hero.m.userData.on = trailMesh.visible = sprayPoints.visible = shadowMesh.visible = false;
    }
  };
  const animateDemoRider = (delta) => {
    const rider = hero;
    const yaw = player.yaw;
    const sinYaw = Math.sin(yaw);
    const cosYaw = Math.cos(yaw);
    const ahead = 5.6 + 0.5 * Math.sin(time * 0.6);
    const weave = 0.9 * Math.sin(time * 1.25 + 0.4);
    const x = player.x + sinYaw * ahead + cosYaw * weave;
    const y = player.y + cosYaw * ahead - sinYaw * weave;
    const isContinuous = rider.m.userData.on && vectorLength(x - rider.x, y - rider.y) < 3;
    const velocityX = isContinuous ? (x - rider.x) / delta : sinYaw * 5;
    const velocityY = isContinuous ? (y - rider.y) / delta : cosYaw * 5;
    const jumpT = (time - 4.1) / 0.92;
    rider.v += (Math.min(9, vectorLength(velocityX, velocityY)) - rider.v) * Math.min(1, delta * 4);
    const heading = Math.atan2(velocityX, velocityY);
    if (isContinuous) {
      rider.h += wrapAngle(heading - rider.h) * Math.min(1, delta * 3);
    } else {
      rider.h = yaw;
      rider.v = 5;
      rider.lf = null;
      rider.push = 1;
    }
    rider.x = x;
    rider.y = y;
    rider.t = time;
    rider.b += (0.3 * Math.sin(time * 1.25 + 0.4) - rider.b) * Math.min(1, delta * 4);
    const wasAir = rider.air;
    rider.air = jumpT > 0 && jumpT < 1 ? 1 : 0;
    if (wasAir != rider.air) {
      emitSpray(16, x, -y, iceHeight.value, velocityX * 0.4, -velocityY * 0.4, 1.8, 2);
      playThud(0.12);
    }
    const jumpHeight = rider.air ? 4 * 0.95 * jumpT * (1 - jumpT) : 0;
    rider.sp = rider.air ? -jumpT * jumpT * (3 - 2 * jumpT) * 6 * Math.PI : 0;
    rider.w = rider.air ? 14 : 0;
    rider.z = host.wl() + 0.05 + jumpHeight;
    if (!rider.air) {
      rider.ph += delta * 4.6;
    }
    rider.push = lerp(rider.push, jumpT >= 1 && jumpT < 1.9 ? 0 : 1, Math.min(1, delta * 5));
    rider.m.userData.on = true;
    animateSkater(rider, delta, rider.air ? 'air' : jumpT >= 1 && jumpT < 1.9 ? 'land' : '');
    updateTrails(rider);
  };
  skating.tick = (delta) => {
    if (isDemo) {
      delta = Math.min(delta, 0.05);
      time += delta;
      trailClock.value += delta;
      iceHeight.value = host.wl() + 0.062;
      skating.h = player.yaw;
      animateDemoRider(delta);
      updateCompanions(delta);
      updateSpray(delta);
      placeShadow(0, hero);
      companions.forEach((companion, i) => placeShadow(i + 1, companion));
      shadowPositionAttr.needsUpdate = true;
      trailMesh.visible = sprayPoints.visible = shadowMesh.visible = true;
    }
  };
  skating.cam = (cameraPosition, delta) => {
    const cosPitch = Math.cos(player.pitch);
    const dirX = Math.sin(player.yaw) * cosPitch;
    const dirY = Math.cos(player.yaw) * cosPitch;
    const sinPitch = Math.sin(player.pitch);
    const wantedDistance = skating.kind ? (innerWidth < innerHeight ? 6.6 : 5.6) : innerWidth < innerHeight ? 5.4 : 4.4 + skating.v * 0.07;
    const eyeY = player.y3 + 0.1;
    let clearDistance = 0.8;
    for (; clearDistance < wantedDistance;) {
      const next = clearDistance + 0.4;
      if (!host.water(player.x - dirX * (next + 0.35), player.y - dirY * (next + 0.35))) {
        break;
      }
      clearDistance = next;
    }
    cameraDistance = lerp(
      cameraDistance,
      clearDistance,
      clearDistance < cameraDistance ? Math.min(1, delta * 14) : Math.min(1, delta * 2.5),
    );
    const cameraY = eyeY - sinPitch * cameraDistance + Math.max(0, 1 - cameraDistance / 3) * 1.1;
    const lowY = host.wl() + 1.1;
    let loweredY = cameraY;
    for (let i = 1; i < 10; i++) {
      const t = i / 8;
      const ceiling = host.vault(player.x - dirX * cameraDistance * t, player.y - dirY * cameraDistance * t) - 0.4;
      if (ceiling < 20) {
        loweredY = Math.min(loweredY, lowY + (ceiling - lowY) / Math.min(1, t));
      }
    }
    loweredY = Math.max(loweredY, host.wl() + 0.4);
    cameraDrop = lerp(cameraDrop, Math.max(0, cameraY - loweredY), Math.min(1, delta * (cameraY - loweredY > cameraDrop ? 14 : 2.5)));
    cameraPosition.set(
      player.x - dirX * cameraDistance,
      Math.max(host.wl() + 0.4, cameraY - cameraDrop),
      -(player.y - dirY * cameraDistance),
    );
  };
  skating.draw = (isVisible) => {
    hero.m.userData.on = isVisible;
    if (skating.kind) {
      if (!paddleRig) {
        return;
      }
      paddleRig.m.userData.on = isVisible;
      if (isVisible) {
        host.own(hero.x, hero.z + 0.9, -hero.y, 2, paddleRig.K[0]);
      }
      return;
    }
    trailMesh.visible = sprayPoints.visible = shadowMesh.visible = isVisible;
    if (isVisible) {
      const root = hero.K[0];
      host.own(hero.x, hero.z + 0.95, -hero.y, 1.5, root);
    }
  };
  skating.spot = findSkatingSpot;
  skating.info = () => ({
    m: distanceTravelled,
    row: jumpStreak,
    md: landingState,
    air: hero.air,
    sp: hero.sp,
    z: jumpHeight,
    np: companions ? companions.filter((companion) => companion.m.userData.on).length : 0,
  });
  return skating;
}
