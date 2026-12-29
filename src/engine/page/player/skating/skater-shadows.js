const SHADOW_COUNT = 7;

/** тени фигуристов: по четырёхугольнику на льду на каждого */
export function createSkaterShadows({ host, iceHeight }) {
  const { T: three } = host;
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
  const placeShadows = (hero, companions) => {
    placeShadow(0, hero);
    companions.forEach((companion, i) => placeShadow(i + 1, companion));
    shadowPositionAttr.needsUpdate = true;
  };
  return { mesh: shadowMesh, placeShadows };
}
