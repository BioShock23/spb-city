import { vectorLength } from '../../../shared/math/vector-length.js';

const bladeTrailVertex =
  'in vec4 position;in vec2 aB;uniform mat4 uVP;uniform vec2 uRes;uniform float uNow;out float vA;out float vX;void main(){vec2 d=normalize(position.zw+1e-6),n=vec2(-d.y,d.x);vec4 q=uVP*vec4(position.x,uZ,position.y,1);float px=q.w*1.3/uRes.y,w=max(.016,px);q=uVP*vec4(position.x+n.x*aB.x*w,uZ,position.y+n.y*aB.x*w,1);q.z-=.0006*q.w;gl_Position=q;vX=aB.x;vA=abs(aB.y)<.5?0.:(.016/w*.75+.25)*smoothstep(80.,40.,uNow-aB.y)*smoothstep(90.,30.,q.w);}';

const bladeTrailFragment =
  'in float vA,vX;out vec4 O;void main(){O=vec4(mix(vec3(1.15,1.2,1.3),vec3(.2,.23,.3),uNight),vA*.62*smoothstep(1.,.35,abs(vX)));}';
const TRAIL_COUNT = 1500;

/** следы лезвий на льду: кольцо отрезков, старые гаснут по clock */
export function createBladeTrails({ host, iceHeight }) {
  const { T: three } = host;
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
  const updateTrails = (skater) => {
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
  return { mesh: trailMesh, clock: trailClock, updateTrails };
}
