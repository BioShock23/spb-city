const iceSprayVertex =
  'in vec4 position;uniform mat4 uVP;uniform vec2 uRes;out float vA;void main(){vec4 q=uVP*vec4(position.xyz,1);gl_Position=q;gl_PointSize=clamp(position.w*uRes.y/max(q.w,.1),1.,14.);vA=position.w>0.?1.:0.;}';

const iceSprayFragment =
  'in float vA;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.;O=vec4(mix(vec3(1.5,1.55,1.65),vec3(.8,.78,.74),uNight),vA*.85*smoothstep(1.,.3,d));}';
const SPRAY_COUNT = 260;

/** ледяная крошка из-под лезвий */
export function createIceSpray({ host, iceHeight }) {
  const { T: three } = host;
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
  return { points: sprayPoints, emitSpray, updateSpray };
}
